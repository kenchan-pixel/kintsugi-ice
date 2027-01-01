// Silky melted-frost brush ribbon and articulated top-down curler sweeping ahead of the stone.

import { TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { clipIceRect, drawCircle, drawPill } from './canvas-helpers.js';

export function drawBrushTrailAndBroom(ctx, state) {
  const trail = state.brushTrail;
  ctx.save(); clipIceRect(ctx);
  if (trail?.length >= 2) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const trace = () => { ctx.beginPath(); ctx.moveTo(worldToCanvasX(trail[0].x), worldToCanvasY(trail[0].y)); for (let i = 1; i < trail.length; i += 1) ctx.lineTo(worldToCanvasX(trail[i].x), worldToCanvasY(trail[i].y)); };
    const ax = worldToCanvasX(trail[0].x), ay = worldToCanvasY(trail[0].y), bx = worldToCanvasX(trail[trail.length - 1].x), by = worldToCanvasY(trail[trail.length - 1].y);
    for (const [lw, c0, c1, c2] of [
      [30, 'rgba(54,152,206,0.14)', 'rgba(66,166,222,0.34)', 'rgba(78,186,240,0.56)'],
      [19, 'rgba(168,228,252,0.28)', 'rgba(186,238,255,0.62)', 'rgba(218,248,255,0.88)'],
      [9.5, 'rgba(255,255,255,0.48)', 'rgba(255,255,255,0.86)', 'rgba(255,255,255,0.99)'],
    ]) {
      const g = ctx.createLinearGradient(ax, ay, bx, by); g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
      trace(); ctx.strokeStyle = g; ctx.lineWidth = lw; ctx.stroke();
    }
    const seamPts = trail.filter((p) => p.onSeam);
    if (seamPts.length >= 3) {
      ctx.beginPath(); ctx.moveTo(worldToCanvasX(seamPts[0].x), worldToCanvasY(seamPts[0].y));
      for (let i = 1; i < seamPts.length; i += 1) ctx.lineTo(worldToCanvasX(seamPts[i].x), worldToCanvasY(seamPts[i].y));
      ctx.strokeStyle = 'rgba(255,206,48,0.34)'; ctx.lineWidth = 13; ctx.stroke();
      ctx.strokeStyle = '#E8A30C'; ctx.lineWidth = 3.8; ctx.stroke();
    }
    for (let i = 4; i < trail.length; i += 4) {
      const pt = trail[i], side = i % 8 === 0 ? 1 : -1, sp = 10 + ((i * 17) % 10) * 1.1;
      drawCircle(ctx, worldToCanvasX(pt.x) - pt.uy * side * sp, worldToCanvasY(pt.y) + pt.ux * side * sp, 1.3 + (i % 3) * 0.55, `rgba(255,255,255,${0.35 + 0.52 * (i / (trail.length - 1))})`);
    }
  }
  if (state.isSweeping && state.activeStoneId !== null) {
    const s = state.stones.find((st) => st.id === state.activeStoneId);
    const spd = s?.active ? Math.hypot(s.vx, s.vy) : 0;
    if (spd > 0.1) drawArticulatedSweeper(ctx, worldToCanvasX(s.x) + (s.vx / spd) * 18, worldToCanvasY(s.y) + (s.vy / spd) * 18, Math.atan2(s.vy, s.vx), s.team, state.sweepTimeSec * 24);
  }
  ctx.restore();
}

function drawArticulatedSweeper(ctx, x, y, heading, team, ph) {
  const isV = team === TEAMS.VERMILION, jacket = isV ? '#B82E22' : '#1A457C', dark = isV ? '#5E130C' : '#0B203E', hi = isV ? '#E25848' : '#356EB8';
  ctx.save(); ctx.translate(x, y); ctx.rotate(heading);
  const tx = 12, ty = -58, px = 36 + Math.sin(ph) * 3, py = Math.sin(ph) * 7;
  ctx.fillStyle = 'rgba(14,34,48,0.22)'; ctx.beginPath(); ctx.ellipse(tx + 2, ty + 7, 22, 14, 0.18, 0, Math.PI * 2); ctx.fill();
  drawPill(ctx, tx - 20, ty - 8, 12, 6, 3, '#1E2226', '#D4DCE2', 1.1); drawPill(ctx, tx + 8, ty - 12, 12, 6, 3, '#1E2226', '#D4DCE2', 1.1);
  ctx.save(); ctx.translate(px, py);
  const puff = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  puff.addColorStop(0, 'rgba(255,255,255,0.94)'); puff.addColorStop(0.55, 'rgba(164,232,255,0.50)'); puff.addColorStop(1, 'rgba(164,232,255,0)');
  drawCircle(ctx, 0, 0, 26, puff);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 19, -0.55, 0.55); ctx.moveTo(-10, -14); ctx.lineTo(-4, -19); ctx.moveTo(-10, 14); ctx.lineTo(-4, 19); ctx.stroke();
  drawPill(ctx, -5, -17, 10, 34, 4, '#172C3D', '#F6FCFF', 1.8); ctx.restore();

  const lx = tx + 16, ly = ty + 24, hx = tx - 4, hy = ty + 13;
  ctx.lineCap = 'round';
  for (const [col, lw, ox, oy] of [['rgba(14,30,42,0.24)', 5.4, 2, 4], ['#8C5824', 5.2, -5, -5], ['#F2CF7C', 1.8, -4, -4]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(hx + ox, hy + oy); ctx.lineTo(px + (ox > 0 ? 2 : 0), py + (oy > 0 ? 4 : 0)); ctx.stroke();
  }
  ctx.strokeStyle = jacket; ctx.lineWidth = 7.4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(tx + 12, ty + 4); ctx.lineTo(tx + 18, ty + 14); ctx.lineTo(lx, ly); ctx.moveTo(tx - 11, ty + 5); ctx.lineTo(tx - 12, ty + 14); ctx.lineTo(hx, hy); ctx.stroke();
  drawCircle(ctx, lx, ly, 4, '#1C1B1A', '#F0C758', 1.2); drawCircle(ctx, hx, hy, 3.8, '#1C1B1A', '#F0C758', 1.2);
  ctx.translate(tx, ty); ctx.rotate(0.28);
  drawPill(ctx, -16, -9, 32, 18, 8, jacket, dark, 2); drawPill(ctx, -13, -7, 26, 6, 3, hi);
  ctx.strokeStyle = '#F5CF62'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
  drawCircle(ctx, 2, 3, 7.6, '#1F1A17', '#F3E5C8', 1.6);
  ctx.restore();
}
