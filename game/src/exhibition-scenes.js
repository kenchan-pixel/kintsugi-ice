// Playable Exhibition Showcase (seed-deterministic real physics scenarios across an authentic 8-end, 16-stone match).
// Every scene runs the live physics engine so players can take over directly from any curated tactical moment.

import { SHEET_LAYOUT, TEAMS } from './sheet-geometry.js';
import {
  createMatchState,
  launchStone,
  MATCH_PHASES,
  stepMatchPhysics,
} from './rules/match-ends.js';
import { buildFracturePolyline } from './physics/takeout-cracks-gold-seams.js';

export function loadExhibitionByName(name, seed = 7) {
  if (name === 'cover') return buildCoverExhibition(seed);
  if (name === 'aim') return buildAimSeamExhibition(seed);
  if (name === 'takeout') return buildTakeoutCrackExhibition(seed);
  if (name === 'final') return buildFinalScoreExhibition(seed);
  return buildCoverExhibition(seed);
}

/**
 * 1. COVER SCENE: End 8/8 tied 4-4 (authentic 8-end linescore), Indigo holds hammer on the 16th stone.
 * Actively swept around a Vermilion guard pair so the luminous silver-white brush ribbon bends dramatically
 * away from the dark dashed unswept arc while two top-down sweepers carve toward the button.
 */
export function buildCoverExhibition(seed = 7) {
  const state = buildDeciderEndBase(seed);
  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);

  const dt = SHEET_LAYOUT.fixedStep;
  const totalSteps = Math.round(3.05 / dt);
  for (let i = 0; i < totalSteps; i += 1) {
    const active = state.stones.find((s) => s.id === state.activeStoneId);
    const shouldSweep = Boolean(active && active.x >= SHEET_LAYOUT.hogX + 0.14);
    stepMatchPhysics(state, dt, shouldSweep);
  }
  return state;
}

/**
 * 2. AIM + SEAM SCENE: End 5/8 aiming view showing 1-10 curling weight, top-down thrower in the hack,
 * and shared-integrator prediction arc curving around a guard onto a golden Kintsugi fast lane into 4-ft.
 */
export function buildAimSeamExhibition(seed = 7) {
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
  state.deliveryIndex = 9; // 5 Vermilion, 4 Indigo thrown -> 3/4 rocks left in reserve rack!

  state.seams.push(
    makeHistoricalSeam('seam-e2', 2, 5.05, 0.98, 0.92, -0.32, 1.55, seed * 11 + 5),
    makeHistoricalSeam('seam-e4', 4, 3.62, -0.58, 0.97, 0.18, 2.05, seed * 23 + 11),
  );

  // Rich mid-end stone placement with clear approach pocket onto the button
  state.stones.push(
    makeStaticStone(state, TEAMS.VERMILION, 4.30, 0.14, 0.62),
    makeStaticStone(state, TEAMS.VERMILION, 6.46, 0.56, -1.2),
    makeStaticStone(state, TEAMS.VERMILION, 6.92, -0.68, 2.4),
    makeStaticStone(state, TEAMS.VERMILION, 5.52, 1.38, -0.3),
    makeStaticStone(state, TEAMS.INDIGO, 6.84, 0.96, 1.15),
    makeStaticStone(state, TEAMS.INDIGO, 5.82, -1.06, -0.45),
    makeStaticStone(state, TEAMS.INDIGO, 3.25, 1.10, 0.4),
  );

  state.aim = {
    offsetY: -0.56,
    angleRad: -0.132,
    weight: 0.464,
    spinDir: 1,
  };
  return state;
}

/**
 * 3. HEAVY TAKEOUT + NEW SEAM SCENE: End 6/8 tied 3-3, heavy peel takeout smashing an opponent stone,
 * scattering both rocks with motion wakes, golden shockwave ring, crystalline shards, and "+ NEW SEAM".
 */
