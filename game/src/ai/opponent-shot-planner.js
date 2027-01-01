// Tactical AI Skip: evaluates draw, guard, freeze, seam-assisted draw, and FGZ-legal takeout candidates.

import { distanceToButton, isStoneInHouse, SHEET_LAYOUT } from '../sheet-geometry.js';
import { simulateUnsweptTrajectory, weightToInitialSpeed } from '../rules/match-ends.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { FGZ_PROTECTED_DELIVERIES, isInFreeGuardZone } from '../rules/free-guard-zone.js';
import { getRivalSkipById } from './rival-skips.js';

export function planOpponentShot(state, aiTeam) {
  const skip = getRivalSkipById(state.rivalSkipId), standing = evaluateHouseStanding(state.stones);
  const stones = state.stones.filter((s) => s.active);
  const oppInHouse = stones.filter((s) => s.team !== aiTeam && isStoneInHouse(s)).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  const fgzActive = state.deliveryIndex < FGZ_PROTECTED_DELIVERIES, cands = [];

  for (const spinDir of [1, -1]) {
    for (const offsetY of [-0.36, 0, 0.36]) {
      const draw = solveShotTowardTarget(state.seams, SHEET_LAYOUT.teeX, 0, spinDir, 0.45, offsetY);
      if (!draw) continue;
      const hit = isPathBlocked(draw.path, stones);
      let score = 100 - draw.err * 65 - (hit.blocked ? (hit.hitStone.team === aiTeam ? 45 : 22) : 0);
      if (draw.path.filter((p) => p.onSeam).length > 4) score += skip.seamBias;
      cands.push({ ...draw, score, sweepPlan: draw.err > 0.22 ? 0.5 : 0.16 });
    }
  }
  if (oppInHouse.length > 0) {
    const target = oppInHouse[0], threat = standing.scoringTeam && standing.scoringTeam !== aiTeam ? 44 + standing.points * 16 : 18;
    for (const spinDir of [1, -1]) {
      const tk = buildTakeoutCandidate(state.seams, target, spinDir), hit = isPathBlocked(tk.path, stones);
      if (hit.blocked && hit.hitStone?.id === target.id && !(fgzActive && isInFreeGuardZone(hit.hitStone))) {
        cands.push({ ...tk, score: 82 + threat + skip.takeoutBias, sweepPlan: 0 });
      }
    }
  }
  if (standing.scoringTeam === aiTeam && state.deliveryIndex < 10) {
    const guard = solveShotTowardTarget(state.seams, SHEET_LAYOUT.teeX - SHEET_LAYOUT.houseR12 - 0.85, standing.countingStones[0] ? standing.countingStones[0].stone.y * 0.5 : 0, 1, 0.29, 0);
    if (guard && !isPathBlocked(guard.path, stones).blocked) cands.push({ ...guard, score: 94 + skip.guardBias - guard.err * 40, sweepPlan: 0.1 });
  }
  const freeze = solveShotTowardTarget(state.seams, SHEET_LAYOUT.teeX - 0.36, 0.10, -1, 0.42, 0.22);
  if (freeze) cands.push({ ...freeze, score: 80 - freeze.err * 45, sweepPlan: 0.2 });

  cands.sort((a, b) => b.score - a.score);
  const chosen = cands[0] ?? { offsetY: 0, angleRad: -0.04, weight: 0.45, spinDir: 1, sweepPlan: 0.12 };
  const jitter = (((state.deliveryIndex * 31 + state.currentEnd * 17) % 11) - 5) * skip.precisionNoise;
  const weight = Math.max(0.22, Math.min(0.96, chosen.weight));
  return { offsetY: chosen.offsetY, angleRad: chosen.angleRad + jitter, weight, spinDir: chosen.spinDir, sweepPlan: chosen.sweepPlan ?? 0.15, expectedSpeed: weightToInitialSpeed(weight) };
}

function isPathBlocked(path, stones) {
  const minClear = SHEET_LAYOUT.stoneRadius * 2.08;
  for (let i = 4; i < path.length - 1; i += 1) {
    for (const s of stones) if (s.active && Math.hypot(path[i].x - s.x, path[i].y - s.y) < minClear) return { blocked: true, hitStone: s, hitPoint: path[i] };
  }
  return { blocked: false, hitStone: null, hitPoint: null };
}

function solveShotTowardTarget(seams, targetX, targetY, spinDir, baseWeight, offsetY = 0) {
  let best = null, bestErr = Infinity;
  const baseAngle = Math.atan2(targetY - offsetY, targetX - SHEET_LAYOUT.deliveryX) - spinDir * 0.062;
  for (let a = -4; a <= 4; a += 1) {
    const angleRad = baseAngle + a * 0.016;
    for (let w = -2; w <= 2; w += 1) {
      const weight = Math.max(0.20, Math.min(0.98, baseWeight + w * 0.032));
      const path = simulateUnsweptTrajectory(seams, offsetY, angleRad, weight, spinDir, 960);
      const end = path[path.length - 1], err = Math.hypot(end.x - targetX, end.y - targetY);
      if (err < bestErr) { bestErr = err; best = { offsetY, angleRad, weight, spinDir, path, err }; }
    }
  }
  return best;
}

function buildTakeoutCandidate(seams, targetStone, spinDir) {
  const weight = 0.92, offsetY = Math.max(-0.6, Math.min(0.6, targetStone.y * 0.45));
  const angleRad = Math.atan2(targetStone.y - offsetY, targetStone.x - SHEET_LAYOUT.deliveryX) - spinDir * 0.018;
  return { offsetY, angleRad, weight, spinDir, path: simulateUnsweptTrajectory(seams, offsetY, angleRad, weight, spinDir, 420), kind: 'takeout', targetStone };
}
