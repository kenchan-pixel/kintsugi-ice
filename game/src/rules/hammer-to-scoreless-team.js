// Hammer rule: the team that scored surrenders hammer; on a 0-0 blank end the current holder retains hammer.

import { TEAMS } from '../sheet-geometry.js';

export function otherTeam(team) {
  return team === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION;
}

export function determineNextHammer(currentHammer, scoringTeam, pointsScored) {
  if (!scoringTeam || pointsScored <= 0) {
    return currentHammer;
  }
  return otherTeam(scoringTeam);
}

export function deliveryOrderForEnd(hammerTeam) {
  const firstTeam = otherTeam(hammerTeam);
  return { firstTeam, secondTeam: hammerTeam };
}
