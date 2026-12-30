// Right-bottom HOUSE CAM inset: zoomed-in button view with live caliper ring & closest-stone distance readout.
// Positioned strictly outside the 12-ft house circumference so it never obscures play.

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { HOUSE_PALETTE } from './sheet-and-house.js';
import { drawSingleStone } from './stone-sprites.js';

export const HOUSE_CAM_RECT = Object.freeze({
  x: 1060,
  y: 546,
  width: 182,
  height: 178,
  headerHeight: 26,
});

export function drawHouseCamInset(ctx, assets, state) {
  const { x, y, width, height, headerHeight } = HOUSE_CAM_RECT;
  const viewX = x + 4;
  const viewY = y + headerHeight;
  const viewW = width - 8;
  const viewH = height - headerHeight - 24;
  const cx = viewX + viewW * 0.5;
  const cy = viewY + viewH * 0.5;
  const zoomPxPerMeter = 66;

  ctx.save();
  // Wooden housing card
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fillStyle = '#181311';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#C9A054';
  ctx.stroke();

  // Header label
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F5CF6B';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HOUSE CAM', x + 10, y + headerHeight * 0.5 + 1);

  // Live standing badge in header
  const standing = evaluateHouseStanding(state.stones);
  ctx.textAlign = 'right';
  if (standing.scoringTeam) {
    const meta = TEAM_META[standing.scoringTeam];
    ctx.fillStyle = standing.scoringTeam === TEAMS.VERMILION ? '#FF8F82' : '#90C4FF';
    ctx.fillText(`${meta.short} +${standing.points}`, x + width - 10, y + headerHeight * 0.5 + 1);
  } else {
    ctx.fillStyle = '#B8B0A2';
    ctx.fillText('OPEN', x + width - 10, y + headerHeight * 0.5 + 1);
  }

  // Clipped zoomed house viewport
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(viewX, viewY, viewW, viewH, 6);
  ctx.clip();

  // Bright frost background
  ctx.fillStyle = '#E8F2EE';
  ctx.fillRect(viewX, viewY, viewW, viewH);

  // Rings
  const rings = [
    { r: SHEET_LAYOUT.houseR12, fill: HOUSE_PALETTE.ring12Fill, stroke: HOUSE_PALETTE.ring12Stroke },
    { r: SHEET_LAYOUT.houseR8, fill: HOUSE_PALETTE.ring8Fill, stroke: HOUSE_PALETTE.ring8Stroke },
    { r: SHEET_LAYOUT.houseR4, fill: HOUSE_PALETTE.ring4Fill, stroke: HOUSE_PALETTE.ring4Stroke },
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

  // Crosshair
  ctx.strokeStyle = 'rgba(54, 78, 84, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(viewX, cy);
  ctx.lineTo(viewX + viewW, cy);
  ctx.moveTo(cx, viewY);
  ctx.lineTo(cx, viewY + viewH);
  ctx.stroke();

  // Caliper measurement circle around #1 stone
  if (standing.rankedStones.length > 0) {
    const best = standing.rankedStones[0];
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, best.distance * zoomPxPerMeter, 0, Math.PI * 2);
    ctx.strokeStyle = '#D99B1C';
    ctx.lineWidth = 1.8;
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
    if (Math.abs(dx) > 1.7 || Math.abs(dy) > 1.45) continue;
    drawSingleStone(ctx, assets, cx + dx * zoomPxPerMeter, cy + dy * zoomPxPerMeter, stoneR, s.team, s.angle, { skipShadow: true });
  }

  // Tiny #1 label on closest stone inside inset
  if (standing.rankedStones.length > 0) {
    const top = standing.rankedStones[0];
    const tx = cx + (top.stone.x - SHEET_LAYOUT.teeX) * zoomPxPerMeter;
    const ty = cy + top.stone.y * zoomPxPerMeter;
    ctx.font = '900 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FFF7D6';
    ctx.strokeStyle = '#181311';
    ctx.lineWidth = 2.5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('#1', tx, ty - stoneR - 6);
    ctx.fillText('#1', tx, ty - stoneR - 6);
  }

  ctx.restore();

  // Bottom distance readout strip
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#EDE2CC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (standing.rankedStones.length > 0) {
    const b1 = standing.rankedStones[0];
    const cm = Math.round(b1.distance * 100);
    const secondTxt = standing.rankedStones[1] ? ` · #2 ${Math.round(standing.rankedStones[1].distance * 100)}cm` : '';
    ctx.fillText(`#1 ${cm}cm${secondTxt}`, x + width * 0.5, y + height - 11);
  } else {
    ctx.fillText('NO STONES IN HOUSE', x + width * 0.5, y + height - 11);
  }

  ctx.restore();
}
