// Renders luminous artisanal Kintsugi gold seams beneath the house rings:
// sub-surface blue ice fracture shadow, gilded fast-lane corridor, urushi dark outline,
// molten 24K gold vein, fine capillary branches, gold-leaf glints, and heavy-impact shockwave shards.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getSeamVisualOpacity } from '../physics/takeout-cracks-gold-seams.js';
import { SEAM_LANE_PARAMS } from '../physics/seam-fast-lanes.js';

function tracePolyline(ctx, pts, offsetX = 0, offsetY = 0) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(worldToCanvasX(pts[0].x) + offsetX, worldToCanvasY(pts[0].y) + offsetY);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(worldToCanvasX(pts[i].x) + offsetX, worldToCanvasY(pts[i].y) + offsetY);
  }
}

function drawGoldStarGlint(ctx, cx, cy, radius, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = `rgba(255, 252, 224, ${alpha})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.24;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawGoldSeams(ctx, seams, currentEnd) {
  if (!seams || seams.length === 0) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lanePx = SEAM_LANE_PARAMS.halfWidthMeters * SHEET_LAYOUT.pxPerMeter * 1.6;

  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    const alpha = getSeamVisualOpacity(seam, currentEnd);
    const fresh = seam.bornEnd === currentEnd;

    // 1. Subtle golden fast-lane corridor glow (shows exact physical fast-lane width)
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(248, 198, 56, ${0.28 * alpha})`
      : `rgba(218, 174, 78, ${0.18 * alpha})`;
    ctx.lineWidth = lanePx;
    ctx.stroke();

    // 2. Sub-surface glacial fracture shadow offset down-right to create real 3D ice-slab depth
    tracePolyline(ctx, seam.points, 2.8, 3.8);
    ctx.strokeStyle = `rgba(38, 86, 102, ${0.34 * alpha})`;
    ctx.lineWidth = fresh ? 9.5 : 6.5;
    ctx.stroke();

    // 3. Warm gilded radiant halo
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(255, 210, 68, ${0.52 * alpha})`
      : `rgba(228, 184, 82, ${0.28 * alpha})`;
    ctx.lineWidth = fresh ? 15.5 : 10.5;
    ctx.stroke();

    // 4. Urushi dark lacquer rim defining the organic Kintsugi crack edge
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = `rgba(92, 54, 10, ${0.80 * alpha})`;
    ctx.lineWidth = fresh ? 10.0 : 6.8;
    ctx.stroke();

    // 5. Rich 24K molten gold fill (gradient along crack length)
    const p0 = seam.points[0];
    const pLast = seam.points[seam.points.length - 1];
    const grad = ctx.createLinearGradient(
      worldToCanvasX(p0.x),
      worldToCanvasY(p0.y),
      worldToCanvasX(pLast.x),
      worldToCanvasY(pLast.y),
    );
    if (fresh) {
      grad.addColorStop(0, `rgba(232, 168, 28, ${alpha})`);
      grad.addColorStop(0.45, `rgba(255, 224, 92, ${alpha})`);
      grad.addColorStop(1, `rgba(238, 178, 36, ${alpha})`);
    } else {
      grad.addColorStop(0, `rgba(196, 152, 66, ${alpha})`);
      grad.addColorStop(0.5, `rgba(238, 202, 114, ${alpha})`);
      grad.addColorStop(1, `rgba(194, 150, 64, ${alpha})`);
    }
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = grad;
    ctx.lineWidth = fresh ? 6.4 : 4.4;
    ctx.stroke();

    // 6. Specular white-gold molten ridge core
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(255, 252, 222, ${0.98 * alpha})`
      : `rgba(255, 246, 206, ${0.78 * alpha})`;
    ctx.lineWidth = fresh ? 2.4 : 1.5;
    ctx.stroke();

    // Primary and mirrored delicate Kintsugi capillary veins
    if (seam.spur && seam.spur.length >= 2) {
      tracePolyline(ctx, seam.spur, 2, 2.5);
      ctx.strokeStyle = `rgba(38, 86, 102, ${0.24 * alpha})`;
      ctx.lineWidth = fresh ? 5.0 : 3.2;
      ctx.stroke();

      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(92, 54, 10, ${0.62 * alpha})`;
      ctx.lineWidth = fresh ? 5.4 : 3.6;
      ctx.stroke();

      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = fresh
        ? `rgba(250, 212, 74, ${0.96 * alpha})`
        : `rgba(222, 182, 92, ${0.86 * alpha})`;
      ctx.lineWidth = fresh ? 3.2 : 2.1;
      ctx.stroke();

      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(255, 250, 220, ${0.85 * alpha})`;
      ctx.lineWidth = fresh ? 1.2 : 0.8;
      ctx.stroke();
    }

    // Secondary delicate opposite-side micro fracture from penultimate vertex
    if (seam.points.length >= 4) {
      const v = seam.points[2];
      const next = seam.points[3];
      const ang = Math.atan2(next.y - v.y, next.x - v.x) - 0.72;
      const micro = [v, { x: v.x + Math.cos(ang) * 0.28, y: v.y + Math.sin(ang) * 0.28 }];
      tracePolyline(ctx, micro);
      ctx.strokeStyle = `rgba(92, 54, 10, ${0.46 * alpha})`;
      ctx.lineWidth = fresh ? 4.0 : 2.6;
      ctx.stroke();
      tracePolyline(ctx, micro);
      ctx.strokeStyle = fresh
        ? `rgba(248, 206, 68, ${0.90 * alpha})`
        : `rgba(218, 178, 88, ${0.78 * alpha})`;
      ctx.lineWidth = fresh ? 2.2 : 1.4;
      ctx.stroke();
    }

    // Molten gold impact node & sparkling leaf glints along seam bends
    const ix = worldToCanvasX(seam.impactX);
    const iy = worldToCanvasY(seam.impactY);
    const nodeGrad = ctx.createRadialGradient(ix, iy, 1, ix, iy, fresh ? 15 : 8);
    nodeGrad.addColorStop(0, `rgba(255, 250, 210, ${0.96 * alpha})`);
    nodeGrad.addColorStop(0.5, `rgba(244, 194, 48, ${0.82 * alpha})`);
    nodeGrad.addColorStop(1, 'rgba(244, 194, 48, 0)');
    ctx.beginPath();
    ctx.arc(ix, iy, fresh ? 15 : 8, 0, Math.PI * 2);
    ctx.fillStyle = nodeGrad;
    ctx.fill();

    // Subtle specular star glints on seam vertices
    if (seam.points.length >= 3) {
      drawGoldStarGlint(
        ctx,
        worldToCanvasX(seam.points[1].x),
        worldToCanvasY(seam.points[1].y),
        fresh ? 9.5 : 5.5,
        fresh ? 0.92 : 0.56 * alpha,
      );
      if (fresh) {
        drawGoldStarGlint(
          ctx,
          worldToCanvasX(seam.points[2].x),
          worldToCanvasY(seam.points[2].y),
          7.5,
          0.86,
        );
      }
    }
  }

  ctx.restore();
}

