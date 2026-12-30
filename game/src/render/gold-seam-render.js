// Renders crisp artisanal Kintsugi gold seams beneath the house rings:
// razor-sharp urushi dark fissure, brilliant 24K molten gold vein, specular white-gold ridge,
// delicate capillary branches, and heavy-impact shockwave crystalline shards (zero muddy halos).

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getSeamVisualOpacity } from '../physics/takeout-cracks-gold-seams.js';

export function drawGoldSeams(ctx, seams, currentEnd) {
  if (!seams || seams.length === 0) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    const alpha = getSeamVisualOpacity(seam, currentEnd);
    const fresh = seam.bornEnd === currentEnd;

    // 0. Ultra-clean luminous gold-frost micro-halo (bright yellow-gold, never muddy tan)
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(255, 224, 92, ${0.22 * alpha})`
      : `rgba(255, 228, 118, ${0.14 * alpha})`;
    ctx.lineWidth = fresh ? 20 : 14;
    ctx.stroke();

    // 1. Subtle sub-surface glacial fracture shadow offset down-right (sharp ice thickness, no muddy tan band)
    tracePolyline(ctx, seam.points, 2.0, 2.6);
    ctx.strokeStyle = `rgba(34, 88, 108, ${0.32 * alpha})`;
    ctx.lineWidth = fresh ? 7.5 : 5.0;
    ctx.stroke();

    // 2. Crisp dark urushi lacquer edge defining porcelain-like kintsugi crack contrast
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = `rgba(68, 42, 8, ${0.86 * alpha})`;
    ctx.lineWidth = fresh ? 8.6 : 5.8;
    ctx.stroke();

    // 3. Brilliant 24K metallic gold inlay fill
    const p0 = seam.points[0];
    const pLast = seam.points[seam.points.length - 1];
    const grad = ctx.createLinearGradient(
      worldToCanvasX(p0.x),
      worldToCanvasY(p0.y),
      worldToCanvasX(pLast.x),
      worldToCanvasY(pLast.y),
    );
    if (fresh) {
      grad.addColorStop(0, `rgba(245, 184, 24, ${alpha})`);
      grad.addColorStop(0.5, `rgba(255, 232, 96, ${alpha})`);
      grad.addColorStop(1, `rgba(245, 188, 30, ${alpha})`);
    } else {
      grad.addColorStop(0, `rgba(222, 174, 48, ${Math.min(1, alpha * 1.15)})`);
      grad.addColorStop(0.5, `rgba(255, 226, 118, ${Math.min(1, alpha * 1.25)})`);
      grad.addColorStop(1, `rgba(218, 168, 46, ${Math.min(1, alpha * 1.15)})`);
    }
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = grad;
    ctx.lineWidth = fresh ? 5.6 : 3.8;
    ctx.stroke();

    // 4. Razor-sharp white-gold specular metallic highlight ridge
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(255, 254, 232, ${0.98 * alpha})`
      : `rgba(255, 250, 220, ${0.88 * alpha})`;
    ctx.lineWidth = fresh ? 2.2 : 1.4;
    ctx.stroke();

    // Delicate primary capillary spur
    if (seam.spur && seam.spur.length >= 2) {
      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(68, 42, 8, ${0.68 * alpha})`;
      ctx.lineWidth = fresh ? 4.6 : 3.0;
      ctx.stroke();

      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = fresh
        ? `rgba(255, 222, 74, ${0.98 * alpha})`
        : `rgba(242, 204, 88, ${0.90 * alpha})`;
      ctx.lineWidth = fresh ? 2.8 : 1.8;
      ctx.stroke();

      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(255, 252, 228, ${0.88 * alpha})`;
      ctx.lineWidth = fresh ? 1.1 : 0.8;
      ctx.stroke();
    }

    // Secondary delicate opposite-side micro-vein
    if (seam.points.length >= 4) {
      const v = seam.points[2];
      const next = seam.points[3];
      const ang = Math.atan2(next.y - v.y, next.x - v.x) - 0.72;
      const micro = [v, { x: v.x + Math.cos(ang) * 0.26, y: v.y + Math.sin(ang) * 0.26 }];
      tracePolyline(ctx, micro);
      ctx.strokeStyle = `rgba(68, 42, 8, ${0.52 * alpha})`;
      ctx.lineWidth = fresh ? 3.4 : 2.2;
      ctx.stroke();
      tracePolyline(ctx, micro);
      ctx.strokeStyle = fresh
        ? `rgba(255, 218, 68, ${0.92 * alpha})`
        : `rgba(238, 198, 82, ${0.82 * alpha})`;
      ctx.lineWidth = fresh ? 1.9 : 1.2;
      ctx.stroke();
    }

    // Crisp metallic star glints along bend nodes
    if (seam.points.length >= 3) {
      drawGoldStarGlint(
        ctx,
        worldToCanvasX(seam.points[1].x),
        worldToCanvasY(seam.points[1].y),
        fresh ? 10.5 : 6.2,
        fresh ? 0.96 : 0.72,
      );
      if (fresh) {
        drawGoldStarGlint(
          ctx,
          worldToCanvasX(seam.points[2].x),
          worldToCanvasY(seam.points[2].y),
          8.0,
          0.90,
        );
      }
    }
  }

  ctx.restore();
}

export function drawSeamSparksAndCallouts(ctx, seams, sparks) {
  ctx.save();

  // Crisp expanding golden shockwave ring right after a fresh heavy takeout impact
  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    if (!seam.isFresh || seam.ageSec > 0.75) continue;
    const progress = seam.ageSec / 0.75;
    const radius = 20 + progress * 92;
    const ringAlpha = Math.max(0, 1 - progress);
    const ix = worldToCanvasX(seam.impactX);
    const iy = worldToCanvasY(seam.impactY);

    ctx.beginPath();
    ctx.arc(ix, iy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 220, 72, ${ringAlpha * 0.92})`;
    ctx.lineWidth = 4.6 * ringAlpha + 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ix, iy, radius * 0.64, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${ringAlpha * 0.84})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Faceted crystalline ice shards + radiant 24K molten gold sparks
  for (let i = 0; i < sparks.length; i += 1) {
    const p = sparks[i];
    const ratio = Math.max(0, p.life / p.maxLife);
    const cx = worldToCanvasX(p.x);
    const cy = worldToCanvasY(p.y);
    const sz = p.size * (0.72 + 0.85 * ratio);

    if (p.gold) {
      ctx.beginPath();
      ctx.arc(cx, cy, sz * 1.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 212, 62, ${Math.min(1, ratio * 0.48)})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, sz * 0.92, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 246, 178, ${Math.min(1, ratio * 1.25)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(132, 78, 10, ${ratio * 0.85})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath();
      ctx.moveTo(sz * 2.0, 0);
      ctx.lineTo(0, sz * 0.9);
      ctx.lineTo(-sz * 1.4, 0);
      ctx.lineTo(0, -sz * 0.9);
      ctx.closePath();
      ctx.fillStyle = `rgba(236, 252, 255, ${Math.min(1, ratio * 1.2)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(74, 154, 190, ${ratio * 0.8})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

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
  ctx.fillStyle = `rgba(255, 253, 228, ${alpha})`;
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
