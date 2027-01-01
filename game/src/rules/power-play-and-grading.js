// Modern Power Play rule ([P] once per match by hammer team) & broadcast Shot Accuracy Grader (0-100%).

import { SHEET_LAYOUT, TEAMS } from '../sheet-geometry.js';
import { evaluateHouseStanding } from './end-scoring-closest-stones.js';

export const POWER_PLAY_RULES = Object.freeze({ usesPerTeamPerMatch: 1, guardX: 4.15, houseX: 6.35, wingOffsetY: 1.05 });

export function activatePowerPlay(state, side = 1) {
  if (state.deliveryIndex !== 0 || state.powerPlayUsed?.[state.hammer]) return false;
  const dir = side >= 0 ? 1 : -1, h = state.hammer, o = h === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION;
  const mk = (team, x, y) => ({ id: state.nextStoneUid++, team, x, y, vx: 0, vy: 0, spinDir: 0, omega: 0, angle: dir * 0.4, active: true, onSeam: false, goldCharge: 0, trail: [] });
  state.stones.push(mk(h, POWER_PLAY_RULES.guardX, dir * POWER_PLAY_RULES.wingOffsetY), mk(o, POWER_PLAY_RULES.houseX, dir * POWER_PLAY_RULES.wingOffsetY * 0.55));
  if (!state.powerPlayUsed) state.powerPlayUsed = {};
  state.powerPlayUsed[h] = true; state.powerPlayActiveEnd = state.currentEnd;
  return true;
}

export function gradeDeliveredShot(state, stone, crackedSeam) {
  if (!stone?.active) return { pct: 55, tier: 'MISS' };
  const d = Math.hypot(stone.x - SHEET_LAYOUT.teeX, stone.y), holds = evaluateHouseStanding(state.stones).scoringTeam === stone.team;
  let score = d <= 0.18 ? 99 : d <= 0.45 ? 93 : d <= 0.90 ? 84 : holds ? 88 : 68;
  if (crackedSeam) score = Math.min(100, score + 10);
  if (state.brushTrail?.some((p) => p.onSeam)) score = Math.min(100, score + 4);
  return { pct: score, tier: score >= 95 ? 'GOLD' : score >= 85 ? 'SILVER' : 'BRONZE' };
}
