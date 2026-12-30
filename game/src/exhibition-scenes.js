// Playable Exhibition Showcase (seed-deterministic real physics scenarios).
// Players can launch and play directly from any curated scenario, and the exact same real simulation
// produces the four showcase moments: cover, aim, takeout, and final.

import { SHEET_LAYOUT, TEAMS } from './sheet-geometry.js';
import {
  createMatchState,
  launchStone,
  MATCH_PHASES,
  stepMatchPhysics,
} from './rules/match-ends.js';
import { buildFracturePolyline } from './physics/takeout-cracks-gold-seams.js';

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

/**
 * Sets up the tense End 6/6 tied 3-3 position (Indigo holds hammer, final stone remaining)
 * with 4 Vermilion and 3 Indigo stones on the sheet plus 2 faded earlier-end Kintsugi seams.
 */
function buildDeciderEndBase(seed = 7) {
  const state = createMatchState({
    totalEnds: 6,
    stonesPerTeam: 5,
    initialHammer: TEAMS.INDIGO,
    mode: 'ai',
    seed,
  });
  state.currentEnd = 6;
  state.scores[TEAMS.VERMILION] = 3;
  state.scores[TEAMS.INDIGO] = 3;
  state.hammer = TEAMS.INDIGO;
  // 9 stones already delivered (5 Vermilion, 4 Indigo); 10th stone is Indigo's final hammer shot
  state.deliveryIndex = 9;

  // Two earlier-end Kintsugi seams (End 2 and End 4) faded to champagne gold
  state.seams.push(
    makeHistoricalSeam('seam-e2', 2, 3.15, -1.08, 0.96, 0.20, 1.75, seed * 13 + 3),
    makeHistoricalSeam('seam-e4', 4, 5.15, 0.96, 0.94, -0.24, 1.65, seed * 19 + 7),
  );

  // 4 Vermilion stones: center guard blocking the unswept curl arc + shot rock biting 4-ft
  state.stones.push(
    makeStaticStone(state, TEAMS.VERMILION, 4.35, 0.10, 0.45),  // tactical guard along the unswept curl arc
    makeStaticStone(state, TEAMS.VERMILION, 6.26, 0.38, -0.9),  // current shot rock biting 4-ft
    makeStaticStone(state, TEAMS.VERMILION, 6.86, -0.78, 2.1),  // back-8ft protection
    makeStaticStone(state, TEAMS.VERMILION, 5.76, 1.24, 1.2),   // outer 12-ft wing
  );

  // 3 Indigo stones on the sheet
  state.stones.push(
    makeStaticStone(state, TEAMS.INDIGO, 7.06, 0.56, -1.6),     // backing stone behind button
    makeStaticStone(state, TEAMS.INDIGO, 6.02, -0.96, 0.85),    // high 8-ft corner
    makeStaticStone(state, TEAMS.INDIGO, 3.25, 1.18, -0.35),    // corner guard
  );

  // Calibrated In-Turn draw: stronger late curl makes the unswept dashed arc dive toward the guard & short 12-ft;
  // sweeping cuts curl (-35%) and friction (-17%) so the stone bends dramatically around the guard onto the button!
  state.aim = {
    offsetY: -0.44,
    angleRad: -0.056,
    weight: 0.415,
    spinDir: 1,
  };
  return state;
}

/**
 * 1. COVER SCENE: End 6/6 tied 3-3, Indigo hammer final stone mid-slide, actively swept so the
 * luminous silver-white brush trail visibly bends around the Vermilion guard away from the dashed unswept arc.
 */
export function buildCoverExhibition(seed = 7) {
  const state = buildDeciderEndBase(seed);
  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);

  const dt = SHEET_LAYOUT.fixedStep;
  const totalSteps = Math.round(3.05 / dt);
  for (let i = 0; i < totalSteps; i += 1) {
    const active = state.stones.find((s) => s.id === state.activeStoneId);
    const shouldSweep = Boolean(active && active.x >= SHEET_LAYOUT.hogX + 0.15);
    stepMatchPhysics(state, dt, shouldSweep);
  }
  return state;
}

/**
 * 2. AIM + SEAM SCENE: Pre-delivery aiming view showing DRAW / IN-TURN / WEIGHT GAUGE with the
 * shared-integrator prediction arc curving around a Vermilion guard and riding a gold seam into 4-ft.
 */
