// Heavy take-outs fracture the ice at impact and repair it instantly into golden Kintsugi seams.
// Capped at 3 new seams per end; older ends fade gracefully to ~40% champagne gold to keep the ice crisp.

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const KINTSUGI_CRACK_RULES = Object.freeze({
  heavyImpactThreshold: 1.72,
  maxNewSeamsPerEnd: 3,
  maxTotalSeams: 8,
  minSeamSpacingMeters: 0.55,
  oldEndOpacity: 0.62,
});

function deterministicHash(seed) {
  let x = (seed | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}

function clampToPlayableIce(x, y) {
  return {
    x: Math.max(SHEET_LAYOUT.hogX + 0.15, Math.min(SHEET_LAYOUT.backX - 0.1, x)),
    y: Math.max(-SHEET_LAYOUT.halfWidth + 0.18, Math.min(SHEET_LAYOUT.halfWidth - 0.18, y)),
  };
}

export function buildFracturePolyline(originX, originY, dirX, dirY, lengthMeters, seed) {
  const norm = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / norm;
  const uy = dirY / norm;
  const px = -uy;
  const py = ux;

  const segments = 4;
  const startOffset = -lengthMeters * 0.32;
  const pts = [];
  for (let i = 0; i <= segments; i += 1) {
    const frac = i / segments;
    const along = startOffset + frac * lengthMeters;
    const jitter = i === 0 || i === segments ? 0 : (deterministicHash(seed + i * 37) - 0.5) * 0.22;
    const pt = clampToPlayableIce(originX + ux * along + px * jitter, originY + uy * along + py * jitter);
    pts.push(pt);
  }
  return pts;
}

export function maybeCrackGoldSeam(seams, impact, currentEnd, endNewCount, seedCounter) {
  if (impact.impactSpeed < KINTSUGI_CRACK_RULES.heavyImpactThreshold) return null;
  if (endNewCount >= KINTSUGI_CRACK_RULES.maxNewSeamsPerEnd) return null;

  for (let i = 0; i < seams.length; i += 1) {
    const mid = seams[i].points[Math.floor(seams[i].points.length / 2)];
    if (Math.hypot(mid.x - impact.x, mid.y - impact.y) < KINTSUGI_CRACK_RULES.minSeamSpacingMeters) {
      return null;
    }
  }

  // Orient seam primarily along impact direction blended forward toward the house for tactical fast lanes
  const rawDx = impact.nx * 0.72 + 0.45;
  const rawDy = impact.ny * 0.72 + (deterministicHash(seedCounter + 19) - 0.5) * 0.28;
  const len = 1.25 + Math.min(0.65, (impact.impactSpeed - KINTSUGI_CRACK_RULES.heavyImpactThreshold) * 0.35);
  const points = buildFracturePolyline(impact.x, impact.y, rawDx, rawDy, len, seedCounter);

  // Subtle golden branch spur near the impact point
  const branchRoot = points[1];
  const branchAngle = Math.atan2(rawDy, rawDx) + (deterministicHash(seedCounter + 91) > 0.5 ? 0.62 : -0.62);
  const branchTip = clampToPlayableIce(
    branchRoot.x + Math.cos(branchAngle) * 0.36,
    branchRoot.y + Math.sin(branchAngle) * 0.36,
  );

  const seam = {
    id: `seam-${currentEnd}-${seedCounter}`,
    bornEnd: currentEnd,
    points,
    spur: [branchRoot, branchTip],
    impactX: impact.x,
    impactY: impact.y,
    impactSpeed: impact.impactSpeed,
    ageSec: 0,
    isFresh: true,
    laneStrength: 1.0,
    labelTimer: 3.4,
  };

  seams.push(seam);
  if (seams.length > KINTSUGI_CRACK_RULES.maxTotalSeams) {
    seams.shift();
  }
  return seam;
}

export function ageSeamsForNextEnd(seams, nextEnd) {
  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    const endsOld = Math.max(0, nextEnd - seam.bornEnd);
    seam.isFresh = endsOld === 0;
    seam.labelTimer = 0;
    seam.laneStrength = endsOld === 0 ? 1.0 : Math.max(0.78, 1.0 - endsOld * 0.06);
  }
}

export function getSeamVisualOpacity(seam, currentEnd) {
  const endsOld = Math.max(0, currentEnd - seam.bornEnd);
  if (endsOld === 0) return 1.0;
  return Math.max(0.32, KINTSUGI_CRACK_RULES.oldEndOpacity - (endsOld - 1) * 0.04);
}
