// Playable Club Tactical Scenarios: authentic 8-end curling positions simulated via live physics
// so players can practice last-stone draws, gold-seam approaches, heavy peel take-outs, and final measurements.

import { SHEET_LAYOUT, TEAMS } from '../sheet-geometry.js';
import {
  createMatchState,
  launchStone,
  MATCH_PHASES,
  stepMatchPhysics,
} from './match-ends.js';
import { buildFracturePolyline } from '../physics/takeout-cracks-gold-seams.js';

export const CLUB_SCENARIOS = Object.freeze(['decider-end', 'seam-draw', 'peel-takeout', 'final-measure']);

export function loadClubScenario(scenarioId, seed = 7) {
  if (scenarioId === 'decider-end') return createDeciderEndChallenge(seed);
  if (scenarioId === 'seam-draw') return createSeamDrawChallenge(seed);
  if (scenarioId === 'peel-takeout') return createPeelTakeoutChallenge(seed);
  if (scenarioId === 'final-measure') return createFinalMeasureChallenge(seed);
  return createDeciderEndChallenge(seed);
}

function createDeciderEndChallenge(seed = 7) {
  const state = createEndEightTieSheet(seed);
  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);

  const dt = SHEET_LAYOUT.fixedStep;
  const totalSteps = Math.round(2.95 / dt);
  for (let i = 0; i < totalSteps; i += 1) {
    const active = state.stones.find((s) => s.id === state.activeStoneId);
    const shouldSweep = Boolean(active && active.x >= SHEET_LAYOUT.hogX + 0.14);
    stepMatchPhysics(state, dt, shouldSweep);
  }
  return state;
}

function createSeamDrawChallenge(seed = 7) {
  const state = createMatchState({
    totalEnds: 8,
    stonesPerTeam: 8,
    initialHammer: TEAMS.INDIGO,
    mode: 'ai',
    seed,
  });
  state.currentEnd = 5;
  state.endHistory = [
    { end: 1, scoringTeam: TEAMS.INDIGO, points: 1 },
    { end: 2, scoringTeam: TEAMS.VERMILION, points: 2 },
    { end: 3, scoringTeam: TEAMS.INDIGO, points: 1 },
    { end: 4, scoringTeam: TEAMS.VERMILION, points: 1 },
  ];
  state.scores[TEAMS.VERMILION] = 3;
  state.scores[TEAMS.INDIGO] = 2;
  state.hammer = TEAMS.INDIGO;
  state.deliveryIndex = 9;

  state.seams.push(
    createPriorEndSeam('seam-e2', 2, 5.05, 0.98, 0.92, -0.32, 1.55, seed * 11 + 5),
    createPriorEndSeam('seam-e4', 4, 3.62, -0.58, 0.97, 0.18, 2.05, seed * 23 + 11),
  );

  state.stones.push(
    placeRestingStone(state, TEAMS.VERMILION, 4.30, 0.14, 0.62),
    placeRestingStone(state, TEAMS.VERMILION, 6.46, 0.56, -1.2),
    placeRestingStone(state, TEAMS.VERMILION, 6.92, -0.68, 2.4),
    placeRestingStone(state, TEAMS.VERMILION, 5.52, 1.38, -0.3),
    placeRestingStone(state, TEAMS.INDIGO, 6.84, 0.96, 1.15),
    placeRestingStone(state, TEAMS.INDIGO, 5.82, -1.06, -0.45),
    placeRestingStone(state, TEAMS.INDIGO, 3.25, 1.10, 0.4),
  );

  state.aim = {
    offsetY: -0.56,
    angleRad: -0.132,
    weight: 0.464,
    spinDir: 1,
  };
  return state;
}

function createPeelTakeoutChallenge(seed = 7) {
  const state = createMatchState({
    totalEnds: 8,
    stonesPerTeam: 8,
    initialHammer: TEAMS.VERMILION,
    mode: 'ai',
    seed,
  });
  state.currentEnd = 6;
  state.endHistory = [
    { end: 1, scoringTeam: TEAMS.INDIGO, points: 1 },
    { end: 2, scoringTeam: TEAMS.VERMILION, points: 2 },
    { end: 3, scoringTeam: TEAMS.INDIGO, points: 1 },
    { end: 4, scoringTeam: TEAMS.VERMILION, points: 1 },
    { end: 5, scoringTeam: TEAMS.INDIGO, points: 1 },
  ];
  state.scores[TEAMS.VERMILION] = 3;
  state.scores[TEAMS.INDIGO] = 3;
  state.hammer = TEAMS.VERMILION;
  state.deliveryIndex = 10;

  state.seams.push(
    createPriorEndSeam('seam-e3', 3, 4.20, 0.98, 0.95, -0.25, 1.72, seed * 17 + 9),
  );

  state.stones.push(
    placeRestingStone(state, TEAMS.VERMILION, 5.30, -0.34, 0.3),  // primary peel target
    placeRestingStone(state, TEAMS.VERMILION, 6.76, 0.42, -1.4),  // deep Vermilion counter
    placeRestingStone(state, TEAMS.VERMILION, 3.55, 0.88, 1.9),   // low guard
    placeRestingStone(state, TEAMS.VERMILION, 7.22, -1.10, 0.7),  // back wing
    placeRestingStone(state, TEAMS.INDIGO, 6.62, -0.84, 0.8),     // Indigo 8-ft
    placeRestingStone(state, TEAMS.INDIGO, 6.18, 0.96, -0.6),     // Indigo wing
    placeRestingStone(state, TEAMS.INDIGO, 4.15, -1.18, -1.2),    // upper guard
  );

  state.aim = {
    offsetY: -0.18,
    angleRad: -0.028,
    weight: 0.95,
    spinDir: 1,
  };
  launchStone(state, state.aim.offsetY, state.aim.angleRad, state.aim.weight, state.aim.spinDir);

  const dt = SHEET_LAYOUT.fixedStep;
  let crackedAtStep = -1;
  for (let step = 0; step < 520; step += 1) {
    stepMatchPhysics(state, dt, false, {
      onSeamCracked() {
        if (crackedAtStep < 0) crackedAtStep = step;
      },
    });
    // Advance 0.42s post-impact so the knocked Vermilion rock visibly streaks out with a bold red wake exposing the golden seam
    if (crackedAtStep >= 0 && step - crackedAtStep >= 50) {
      break;
    }
  }
  return state;
}

