// Full curling match state machine: multi-end progression (4/6/8 ends), stone delivery stepping,
// hog-line & out-of-bounds enforcement, FGZ protection, Kintsugi seam fractures, and extra-end tiebreaks.

import { isStoneOutOfBounds, SHEET_LAYOUT, TEAMS } from '../sheet-geometry.js';
import { applySlideFriction } from '../physics/stone-slide-friction.js';
import { applyCurlFromRotation, CURL_PHYSICS_PARAMS } from '../physics/curl-from-rotation.js';
import { getSweepPhysicsMultipliers, recordBrushTrailPoint, SWEEP_MODIFIERS } from '../physics/sweep-cuts-friction-and-curl.js';
import { applySeamLaneGuidance, sampleSeamFastLane } from '../physics/seam-fast-lanes.js';
import { resolveStoneCollisions } from '../physics/stone-collisions.js';
import { ageSeamsForNextEnd, maybeCrackGoldSeam } from '../physics/takeout-cracks-gold-seams.js';
import { evaluateHouseStanding } from './end-scoring-closest-stones.js';
import { deliveryOrderForEnd, determineNextHammer } from './hammer-to-scoreless-team.js';
import { captureFreeGuardSnapshot, enforceFreeGuardZone } from './free-guard-zone.js';

export const MATCH_PHASES = Object.freeze({
  AIM: 'aim',
  SLIDING: 'sliding',
  END_SUMMARY: 'end_summary',
  MATCH_OVER: 'match_over',
});

export const STONES_PER_TEAM = 5;

export function createMatchState(options = {}) {
  const totalEnds = options.totalEnds ?? 6;
  const stonesPerTeam = options.stonesPerTeam ?? STONES_PER_TEAM;
  const initialHammer = options.initialHammer ?? TEAMS.INDIGO;
  const mode = options.mode ?? 'ai'; // 'ai' | '2p'

  const state = {
    mode,
    humanTeam: options.humanTeam ?? TEAMS.INDIGO,
    totalEnds,
    stonesPerTeam,
    currentEnd: 1,
    isExtraEnd: false,
    hammer: initialHammer,
    scores: {
      [TEAMS.VERMILION]: 0,
      [TEAMS.INDIGO]: 0,
    },
    endHistory: [],
    deliveryIndex: 0,
    phase: MATCH_PHASES.AIM,
    stones: [],
    seams: [],
    endNewSeams: 0,
    seamSeedCounter: options.seed ? options.seed * 97 : 101,
    activeStoneId: null,
    brushTrail: [],
    unsweptGhostPath: [],
    sparks: [],
    fgzSnapshot: null,
    fgzNoticeTimer: 0,
    hogNoticeTimer: 0,
    lastEndResult: null,
    sweepEnergy: 1.0,
    isSweeping: false,
    sweepTimeSec: 0,
    aim: {
      offsetY: 0,
      angleRad: -0.055,
      weight: 0.56, // 0..1 normalized weight slider
      spinDir: 1, // +1 In-Turn, -1 Out-Turn
    },
    lastShotCall: 'DRAW',
    lastWeightLabel: 'TEE WEIGHT',
    winner: null,
    nextStoneUid: 1,
    matchTimeSec: 0,
  };
  return state;
}

export function weightToInitialSpeed(weight) {
  const w = Math.max(0.05, Math.min(1.0, weight));
  // 0.20 -> ~1.60 m/s (front guard), 0.50 -> ~2.21 m/s (tee draw), 0.94 -> ~3.54 m/s (heavy takeout)
  return 1.32 + w * 1.12 + w * w * 1.32;
}

export function classifyShotCall(weight) {
  if (weight < 0.38) return { call: 'GUARD', label: 'GUARD' };
  if (weight < 0.68) return { call: 'DRAW', label: 'DRAW' };
  if (weight < 0.85) return { call: 'HIT & ROLL', label: 'CONTROL' };
  return { call: 'TAKEOUT · HEAVY', label: 'HEAVY' };
}

export function getThrowingTeam(state) {
  const { firstTeam, secondTeam } = deliveryOrderForEnd(state.hammer);
  return state.deliveryIndex % 2 === 0 ? firstTeam : secondTeam;
}

