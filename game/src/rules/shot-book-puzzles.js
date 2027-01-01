// 24 Playable Kintsugi Shot Book Challenges across all 6 Heritage Rinks + Championship Showcase Moments.

import { SHEET_LAYOUT, TEAMS } from '../sheet-geometry.js';
import { createMatchState, launchStone, MATCH_PHASES, stepMatchPhysics } from './match-ends.js';
import { buildFracturePolyline } from '../physics/takeout-cracks-gold-seams.js';
import { evaluateHouseStanding } from './end-scoring-closest-stones.js';
import { evaluateMatchMedals } from './bonspiel-cup.js';

export const SHOT_BOOK_PUZZLES = Object.freeze([
  [1, 'OPEN BUTTON DRAW', 'Basics', 'kyoto', 'button'], [2, 'CENTER GUARD SETUP', 'Basics', 'kyoto', 'guard'],
  [3, 'AROUND THE GUARD', 'Basics', 'hokkaido', 'button'], [4, 'FREEZE TO SHOT ROCK', 'Basics', 'nagano', 'button'],
  [5, 'CORNER GUARD STEAL', 'Basics', 'otaru', 'button'], [6, 'LINE SWEEP CARRY', 'Basics', 'kyoto', 'button'],
  [7, 'GOLD FAST-LANE THREAD', 'Kintsugi', 'sapporo', 'seam-button'], [8, 'DOUBLE SEAM S-CURVE', 'Kintsugi', 'kanazawa', 'seam-button'],
  [9, 'HEAVY PEEL & CRACK', 'Kintsugi', 'hokkaido', 'peel'], [10, 'SEAM-BOOSTED RAISE', 'Kintsugi', 'kanazawa', 'button'],
  [11, 'OUT-TURN SEAM SLIDE', 'Kintsugi', 'sapporo', 'seam-button'], [12, 'CURL SWEEP LATE BREAK', 'Kintsugi', 'hokkaido', 'button'],
  [13, 'HIT AND ROLL TO COVER', 'Master', 'nagano', 'peel'], [14, 'ANGLE DOUBLE TAKEOUT', 'Master', 'hokkaido', 'peel'],
  [15, 'BLANK-END CLEAN PEEL', 'Master', 'otaru', 'peel'], [16, 'LAST-ROCK HAMMER STEAL', 'Master', 'kyoto', 'button'],
  [17, 'MIDNIGHT FREEZE CLUTCH', 'Master', 'sapporo', 'seam-button'], [18, 'GRANDMASTER GOLD RUNBACK', 'Master', 'kanazawa', 'peel'],
  [19, 'FROST-EDGE WIDE DRAW', 'Tactics', 'hokkaido', 'button'], [20, 'GEAR-EFFECT ANGLE TAP', 'Tactics', 'nagano', 'peel'],
  [21, 'POWER PLAY WING THREAD', 'Tactics', 'kyoto', 'seam-button'], [22, 'BURN-IN LANE DOUBLE', 'Grandmaster', 'otaru', 'peel'],
  [23, 'LSD PIN SHOOTOUT', 'Grandmaster', 'sapporo', 'button'], [24, 'KYOTO BONSPIEL DECIDER', 'Grandmaster', 'kyoto', 'seam-button'],
].map(([id, title, tier, rinkId, goal]) => Object.freeze({ id, title, tier, rinkId, goal })));

export function loadShotBookPuzzle(puzzleId = 7, seed = 7) {
  const puzzle = SHOT_BOOK_PUZZLES.find((p) => p.id === Number(puzzleId)) ?? SHOT_BOOK_PUZZLES[6];
  if (puzzle.id === 7) return createSeamThreadPuzzle(puzzle, seed);
  if (puzzle.goal === 'peel') return createBonspielTakeoutSheet(puzzle.rinkId, seed, puzzle);
  const state = createMatchState({ totalEnds: 8, stonesPerTeam: 8, initialHammer: TEAMS.INDIGO, rinkId: puzzle.rinkId, activePuzzle: puzzle, seed });
  state.currentEnd = 5; state.scores[TEAMS.VERMILION] = 2; state.scores[TEAMS.INDIGO] = 2; state.deliveryIndex = 11;
  state.seams.push(createPriorEndSeam('seam-p1', 2, 3.85, -0.58, 0.97, 0.19, 2.2, seed * 19 + puzzle.id));
  for (const [t, x, y, a] of [[TEAMS.VERMILION, 4.35, 0.10, 0.5], [TEAMS.VERMILION, 6.32, 0.44, -1.1], [TEAMS.INDIGO, 6.82, -0.84, 1.3]]) state.stones.push(placeStone(state, t, x, y, a));
  state.aim = { offsetY: -0.50, angleRad: -0.09, weight: 0.42, spinDir: 1 };
  return state;
}

