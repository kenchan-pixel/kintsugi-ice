// End scoring: measures all stones biting or inside the 12-ft house and counts those closer than opponent's best.

import { distanceToButton, isStoneInHouse } from '../sheet-geometry.js';

export function evaluateHouseStanding(stones) {
  const inHouse = stones.filter((s) => s.active && isStoneInHouse(s)).map((stone) => ({ stone, team: stone.team, distance: distanceToButton(stone) })).sort((a, b) => a.distance - b.distance);
  if (!inHouse.length) return { scoringTeam: null, points: 0, rankedStones: [], countingStones: [] };
  const scoringTeam = inHouse[0].team, countingStones = [];
  for (const e of inHouse) { if (e.team === scoringTeam) countingStones.push(e); else break; }
  return { scoringTeam, points: countingStones.length, rankedStones: inHouse, countingStones };
}
