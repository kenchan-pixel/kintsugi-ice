// Stone sprites with fixed directional shadow, rotating handle, takeout wakes, and golden measuring rings.

import { SHEET_LAYOUT, TEAM_META, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { MATCH_PHASES } from '../rules/match-ends.js';
import { clipIceRect, drawCircle, drawPill, uiFont } from './canvas-helpers.js';

export function drawSingleStone(ctx, assets, cx, cy, r, team, angle, o = {}) {
  const sz = r * 2.26, half = sz * 0.5;
  if (!o.skipShadow) {
    if (assets.stoneShadow) ctx.drawImage(assets.stoneShadow, cx - half, cy - half, sz, sz);
    else drawCircle(ctx, cx + 3, cy + 4, r, 'rgba(18,28,34,0.36)');
  }
  if (o.onSeam) {
    drawCircle(ctx, cx, cy, r + 5.5, null, 'rgba(255,212,68,0.96)', 3.5);
    drawCircle(ctx, cx, cy, r + 10, null, 'rgba(255,224,110,0.42)', 2.5);
  }
  if (assets.stoneBase) ctx.drawImage(assets.stoneBase, cx - half, cy - half, sz, sz);
  else drawCircle(ctx, cx, cy, r, '#8F969A', '#383E42', 2);

  const img = team === TEAMS.VERMILION ? assets.handleVermilion : assets.handleIndigo;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
  if (img) ctx.drawImage(img, -half, -half, sz, sz);
  else { drawCircle(ctx, 0, 0, r * 0.56, TEAM_META[team].color, TEAM_META[team].dark, 2); ctx.fillStyle = '#FFF4DC'; ctx.fillRect(0, -3, r * 0.5, 6); }
  ctx.restore();
}

export function drawAllStones(ctx, assets, state, previewStone = null) {
  const rPx = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter, active = state.stones.filter((s) => s.active);
  ctx.save(); clipIceRect(ctx);
  for (const s of active) {
    if (Math.hypot(s.vx, s.vy) < 0.25 || !s.trail || s.trail.length < 2) continue;
    if (s.id === state.activeStoneId && state.brushTrail.length > 3) continue;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const n = s.trail.length, start = Math.max(1, n - 24);
    for (let k = start; k < n; k += 1) {
      const t = (k - start + 1) / (n - start);
      ctx.beginPath(); ctx.moveTo(worldToCanvasX(s.trail[k - 1].x), worldToCanvasY(s.trail[k - 1].y)); ctx.lineTo(worldToCanvasX(s.trail[k].x), worldToCanvasY(s.trail[k].y));
      ctx.strokeStyle = s.team === TEAMS.VERMILION ? `rgba(226,56,38,${0.14 + 0.58 * t})` : `rgba(34,102,192,${0.14 + 0.58 * t})`; ctx.lineWidth = 6 + 18 * t; ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.10 + 0.52 * t})`; ctx.lineWidth = 2 + 6 * t; ctx.stroke();
    }
    ctx.restore();
  }
  for (const s of active) drawSingleStone(ctx, assets, worldToCanvasX(s.x), worldToCanvasY(s.y), rPx, s.team, s.angle, { onSeam: Boolean(s.onSeam) && Math.hypot(s.vx, s.vy) > 0.15 });
  if (previewStone) drawSingleStone(ctx, assets, worldToCanvasX(previewStone.x), worldToCanvasY(previewStone.y), rPx, previewStone.team, previewStone.angle);

  if (state.phase === MATCH_PHASES.END_SUMMARY || state.phase === MATCH_PHASES.MATCH_OVER) {
    const standing = evaluateHouseStanding(state.stones), teeX = worldToCanvasX(SHEET_LAYOUT.teeX), teeY = worldToCanvasY(0);
    for (let i = 0; i < Math.min(2, standing.rankedStones.length); i += 1) {
      const e = standing.rankedStones[i], sx = worldToCanvasX(e.stone.x), sy = worldToCanvasY(e.stone.y), cnt = i < standing.points;
      ctx.save();
      if (i === 0) {
        ctx.strokeStyle = 'rgba(242,194,48,0.90)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(teeX, teeY); ctx.lineTo(sx, sy); ctx.stroke();
        drawCircle(ctx, sx, sy, rPx + 5, null, '#F6CA48', 3.2);
      }
      ctx.setLineDash([7, 5]); drawCircle(ctx, teeX, teeY, e.distance * SHEET_LAYOUT.pxPerMeter, null, cnt ? 'rgba(232,178,36,0.94)' : 'rgba(54,78,88,0.68)', cnt ? 2.6 : 1.8); ctx.setLineDash([]);
      const bx = sx + rPx + 18, by = sy - rPx * 0.65;
      drawPill(ctx, bx - 18, by - 13, 36, 26, 7, cnt ? '#19130F' : '#31424A', cnt ? '#F5C948' : '#C2D4DA', 2.2);
      ctx.font = uiFont(900, 13.5); ctx.fillStyle = cnt ? '#FFF3BD' : '#F4F9FA'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`#${i + 1}`, bx, by + 0.5); ctx.restore();
    }
  }
  ctx.restore();
}
