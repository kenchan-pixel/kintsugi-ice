// Multi-venue Heritage Rink ice, multiplied under-ice depth rings, and baked AAA asset loader.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { samplePebbleWearFriction } from '../physics/pebble-wear-and-split-clock.js';
import { getHeritageRinkById } from '../rules/heritage-rinks.js';
import { clipIceRect, drawCircle, uiFont } from './canvas-helpers.js';

export const HOUSE_PALETTE = Object.freeze({
  ring12Outer: 'rgba(84,158,142,0.44)', ring12Inner: 'rgba(132,196,180,0.34)', ring12Stroke: '#2F6E60',
  ring8Outer: 'rgba(244,250,250,0.80)', ring8Inner: 'rgba(232,244,242,0.72)', ring8Stroke: '#8CAEA7',
  ring4Outer: 'rgba(214,156,98,0.58)', ring4Inner: 'rgba(232,184,126,0.48)', ring4Stroke: '#9A6332',
  buttonFill: '#FCFDFD', buttonStroke: '#3E555B', hogLine: '#2B4852', guideLine: 'rgba(46,76,86,0.40)', backLine: '#345058',
});

export async function loadBakedAssets() {
  const m = {
    iceSurface: './assets/ice-surface.webp', rinkFrame: './assets/rink-frame.webp',
    arenaKyoto3d: './assets/arena-kyoto-3d.webp', arenaHokkaido3d: './assets/arena-hokkaido-3d.webp', arenaSapporo3d: './assets/arena-sapporo-3d.webp',
    stone3dVermilion: './assets/stone-3d-vermilion.png', stone3dIndigo: './assets/stone-3d-indigo.png',
    sweeperIndigoLeft: './assets/sweeper-indigo-left.png', sweeperIndigoRight: './assets/sweeper-indigo-right.png',
    sweeperVermilionLeft: './assets/sweeper-vermilion-left.png', sweeperVermilionRight: './assets/sweeper-vermilion-right.png',
    stoneTopVermilion: './assets/stone-topdown-vermilion.png', stoneTopIndigo: './assets/stone-topdown-indigo.png', bonspielTrophy: './assets/bonspiel-trophy.png',
  };
  const entries = Object.entries(m);
  const imgs = await Promise.all(entries.map(([, src]) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; })));
  return Object.fromEntries(entries.map(([k], i) => [k, imgs[i]]));
}

export function drawIceBackdrop(ctx, assets, currentEnd = 1, rinkId = 'kyoto') {
  const { iceX, iceY, iceWidth: W, iceHeight: H } = SHEET_LAYOUT, rink = getHeritageRinkById(rinkId);
  if (assets.iceSurface) ctx.drawImage(assets.iceSurface, iceX, iceY, W, H); else { ctx.fillStyle = '#DDF0ED'; ctx.fillRect(iceX, iceY, W, H); }
  ctx.save(); clipIceRect(ctx);
  if (rink.iceTint) { ctx.fillStyle = rink.iceTint; ctx.fillRect(iceX, iceY, W, H); }
  if (rink.railGlow) {
    for (const [lx, ly] of [[iceX, iceY], [iceX + W, iceY], [iceX, iceY + H], [iceX + W, iceY + H]]) {
      const lg = ctx.createRadialGradient(lx, ly, 12, lx, ly, 310); lg.addColorStop(0, rink.railGlow); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.fillRect(iceX, iceY, W, H);
    }
  }
  const teeY = worldToCanvasY(0), hogX = worldToCanvasX(SHEET_LAYOUT.hogX);
  const wear = Math.max(0, (samplePebbleWearFriction(currentEnd) - 1) * rink.pebbleWearScale);
  if (wear > 0.002) {
    const a = Math.min(0.24, wear * 4.2);
    for (const ly of [teeY - 72, teeY, teeY + 72]) {
      const wg = ctx.createLinearGradient(hogX, ly - 26, hogX, ly + 26); wg.addColorStop(0, 'rgba(255,255,255,0)'); wg.addColorStop(0.5, `rgba(218,238,246,${a})`); wg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wg; ctx.fillRect(hogX, ly - 26, worldToCanvasX(SHEET_LAYOUT.teeX) - hogX + 40, 52);
    }
  }
  drawKyotoIceCrest(ctx, hogX + 245, teeY, rink.crestColor);
  ctx.font = uiFont(900, 32); ctx.fillStyle = rink.crestColor; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('SHEET 01', hogX + 34, iceY + 58); ctx.font = uiFont(800, 12.5); ctx.fillText(`KINTSUGI CURLING CLUB · ${rink.name}`, hogX + 36, iceY + 80);
  const topB = worldToCanvasY(-SHEET_LAYOUT.halfWidth), botB = worldToCanvasY(SHEET_LAYOUT.halfWidth);
  ctx.strokeStyle = 'rgba(54,92,102,0.24)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(iceX, topB); ctx.lineTo(iceX + W, topB); ctx.moveTo(iceX, botB); ctx.lineTo(iceX + W, botB); ctx.stroke();
  ctx.restore();
}