export function buildTakeoutCrackExhibition(seed = 7) {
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
    makeHistoricalSeam('seam-e3', 3, 4.20, 0.98, 0.95, -0.25, 1.72, seed * 17 + 9),
  );

  state.stones.push(
    makeStaticStone(state, TEAMS.VERMILION, 5.35, -0.34, 0.3),  // primary takeout target
    makeStaticStone(state, TEAMS.VERMILION, 6.76, 0.42, -1.4),  // deep Vermilion counter
    makeStaticStone(state, TEAMS.VERMILION, 3.55, 0.88, 1.9),   // low guard
    makeStaticStone(state, TEAMS.VERMILION, 7.22, -1.10, 0.7),  // back wing
    makeStaticStone(state, TEAMS.INDIGO, 6.62, -0.84, 0.8),     // Indigo 8-ft
    makeStaticStone(state, TEAMS.INDIGO, 6.18, 0.96, -0.6),     // Indigo wing
    makeStaticStone(state, TEAMS.INDIGO, 4.15, -1.18, -1.2),    // upper guard
  );

  state.aim = {
    offsetY: -0.20,
    angleRad: -0.025,
    weight: 0.94,
    spinDir: 1,
  };
  launchStone(state, state.aim.offsetY, state.aim.angleRad, state.aim.weight, state.aim.spinDir);

  const dt = SHEET_LAYOUT.fixedStep;
  let crackedAtStep = -1;
  for (let step = 0; step < 500; step += 1) {
    stepMatchPhysics(state, dt, false, {
      onSeamCracked() {
        if (crackedAtStep < 0) crackedAtStep = step;
      },
    });
    if (crackedAtStep >= 0 && step - crackedAtStep >= 30) {
      break;
    }
  }
  return state;
}

/**
 * 4. FINAL SCORE SCENE: Continuation of the exact same End 8/8 Cover final stone played all the way to rest,
 * scoring 1 point for Indigo to win 5-4 with #1/#2 brass caliper rings & full 8-end Kintsugi gold history.
 */
export function buildFinalScoreExhibition(seed = 7) {
  const state = buildDeciderEndBase(seed);
  state.seams.unshift(
    makeHistoricalSeam('seam-e1', 1, 2.30, 0.56, 0.96, 0.16, 1.38, seed * 7 + 1),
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

function buildDeciderEndBase(seed = 7) {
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
    { end: 5, scoringTeam: null, points: 0 }, // authentic blank end preserving hammer!
    { end: 6, scoringTeam: TEAMS.INDIGO, points: 2 },
    { end: 7, scoringTeam: TEAMS.VERMILION, points: 1 },
  ];
  state.scores[TEAMS.VERMILION] = 4;
  state.scores[TEAMS.INDIGO] = 4;
  state.hammer = TEAMS.INDIGO;
  // 15 stones delivered (8 Vermilion, 7 Indigo); 16th stone is Indigo's championship hammer draw
  state.deliveryIndex = 15;

  state.seams.push(
    makeHistoricalSeam('seam-e3', 3, 3.10, -1.16, 0.96, 0.22, 1.80, seed * 13 + 3),
    makeHistoricalSeam('seam-e6', 6, 5.15, 0.96, 0.94, -0.24, 1.68, seed * 19 + 7),
  );

  // Rich End 8 championship cluster: 5 Vermilion + 4 Indigo stones already in play
  state.stones.push(
    makeStaticStone(state, TEAMS.VERMILION, 4.35, 0.14, 0.45),  // critical center guard guarding the unswept line
    makeStaticStone(state, TEAMS.VERMILION, 6.26, 0.38, -0.9),  // current shot rock biting 4-ft
    makeStaticStone(state, TEAMS.VERMILION, 6.88, -0.78, 2.1),  // back-8ft cover
    makeStaticStone(state, TEAMS.VERMILION, 5.76, 1.24, 1.2),   // lower 12-ft wing
    makeStaticStone(state, TEAMS.VERMILION, 7.52, -0.18, -2.3), // back-12ft blocker
  );

  state.stones.push(
    makeStaticStone(state, TEAMS.INDIGO, 7.06, 0.56, -1.6),     // backing stone behind button
    makeStaticStone(state, TEAMS.INDIGO, 6.02, -0.98, 0.85),    // high 8-ft corner
    makeStaticStone(state, TEAMS.INDIGO, 3.25, 1.18, -0.35),    // corner guard
    makeStaticStone(state, TEAMS.INDIGO, 5.42, -1.42, 1.7),     // high 12-ft wing
  );

  // Calibrated In-Turn draw with dramatic visible sweep divergence:
  // unswept curls steeply into the guard zone & dies short; active sweeping bends cleanly around onto the button!
  state.aim = {
    offsetY: -0.50,
    angleRad: -0.068,
    weight: 0.41,
    spinDir: 1,
  };
  return state;
}

function makeStaticStone(state, team, x, y, angle) {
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

function makeHistoricalSeam(id, bornEnd, originX, originY, dirX, dirY, len, seed) {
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
