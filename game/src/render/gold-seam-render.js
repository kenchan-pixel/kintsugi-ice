// Renders luminous molten-gold Kintsugi lacquer fractures beneath the house rings:
// crystalline ice-fracture bevel, luminous metallic gold bloom, high-contrast 24K gold gradient,
// razor white-gold specular ridge, and dramatic heavy-takeout shockwaves & shards.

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
    const rawAlpha = getSeamVisualOpacity(seam, currentEnd);
    const fresh = seam.bornEnd === currentEnd;
    // Keep aged Kintsugi seams clearly distinct from bright celadon ice at 768x480 while preserving fresh-vs-prior contrast
    const alpha = fresh ? 1.0 : Math.max(0.74, rawAlpha + 0.14);

    // 1. Soft radiant metallic-gold bloom (warm luminous amber-gold)
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(255, 206, 44, ${0.42 * alpha})`
      : `rgba(232, 174, 34, ${0.28 * alpha})`;
    ctx.lineWidth = fresh ? 28 : 19;
    ctx.stroke();

    // 2. Thin crystalline ice-fracture bevel + glacial trough shadow beside the crack
    tracePolyline(ctx, seam.points, -1.8, -2.0);
    ctx.strokeStyle = `rgba(238, 253, 255, ${0.86 * alpha})`;
    ctx.lineWidth = fresh ? 11.4 : 8.2;
    ctx.stroke();

    tracePolyline(ctx, seam.points, 2.2, 2.6);
    ctx.strokeStyle = `rgba(24, 68, 86, ${0.38 * alpha})`;
    ctx.lineWidth = fresh ? 10.6 : 7.6;
    ctx.stroke();

    // 3. Deep espresso-urushi lacquer fissure bed (gives authentic Kintsugi high contrast on pale ice)
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = fresh
      ? `rgba(58, 30, 4, 0.96)`
      : `rgba(68, 36, 6, ${0.90 * alpha})`;
    ctx.lineWidth = fresh ? 10.8 : 7.8;
    ctx.stroke();

    // 4. Molten 24K metallic gold core gradient (#C67E0A -> #FFD238 -> #FFF19C)
    const p0 = seam.points[0];
    const pLast = seam.points[seam.points.length - 1];
    const grad = ctx.createLinearGradient(
      worldToCanvasX(p0.x),
      worldToCanvasY(p0.y),
      worldToCanvasX(pLast.x),
      worldToCanvasY(pLast.y),
    );
    grad.addColorStop(0, `rgba(206, 130, 12, ${Math.min(1, alpha * 1.15)})`);
    grad.addColorStop(0.32, `rgba(255, 210, 52, ${Math.min(1, alpha * 1.25)})`);
    grad.addColorStop(0.66, `rgba(255, 236, 118, ${Math.min(1, alpha * 1.25)})`);
    grad.addColorStop(1, `rgba(218, 144, 18, ${Math.min(1, alpha * 1.15)})`);
    tracePolyline(ctx, seam.points);
    ctx.strokeStyle = grad;
    ctx.lineWidth = fresh ? 7.2 : 5.2;
    ctx.stroke();

    // 5. Incandescent white-gold specular highlight spine along the ridge
    tracePolyline(ctx, seam.points, -0.5, -0.6);
    ctx.strokeStyle = `rgba(255, 254, 236, ${fresh ? 0.99 : 0.94})`;
    ctx.lineWidth = fresh ? 2.6 : 1.8;
    ctx.stroke();

    // Delicate luminous capillary veins branching into the ice
    if (seam.spur && seam.spur.length >= 2) {
      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(62, 32, 4, ${0.86 * alpha})`;
      ctx.lineWidth = fresh ? 6.0 : 4.2;
      ctx.stroke();
      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(255, 214, 58, ${Math.min(1, alpha * 1.15)})`;
      ctx.lineWidth = fresh ? 3.8 : 2.6;
      ctx.stroke();
      tracePolyline(ctx, seam.spur);
      ctx.strokeStyle = `rgba(255, 253, 232, ${0.92 * alpha})`;
      ctx.lineWidth = fresh ? 1.4 : 1.0;
      ctx.stroke();
    }

    if (seam.points.length >= 4) {
      const v = seam.points[2];
      const next = seam.points[3];
      const ang = Math.atan2(next.y - v.y, next.x - v.x) - 0.72;
      const micro = [v, { x: v.x + Math.cos(ang) * 0.30, y: v.y + Math.sin(ang) * 0.30 }];
      tracePolyline(ctx, micro);
      ctx.strokeStyle = `rgba(62, 32, 4, ${0.74 * alpha})`;
      ctx.lineWidth = fresh ? 4.6 : 3.2;
      ctx.stroke();
      tracePolyline(ctx, micro);
      ctx.strokeStyle = `rgba(255, 214, 58, ${Math.min(1, alpha * 1.1)})`;
      ctx.lineWidth = fresh ? 2.6 : 1.8;
      ctx.stroke();
    }

    // Crisp gold-leaf star glints along bend points
    if (seam.points.length >= 3) {
      drawGoldStarGlint(
        ctx,
        worldToCanvasX(seam.points[1].x),
        worldToCanvasY(seam.points[1].y),
        fresh ? 13.0 : 8.5,
        fresh ? 0.98 : 0.88,
      );
      drawGoldStarGlint(
        ctx,
        worldToCanvasX(seam.points[2].x),
        worldToCanvasY(seam.points[2].y),
        fresh ? 10.5 : 6.8,
        fresh ? 0.94 : 0.76,
      );
    }
  }

  ctx.restore();
}

export function drawSeamSparksAndCallouts(ctx, seams, sparks) {
  ctx.save();

  // High-impact concentric granite-and-gold shockwave ring + starburst flash (unmistakable even at 250px thumbnail!)
  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    if (!seam.isFresh || seam.ageSec > 0.95) continue;
    const progress = seam.ageSec / 0.95;
    const radius = 24 + progress * 98;
    const ringAlpha = Math.max(0, 1 - progress * 0.85);
    const ix = worldToCanvasX(seam.impactX);
    const iy = worldToCanvasY(seam.impactY);

    // Warm golden impact core glow (translucent so colliding granite stones stay razor sharp!)
    const core = ctx.createRadialGradient(ix, iy, 2, ix, iy, 36);
    core.addColorStop(0, `rgba(255, 254, 224, ${0.50 * ringAlpha})`);
    core.addColorStop(0.5, `rgba(255, 208, 56, ${0.30 * ringAlpha})`);
    core.addColorStop(1, 'rgba(255, 208, 56, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(ix, iy, 36, 0, Math.PI * 2);
    ctx.fill();

    // Outer golden shockwave ring
    ctx.beginPath();
    ctx.arc(ix, iy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(246, 188, 28, ${ringAlpha * 0.95})`;
    ctx.lineWidth = 5.2 * ringAlpha + 1.8;
    ctx.stroke();

    // Inner bright ice-white shockwave ring
    ctx.beginPath();
    ctx.arc(ix, iy, radius * 0.62, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${ringAlpha * 0.90})`;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // High-contrast diegetic badge naming the newly forged Kintsugi seam at impact (crisp even in 250px thumbnail!)
    const lx = ix + 10;
    const ly = iy - 56;
    ctx.beginPath();
    ctx.roundRect(lx - 78, ly - 13, 156, 26, 7);
    ctx.fillStyle = 'rgba(24, 15, 7, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#FFD44E';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FFE58A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ + NEW GOLD SEAM', lx, ly + 0.5);
  }

  // Faceted crystalline ice shards + radiant 24K molten gold sparks
  for (let i = 0; i < sparks.length; i += 1) {
    const p = sparks[i];
    const ratio = Math.max(0, p.life / p.maxLife);
    const cx = worldToCanvasX(p.x);
    const cy = worldToCanvasY(p.y);
    const sz = p.size * (0.78 + 0.90 * ratio);

    if (p.gold) {
      ctx.beginPath();
      ctx.arc(cx, cy, sz * 1.75, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 206, 52, ${Math.min(1, ratio * 0.52)})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, sz * 0.96, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 248, 186, ${Math.min(1, ratio * 1.25)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(136, 78, 8, ${ratio * 0.88})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath();
      ctx.moveTo(sz * 2.2, 0);
      ctx.lineTo(0, sz * 0.95);
      ctx.lineTo(-sz * 1.5, 0);
      ctx.lineTo(0, -sz * 0.95);
      ctx.closePath();
      ctx.fillStyle = `rgba(238, 252, 255, ${Math.min(1, ratio * 1.2)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(68, 148, 188, ${ratio * 0.85})`;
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
  ctx.fillStyle = `rgba(255, 254, 232, ${alpha})`;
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
