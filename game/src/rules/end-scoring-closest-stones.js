// End scoring: measures all stones biting or inside the 12-ft house and counts those closer than the opponent's best.

import { distanceToButton, isStoneInHouse } from '../sheet-geometry.js';

export function evaluateHouseStanding(stones) {
  const inHouse = [];
  for (let i = 0; i < stones.length; i += 1) {
    const stone = stones[i];
    if (!stone.active) continue;
    if (!isStoneInHouse(stone)) continue;
    inHouse.push({
      stone,
      team: stone.team,
      distance: distanceToButton(stone),
    });
  }

  inHouse.sort((a, b) => a.distance - b.distance);
  if (inHouse.length === 0) {
    return {
      scoringTeam: null,
      points: 0,
      rankedStones: [],
      countingStones: [],
    };
  }

  const scoringTeam = inHouse[0].team;
  const countingStones = [];
  for (let i = 0; i < inHouse.length; i += 1) {
    if (inHouse[i].team === scoringTeam) {
      countingStones.push(inHouse[i]);
    } else {
      break;
    }
  }

  return {
    scoringTeam,
    points: countingStones.length,
    rankedStones: inHouse,
    countingStones,
  };
}
