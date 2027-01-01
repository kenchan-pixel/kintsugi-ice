// Molten-gold Kintsugi lacquer fractures, bevels, star glints, and heavy-takeout shockwaves & shards.

import { worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getSeamVisualOpacity } from '../physics/takeout-cracks-gold-seams.js';
import { clipIceRect, drawCircle, drawPill, uiFont } from './canvas-helpers.js';

export function drawGoldSeams(ctx, seams, currentEnd) {
  if (!seams?.length) return;
  ctx.save(); clipIceRect(ctx); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const seam of seams) {
    const fresh = seam.bornEnd === currentEnd;
    const a = fresh ? 1 : Math.max(0.76, getSeamVisualOpacity(seam, currentEnd) + 0.16);
    strokePts(ctx, seam.points, fresh ? `rgba(255,206,44,${0.44 * a})` : `rgba(232,174,34,${0.30 * a})`, fresh ? 28 : 19);
    strokePts(ctx, seam.points, `rgba(238,253,255,${0.86 * a})`, fresh ? 11.4 : 8.2, -1.8, -2);
    strokePts(ctx, seam.points, `rgba(24,68,86,${0.38 * a})`, fresh ? 10.6 : 7.6, 2.2, 2.6);
    strokePts(ctx, seam.points, fresh ? 'rgba(58,30,4,0.96)' : `rgba(68,36,6,${0.90 * a})`, fresh ? 10.8 : 7.8);

    const p0 = seam.points[0], pL = seam.points[seam.points.length - 1];
    const g = ctx.createLinearGradient(worldToCanvasX(p0.x), worldToCanvasY(p0.y), worldToCanvasX(pL.x), worldToCanvasY(pL.y));
    g.addColorStop(0, `rgba(206,130,12,${Math.min(1, a * 1.15)})`); g.addColorStop(0.32, `rgba(255,210,52,${Math.min(1, a * 1.25)})`);
    g.addColorStop(0.66, `rgba(255,236,118,${Math.min(1, a * 1.25)})`); g.addColorStop(1, `rgba(218,144,18,${Math.min(1, a * 1.15)})`);
    strokePts(ctx, seam.points, g, fresh ? 7.2 : 5.2);
    strokePts(ctx, seam.points, `rgba(255,254,236,${fresh ? 0.99 : 0.94})`, fresh ? 2.6 : 1.8, -0.5, -0.6);

    if (seam.spur?.length >= 2) {
      strokePts(ctx, seam.spur, `rgba(62,32,4,${0.86 * a})`, fresh ? 6 : 4.2);
      strokePts(ctx, seam.spur, `rgba(255,214,58,${Math.min(1, a * 1.15)})`, fresh ? 3.8 : 2.6);
      strokePts(ctx, seam.spur, `rgba(255,253,232,${0.92 * a})`, fresh ? 1.4 : 1);
    }
    if (seam.points.length >= 4) {
      const v = seam.points[2], ang = Math.atan2(seam.points[3].y - v.y, seam.points[3].x - v.x) - 0.72;
      const micro = [v, { x: v.x + Math.cos(ang) * 0.30, y: v.y + Math.sin(ang) * 0.30 }];
      strokePts(ctx, micro, `rgba(62,32,4,${0.74 * a})`, fresh ? 4.6 : 3.2);
      strokePts(ctx, micro, `rgba(255,214,58,${Math.min(1, a * 1.1)})`, fresh ? 2.6 : 1.8);
    }
    if (seam.points.length >= 3) {
      drawGoldStarGlint(ctx, worldToCanvasX(seam.points[1].x), worldToCanvasY(seam.points[1].y), fresh ? 13 : 8.5, fresh ? 0.98 : 0.88);
      drawGoldStarGlint(ctx, worldToCanvasX(seam.points[2].x), worldToCanvasY(seam.points[2].y), fresh ? 10.5 : 6.8, fresh ? 0.94 : 0.76);
    }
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
    core.addColorStop(0, `rgba(255,254,224,${0.50 * ra})`); core.addColorStop(0.5, `rgba(255,208,56,${0.30 * ra})`); core.addColorStop(1, 'rgba(255,208,56,0)');
    drawCircle(ctx, ix, iy, 36, core);
    drawCircle(ctx, ix, iy, rad, null, `rgba(246,188,28,${ra * 0.95})`, 5.2 * ra + 1.8);
    drawCircle(ctx, ix, iy, rad * 0.62, null, `rgba(255,255,255,${ra * 0.90})`, 2.8);
    const lx = ix + 10, ly = iy - 56;
    drawPill(ctx, lx - 78, ly - 13, 156, 26, 7, 'rgba(24,15,7,0.92)', '#FFD44E', 2);
    ctx.font = uiFont(900, 12); ctx.fillStyle = '#FFE58A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦ + NEW GOLD SEAM', lx, ly + 0.5);
  }
  for (const p of sparks) {
    const r = Math.max(0, p.life / p.maxLife), cx = worldToCanvasX(p.x), cy = worldToCanvasY(p.y), sz = p.size * (0.78 + 0.90 * r);
    if (p.gold) {
      drawCircle(ctx, cx, cy, sz * 1.75, `rgba(255,206,52,${Math.min(1, r * 0.52)})`);
      drawCircle(ctx, cx, cy, sz * 0.96, `rgba(255,248,186,${Math.min(1, r * 1.25)})`, `rgba(136,78,8,${r * 0.88})`, 1.1);
    } else {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.beginPath(); ctx.moveTo(sz * 2.2, 0); ctx.lineTo(0, sz * 0.95); ctx.lineTo(-sz * 1.5, 0); ctx.lineTo(0, -sz * 0.95); ctx.closePath();
      ctx.fillStyle = `rgba(238,252,255,${Math.min(1, r * 1.2)})`; ctx.fill(); ctx.strokeStyle = `rgba(68,148,188,${r * 0.85})`; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.restore();
    }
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
