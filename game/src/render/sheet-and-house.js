// Renders deep celadon-glacier ice, Kyoto curling-hall frost-etched crest, translucent house rings (ABOVE gold seams),
// overhead warm-lantern ice reflections, and loads locally baked procedural sprites.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { samplePebbleWearFriction } from '../physics/pebble-wear-and-split-clock.js';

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

export async function loadBakedAssets() {
  const manifest = {
    iceSurface: './assets/ice-surface.webp',
    rinkFrame: './assets/rink-frame.webp',
    stoneShadow: './assets/stone-shadow.png',
    stoneBase: './assets/stone-base.png',
    handleVermilion: './assets/handle-vermilion.png',
    handleIndigo: './assets/handle-indigo.png',
  };
  const entries = Object.entries(manifest);
  const imgs = await Promise.all(
    entries.map(
      ([, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        }),
    ),
  );
  const assets = {};
  for (let i = 0; i < entries.length; i += 1) assets[entries[i][0]] = imgs[i];
  return assets;
}

export function drawIceBackdrop(ctx, assets, currentEnd = 1) {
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

  const teeY = worldToCanvasY(0);
  const hogX = worldToCanvasX(SHEET_LAYOUT.hogX);

  // Subtle authentic late-end pebble-wear frost sheen along well-traveled draw lanes
  const wearDelta = Math.max(0, samplePebbleWearFriction(currentEnd) - 1.0);
  if (wearDelta > 0.002) {
    const wearAlpha = Math.min(0.24, wearDelta * 4.2);
    for (const laneY of [teeY - 72, teeY, teeY + 72]) {
      const wg = ctx.createLinearGradient(hogX, laneY - 26, hogX, laneY + 26);
      wg.addColorStop(0, 'rgba(255, 255, 255, 0)');
      wg.addColorStop(0.5, `rgba(218, 238, 246, ${wearAlpha})`);
      wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = wg;
      ctx.fillRect(hogX, laneY - 26, worldToCanvasX(SHEET_LAYOUT.teeX) - hogX + 40, 52);
    }
  }

  // Subtle warm Kyoto hall overhead skylight reflections across the left & center pebbled ice
  for (const band of [
    { x: hogX + 120, w: 180, a: 0.10 },
    { x: hogX + 430, w: 220, a: 0.08 },
  ]) {
    const g = ctx.createLinearGradient(band.x, iceY, band.x + band.w, iceY + iceHeight);
    g.addColorStop(0, `rgba(255, 246, 224, ${band.a})`);
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
    g.addColorStop(1, `rgba(255, 246, 224, ${band.a * 0.7})`);
    ctx.fillStyle = g;
    ctx.fillRect(band.x - 40, iceY, band.w + 80, iceHeight);
  }

  // Refined frost-etched Kyoto Curling Hall Kamon crest beneath left-center ice (intentional championship decal)
  drawKyotoIceCrest(ctx, hogX + 245, teeY);

  // Under-ice sheet typography
  ctx.font = '900 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(64, 112, 122, 0.13)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHEET 01', hogX + 34, iceY + 58);

  ctx.font = '800 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(64, 112, 122, 0.18)';
  ctx.fillText('KINTSUGI CURLING CLUB · KYOTO ICE HALL', hogX + 36, iceY + 80);

  // Frosted edge rime & playable side-rail boundary lines
  const topBound = worldToCanvasY(-SHEET_LAYOUT.halfWidth);
  const botBound = worldToCanvasY(SHEET_LAYOUT.halfWidth);
  ctx.strokeStyle = 'rgba(54, 92, 102, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(iceX, topBound);
  ctx.lineTo(iceX + iceWidth, topBound);
  ctx.moveTo(iceX, botBound);
  ctx.lineTo(iceX + iceWidth, botBound);
  ctx.stroke();

  const topGrad = ctx.createLinearGradient(0, iceY, 0, topBound);
  topGrad.addColorStop(0, 'rgba(26, 56, 70, 0.22)');
  topGrad.addColorStop(1, 'rgba(26, 56, 70, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(iceX, iceY, iceWidth, topBound - iceY);

  const botGrad = ctx.createLinearGradient(0, botBound, 0, iceY + iceHeight);
  botGrad.addColorStop(0, 'rgba(26, 56, 70, 0)');
  botGrad.addColorStop(1, 'rgba(26, 56, 70, 0.22)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(iceX, botBound, iceWidth, iceY + iceHeight - botBound);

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

  // 12-ft celadon jade ring (painted strictly ABOVE gold seams)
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

  // 4-ft warm ochre ring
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

  // Compass tick marks on 12-ft ring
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

  ctx.beginPath();
  ctx.arc(teeX, teeY, rBtn - 4.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(206, 162, 66, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Regulation sheet lines
  ctx.strokeStyle = HOUSE_PALETTE.guideLine;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(iceX + 12, teeY);
  ctx.lineTo(backX + 30, teeY);
  ctx.moveTo(teeX, iceY + 10);
  ctx.lineTo(teeX, iceY + iceHeight - 10);
  ctx.stroke();

  ctx.strokeStyle = HOUSE_PALETTE.backLine;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(backX, iceY + 8);
  ctx.lineTo(backX, iceY + iceHeight - 8);
  ctx.stroke();

  // Far Hog line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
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

  // Crafted wooden & rubber hack footholds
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

  // Glossy overhead arena specular sheen across the house & ice
  const sheen = ctx.createLinearGradient(teeX - 380, iceY, teeX + 260, iceY + iceHeight);
  sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.38, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(0.47, 'rgba(255, 255, 255, 0.04)');
  sheen.addColorStop(0.68, 'rgba(255, 248, 230, 0.12)');
  sheen.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(iceX, iceY, iceWidth, iceHeight);

  // Regulation stamps
  ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(40, 68, 76, 0.72)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('HOG LINE', hogX + 9, iceY + 22);
  ctx.fillText('TEE', teeX + 7, iceY + 22);
  ctx.fillText('BACK', backX + 7, iceY + 22);

  // Button crosshair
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

function drawKyotoIceCrest(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(58, 112, 122, 0.13)';
  ctx.lineWidth = 1.8;

  // Outer championship ice-ring decal
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle 8-point Kyoto geometric kamon diamond star etched beneath the ice
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54);
  }
  ctx.stroke();

  // Delicate nested rotated squares (kamon motif)
  for (const rot of [0, Math.PI / 4]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeRect(-27, -27, 54, 54);
    ctx.restore();
  }

  // Subtle pale gold-ice center stone emblem inside crest
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(184, 142, 62, 0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
