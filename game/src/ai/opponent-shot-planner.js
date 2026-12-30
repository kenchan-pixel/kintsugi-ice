// Tactical AI Skip: evaluates guard, draw, freeze, seam-assisted draw, and FGZ-legal heavy takeout
// candidates using the exact same physics integrator and chooses the highest-value shot.

import { distanceToButton, isStoneInHouse, SHEET_LAYOUT } from '../sheet-geometry.js';
import { simulateUnsweptTrajectory, weightToInitialSpeed } from '../rules/match-ends.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { FGZ_PROTECTED_DELIVERIES, isInFreeGuardZone } from '../rules/free-guard-zone.js';

function isPathBlocked(path, stones) {
  const minClear = SHEET_LAYOUT.stoneRadius * 2.08;
  for (let i = 4; i < path.length - 1; i += 1) {
    const pt = path[i];
    for (let j = 0; j < stones.length; j += 1) {
      const s = stones[j];
      if (!s.active) continue;
      if (Math.hypot(pt.x - s.x, pt.y - s.y) < minClear) {
        return { blocked: true, hitStone: s, hitPoint: pt };
      }
    }
  }
  return { blocked: false, hitStone: null, hitPoint: null };
}

function solveShotTowardTarget(seams, targetX, targetY, spinDir, baseWeight, offsetY = 0) {
  let best = null;
  let bestErr = Infinity;
  const baseAngle = Math.atan2(targetY - offsetY, targetX - SHEET_LAYOUT.deliveryX);
  const curlBias = -spinDir * 0.055;

  for (let aStep = -4; aStep <= 4; aStep += 1) {
    const angleRad = baseAngle + curlBias + aStep * 0.016;
    for (let wStep = -2; wStep <= 2; wStep += 1) {
      const weight = Math.max(0.22, Math.min(0.98, baseWeight + wStep * 0.035));
      const path = simulateUnsweptTrajectory(seams, offsetY, angleRad, weight, spinDir, 960);
      const end = path[path.length - 1];
      const err = Math.hypot(end.x - targetX, end.y - targetY);
      if (err < bestErr) {
        bestErr = err;
        best = { offsetY, angleRad, weight, spinDir, path, err };
      }
    }
  }
  return best;
}

function buildTakeoutCandidate(seams, targetStone, spinDir) {
  const weight = 0.90;
  const offsetY = Math.max(-0.6, Math.min(0.6, targetStone.y * 0.45));
  const dx = targetStone.x - SHEET_LAYOUT.deliveryX;
  const dy = targetStone.y - offsetY;
  // Slightly compensate for small curl at heavy speed
  const angleRad = Math.atan2(dy, dx) - spinDir * 0.018;
  const path = simulateUnsweptTrajectory(seams, offsetY, angleRad, weight, spinDir, 420);
  return { offsetY, angleRad, weight, spinDir, path, kind: 'takeout', targetStone };
}

export function planOpponentShot(state, aiTeam) {
  const standing = evaluateHouseStanding(state.stones);
  const stones = state.stones.filter((s) => s.active);
  const oppStones = stones.filter((s) => s.team !== aiTeam);
  const oppInHouse = oppStones.filter((s) => isStoneInHouse(s)).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const fgzActive = state.deliveryIndex < FGZ_PROTECTED_DELIVERIES;

  const candidates = [];

  // 1. Primary Draw to Button (try both turns and offsets, naturally leveraging gold seams)
  for (const spinDir of [1, -1]) {
    for (const offsetY of [-0.32, 0, 0.32]) {
      const draw = solveShotTowardTarget(state.seams, SHEET_LAYOUT.teeX, 0, spinDir, 0.54, offsetY);
      if (!draw) continue;
      const hit = isPathBlocked(draw.path, stones);
      let score = 100 - draw.err * 65;
      if (hit.blocked) score -= hit.hitStone.team === aiTeam ? 45 : 22;
      const seamSteps = draw.path.filter((p) => p.onSeam).length;
      if (seamSteps > 4) score += 8; // Prefer riding a gold fast lane when clean
      candidates.push({ ...draw, score, sweepPlan: draw.err > 0.25 ? 0.45 : 0.15 });
    }
  }

  // 2. Heavy Takeout against opponent's closest counting stone (respecting FGZ)
  if (oppInHouse.length > 0) {
    const target = oppInHouse[0];
    const threatBonus = standing.scoringTeam && standing.scoringTeam !== aiTeam ? 42 + standing.points * 16 : 18;
    for (const spinDir of [1, -1]) {
      const tk = buildTakeoutCandidate(state.seams, target, spinDir);
      const hit = isPathBlocked(tk.path, stones);
      if (hit.blocked && hit.hitStone && hit.hitStone.id === target.id) {
        if (!(fgzActive && isInFreeGuardZone(hit.hitStone))) {
          candidates.push({
            ...tk,
            score: 82 + threatBonus,
            sweepPlan: 0.0,
          });
        }
      }
    }
  }

  // 3. Protective Guard when AI already holds shot rock early in the end
  if (standing.scoringTeam === aiTeam && state.deliveryIndex < 6) {
    const guardX = SHEET_LAYOUT.teeX - SHEET_LAYOUT.houseR12 - 0.85;
    const guardY = standing.countingStones[0] ? standing.countingStones[0].stone.y * 0.5 : 0;
    const guard = solveShotTowardTarget(state.seams, guardX, guardY, 1, 0.34, 0);
    if (guard && !isPathBlocked(guard.path, stones).blocked) {
      candidates.push({
        ...guard,
        score: 96 - guard.err * 40,
        sweepPlan: 0.1,
      });
    }
  }

  // 4. Freeze / tap-back near button when button is occupied
  const freeze = solveShotTowardTarget(state.seams, SHEET_LAYOUT.teeX - 0.38, 0.12, -1, 0.50, 0.2);
  if (freeze) {
    candidates.push({ ...freeze, score: 78 - freeze.err * 45, sweepPlan: 0.2 });
  }

  candidates.sort((a, b) => b.score - a.score);
  const chosen = candidates[0] ?? {
    offsetY: 0,
    angleRad: -0.04,
    weight: 0.54,
    spinDir: 1,
    sweepPlan: 0.1,
  };

  // Gentle deterministic micro-variation so AI feels human rather than robotic
  const jitter = (((state.deliveryIndex * 31 + state.currentEnd * 17) % 11) - 5) * 0.0014;
  return {
    offsetY: chosen.offsetY,
    angleRad: chosen.angleRad + jitter,
    weight: Math.max(0.24, Math.min(0.96, chosen.weight)),
    spinDir: chosen.spinDir,
    sweepPlan: chosen.sweepPlan ?? 0.15,
    expectedSpeed: weightToInitialSpeed(chosen.weight),
  };
}