export function drawHouseAndLines(ctx) {
  const { iceX, iceY, iceWidth: W, iceHeight: H, pxPerMeter: ppm } = SHEET_LAYOUT;
  const teeX = worldToCanvasX(SHEET_LAYOUT.teeX), teeY = worldToCanvasY(0), hogX = worldToCanvasX(SHEET_LAYOUT.hogX), backX = worldToCanvasX(SHEET_LAYOUT.backX), hackX = worldToCanvasX(SHEET_LAYOUT.deliveryX);
  ctx.save(); clipIceRect(ctx);
  const r12 = SHEET_LAYOUT.houseR12 * ppm;
  drawCircle(ctx, teeX + 3, teeY + 4, r12 + 2, 'rgba(18,46,56,0.08)');
  const ring = (radM, inner, outer, stroke, lw, shift, mult) => {
    const r = radM * ppm, g = ctx.createRadialGradient(teeX - shift, teeY - shift, r * 0.15, teeX, teeY, r);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    ctx.save(); if (mult) ctx.globalCompositeOperation = 'multiply'; drawCircle(ctx, teeX, teeY, r, g); ctx.restore();
    drawCircle(ctx, teeX, teeY, r, null, stroke, lw);
  };
  ring(SHEET_LAYOUT.houseR12, HOUSE_PALETTE.ring12Inner, HOUSE_PALETTE.ring12Outer, HOUSE_PALETTE.ring12Stroke, 2.6, 30, true);
  drawCircle(ctx, teeX, teeY, r12 - 5, null, 'rgba(224,184,98,0.34)', 1.1);
  ring(SHEET_LAYOUT.houseR8, HOUSE_PALETTE.ring8Outer, HOUSE_PALETTE.ring8Inner, HOUSE_PALETTE.ring8Stroke, 2, 20, false);
  ring(SHEET_LAYOUT.houseR4, HOUSE_PALETTE.ring4Inner, HOUSE_PALETTE.ring4Outer, HOUSE_PALETTE.ring4Stroke, 2.2, 10, true);
  const rBtn = SHEET_LAYOUT.buttonRadius * ppm;
  drawCircle(ctx, teeX, teeY, rBtn, HOUSE_PALETTE.buttonFill, HOUSE_PALETTE.buttonStroke, 2);
  drawCircle(ctx, teeX, teeY, rBtn - 4.5, null, 'rgba(206,162,66,0.55)', 1.1);

  ctx.strokeStyle = HOUSE_PALETTE.guideLine; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(iceX + 12, teeY); ctx.lineTo(backX + 30, teeY); ctx.moveTo(teeX, iceY + 10); ctx.lineTo(teeX, iceY + H - 10); ctx.stroke();
  ctx.strokeStyle = HOUSE_PALETTE.backLine; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(backX, iceY + 8); ctx.lineTo(backX, iceY + H - 8); ctx.stroke();
  for (const [col, lw] of [['rgba(255,255,255,0.58)', 8], [HOUSE_PALETTE.hogLine, 4.6]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(hogX, iceY + 4); ctx.lineTo(hogX, iceY + H - 4); ctx.stroke(); }
  for (const sy of [teeY - 24, teeY + 12]) { ctx.fillStyle = '#33251D'; ctx.strokeStyle = '#C9A052'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(hackX - 28, sy, 21, 12, 3); ctx.fill(); ctx.stroke(); }
  ctx.font = uiFont(800, 11); ctx.fillStyle = 'rgba(40,68,76,0.72)'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('HOG LINE', hogX + 9, iceY + 22); ctx.fillText('TEE', teeX + 7, iceY + 22); ctx.fillText('BACK', backX + 7, iceY + 22);
  ctx.strokeStyle = 'rgba(40,62,70,0.58)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(teeX - 8, teeY); ctx.lineTo(teeX + 8, teeY); ctx.moveTo(teeX, teeY - 8); ctx.lineTo(teeX, teeY + 8); ctx.stroke();
  ctx.restore();
}

export function drawRinkFrame(ctx, assets, rinkId = 'kyoto') {
  const { canvasWidth: W, canvasHeight: H, iceX, iceY, iceWidth, iceHeight } = SHEET_LAYOUT;
  if (assets.rinkFrame) ctx.drawImage(assets.rinkFrame, 0, 0, W, H);
  else { ctx.save(); ctx.strokeStyle = '#1C1614'; ctx.lineWidth = 32; ctx.strokeRect(16, 94, W - 32, H - 134); ctx.restore(); }
  const glaze = rinkId === 'sapporo' ? 'rgba(12,28,64,0.56)' : rinkId === 'hokkaido' ? 'rgba(18,62,88,0.44)' : rinkId === 'kanazawa' ? 'rgba(92,62,12,0.28)' : null;
  if (!glaze) return;
  ctx.save(); ctx.fillStyle = glaze;
  ctx.fillRect(0, 0, W, iceY); ctx.fillRect(0, iceY + iceHeight, W, H - (iceY + iceHeight));
  ctx.fillRect(0, iceY, iceX, iceHeight); ctx.fillRect(iceX + iceWidth, iceY, W - (iceX + iceWidth), iceHeight);
  ctx.restore();
}

function drawKyotoIceCrest(ctx, cx, cy, stroke = 'rgba(58,112,122,0.13)') {
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = stroke; ctx.lineWidth = 1.8;
  drawCircle(ctx, 0, 0, 68, null, stroke, 1.8); drawCircle(ctx, 0, 0, 56, null, stroke, 1.8);
  ctx.beginPath(); for (let i = 0; i < 8; i += 1) { const a = (i * Math.PI) / 4; ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); } ctx.stroke();
  drawCircle(ctx, 0, 0, 14, null, 'rgba(184,142,62,0.18)', 2); ctx.restore();
}