export function getRemainingStones(state) {
  const { firstTeam, secondTeam } = deliveryOrderForEnd(state.hammer);
  const firstThrown = Math.ceil(state.deliveryIndex / 2);
  const secondThrown = Math.floor(state.deliveryIndex / 2);
  return {
    [firstTeam]: Math.max(0, state.stonesPerTeam - firstThrown),
    [secondTeam]: Math.max(0, state.stonesPerTeam - secondThrown),
  };
}

export function createDeliveredStone(state, team, offsetY, angleRad, weight, spinDir) {
  const speed = weightToInitialSpeed(weight);
  const stone = {
    id: state.nextStoneUid++,
    team,
    x: SHEET_LAYOUT.deliveryX,
    y: Math.max(-1.25, Math.min(1.25, offsetY)),
    vx: Math.cos(angleRad) * speed,
    vy: Math.sin(angleRad) * speed,
    spinDir,
    omega: spinDir * CURL_PHYSICS_PARAMS.handleVisualSpinRate,
    angle: spinDir > 0 ? -0.55 : 0.55,
    active: true,
    onSeam: false,
    goldCharge: 0,
    trail: [{ x: SHEET_LAYOUT.deliveryX, y: Math.max(-1.25, Math.min(1.25, offsetY)) }],
  };
  return stone;
}

export function simulateUnsweptTrajectory(seams, offsetY, angleRad, weight, spinDir, maxSteps = 1050) {
  const speed = weightToInitialSpeed(weight);
  const ghost = {
    x: SHEET_LAYOUT.deliveryX,
    y: Math.max(-1.25, Math.min(1.25, offsetY)),
    vx: Math.cos(angleRad) * speed,
    vy: Math.sin(angleRad) * speed,
    spinDir,
    omega: spinDir * CURL_PHYSICS_PARAMS.handleVisualSpinRate,
    angle: 0,
  };
  const dt = SHEET_LAYOUT.fixedStep;
  const path = [{ x: ghost.x, y: ghost.y, onSeam: false }];
  for (let step = 0; step < maxSteps; step += 1) {
    const seamSample = sampleSeamFastLane(ghost.x, ghost.y, seams);
    applySeamLaneGuidance(ghost, seamSample, dt);
    applyCurlFromRotation(ghost, dt, seamSample.curlMult);
    const moving = applySlideFriction(ghost, dt, seamSample.frictionMult);
    ghost.x += ghost.vx * dt;
    ghost.y += ghost.vy * dt;
    if (step % 6 === 0 || !moving) {
      path.push({ x: ghost.x, y: ghost.y, onSeam: seamSample.onSeam });
    }
    if (!moving || isStoneOutOfBounds(ghost)) break;
  }
  return path;
}

export function launchStone(state, offsetY, angleRad, weight, spinDir) {
  if (state.phase !== MATCH_PHASES.AIM) return null;
  const team = getThrowingTeam(state);
  const shotMeta = classifyShotCall(weight);
  state.lastShotCall = shotMeta.call;
  state.lastWeightLabel = shotMeta.label;
  state.fgzSnapshot = captureFreeGuardSnapshot(state.stones, team, state.deliveryIndex);
  state.unsweptGhostPath = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir);
  state.brushTrail = [];
  state.sweepEnergy = 1.0;
  state.isSweeping = false;

  const stone = createDeliveredStone(state, team, offsetY, angleRad, weight, spinDir);
  state.stones.push(stone);
  state.activeStoneId = stone.id;
  state.deliveryIndex += 1;
  state.phase = MATCH_PHASES.SLIDING;
  return stone;
}

function spawnImpactSparks(state, x, y, intensity, isGold) {
  const count = isGold ? 28 : 12;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + (state.seamSeedCounter % 7) * 0.21;
    const spd = (0.6 + ((i * 37) % 10) * 0.19) * Math.min(2.2, intensity * 0.55);
    state.sparks.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      life: isGold ? 0.58 + (i % 4) * 0.08 : 0.34,
      maxLife: isGold ? 0.78 : 0.34,
      gold: isGold && i % 3 !== 0,
      size: isGold ? 2.4 + (i % 3) * 1.1 : 1.8,
    });
  }
}

