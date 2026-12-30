// Renders deep celadon-glacier ice, sub-ice club markings, translucent layered house rings (ABOVE gold seams),
// overhead arena glass-ice specular reflections, and the crafted Shou Sugi Ban wood frame.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

export const HOUSE_PALETTE = Object.freeze({
  ring12Outer: 'rgba(84, 158, 142, 0.44)',
  ring12Inner: 'rgba(132, 196, 180, 0.34)',
  ring12Stroke: '#2F6E60',
  ring8Outer: 'rgba(244, 250, 250, 0.80)',
  ring8Inner: 'rgba(232, 244, 242, 0.72)',
  ring8Stroke: '#8CAEA7',
  ring4Outer: 'rgba(214, 156, 98, 0.58)',
  ring4Inner: 'rgba(232, 184, 126, 0.48)',
  ring4Stroke: '#9A6332',
  buttonFill: '#FCFDFD',
  buttonStroke: '#3E555B',
  hogLine: '#2B4852',
  guideLine: 'rgba(46, 76, 86, 0.40)',
  backLine: '#345058',
});

export function drawIceBackdrop(ctx, assets) {
  const { iceX, iceY, iceWidth, iceHeight } = SHEET_LAYOUT;
  if (assets.iceSurface) {
    ctx.drawImage(assets.iceSurface, iceX, iceY, iceWidth, iceHeight);
  } else {
    ctx.fillStyle = '#DDF0ED';
    ctx.fillRect(iceX, iceY, iceWidth, iceHeight);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(iceX, iceY, iceWidth, iceHeight);
  ctx.clip();

  // Subtle frozen under-ice rink emblem & sheet watermark (gives genuine arena depth)
  const teeY = worldToCanvasY(0);
  const hogX = worldToCanvasX(SHEET_LAYOUT.hogX);
  ctx.font = '900 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(72, 118, 126, 0.11)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHEET 01', hogX + 36, iceY + 62);

  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(72, 118, 126, 0.16)';
  ctx.fillText('KINTSUGI CURLING CLUB · KYOTO ICE HALL', hogX + 38, iceY + 86);

  // Subtle side-rail boundary lines & frost cushions
  const topBound = worldToCanvasY(-SHEET_LAYOUT.halfWidth);
  const botBound = worldToCanvasY(SHEET_LAYOUT.halfWidth);
  ctx.strokeStyle = 'rgba(54, 92, 102, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(iceX, topBound);
  ctx.lineTo(iceX + iceWidth, topBound);
  ctx.moveTo(iceX, botBound);
  ctx.lineTo(iceX + iceWidth, botBound);
  ctx.stroke();

  // Subtle recessed frozen lane rails
  const topGrad = ctx.createLinearGradient(0, iceY, 0, topBound);
  topGrad.addColorStop(0, 'rgba(34, 62, 74, 0.18)');
  topGrad.addColorStop(1, 'rgba(34, 62, 74, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(iceX, iceY, iceWidth, topBound - iceY);

  const botGrad = ctx.createLinearGradient(0, botBound, 0, iceY + iceHeight);
  botGrad.addColorStop(0, 'rgba(34, 62, 74, 0)');
  botGrad.addColorStop(1, 'rgba(34, 62, 74, 0.18)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(iceX, botBound, iceWidth, iceY + iceHeight - botBound);

  // Subtle subtle center-ice crest watermark
  ctx.strokeStyle = 'rgba(84, 130, 136, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hogX + 260, teeY, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hogX + 260, teeY, 50, 0, Math.PI * 2);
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

  // 12-ft celadon jade ring (rich translucent under-ice gradient, drawn strictly ABOVE gold seams)
  const r12 = SHEET_LAYOUT.houseR12 * pxPerMeter;
  const g12 = ctx.createRadialGradient(teeX - 30, teeY - 30, r12 * 0.2, teeX, teeY, r12);
  g12.addColorStop(0, HOUSE_PALETTE.ring12Inner);
  g12.addColorStop(1, HOUSE_PALETTE.ring12Outer);
  ctx.beginPath();
  ctx.arc(teeX, teeY, r12, 0, Math.PI * 2);
  ctx.fillStyle = g12;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = HOUSE_PALETTE.ring12Stroke;
  ctx.stroke();

  // Subtle decorative brass hairline just inside 12-ft edge
  ctx.beginPath();
  ctx.arc(teeX, teeY, r12 - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(224, 184, 98, 0.34)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // 8-ft porcelain white ring
  const r8 = SHEET_LAYOUT.houseR8 * pxPerMeter;
  const g8 = ctx.createRadialGradient(teeX - 20, teeY - 20, r8 * 0.15, teeX, teeY, r8);
  g8.addColorStop(0, HOUSE_PALETTE.ring8Outer);
  g8.addColorStop(1, HOUSE_PALETTE.ring8Inner);
  ctx.beginPath();
  ctx.arc(teeX, teeY, r8, 0, Math.PI * 2);
  ctx.fillStyle = g8;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = HOUSE_PALETTE.ring8Stroke;
  ctx.stroke();

  // 4-ft warm ochre ring (distinct from vermilion/indigo stones and 24K gold seams)
  const r4 = SHEET_LAYOUT.houseR4 * pxPerMeter;
  const g4 = ctx.createRadialGradient(teeX - 10, teeY - 10, r4 * 0.1, teeX, teeY, r4);
  g4.addColorStop(0, HOUSE_PALETTE.ring4Inner);
  g4.addColorStop(1, HOUSE_PALETTE.ring4Outer);
  ctx.beginPath();
  ctx.arc(teeX, teeY, r4, 0, Math.PI * 2);
  ctx.fillStyle = g4;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = HOUSE_PALETTE.ring4Stroke;
  ctx.stroke();

  // Fine compass tick marks at 45-degree intervals on 8-ft & 12-ft rings
  ctx.strokeStyle = 'rgba(47, 100, 92, 0.28)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(teeX + Math.cos(a) * (r12 - 10), teeY + Math.sin(a) * (r12 - 10));
    ctx.lineTo(teeX + Math.cos(a) * r12, teeY + Math.sin(a) * r12);
    ctx.stroke();
  }

  // Button
  const rBtn = SHEET_LAYOUT.buttonRadius * pxPerMeter;
  ctx.beginPath();
  ctx.arc(teeX, teeY, rBtn, 0, Math.PI * 2);
  ctx.fillStyle = HOUSE_PALETTE.buttonFill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = HOUSE_PALETTE.buttonStroke;
  ctx.stroke();

  // Fine gold ring emblem inside button
  ctx.beginPath();
  ctx.arc(teeX, teeY, rBtn - 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(206, 162, 66, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Center line across sheet
  ctx.strokeStyle = HOUSE_PALETTE.guideLine;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(iceX + 12, teeY);
  ctx.lineTo(backX + 30, teeY);
  ctx.stroke();

  // Tee line
  ctx.beginPath();
  ctx.moveTo(teeX, iceY + 10);
  ctx.lineTo(teeX, iceY + iceHeight - 10);
  ctx.stroke();

  // Back line
  ctx.strokeStyle = HOUSE_PALETTE.backLine;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(backX, iceY + 8);
  ctx.lineTo(backX, iceY + iceHeight - 8);
  ctx.stroke();

  // Far Hog line (crisp dark regulation band with fine twin frost highlight)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(hogX, iceY + 4);
  ctx.lineTo(hogX, iceY + iceHeight - 4);
  ctx.stroke();
  ctx.strokeStyle = HOUSE_PALETTE.hogLine;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(hogX, iceY + 4);
  ctx.lineTo(hogX, iceY + iceHeight - 4);
  ctx.stroke();

  // Crafted wooden & rubber hack footholds at delivery origin
  for (const sy of [teeY - 24, teeY + 12]) {
    ctx.fillStyle = 'rgba(20, 32, 38, 0.28)';
    ctx.beginPath();
    ctx.roundRect(hackX - 27, sy + 2, 22, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#33251D';
    ctx.strokeStyle = '#C9A052';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(hackX - 28, sy, 21, 12, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Glossy overhead skylight specular sheen sweeping diagonally over the ice & house (gives wet-ice depth)
  const sheen = ctx.createLinearGradient(teeX - 380, iceY, teeX + 260, iceY + iceHeight);
  sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.38, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(0.47, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(0.68, 'rgba(255, 248, 230, 0.11)');
  sheen.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(iceX, iceY, iceWidth, iceHeight);

  // Subtle crisp regulation line stamps
  ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(40, 68, 76, 0.72)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('HOG LINE', hogX + 9, iceY + 22);
  ctx.fillText('TEE', teeX + 7, iceY + 22);
  ctx.fillText('BACK', backX + 7, iceY + 22);

  // Crisp button crosshair
  ctx.strokeStyle = 'rgba(40, 62, 70, 0.58)';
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
