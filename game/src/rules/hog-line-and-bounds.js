// Hog-line & rink boundary enforcement: removes stones stopping short of the far hog line
// or sliding past the back line / side boards.

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const BOUNDARY_LIMITS = Object.freeze({
  farHogX: SHEET_LAYOUT.hogX,
  backLineX: SHEET_LAYOUT.backX,
  halfWidthY: SHEET_LAYOUT.halfWidth + 0.08,
});

export function isStonePastBounds(stone) {
  const r = SHEET_LAYOUT.stoneRadius;
  if (stone.x - r > BOUNDARY_LIMITS.backLineX) return true;
  if (Math.abs(stone.y) + r * 0.45 > BOUNDARY_LIMITS.halfWidthY) return true;
  return false;
}

export function enforceHogLineRule(deliveredStone) {
  if (!deliveredStone || !deliveredStone.active) return false;
  if (deliveredStone.x - SHEET_LAYOUT.stoneRadius < BOUNDARY_LIMITS.farHogX) {
    deliveredStone.active = false;
    deliveredStone.vx = 0;
    deliveredStone.vy = 0;
    return true;
  }
  return false;
}
