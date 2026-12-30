// Renders the celadon-frost ice surface, layered house rings (drawn strictly ABOVE gold seams),
// crisp curling regulation lines, and the shou sugi ban charred-cedar rink frame.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

export const HOUSE_PALETTE = Object.freeze({
  ring12Fill: 'rgba(116, 178, 159, 0.42)',
  ring12Stroke: '#3F7D6C',
  ring8Fill: 'rgba(246, 250, 249, 0.78)',
  ring8Stroke: '#9EBAB2',
  ring4Fill: 'rgba(216, 165, 114, 0.56)',
  ring4Stroke: '#A6703E',
  buttonFill: '#FFFFFF',
  buttonStroke: '#4D5F63',
  hogLine: '#3B565E',
  guideLine: 'rgba(56, 82, 90, 0.44)',
  backLine: '#425A61',
});

export function drawIceBackdrop(ctx, assets) {
  const { iceX, iceY, iceWidth, iceHeight } = SHEET_LAYOUT;
  if (assets.iceSurface) {
    ctx.drawImage(assets.iceSurface, iceX, iceY, iceWidth, iceHeight);
  } else {
    ctx.fillStyle = '#E6F0EC';
    ctx.fillRect(iceX, iceY, iceWidth, iceHeight);
  }

  // Subtle playable side-rail boundary guide lines
  const topBound = worldToCanvasY(-SHEET_LAYOUT.halfWidth);
  const botBound = worldToCanvasY(SHEET_LAYOUT.halfWidth);
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 102, 108, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(iceX, topBound);
  ctx.lineTo(iceX + iceWidth, topBound);
  ctx.moveTo(iceX, botBound);
  ctx.lineTo(iceX + iceWidth, botBound);
  ctx.stroke();
  ctx.restore();
}

export function drawHouseAndLines(ctx) {
  const { iceX, iceY, iceWidth, iceHeight, pxPerMeter } = SHEET_LAYOUT;
  const teeX = worldToCanvasX(SHEET_LAYOUT.teeX);
  const teeY = worldToCanvasY(0);
  const hogX = worldToCanvasX(SHEET_LAYOUT.hogX);
  const backX = worldToCanvasX(SHEET_LAYOUT.backX);
  const hackX = worldToCanvasX(SHEET_LAYOUT.deliveryX);

  ctx.save();
  ctx.beginPath();
  ctx.rect(iceX, iceY, iceWidth, iceHeight);
  ctx.clip();

  // 12-ft celadon jade ring (painted above gold seams for crisp visual hierarchy)
  ctx.beginPath();
  ctx.arc(teeX, teeY, SHEET_LAYOUT.houseR12 * pxPerMeter, 0, Math.PI * 2);
  ctx.fillStyle = HOUSE_PALETTE.ring12Fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = HOUSE_PALETTE.ring12Stroke;
  ctx.stroke();

  // 8-ft porcelain white ring
  ctx.beginPath();
  ctx.arc(teeX, teeY, SHEET_LAYOUT.houseR8 * pxPerMeter, 0, Math.PI * 2);
  ctx.fillStyle = HOUSE_PALETTE.ring8Fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = HOUSE_PALETTE.ring8Stroke;
  ctx.stroke();

  // 4-ft warm ochre ring (distinct from vermilion, indigo, and 24K gold seams)
  ctx.beginPath();
  ctx.arc(teeX, teeY, SHEET_LAYOUT.houseR4 * pxPerMeter, 0, Math.PI * 2);
  ctx.fillStyle = HOUSE_PALETTE.ring4Fill;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = HOUSE_PALETTE.ring4Stroke;
  ctx.stroke();

  // Button
  ctx.beginPath();
  ctx.arc(teeX, teeY, SHEET_LAYOUT.buttonRadius * pxPerMeter, 0, Math.PI * 2);
  ctx.fillStyle = HOUSE_PALETTE.buttonFill;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = HOUSE_PALETTE.buttonStroke;
  ctx.stroke();

  // Center line across sheet
  ctx.strokeStyle = HOUSE_PALETTE.guideLine;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(iceX + 12, teeY);
  ctx.lineTo(backX + 26, teeY);
  ctx.stroke();

  // Tee line
  ctx.beginPath();
  ctx.moveTo(teeX, iceY + 10);
  ctx.lineTo(teeX, iceY + iceHeight - 10);
  ctx.stroke();

  // Back line
  ctx.strokeStyle = HOUSE_PALETTE.backLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(backX, iceY + 8);
  ctx.lineTo(backX, iceY + iceHeight - 8);
  ctx.stroke();

  // Far Hog line (bold regulation band)
  ctx.strokeStyle = HOUSE_PALETTE.hogLine;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hogX, iceY + 4);
  ctx.lineTo(hogX, iceY + iceHeight - 4);
  ctx.stroke();

  // Subtle hack footholds at delivery origin
  ctx.fillStyle = 'rgba(42, 54, 58, 0.42)';
  ctx.fillRect(hackX - 24, teeY - 22, 16, 10);
  ctx.fillRect(hackX - 24, teeY + 12, 16, 10);

  // Subtle crisp line stamps
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(48, 72, 78, 0.68)';
  ctx.textAlign = 'left';
  ctx.fillText('HOG LINE', hogX + 8, iceY + 22);
  ctx.fillText('TEE', teeX + 6, iceY + 22);
  ctx.fillText('BACK', backX + 6, iceY + 22);

  // Crisp button crosshair
  ctx.strokeStyle = 'rgba(44, 62, 68, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(teeX - 8, teeY);
  ctx.lineTo(teeX + 8, teeY);
  ctx.moveTo(teeX, teeY - 8);
  ctx.lineTo(teeX, teeY + 8);
  ctx.stroke();

  ctx.restore();
}

export function drawRinkFrame(ctx, assets) {
  if (assets.rinkFrame) {
    ctx.drawImage(assets.rinkFrame, 0, 0, SHEET_LAYOUT.canvasWidth, SHEET_LAYOUT.canvasHeight);
    return;
  }
  ctx.save();
  ctx.strokeStyle = '#1C1614';
  ctx.lineWidth = 32;
  ctx.strokeRect(16, 94, SHEET_LAYOUT.canvasWidth - 32, SHEET_LAYOUT.canvasHeight - 134);
  ctx.restore();
}
