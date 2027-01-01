// World Kintsugi Tour Career progression, Last-Stone-Draw (LSD) Hammer Shootout,
// and TSN/Olympic-style Broadcast Shot Accuracy Telemetry (Draw %, Takeout %, Seam %, Overall %).

import { TEAMS } from '../sheet-geometry.js';

const CAREER_KEY = 'kintsugi_ice_tour_career_v1';

export const TOUR_RANKS = Object.freeze([
  { minElo: 0, title: 'CLUB LEAD' }, { minElo: 1120, title: 'KYOTO SECOND' },
  { minElo: 1260, title: 'HOKKAIDO VICE' }, { minElo: 1420, title: 'BONSPIEL SKIP' },
  { minElo: 1600, title: 'KINTSUGI GRANDMASTER' },
]);

export function createShotTelemetry() {
  return {
    [TEAMS.VERMILION]: { sum: 0, count: 0, draws: 0, takeouts: 0, seamRides: 0 },
    [TEAMS.INDIGO]: { sum: 0, count: 0, draws: 0, takeouts: 0, seamRides: 0 },
  };
}

export function recordShotTelemetry(state, stone, shotCall, grade) {
  if (!state.shotStats) state.shotStats = createShotTelemetry();
  const row = state.shotStats[stone?.team];
  if (!row || !grade) return;
  row.sum += grade.pct; row.count += 1;
  if (shotCall?.includes('TAKEOUT') || shotCall?.includes('HIT')) row.takeouts += 1; else row.draws += 1;
  if (state.brushTrail?.some((p) => p.onSeam) || stone.onSeam) row.seamRides += 1;
}

export function getTeamShotPct(state, team) {
  const row = state.shotStats?.[team];
  if (!row || row.count === 0) return team === TEAMS.INDIGO ? 92 : 86;
  return Math.round(row.sum / row.count);
}

export function evaluateLsdShootout(indigoCm, vermilionCm) {
  const hammer = indigoCm <= vermilionCm ? TEAMS.INDIGO : TEAMS.VERMILION;
  return { hammer, indigoCm: Math.round(indigoCm * 10) / 10, vermilionCm: Math.round(vermilionCm * 10) / 10 };
}

export function loadTourCareer() {
  const def = { elo: 1200, wins: 0, cups: 0, clearedPuzzles: [], medals: [] };
  try { return { ...def, ...JSON.parse(globalThis.localStorage?.getItem(CAREER_KEY) || '{}') }; } catch { return def; }
}

export function recordTourMatchResult(won, wonCup, medals = []) {
  const c = loadTourCareer();
  c.elo = Math.max(900, c.elo + (won ? 38 : -18) + (wonCup ? 65 : 0));
  if (won) c.wins += 1;
  if (wonCup) c.cups += 1;
  for (const m of medals) if (m?.id && !c.medals.includes(m.id)) c.medals.push(m.id);
  try { globalThis.localStorage?.setItem(CAREER_KEY, JSON.stringify(c)); } catch {}
  return { ...c, rankTitle: [...TOUR_RANKS].reverse().find((r) => c.elo >= r.minElo)?.title || 'CLUB LEAD' };
}
