// Three-round Bonspiel Cup bracket across rotating Heritage Rinks + 12 Club Medals.

import { TEAMS } from '../sheet-geometry.js';

export const BONSPIEL_ROUNDS = Object.freeze([
  { round: 1, title: 'QUARTERFINAL', rinkId: 'kyoto', rivalSkipId: 'sora', ends: 4 },
  { round: 2, title: 'SEMIFINAL', rinkId: 'hokkaido', rivalSkipId: 'hana', ends: 6 },
  { round: 3, title: 'CUP FINAL', rinkId: 'sapporo', rivalSkipId: 'takeda', ends: 8 },
]);

export const CLUB_MEDALS = Object.freeze([
  ['pin-biter', 'PIN BITER', 'Rest within 10 cm of button'], ['kintsugi-architect', '3+ SEAMS', 'Forge 3+ gold seams in one match'],
  ['hammer-clutch', 'CLUTCH WIN', 'Win the deciding end with hammer'], ['seam-rider', 'SEAM RIDER', 'Glide over a gold fast lane to score'],
  ['double-peel', 'HEAVY PEEL', 'Clear an opponent guard with a peel'], ['clean-sweep', 'CLEAN SWEEP', 'Sweep a draw into the 4-ft'],
  ['steal-artist', 'STEAL ARTIST', 'Score an end without holding hammer'], ['blank-master', 'BLANK MASTER', 'Keep hammer through a blank end'],
  ['guard-fortress', 'GUARD FORTRESS', 'Win an end with 2+ counting stones'], ['keen-reader', 'KEEN READER', 'Win on Sapporo or Kanazawa ice'],
  ['shot-book-pro', 'SHOT BOOK PRO', 'Clear a Shot Book challenge'], ['bonspiel-champ', 'BONSPIEL CHAMP', 'Lift the 3-round Bonspiel Cup'],
].map(([id, name, desc]) => Object.freeze({ id, name, desc })));

export function createBonspielProgress(stageIndex = 0) {
  const i = Math.max(0, Math.min(BONSPIEL_ROUNDS.length - 1, stageIndex));
  return { active: true, stageIndex: i, stage: BONSPIEL_ROUNDS[i], wins: i, medals: [] };
}

export function evaluateMatchMedals(state) {
  const earned = [], res = state.lastEndResult, winner = state.winner ?? TEAMS.INDIGO;
  if (res?.countingStones?.[0]?.distance <= 0.12) earned.push(CLUB_MEDALS[0]);
  if ((state.seams?.length ?? 0) >= 3) earned.push(CLUB_MEDALS[1]);
  if (state.winner && state.hammer !== state.winner) earned.push(CLUB_MEDALS[2]);
  if (state.brushTrail?.some((p) => p.onSeam)) earned.push(CLUB_MEDALS[3]);
  if (state.endHistory?.some((e) => e.points === 0)) earned.push(CLUB_MEDALS[7]);
  if ((res?.points ?? 0) >= 2 && res?.scoringTeam === winner) earned.push(CLUB_MEDALS[8]);
  return earned.slice(0, 3);
}