export function drawSeamSparksAndCallouts(ctx, seams, sparks) {
  ctx.save();

  // Expanding golden shockwave ring right after a fresh heavy takeout crack
  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    if (!seam.isFresh || seam.ageSec > 0.65) continue;
    const progress = seam.ageSec / 0.65;
    const radius = 16 + progress * 86;
    const ringAlpha = Math.max(0, 1 - progress);
    const ix = worldToCanvasX(seam.impactX);
    const iy = worldToCanvasY(seam.impactY);

    ctx.beginPath();
    ctx.arc(ix, iy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 224, 96, ${ringAlpha * 0.85})`;
    ctx.lineWidth = 4.2 * ringAlpha + 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ix, iy, radius * 0.68, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${ringAlpha * 0.72})`;
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  // Faceted crystalline ice shards + radiant 24K molten gold sparks
  for (let i = 0; i < sparks.length; i += 1) {
    const p = sparks[i];
    const ratio = Math.max(0, p.life / p.maxLife);
    const cx = worldToCanvasX(p.x);
    const cy = worldToCanvasY(p.y);
    const sz = p.size * (0.65 + 0.75 * ratio);

    if (p.gold) {
      // Glowing molten gold ember + tiny star burst
      ctx.beginPath();
      ctx.arc(cx, cy, sz * 1.45, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 206, 62, ${Math.min(1, ratio * 0.45)})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, sz * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 242, 168, ${Math.min(1, ratio * 1.25)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(148, 92, 14, ${ratio * 0.85})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      // Sharp diamond ice shard
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath();
      ctx.moveTo(sz * 1.8, 0);
      ctx.lineTo(0, sz * 0.8);
      ctx.lineTo(-sz * 1.3, 0);
      ctx.lineTo(0, -sz * 0.8);
      ctx.closePath();
      ctx.fillStyle = `rgba(232, 250, 255, ${Math.min(1, ratio * 1.15)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(88, 162, 194, ${ratio * 0.75})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Fresh Kintsugi seam crisp in-world badge (+ NEW GOLD SEAM)
  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    if (!seam.isFresh || seam.labelTimer <= 0) continue;
    const alpha = Math.min(1, seam.labelTimer / 0.6);
    const cx = worldToCanvasX(seam.impactX);
    const cy = worldToCanvasY(seam.impactY) - 62;
    const boxW = 164;
    const boxH = 34;
    const bx = Math.max(SHEET_LAYOUT.iceX + 14, Math.min(SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth - boxW - 14, cx - boxW * 0.5));
    const by = Math.max(SHEET_LAYOUT.iceY + 14, cy - boxH * 0.5);

    ctx.globalAlpha = alpha;
    // Drop shadow
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 4, boxW, boxH, 8);
    ctx.fillStyle = 'rgba(10, 14, 18, 0.35)';
    ctx.fill();

    // Pointer tick
    ctx.beginPath();
    ctx.moveTo(cx, by + boxH);
    ctx.lineTo(cx - 7, by + boxH - 1);
    ctx.lineTo(cx, by + boxH + 11);
    ctx.lineTo(cx + 7, by + boxH - 1);
    ctx.closePath();
    ctx.fillStyle = '#F6C946';
    ctx.fill();

    // Lacquer-gold plaque
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 8);
    const bg = ctx.createLinearGradient(bx, by, bx, by + boxH);
    bg.addColorStop(0, '#2A2018');
    bg.addColorStop(1, '#140F0C');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#F6CA48';
    ctx.stroke();

    ctx.font = '900 13.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FFF5C4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ + NEW SEAM', bx + boxW * 0.5, by + boxH * 0.5 + 0.5);
  }
  ctx.restore();
}