export function stepMatchPhysics(state, dt, sweepingInput, callbacks = {}) {
  state.matchTimeSec += dt;
  if (state.fgzNoticeTimer > 0) state.fgzNoticeTimer = Math.max(0, state.fgzNoticeTimer - dt);
  if (state.hogNoticeTimer > 0) state.hogNoticeTimer = Math.max(0, state.hogNoticeTimer - dt);

  // Update visual sparks and seam labels
  for (let i = state.sparks.length - 1; i >= 0; i -= 1) {
    const p = state.sparks[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
    if (p.life <= 0) state.sparks.splice(i, 1);
  }
  for (let i = 0; i < state.seams.length; i += 1) {
    state.seams[i].ageSec += dt;
    if (state.seams[i].labelTimer > 0) {
      state.seams[i].labelTimer = Math.max(0, state.seams[i].labelTimer - dt);
    }
  }

  if (state.phase !== MATCH_PHASES.SLIDING) return;

  const activeStone = state.stones.find((s) => s.id === state.activeStoneId) ?? null;
  const activeSpeed = activeStone && activeStone.active ? Math.hypot(activeStone.vx, activeStone.vy) : 0;
  const canSweep = Boolean(sweepingInput && activeStone && activeStone.active && activeSpeed > SWEEP_MODIFIERS.minSweepSpeed && activeStone.x >= SHEET_LAYOUT.hogX);

  state.isSweeping = canSweep && state.sweepEnergy > 0.02;
  if (state.isSweeping) {
    state.sweepEnergy = Math.max(0, state.sweepEnergy - SWEEP_MODIFIERS.staminaDrainPerSec * dt);
    state.sweepTimeSec += dt;
  } else {
    state.sweepEnergy = Math.min(1, state.sweepEnergy + SWEEP_MODIFIERS.staminaRecoverPerSec * dt);
  }

  const sweepMods = getSweepPhysicsMultipliers(state.isSweeping, state.sweepEnergy);

  let anyMoving = false;
  for (let i = 0; i < state.stones.length; i += 1) {
    const stone = state.stones[i];
    if (!stone.active) continue;

    const seamSample = sampleSeamFastLane(stone.x, stone.y, state.seams);
    stone.onSeam = seamSample.onSeam;
    applySeamLaneGuidance(stone, seamSample, dt);

    // Kintsugi Resonance: gliding over a gold seam builds golden momentum charge & trails subtle gold flecks
    if (seamSample.onSeam && Math.hypot(stone.vx, stone.vy) > 0.25) {
      stone.goldCharge = Math.min(1, (stone.goldCharge ?? 0) + dt * 1.15);
      if (Math.floor(state.matchTimeSec * 120) % 5 === 0) {
        state.sparks.push({
          x: stone.x - (stone.vx * 0.04),
          y: stone.y - (stone.vy * 0.04),
          vx: -stone.vx * 0.14 + (((state.sparks.length % 5) - 2) * 0.12),
          vy: -stone.vy * 0.14 + (((state.sparks.length % 3) - 1) * 0.14),
          life: 0.34,
          maxLife: 0.34,
          gold: true,
          size: 2.0,
        });
      }
    } else if ((stone.goldCharge ?? 0) > 0) {
      stone.goldCharge = Math.max(0, stone.goldCharge - dt * 0.22);
    }

    const isAct = stone.id === state.activeStoneId;
    const fMult = seamSample.frictionMult * (isAct ? sweepMods.frictionMult : 1.0);
    const cMult = seamSample.curlMult * (isAct ? sweepMods.curlMult : 1.0);

    applyCurlFromRotation(stone, dt, cMult);
    const moving = applySlideFriction(stone, dt, fMult);
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;

    if (moving) {
      anyMoving = true;
      const last = stone.trail[stone.trail.length - 1];
      if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 0.05) {
        stone.trail.push({ x: stone.x, y: stone.y });
        if (stone.trail.length > 90) stone.trail.shift();
      }
      if (isAct && state.isSweeping) {
        recordBrushTrailPoint(state.brushTrail, stone, sweepMods.intensity, state.matchTimeSec);
      }
    }

    if (isStoneOutOfBounds(stone)) {
      stone.active = false;
      stone.vx = 0;
      stone.vy = 0;
    }
  }

  const impacts = resolveStoneCollisions(state.stones);
  for (let i = 0; i < impacts.length; i += 1) {
    const imp = impacts[i];
    // Kintsugi Resonance release: a gold-charged stone transfers +18% extra knockout impulse on impact!
    const boostCharge = Math.max(imp.stoneA.goldCharge ?? 0, imp.stoneB.goldCharge ?? 0);
    if (boostCharge > 0.25) {
      const bonus = 0.18 * boostCharge * imp.impactSpeed;
      imp.stoneB.vx += imp.nx * bonus;
      imp.stoneB.vy += imp.ny * bonus;
      imp.impactSpeed *= 1 + 0.18 * boostCharge;
      imp.stoneA.goldCharge = 0;
      imp.stoneB.goldCharge = 0;
    }
    state.seamSeedCounter += 17;
    const newSeam = maybeCrackGoldSeam(state.seams, imp, state.currentEnd, state.endNewSeams, state.seamSeedCounter);
    if (newSeam) {
      state.endNewSeams += 1;
      spawnImpactSparks(state, imp.x, imp.y, imp.impactSpeed, true);
      if (callbacks.onSeamCracked) callbacks.onSeamCracked(newSeam, imp);
    } else {
      spawnImpactSparks(state, imp.x, imp.y, imp.impactSpeed, false);
    }
    if (callbacks.onCollision) callbacks.onCollision(imp, Boolean(newSeam));
  }

  if (!anyMoving) {
    finishStoneDelivery(state, callbacks);
  }
}

