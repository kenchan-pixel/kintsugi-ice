// Hog-line & rink boundary enforcement: removes stones short of far hog line or past back/side lines.

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const BOUNDARY_LIMITS = Object.freeze({ farHogX: SHEET_LAYOUT.hogX, backLineX: SHEET_LAYOUT.backX, halfWidthY: SHEET_LAYOUT.halfWidth + 0.08 });
export const isStonePastBounds = (s) => s.x - SHEET_LAYOUT.stoneRadius > BOUNDARY_LIMITS.backLineX || Math.abs(s.y) + SHEET_LAYOUT.stoneRadius * 0.45 > BOUNDARY_LIMITS.halfWidthY;
export function enforceHogLineRule(s) {
  if (!s?.active || s.x - SHEET_LAYOUT.stoneRadius >= BOUNDARY_LIMITS.farHogX) return false;
  s.active = false; s.vx = 0; s.vy = 0; return true;
}
