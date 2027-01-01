// Broadcast HOUSE CAM inset: zoomed button view, golden caliper ring, and exact distance readout.

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { HOUSE_PALETTE } from './sheet-and-house.js';
import { drawSingleStone } from './stone-sprites.js';
import { drawCircle, fillLacquerCard, uiFont } from './canvas-helpers.js';

export const HOUSE_CAM_RECT = Object.freeze({ x: 1054, y: 540, width: 188, height: 184, headerHeight: 27 });

export function drawHouseCamInset(ctx, assets, state) {
  const { x, y, width: w, height: h, headerHeight: hh } = HOUSE_CAM_RECT;
  const vx = x + 5, vy = y + hh, vw = w - 10, vh = h - hh - 25, cx = vx + vw * 0.5, cy = vy + vh * 0.5, zoom = 68;
  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 11, '#DBA94C');
  drawCircle(ctx, x + 14, y + hh * 0.5 + 0.5, 3.8, '#EF4938');
  ctx.font = uiFont(900, 12.5); ctx.fillStyle = '#F7D26C'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('HOUSE CAM', x + 23, y + hh * 0.5 + 1);

  const st = evaluateHouseStanding(state.stones);
  ctx.textAlign = 'right';
  ctx.fillStyle = st.scoringTeam ? (st.scoringTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF') : '#BFB5A4';
  ctx.fillText(st.scoringTeam ? `${TEAM_META[st.scoringTeam].short} +${st.points}` : 'OPEN', x + w - 10, y + hh * 0.5 + 1);

  ctx.save(); ctx.beginPath(); ctx.roundRect(vx, vy, vw, vh, 7); ctx.clip();
  const bg = ctx.createRadialGradient(cx - 16, cy - 16, 10, cx, cy, 110);
  bg.addColorStop(0, '#EEF7F6'); bg.addColorStop(1, '#CFE3E2');
  ctx.fillStyle = bg; ctx.fillRect(vx, vy, vw, vh);
  for (const [r, fill, stroke] of [[SHEET_LAYOUT.houseR12, HOUSE_PALETTE.ring12Outer, HOUSE_PALETTE.ring12Stroke], [SHEET_LAYOUT.houseR8, HOUSE_PALETTE.ring8Outer, HOUSE_PALETTE.ring8Stroke], [SHEET_LAYOUT.houseR4, HOUSE_PALETTE.ring4Outer, HOUSE_PALETTE.ring4Stroke], [SHEET_LAYOUT.buttonRadius, HOUSE_PALETTE.buttonFill, HOUSE_PALETTE.buttonStroke]]) drawCircle(ctx, cx, cy, r * zoom, fill, stroke, 1.4);

  ctx.strokeStyle = 'rgba(42,72,82,0.36)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(vx, cy); ctx.lineTo(vx + vw, cy); ctx.moveTo(cx, vy); ctx.lineTo(cx, vy + vh); ctx.stroke();
  if (st.rankedStones.length > 0) { ctx.save(); ctx.setLineDash([4, 3]); drawCircle(ctx, cx, cy, st.rankedStones[0].distance * zoom, null, '#DF9E18', 2); ctx.restore(); }

  const stoneR = SHEET_LAYOUT.stoneRadius * zoom;
  for (const s of state.stones) {
    if (!s.active) continue;
    const dx = s.x - SHEET_LAYOUT.teeX;
    if (Math.abs(dx) <= 1.75 && Math.abs(s.y) <= 1.45) drawSingleStone(ctx, assets, cx + dx * zoom, cy + s.y * zoom, stoneR, s.team, s.angle, { skipShadow: true });
  }
  if (st.rankedStones.length > 0) {
    const top = st.rankedStones[0], tx = cx + (top.stone.x - SHEET_LAYOUT.teeX) * zoom, ty = cy + top.stone.y * zoom;
    ctx.font = uiFont(900, 10.5); ctx.fillStyle = '#FFF5C4'; ctx.strokeStyle = '#140F0C'; ctx.lineWidth = 2.8; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText('#1', tx, ty - stoneR - 6); ctx.fillText('#1', tx, ty - stoneR - 6);
  }
  ctx.strokeStyle = 'rgba(28,54,64,0.45)'; ctx.lineWidth = 1.6; ctx.beginPath();
  for (const [bx, by, sx, sy] of [[vx + 6, vy + 6, 1, 1], [vx + vw - 6, vy + 6, -1, 1], [vx + 6, vy + vh - 6, 1, -1], [vx + vw - 6, vy + vh - 6, -1, -1]]) { ctx.moveTo(bx, by + sy * 10); ctx.lineTo(bx, by); ctx.lineTo(bx + sx * 10, by); }
  ctx.stroke(); ctx.restore();

  ctx.font = uiFont(800, 11); ctx.fillStyle = '#F2E5CB'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(st.rankedStones.length > 0 ? `#1 ${Math.round(st.rankedStones[0].distance * 100)}cm${st.rankedStones[1] ? ` · #2 ${Math.round(st.rankedStones[1].distance * 100)}cm` : ''}` : 'NO STONES IN HOUSE', x + w * 0.5, y + h - 11.5);
  ctx.restore();
}