export function evaluateShotBookOutcome(state) {
  const puzzle = state.activePuzzle;
  if (!puzzle) return null;
  const standing = evaluateHouseStanding(state.stones), top = standing.countingStones[0];
  if (puzzle.goal === 'peel') return { passed: state.endNewSeams >= 1 || standing.scoringTeam !== TEAMS.VERMILION, label: 'PEEL COMPLETE' };
  const wonPin = Boolean(top && top.stone.team === TEAMS.INDIGO && top.distance <= 0.35);
  return { passed: wonPin, label: wonPin ? 'SHOT BOOK CLEARED ★★★' : 'TRY AGAIN' };
}

export function loadClubScenario(scenarioId, seed = 7) {
  if (scenarioId === 'seam-draw') return createSeamThreadPuzzle(SHOT_BOOK_PUZZLES[6], seed);
  if (scenarioId === 'peel-takeout') return createBonspielTakeoutSheet('hokkaido', seed, null);
  if (scenarioId === 'final-measure') return createFinalMeasureChallenge(seed);
  return createDeciderEndChallenge(seed);
}

function createDeciderEndChallenge(seed = 7) {
  const state = createEndEightTieSheet(seed), { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);
  const dt = SHEET_LAYOUT.fixedStep;
  for (let i = 0; i < Math.round(2.52 / dt); i += 1) {
    const act = state.stones.find((s) => s.id === state.activeStoneId);
    stepMatchPhysics(state, dt, Boolean(act && act.x >= SHEET_LAYOUT.hogX + 0.14));
  }
  return state;
}

const toHist = (rows) => rows.map(([end, scoringTeam, points]) => ({ end, scoringTeam, points }));

function createSeamThreadPuzzle(puzzle, seed = 7) {
  const state = createMatchState({ totalEnds: 8, stonesPerTeam: 8, initialHammer: TEAMS.INDIGO, rinkId: 'sapporo', activePuzzle: puzzle, mode: 'ai', seed });
  state.currentEnd = 5; state.scores[TEAMS.VERMILION] = 3; state.scores[TEAMS.INDIGO] = 2; state.hammer = TEAMS.INDIGO; state.deliveryIndex = 9;
  state.endHistory = toHist([[1, TEAMS.INDIGO, 1], [2, TEAMS.VERMILION, 2], [3, TEAMS.INDIGO, 1], [4, TEAMS.VERMILION, 1]]);
  state.seams.push(createPriorEndSeam('seam-e2', 2, 5.05, 0.98, 0.92, -0.32, 1.55, seed * 11 + 5), createPriorEndSeam('seam-e4', 4, 3.85, -0.58, 0.97, 0.19, 2.35, seed * 23 + 11));
  for (const [t, x, y, a] of [[TEAMS.VERMILION, 4.30, 0.14, 0.62], [TEAMS.VERMILION, 6.46, 0.56, -1.2], [TEAMS.VERMILION, 6.92, -0.68, 2.4], [TEAMS.VERMILION, 5.52, 1.38, -0.3], [TEAMS.INDIGO, 6.84, 0.96, 1.15], [TEAMS.INDIGO, 5.82, -1.06, -0.45], [TEAMS.INDIGO, 3.25, 1.10, 0.4]]) state.stones.push(placeStone(state, t, x, y, a));
  state.aim = { offsetY: -0.56, angleRad: -0.166, weight: 0.376, spinDir: 1 };
  return state;
}

function createBonspielTakeoutSheet(rinkId = 'hokkaido', seed = 7, puzzle = null) {
  const state = createMatchState({ totalEnds: 8, stonesPerTeam: 8, initialHammer: TEAMS.VERMILION, rinkId, bonspielStage: puzzle ? null : 'BONSPIEL SEMIFINAL', activePuzzle: puzzle, mode: 'ai', seed });
  state.currentEnd = 6; state.scores[TEAMS.VERMILION] = 3; state.scores[TEAMS.INDIGO] = 3; state.hammer = TEAMS.VERMILION; state.deliveryIndex = 10;
  state.endHistory = toHist([[1, TEAMS.INDIGO, 1], [2, TEAMS.VERMILION, 2], [3, TEAMS.INDIGO, 1], [4, TEAMS.VERMILION, 1], [5, TEAMS.INDIGO, 1]]);
  state.seams.push(createPriorEndSeam('seam-e3', 3, 4.20, 0.98, 0.95, -0.25, 1.72, seed * 17 + 9));
  for (const [t, x, y, a] of [[TEAMS.VERMILION, 5.45, -0.26, 0.3], [TEAMS.VERMILION, 6.82, 0.48, -1.4], [TEAMS.VERMILION, 3.55, 0.94, 1.9], [TEAMS.VERMILION, 7.26, -1.16, 0.7], [TEAMS.INDIGO, 6.66, -0.92, 0.8], [TEAMS.INDIGO, 6.18, 0.98, -0.6], [TEAMS.INDIGO, 4.10, -1.24, -1.2]]) state.stones.push(placeStone(state, t, x, y, a));
  state.aim = { offsetY: -0.14, angleRad: -0.028, weight: 0.97, spinDir: 1 };
  if (puzzle) return state;

  launchStone(state, state.aim.offsetY, state.aim.angleRad, state.aim.weight, state.aim.spinDir);
  let crackedAt = -1;
  for (let step = 0; step < 520; step += 1) {
    stepMatchPhysics(state, SHEET_LAYOUT.fixedStep, false, { onSeamCracked() { if (crackedAt < 0) crackedAt = step; } });
    if (crackedAt >= 0 && step - crackedAt >= 68) break;
  }
  return state;
}

