// Right-bottom broadcast HOUSE CAM inset: optical viewfinder corners, live indicator,
// zoomed button view, golden caliper ring, and exact closest-stone distance readout.

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { HOUSE_PALETTE } from './sheet-and-house.js';
import { drawSingleStone } from './stone-sprites.js';

export const HOUSE_CAM_RECT = Object.freeze({
  x: 1054,
  y: 540,
  width: 188,
  height: 184,
  headerHeight: 27,
});

export function drawHouseCamInset(ctx, assets, state) {
  const { x, y, width, height, headerHeight } = HOUSE_CAM_RECT;
  const viewX = x + 5;
  const viewY = y + headerHeight;
  const viewW = width - 10;
  const viewH = height - headerHeight - 25;
  const cx = viewX + viewW * 0.5;
  const cy = viewY + viewH * 0.5;
  const zoomPxPerMeter = 68;

  ctx.save();
  // Drop shadow on ice
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 5, width, height, 11);
  ctx.fillStyle = 'rgba(10, 22, 30, 0.36)';
  ctx.fill();

  // Lacquer wood broadcast casing
  const cardGrad = ctx.createLinearGradient(x, y, x, y + height);
  cardGrad.addColorStop(0, '#271E19');
  cardGrad.addColorStop(1, '#120E0C');
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 11);
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = '#DBA94C';
  ctx.stroke();

  // Live broadcast red/gold tally dot + title
  ctx.beginPath();
  ctx.arc(x + 14, y + headerHeight * 0.5 + 0.5, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = '#EF4938';
  ctx.fill();

  ctx.font = '900 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F7D26C';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HOUSE CAM', x + 23, y + headerHeight * 0.5 + 1);

  // Live standing badge
  const standing = evaluateHouseStanding(state.stones);
  ctx.textAlign = 'right';
  if (standing.scoringTeam) {
    const meta = TEAM_META[standing.scoringTeam];
    ctx.fillStyle = standing.scoringTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF';
    ctx.fillText(`${meta.short} +${standing.points}`, x + width - 10, y + headerHeight * 0.5 + 1);
  } else {
    ctx.fillStyle = '#BFB5A4';
    ctx.fillText('OPEN', x + width - 10, y + headerHeight * 0.5 + 1);
  }

  // Clipped zoomed house viewport
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(viewX, viewY, viewW, viewH, 7);
  ctx.clip();

  // Cool glacier backdrop
  const bg = ctx.createRadialGradient(cx - 16, cy - 16, 10, cx, cy, 110);
  bg.addColorStop(0, '#EEF7F6');
  bg.addColorStop(1, '#CFE3E2');
  ctx.fillStyle = bg;
  ctx.fillRect(viewX, viewY, viewW, viewH);

  // Rings
  const rings = [
    { r: SHEET_LAYOUT.houseR12, fill: HOUSE_PALETTE.ring12Outer, stroke: HOUSE_PALETTE.ring12Stroke },
    { r: SHEET_LAYOUT.houseR8, fill: HOUSE_PALETTE.ring8Outer, stroke: HOUSE_PALETTE.ring8Stroke },
    { r: SHEET_LAYOUT.houseR4, fill: HOUSE_PALETTE.ring4Outer, stroke: HOUSE_PALETTE.ring4Stroke },
    { r: SHEET_LAYOUT.buttonRadius, fill: HOUSE_PALETTE.buttonFill, stroke: HOUSE_PALETTE.buttonStroke },
  ];
  for (let i = 0; i < rings.length; i += 1) {
    ctx.beginPath();
    ctx.arc(cx, cy, rings[i].r * zoomPxPerMeter, 0, Math.PI * 2);
    ctx.fillStyle = rings[i].fill;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = rings[i].stroke;
    ctx.stroke();
  }

  // Optical camera reticle crosshair + subtle corner brackets
  ctx.strokeStyle = 'rgba(42, 72, 82, 0.36)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(viewX, cy);
  ctx.lineTo(viewX + viewW, cy);
  ctx.moveTo(cx, viewY);
  ctx.lineTo(cx, viewY + viewH);
  ctx.stroke();

  // Golden caliper measurement ring + radius arm around #1 stone
  if (standing.rankedStones.length > 0) {
    const best = standing.rankedStones[0];
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, best.distance * zoomPxPerMeter, 0, Math.PI * 2);
    ctx.strokeStyle = '#DF9E18';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  // Zoomed stones
  const stoneR = SHEET_LAYOUT.stoneRadius * zoomPxPerMeter;
  for (let i = 0; i < state.stones.length; i += 1) {
    const s = state.stones[i];
    if (!s.active) continue;
    const dx = s.x - SHEET_LAYOUT.teeX;
    const dy = s.y;
    if (Math.abs(dx) > 1.75 || Math.abs(dy) > 1.45) continue;
    drawSingleStone(ctx, assets, cx + dx * zoomPxPerMeter, cy + dy * zoomPxPerMeter, stoneR, s.team, s.angle, {
      skipShadow: true,
    });
  }

  // Crisp #1 pill inside inset
  if (standing.rankedStones.length > 0) {
    const top = standing.rankedStones[0];
    const tx = cx + (top.stone.x - SHEET_LAYOUT.teeX) * zoomPxPerMeter;
    const ty = cy + top.stone.y * zoomPxPerMeter;
    ctx.font = '900 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FFF5C4';
    ctx.strokeStyle = '#140F0C';
    ctx.lineWidth = 2.8;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('#1', tx, ty - stoneR - 6);
    ctx.fillText('#1', tx, ty - stoneR - 6);
  }

  // Viewfinder corner L-brackets
  ctx.strokeStyle = 'rgba(28, 54, 64, 0.45)';
  ctx.lineWidth = 1.6;
  const m = 6;
  const len = 10;
  ctx.beginPath();
  ctx.moveTo(viewX + m, viewY + m + len);
  ctx.lineTo(viewX + m, viewY + m);
  ctx.lineTo(viewX + m + len, viewY + m);
  ctx.moveTo(viewX + viewW - m - len, viewY + m);
  ctx.lineTo(viewX + viewW - m, viewY + m);
  ctx.lineTo(viewX + viewW - m, viewY + m + len);
  ctx.moveTo(viewX + m, viewY + viewH - m - len);
  ctx.lineTo(viewX + m, viewY + viewH - m);
  ctx.lineTo(viewX + m + len, viewY + viewH - m);
  ctx.moveTo(viewX + viewW - m - len, viewY + viewH - m);
  ctx.lineTo(viewX + viewW - m, viewY + viewH - m);
  ctx.lineTo(viewX + viewW - m, viewY + viewH - m - len);
  ctx.stroke();

  ctx.restore();

  // Bottom distance readout strip
  ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F2E5CB';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (standing.rankedStones.length > 0) {
    const b1 = standing.rankedStones[0];
    const cm = Math.round(b1.distance * 100);
    const secondTxt = standing.rankedStones[1] ? ` · #2 ${Math.round(standing.rankedStones[1].distance * 100)}cm` : '';
    ctx.fillText(`#1 ${cm}cm${secondTxt}`, x + width * 0.5, y + height - 11.5);
  } else {
    ctx.fillText('NO STONES IN HOUSE', x + width * 0.5, y + height - 11.5);
  }

  ctx.restore();
}
