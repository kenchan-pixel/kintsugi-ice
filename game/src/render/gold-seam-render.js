// Renders golden Kintsugi ice seams beneath the house rings, plus fresh-crack callouts and gold impact sparks.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getSeamVisualOpacity } from '../physics/takeout-cracks-gold-seams.js';
import { SEAM_LANE_PARAMS } from '../physics/seam-fast-lanes.js';

function tracePolyline(ctx, pts) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(worldToCanvasX(pts[0].x), worldToCanvasY(pts[0].y));
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(worldToCanvasX(pts[i].x), worldToCanvasY(pts[i].y));
  }
}

export function drawGoldSeams(ctx, seams, currentEnd) {
  if (!seams || seams.length === 0) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lanePx = SEAM_LANE_PARAMS.halfWidthMeters * SHEET_LAYOUT.pxPerMeter * 1.45;

  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    const alpha = getSeamVisualOpacity(seam, currentEnd);
    const fresh = seam.bornEnd === currentEnd;

    // 1. Subtle physical fast-lane gold-frost corridor
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(235, 184, 58, ${0.22 * alpha})`
      : `rgba(196, 158, 86, ${0.13 * alpha})`;
    ctx.lineWidth = lanePx;
    ctx.stroke();

    // 2. Dark amber-brown hairline fracture edge for crisp contrast on celadon frost ice
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = `rgba(98, 62, 14, ${0.72 * alpha})`;
    ctx.lineWidth = fresh ? 10.5 : 7.0;
    ctx.stroke();

    // 3. Rich 24K molten gold (or warm champagne gold for earlier ends)
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(246, 198, 48, ${0.99 * alpha})`
      : `rgba(218, 172, 74, ${0.92 * alpha})`;
    ctx.lineWidth = fresh ? 6.6 : 4.4;
    ctx.stroke();

    // 4. Specular white-gold inner core
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(255, 250, 214, ${0.96 * alpha})`
      : `rgba(255, 242, 196, ${0.74 * alpha})`;
    ctx.lineWidth = fresh ? 2.3 : 1.5;
    ctx.stroke();

    // Secondary fracture spur
    if (seam.spur && seam.spur.length >= 2) {
      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(96, 66, 20, ${0.46 * alpha})`;
      ctx.lineWidth = fresh ? 5.2 : 3.4;
      ctx.stroke();

      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = fresh
        ? `rgba(246, 204, 72, ${0.92 * alpha})`
        : `rgba(205, 168, 92, ${0.76 * alpha})`;
      ctx.lineWidth = fresh ? 2.8 : 1.8;
      ctx.stroke();
    }

    // Impact node gold pool
    const ix = worldToCanvasX(seam.impactX);
    const iy = worldToCanvasY(seam.impactY);
    ctx.beginPath();
    ctx.arc(ix, iy, fresh ? 7.5 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = fresh
      ? `rgba(250, 212, 84, ${0.92 * alpha})`
      : `rgba(208, 172, 98, ${0.65 * alpha})`;
    ctx.fill();
  }

  ctx.restore();
}

export function drawSeamSparksAndCallouts(ctx, seams, sparks) {
  ctx.save();
  // Impact ice chips and molten gold sparks
  for (let i = 0; i < sparks.length; i += 1) {
    const p = sparks[i];
    const ratio = Math.max(0, p.life / p.maxLife);
    const cx = worldToCanvasX(p.x);
    const cy = worldToCanvasY(p.y);
    ctx.beginPath();
    ctx.arc(cx, cy, p.size * (0.55 + 0.65 * ratio), 0, Math.PI * 2);
    ctx.fillStyle = p.gold
      ? `rgba(255, 214, 72, ${Math.min(1, ratio * 1.2)})`
      : `rgba(255, 255, 255, ${Math.min(1, ratio * 1.15)})`;
    ctx.fill();
    if (p.gold) {
      ctx.strokeStyle = `rgba(146, 94, 16, ${ratio * 0.8})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Fresh Kintsugi seam crisp in-world badge (+ NEW SEAM)
  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    if (!seam.isFresh || seam.labelTimer <= 0) continue;
    const alpha = Math.min(1, seam.labelTimer / 0.6);
    const cx = worldToCanvasX(seam.impactX);
    const cy = worldToCanvasY(seam.impactY) - 56;
    const boxW = 142;
    const boxH = 32;
    const bx = Math.max(SHEET_LAYOUT.iceX + 12, Math.min(SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth - boxW - 12, cx - boxW * 0.5));
    const by = Math.max(SHEET_LAYOUT.iceY + 14, cy - boxH * 0.5);

    ctx.globalAlpha = alpha;
    // Pointer tick
    ctx.beginPath();
    ctx.moveTo(cx, by + boxH);
    ctx.lineTo(cx - 6, by + boxH - 1);
    ctx.lineTo(cx, by + boxH + 10);
    ctx.lineTo(cx + 6, by + boxH - 1);
    ctx.closePath();
    ctx.fillStyle = '#F2C13E';
    ctx.fill();

    // Pill plaque
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 7);
    ctx.fillStyle = '#1D1714';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#F4C747';
    ctx.stroke();

    ctx.font = '800 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FFF4C8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+ NEW SEAM', bx + boxW * 0.5, by + boxH * 0.5 + 0.5);
  }
  ctx.restore();
}