function createFinalMeasureChallenge(seed = 7) {
  const state = createEndEightTieSheet(seed);
  state.seams.unshift(createPriorEndSeam('seam-e1', 1, 2.30, 0.56, 0.96, 0.16, 1.38, seed * 7 + 1));
  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);
  for (let step = 0; step < 1600; step += 1) {
    const act = state.stones.find((s) => s.id === state.activeStoneId);
    stepMatchPhysics(state, SHEET_LAYOUT.fixedStep, Boolean(act && act.x >= SHEET_LAYOUT.hogX + 0.14));
    if (state.phase === MATCH_PHASES.MATCH_OVER || state.phase === MATCH_PHASES.END_SUMMARY) break;
  }
  state.earnedMedals = evaluateMatchMedals(state);
  return state;
}

function createEndEightTieSheet(seed = 7) {
  const state = createMatchState({ totalEnds: 8, stonesPerTeam: 8, initialHammer: TEAMS.INDIGO, rinkId: 'kyoto', bonspielStage: 'BONSPIEL FINAL', mode: 'ai', seed });
  state.currentEnd = 8; state.scores[TEAMS.VERMILION] = 4; state.scores[TEAMS.INDIGO] = 4; state.hammer = TEAMS.INDIGO; state.deliveryIndex = 15;
  state.endHistory = toHist([[1, TEAMS.INDIGO, 1], [2, TEAMS.VERMILION, 2], [3, TEAMS.INDIGO, 1], [4, TEAMS.VERMILION, 1], [5, null, 0], [6, TEAMS.INDIGO, 2], [7, TEAMS.VERMILION, 1]]);
  state.seams.push(createPriorEndSeam('seam-e3', 3, 2.65, -0.58, 0.99, 0.14, 2.55, seed * 13 + 3, false), createPriorEndSeam('seam-e6', 6, 5.15, 0.96, 0.94, -0.24, 1.68, seed * 19 + 7, false));
  for (const [t, x, y, a] of [[TEAMS.VERMILION, 4.35, 0.14, 0.45], [TEAMS.VERMILION, 6.26, 0.42, -0.9], [TEAMS.VERMILION, 6.88, -0.78, 2.1], [TEAMS.VERMILION, 5.76, 1.24, 1.2], [TEAMS.VERMILION, 7.52, -0.18, -2.3], [TEAMS.INDIGO, 7.06, 0.56, -1.6], [TEAMS.INDIGO, 6.02, -0.98, 0.85], [TEAMS.INDIGO, 3.25, 1.18, -0.35], [TEAMS.INDIGO, 6.08, -1.52, 1.7]]) state.stones.push(placeStone(state, t, x, y, a));
  state.aim = { offsetY: -0.52, angleRad: -0.036, weight: 0.346, spinDir: 1 };
  return state;
}

const placeStone = (state, team, x, y, angle) => ({ id: state.nextStoneUid++, team, x, y, vx: 0, vy: 0, spinDir: 0, omega: 0, angle, active: true, onSeam: false, goldCharge: 0, trail: [] });

function createPriorEndSeam(id, bornEnd, originX, originY, dirX, dirY, len, seed, withSpur = true) {
  const points = buildFracturePolyline(originX, originY, dirX, dirY, len, seed), root = points[1], ang = Math.atan2(dirY, dirX) + 0.58;
  return { id, bornEnd, points, spur: withSpur ? [root, { x: root.x + Math.cos(ang) * 0.34, y: root.y + Math.sin(ang) * 0.34 }] : [], impactX: originX, impactY: originY, impactSpeed: 2.35, ageSec: 40, isFresh: false, laneStrength: 0.90, labelTimer: 0 };
}