function finishStoneDelivery(state, callbacks) {
  const delivered = state.stones.find((s) => s.id === state.activeStoneId) ?? null;

  // Enforce far hog line: stones that stop short of the far hog line are removed from play
  if (delivered && delivered.active && delivered.x - SHEET_LAYOUT.stoneRadius < SHEET_LAYOUT.hogX) {
    delivered.active = false;
    state.hogNoticeTimer = 2.4;
  }

  // Enforce 5-rock Free Guard Zone rule
  const fgzViolated = enforceFreeGuardZone(state.stones, state.fgzSnapshot, delivered);
  if (fgzViolated) {
    state.fgzNoticeTimer = 3.0;
  }

  state.fgzSnapshot = null;
  state.activeStoneId = null;
  state.isSweeping = false;

  const totalEndDeliveries = state.stonesPerTeam * 2;
  if (state.deliveryIndex >= totalEndDeliveries) {
    scoreCurrentEnd(state, callbacks);
  } else {
    state.phase = MATCH_PHASES.AIM;
    if (callbacks.onNextTurn) callbacks.onNextTurn(state);
  }
}

export function scoreCurrentEnd(state, callbacks = {}) {
  const standing = evaluateHouseStanding(state.stones);
  if (standing.scoringTeam && standing.points > 0) {
    state.scores[standing.scoringTeam] += standing.points;
  }
  state.lastEndResult = {
    end: state.currentEnd,
    scoringTeam: standing.scoringTeam,
    points: standing.points,
    countingStones: standing.countingStones,
  };
  state.endHistory.push({
    end: state.currentEnd,
    scoringTeam: standing.scoringTeam,
    points: standing.points,
  });

  const nextHammer = determineNextHammer(state.hammer, standing.scoringTeam, standing.points);
  state.hammer = nextHammer;

  const verm = state.scores[TEAMS.VERMILION];
  const ind = state.scores[TEAMS.INDIGO];

  if (state.currentEnd >= state.totalEnds && verm !== ind) {
    state.winner = verm > ind ? TEAMS.VERMILION : TEAMS.INDIGO;
    state.phase = MATCH_PHASES.MATCH_OVER;
    if (callbacks.onMatchOver) callbacks.onMatchOver(state);
  } else {
    state.phase = MATCH_PHASES.END_SUMMARY;
    if (callbacks.onEndScored) callbacks.onEndScored(state, state.lastEndResult);
  }
}

export function advanceToNextEnd(state) {
  if (state.phase === MATCH_PHASES.MATCH_OVER) return;
  state.currentEnd += 1;
  if (state.currentEnd > state.totalEnds) {
    state.isExtraEnd = true;
  }
  state.deliveryIndex = 0;
  state.stones = [];
  state.brushTrail = [];
  state.unsweptGhostPath = [];
  state.sparks = [];
  state.endNewSeams = 0;
  state.lastEndResult = null;
  ageSeamsForNextEnd(state.seams, state.currentEnd);
  state.phase = MATCH_PHASES.AIM;
}