function createFinalMeasureChallenge(seed = 7) {
  const state = createEndEightTieSheet(seed);
  state.seams.unshift(
    createPriorEndSeam('seam-e1', 1, 2.30, 0.56, 0.96, 0.16, 1.38, seed * 7 + 1),
  );

  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);

  const dt = SHEET_LAYOUT.fixedStep;
  for (let step = 0; step < 1600; step += 1) {
    const active = state.stones.find((s) => s.id === state.activeStoneId);
    const shouldSweep = Boolean(active && active.x >= SHEET_LAYOUT.hogX + 0.14);
    stepMatchPhysics(state, dt, shouldSweep);
    if (state.phase === MATCH_PHASES.MATCH_OVER || state.phase === MATCH_PHASES.END_SUMMARY) {
      break;
    }
  }
  return state;
}

function createEndEightTieSheet(seed = 7) {
  const state = createMatchState({
    totalEnds: 8,
    stonesPerTeam: 8,
    initialHammer: TEAMS.INDIGO,
    mode: 'ai',
    seed,
  });
  state.currentEnd = 8;
  state.endHistory = [
    { end: 1, scoringTeam: TEAMS.INDIGO, points: 1 },
    { end: 2, scoringTeam: TEAMS.VERMILION, points: 2 },
    { end: 3, scoringTeam: TEAMS.INDIGO, points: 1 },
    { end: 4, scoringTeam: TEAMS.VERMILION, points: 1 },
    { end: 5, scoringTeam: null, points: 0 },
    { end: 6, scoringTeam: TEAMS.INDIGO, points: 2 },
    { end: 7, scoringTeam: TEAMS.VERMILION, points: 1 },
  ];
  state.scores[TEAMS.VERMILION] = 4;
  state.scores[TEAMS.INDIGO] = 4;
  state.hammer = TEAMS.INDIGO;
  state.deliveryIndex = 15;

  state.seams.push(
    createPriorEndSeam('seam-e3', 3, 3.10, -1.16, 0.96, 0.22, 1.80, seed * 13 + 3),
    createPriorEndSeam('seam-e6', 6, 5.15, 0.96, 0.94, -0.24, 1.68, seed * 19 + 7),
  );

  state.stones.push(
    placeRestingStone(state, TEAMS.VERMILION, 4.35, 0.14, 0.45),
    placeRestingStone(state, TEAMS.VERMILION, 6.26, 0.38, -0.9),
    placeRestingStone(state, TEAMS.VERMILION, 6.88, -0.78, 2.1),
    placeRestingStone(state, TEAMS.VERMILION, 5.76, 1.24, 1.2),
    placeRestingStone(state, TEAMS.VERMILION, 7.52, -0.18, -2.3),
  );

  state.stones.push(
    placeRestingStone(state, TEAMS.INDIGO, 7.06, 0.56, -1.6),
    placeRestingStone(state, TEAMS.INDIGO, 6.02, -0.98, 0.85),
    placeRestingStone(state, TEAMS.INDIGO, 3.25, 1.18, -0.35),
    placeRestingStone(state, TEAMS.INDIGO, 5.42, -1.42, 1.7),
  );

  state.aim = {
    offsetY: -0.50,
    angleRad: -0.068,
    weight: 0.41,
    spinDir: 1,
  };
  return state;
}

function placeRestingStone(state, team, x, y, angle) {
  return {
    id: state.nextStoneUid++,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    spinDir: 0,
    omega: 0,
    angle,
    active: true,
    onSeam: false,
    goldCharge: 0,
    trail: [],
  };
}

function createPriorEndSeam(id, bornEnd, originX, originY, dirX, dirY, len, seed) {
  const points = buildFracturePolyline(originX, originY, dirX, dirY, len, seed);
  const root = points[1];
  const ang = Math.atan2(dirY, dirX) + 0.58;
  return {
    id,
    bornEnd,
    points,
    spur: [root, { x: root.x + Math.cos(ang) * 0.34, y: root.y + Math.sin(ang) * 0.34 }],
    impactX: originX,
    impactY: originY,
    impactSpeed: 2.35,
    ageSec: 40,
    isFresh: false,
    laneStrength: 0.88,
    labelTimer: 0,
  };
}
