// Hammer rule: scoring team surrenders hammer; on a 0-0 blank end the current holder retains hammer.

import { TEAMS } from '../sheet-geometry.js';

export const otherTeam = (t) => (t === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION);
export const determineNextHammer = (hammer, scoringTeam, pts) => (!scoringTeam || pts <= 0 ? hammer : otherTeam(scoringTeam));
export const deliveryOrderForEnd = (hammer) => ({ firstTeam: otherTeam(hammer), secondTeam: hammer });
