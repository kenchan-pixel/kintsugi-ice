// Shared typography, ice clipping, and lacquered brass card/pill/circle helpers.

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const UI_FONT = '"Segoe UI", system-ui, sans-serif';
export const uiFont = (weight, px) => `${weight} ${px}px ${UI_FONT}`;

export function clipIceRect(ctx) {
  ctx.beginPath(); ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight); ctx.clip();
}

export function drawCircle(ctx, x, y, r, fill, stroke, lw = 1.5) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function drawPill(ctx, x, y, w, h, r, fill, stroke, lw = 1.4) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

export function fillLacquerCard(ctx, x, y, w, h, r, border) {
  drawPill(ctx, x + 3, y + 5, w, h, r, 'rgba(10,22,30,0.34)');
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, 'rgba(38,29,24,0.96)'); g.addColorStop(1, 'rgba(18,14,11,0.96)');
  drawPill(ctx, x, y, w, h, r, g, border, 2);
  ctx.strokeStyle = 'rgba(255,242,206,0.16)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + r, y + 1.5); ctx.lineTo(x + w - r, y + 1.5); ctx.stroke();
}
