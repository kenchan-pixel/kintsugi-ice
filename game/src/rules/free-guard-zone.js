// Five-rock Free Guard Zone (FGZ): during first 5 deliveries of an end, opponent guards cannot be removed.

import { isStoneInHouse, SHEET_LAYOUT } from '../sheet-geometry.js';

export const FGZ_PROTECTED_DELIVERIES = 5;

export function isInFreeGuardZone(s) {
  return s.active && s.x > SHEET_LAYOUT.hogX + SHEET_LAYOUT.stoneRadius && s.x < SHEET_LAYOUT.teeX && !isStoneInHouse(s);
}

export function captureFreeGuardSnapshot(stones, throwingTeam, deliveryIndex) {
  if (deliveryIndex >= FGZ_PROTECTED_DELIVERIES) return null;
  const saved = stones.filter((s) => s.active && s.team !== throwingTeam && isInFreeGuardZone(s)).map((s) => ({ id: s.id, x: s.x, y: s.y, angle: s.angle }));
  return saved.length > 0 ? saved : null;
}

export function enforceFreeGuardZone(stones, snapshot, delivered) {
  if (!snapshot || !snapshot.some((sv) => { const cur = stones.find((s) => s.id === sv.id); return !cur || !cur.active; })) return false;
  for (const sv of snapshot) {
    const cur = stones.find((s) => s.id === sv.id);
    if (cur) Object.assign(cur, { active: true, x: sv.x, y: sv.y, vx: 0, vy: 0, omega: 0, angle: sv.angle });
  }
  if (delivered) delivered.active = false;
  return true;
}
