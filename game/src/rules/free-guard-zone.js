// Five-rock Free Guard Zone (FGZ): during the first 5 deliveries of an end, opponent guards between
// the far hog line and the tee line (outside the house) cannot be removed from play.

import { isStoneInHouse, SHEET_LAYOUT } from '../sheet-geometry.js';

export const FGZ_PROTECTED_DELIVERIES = 5;

export function isInFreeGuardZone(stone) {
  if (!stone.active) return false;
  if (stone.x <= SHEET_LAYOUT.hogX + SHEET_LAYOUT.stoneRadius) return false;
  if (stone.x >= SHEET_LAYOUT.teeX) return false;
  return !isStoneInHouse(stone);
}

export function captureFreeGuardSnapshot(stones, throwingTeam, deliveryIndexInEnd) {
  if (deliveryIndexInEnd >= FGZ_PROTECTED_DELIVERIES) return null;
  const protectedStones = [];
  for (let i = 0; i < stones.length; i += 1) {
    const s = stones[i];
    if (s.active && s.team !== throwingTeam && isInFreeGuardZone(s)) {
      protectedStones.push({
        id: s.id,
        x: s.x,
        y: s.y,
        angle: s.angle,
      });
    }
  }
  return protectedStones.length > 0 ? protectedStones : null;
}

export function enforceFreeGuardZone(stones, snapshot, deliveredStone) {
  if (!snapshot) return false;
  let violated = false;
  for (let i = 0; i < snapshot.length; i += 1) {
    const saved = snapshot[i];
    const current = stones.find((s) => s.id === saved.id);
    if (!current || !current.active) {
      violated = true;
      break;
    }
  }
  if (!violated) return false;

  // Restore protected opponent guards and remove the offending delivered stone
  for (let i = 0; i < snapshot.length; i += 1) {
    const saved = snapshot[i];
    const current = stones.find((s) => s.id === saved.id);
    if (current) {
      current.active = true;
      current.x = saved.x;
      current.y = saved.y;
      current.vx = 0;
      current.vy = 0;
      current.omega = 0;
      current.angle = saved.angle;
    }
  }
  if (deliveredStone) {
    deliveredStone.active = false;
  }
  return true;
}