export function buildAimSeamExhibition(seed = 7) {
  const state = createMatchState({
    totalEnds: 6,
    stonesPerTeam: 5,
    initialHammer: TEAMS.INDIGO,
    mode: 'ai',
    seed,
  });
  state.currentEnd = 4;
  state.scores[TEAMS.VERMILION] = 2;
  state.scores[TEAMS.INDIGO] = 1;
  state.hammer = TEAMS.INDIGO;
  state.deliveryIndex = 5;

  // Gold fast-lane seam positioned cleanly along the upper approach corridor into 4-ft
  state.seams.push(
    makeHistoricalSeam('seam-e1', 1, 5.05, 0.96, 0.92, -0.32, 1.55, seed * 11 + 5),
    makeHistoricalSeam('seam-e3', 3, 3.62, -0.58, 0.97, 0.18, 2.05, seed * 23 + 11),
  );

  // Vermilion guard right on the center approach + house stones (leaving clean 4-ft pocket at button)
  state.stones.push(
    makeStaticStone(state, TEAMS.VERMILION, 4.30, 0.14, 0.62),
    makeStaticStone(state, TEAMS.VERMILION, 6.46, 0.56, -1.2),
    makeStaticStone(state, TEAMS.VERMILION, 6.92, -0.68, 2.4),
    makeStaticStone(state, TEAMS.INDIGO, 6.84, 0.96, 1.15),
    makeStaticStone(state, TEAMS.INDIGO, 5.82, -1.06, -0.45),
  );

  // Draw weight calibrated to ride the gold seam (-15% friction, -30% curl) cleanly into open 4-ft button pocket
  state.aim = {
    offsetY: -0.52,
    angleRad: -0.125,
    weight: 0.458,
    spinDir: 1,
  };
  return state;
}

/**
 * 3. HEAVY TAKEOUT + NEW SEAM SCENE: Real physics simulation of a heavy Indigo takeout smashing a
 * Vermilion stone at a slight angle, captured right after impact as both stones scatter, sparks fly, and "+ NEW SEAM" opens.
 */
export function buildTakeoutCrackExhibition(seed = 7) {
  const state = createMatchState({
    totalEnds: 6,
    stonesPerTeam: 5,
    initialHammer: TEAMS.VERMILION,
    mode: 'ai',
    seed,
  });
  state.currentEnd = 5;
  state.scores[TEAMS.VERMILION] = 3;
  state.scores[TEAMS.INDIGO] = 2;
  state.hammer = TEAMS.VERMILION;
  state.deliveryIndex = 6;

  // One earlier-end seam on the lower wing
  state.seams.push(
    makeHistoricalSeam('seam-e2', 2, 4.20, 0.96, 0.95, -0.25, 1.72, seed * 17 + 9),
  );

  // Target Vermilion stone near top of 12-ft + surrounding end structure
  state.stones.push(
    makeStaticStone(state, TEAMS.VERMILION, 5.35, -0.34, 0.3),  // impact target
    makeStaticStone(state, TEAMS.VERMILION, 6.76, 0.42, -1.4),  // deeper Vermilion counter
    makeStaticStone(state, TEAMS.VERMILION, 3.60, 0.85, 1.9),   // guard
    makeStaticStone(state, TEAMS.INDIGO, 6.62, -0.84, 0.8),     // Indigo stone in 8-ft
    makeStaticStone(state, TEAMS.INDIGO, 6.18, 0.96, -0.6),     // Indigo wing
  );

  // Half-stone heavy takeout so both stones visibly split apart and expose the newly forged molten gold seam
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
    // Freeze 0.25s after impact so both deflected stones, motion wakes, gold sparks, and the open golden crack shine clearly
    if (crackedAtStep >= 0 && step - crackedAtStep >= 30) {
      break;
    }
  }
  return state;
}

/**
 * 4. FINAL SCORE SCENE: Continuation of the exact same Cover final stone played all the way to rest
 * with real physics, scoring 1 point for Indigo to win 4-3 with #1/#2 caliper rings & match gold history.
 */
export function buildFinalScoreExhibition(seed = 7) {
  const state = buildDeciderEndBase(seed);
  // Subtle early-end seam from End 1 on the far left showing full 6-end Kintsugi history without clutter
  state.seams.unshift(
    makeHistoricalSeam('seam-e1', 1, 2.30, 0.55, 0.96, 0.16, 1.35, seed * 7 + 1),
  );

  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);

  const dt = SHEET_LAYOUT.fixedStep;
  for (let step = 0; step < 1600; step += 1) {
    const active = state.stones.find((s) => s.id === state.activeStoneId);
    const shouldSweep = Boolean(active && active.x >= SHEET_LAYOUT.hogX + 0.15);
    stepMatchPhysics(state, dt, shouldSweep);
    if (state.phase === MATCH_PHASES.MATCH_OVER || state.phase === MATCH_PHASES.END_SUMMARY) {
      break;
    }
  }
  return state;
}

export function loadExhibitionByName(name, seed = 7) {
  if (name === 'cover') return buildCoverExhibition(seed);
  if (name === 'aim') return buildAimSeamExhibition(seed);
  if (name === 'takeout') return buildTakeoutCrackExhibition(seed);
  if (name === 'final') return buildFinalScoreExhibition(seed);
  return buildCoverExhibition(seed);
}
