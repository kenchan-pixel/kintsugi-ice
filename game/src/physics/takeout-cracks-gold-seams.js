// Heavy take-outs fracture the ice into golden Kintsugi seams (capped at 3 new per end; older ends fade gracefully).

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const KINTSUGI_CRACK_RULES = Object.freeze({ heavyImpactThreshold: 1.72, maxNewSeamsPerEnd: 3, maxTotalSeams: 8, minSeamSpacingMeters: 0.55, oldEndOpacity: 0.68 });

export function maybeCrackGoldSeam(seams, imp, currentEnd, endNewCount, seed) {
  if (imp.impactSpeed < KINTSUGI_CRACK_RULES.heavyImpactThreshold || endNewCount >= KINTSUGI_CRACK_RULES.maxNewSeamsPerEnd) return null;
  for (const s of seams) {
    const m = s.points[Math.floor(s.points.length / 2)];
    if (Math.hypot(m.x - imp.x, m.y - imp.y) < KINTSUGI_CRACK_RULES.minSeamSpacingMeters) return null;
  }
  const dx = imp.nx * 0.72 + 0.45, dy = imp.ny * 0.72 + (hash01(seed + 19) - 0.5) * 0.28;
  const len = 1.38 + Math.min(0.70, (imp.impactSpeed - KINTSUGI_CRACK_RULES.heavyImpactThreshold) * 0.38);
  const points = buildFracturePolyline(imp.x, imp.y, dx, dy, len, seed);
  const root = points[1], ang = Math.atan2(dy, dx) + (hash01(seed + 91) > 0.5 ? 0.62 : -0.62);
  const seam = { id: `seam-${currentEnd}-${seed}`, bornEnd: currentEnd, points, spur: [root, clampIce(root.x + Math.cos(ang) * 0.40, root.y + Math.sin(ang) * 0.40)], impactX: imp.x, impactY: imp.y, impactSpeed: imp.impactSpeed, ageSec: 0, isFresh: true, laneStrength: 1, labelTimer: 3.4 };
  seams.push(seam);
  if (seams.length > KINTSUGI_CRACK_RULES.maxTotalSeams) seams.shift();
  return seam;
}

export function buildFracturePolyline(ox, oy, dx, dy, len, seed) {
  const n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, pts = [];
  for (let i = 0; i <= 4; i += 1) {
    const along = -len * 0.32 + (i / 4) * len, jit = i === 0 || i === 4 ? 0 : (hash01(seed + i * 37) - 0.5) * 0.22;
    pts.push(clampIce(ox + ux * along - uy * jit, oy + uy * along + ux * jit));
  }
  return pts;
}

export function ageSeamsForNextEnd(seams, nextEnd) {
  for (const s of seams) {
    const age = Math.max(0, nextEnd - s.bornEnd);
    s.isFresh = age === 0; s.labelTimer = 0; s.laneStrength = age === 0 ? 1 : Math.max(0.78, 1 - age * 0.06);
  }
}

export function getSeamVisualOpacity(seam, currentEnd) {
  const age = Math.max(0, currentEnd - seam.bornEnd);
  return age === 0 ? 1 : Math.max(0.45, KINTSUGI_CRACK_RULES.oldEndOpacity - (age - 1) * 0.04);
}

function hash01(seed) {
  let x = (seed | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}

const clampIce = (x, y) => ({ x: Math.max(SHEET_LAYOUT.hogX + 0.15, Math.min(SHEET_LAYOUT.backX - 0.1, x)), y: Math.max(-SHEET_LAYOUT.halfWidth + 0.18, Math.min(SHEET_LAYOUT.halfWidth - 0.18, y)) });
