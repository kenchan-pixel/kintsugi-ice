// Molten-gold Kintsugi lacquer fissures, star glints, and heavy-takeout shockwaves & shards.

import { worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getSeamVisualOpacity } from '../physics/takeout-cracks-gold-seams.js';
import { clipIceRect, drawCircle, drawPill, uiFont } from './canvas-helpers.js';

export function drawGoldSeams(ctx, seams, currentEnd) {
  if (!seams?.length) return;
  ctx.save(); clipIceRect(ctx); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const seam of seams) {
    const fresh = seam.bornEnd === currentEnd, a = fresh ? 1 : Math.max(0.76, getSeamVisualOpacity(seam, currentEnd) + 0.16);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    strokePts(ctx, seam.points, `rgba(255,204,52,${(fresh ? 0.42 : 0.28) * a})`, fresh ? 24 : 16);
    ctx.restore();
    strokePts(ctx, seam.points, `rgba(24,52,66,${0.34 * a})`, fresh ? 7.5 : 5.6, 1.5, 2.0);
    const p0 = seam.points[0], pL = seam.points[seam.points.length - 1];
    const g = ctx.createLinearGradient(worldToCanvasX(p0.x), worldToCanvasY(p0.y), worldToCanvasX(pL.x), worldToCanvasY(pL.y));
    g.addColorStop(0, `rgba(218,142,16,${a})`); g.addColorStop(0.5, `rgba(255,228,108,${a})`); g.addColorStop(1, `rgba(218,142,16,${a})`);
    strokePts(ctx, seam.points, g, fresh ? 6.4 : 4.6);
    strokePts(ctx, seam.points, `rgba(255,254,234,${fresh ? 0.96 : 0.88})`, fresh ? 2.2 : 1.5, -0.4, -0.5);
    if (seam.spur?.length >= 2) {
      strokePts(ctx, seam.spur, `rgba(24,52,66,${0.28 * a})`, fresh ? 3.8 : 2.8, 1, 1.2);
      strokePts(ctx, seam.spur, `rgba(255,216,74,${a})`, fresh ? 3.0 : 2.2);
    }
    if (seam.points.length >= 3) drawGoldStarGlint(ctx, worldToCanvasX(seam.points[1].x), worldToCanvasY(seam.points[1].y), fresh ? 12 : 8, fresh ? 0.96 : 0.84);
  }
  ctx.restore();
}

export function drawSeamSparksAndCallouts(ctx, seams, sparks) {
  ctx.save();
  for (const seam of seams) {
    if (!seam.isFresh || seam.ageSec > 0.95) continue;
    const prog = seam.ageSec / 0.95, rad = 24 + prog * 98, ra = Math.max(0, 1 - prog * 0.85);
    const ix = worldToCanvasX(seam.impactX), iy = worldToCanvasY(seam.impactY);
    const core = ctx.createRadialGradient(ix, iy, 2, ix, iy, 36);
    core.addColorStop(0, `rgba(255,254,224,${0.50 * ra})`); core.addColorStop(1, 'rgba(255,208,56,0)');
    drawCircle(ctx, ix, iy, 36, core);
    drawCircle(ctx, ix, iy, rad, null, `rgba(246,188,28,${ra * 0.95})`, 4.8 * ra + 1.6);
    drawPill(ctx, ix - 68, iy - 69, 156, 26, 7, 'rgba(24,15,7,0.92)', '#FFD44E', 2);
    ctx.font = uiFont(900, 12); ctx.fillStyle = '#FFE58A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦ + NEW GOLD SEAM', ix + 10, iy - 55.5);
  }
  for (const p of sparks) {
    const r = Math.max(0, p.life / p.maxLife), cx = worldToCanvasX(p.x), cy = worldToCanvasY(p.y), sz = p.size * (0.78 + 0.90 * r);
    drawCircle(ctx, cx, cy, sz * (p.gold ? 1.5 : 1.1), p.gold ? `rgba(255,220,86,${Math.min(1, r * 0.95)})` : `rgba(232,250,255,${Math.min(1, r * 0.95)})`);
  }
  ctx.restore();
}

function strokePts(ctx, pts, style, lw, ox = 0, oy = 0) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath(); ctx.moveTo(worldToCanvasX(pts[0].x) + ox, worldToCanvasY(pts[0].y) + oy);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(worldToCanvasX(pts[i].x) + ox, worldToCanvasY(pts[i].y) + oy);
  ctx.strokeStyle = style; ctx.lineWidth = lw; ctx.stroke();
}

function drawGoldStarGlint(ctx, cx, cy, rad, a) {
  ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = `rgba(255,254,232,${a})`; ctx.beginPath();
  for (let i = 0; i < 8; i += 1) { const r = i % 2 === 0 ? rad : rad * 0.24, t = (i * Math.PI) / 4; i === 0 ? ctx.moveTo(Math.cos(t) * r, Math.sin(t) * r) : ctx.lineTo(Math.cos(t) * r, Math.sin(t) * r); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
