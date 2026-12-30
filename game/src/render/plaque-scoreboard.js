// Top curling-club wooden lacquer flip-card scoreboard plaque: END, VERMILION vs INDIGO scores,
// remaining stones, active turn glow, and sculpted brass HAMMER emblem.
// All primary numerals & headers >= 24px at native 1280x800 so every metric stays crisp at 768x480.

import { TEAM_META, TEAMS } from '../sheet-geometry.js';
import { getRemainingStones, getThrowingTeam, MATCH_PHASES } from '../rules/match-ends.js';

export const SCOREBOARD_BUTTONS = Object.freeze([
  { id: 'mode', x: 1094, y: 14, w: 80, h: 28 },
  { id: 'sound', x: 1182, y: 14, w: 72, h: 28 },
  { id: 'menu', x: 1094, y: 48, w: 80, h: 28 },
  { id: 'reset', x: 1182, y: 48, w: 72, h: 28 },
]);

function drawHammerIcon(ctx, cx, cy, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(-0.55);
  // Warm golden aura behind hammer
  const aura = ctx.createRadialGradient(0, -2, 2, 0, -2, 16);
  aura.addColorStop(0, 'rgba(255, 218, 92, 0.34)');
  aura.addColorStop(1, 'rgba(255, 218, 92, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -2, 16, 0, Math.PI * 2);
  ctx.fill();

  // Lacquered cedar handle
  ctx.fillStyle = '#C9893E';
  ctx.strokeStyle = '#2B190B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-2.6, -2, 5.2, 16.5, 2.2);
  ctx.fill();
  ctx.stroke();

  // Sculpted 24K brass hammer head
  const hg = ctx.createLinearGradient(-10, -9, -10, 0);
  hg.addColorStop(0, '#FFF4BA');
  hg.addColorStop(0.45, '#F5C442');
  hg.addColorStop(1, '#B37A18');
  ctx.fillStyle = hg;
  ctx.strokeStyle = '#4B2F08';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-10.5, -9.5, 21, 9, 2.8);
  ctx.fill();
  ctx.stroke();

  // Crisp top glint
  ctx.fillStyle = 'rgba(255, 255, 240, 0.9)';
  ctx.fillRect(-8, -7.8, 16, 2.0);
  ctx.restore();
}

function drawPlaqueCard(ctx, x, y, w, h, borderColor, glowColor = null) {
  ctx.save();
  // Drop shadow
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 3, w, h, 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();

  // Lacquer timber vertical gradient
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#261D18');
  grad.addColorStop(0.45, '#16110E');
  grad.addColorStop(1, '#100C0A');
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fillStyle = grad;
  ctx.fill();

  if (glowColor) {
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.lineWidth = 1.9;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  // Subtle top bevel highlight
  ctx.strokeStyle = 'rgba(255, 242, 208, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 1.5);
  ctx.lineTo(x + w - 8, y + 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawFlipScoreCard(ctx, x, y, w, h, value, accentColor, isTurn) {
  drawPlaqueCard(
    ctx,
    x,
    y,
    w,
    h,
    accentColor,
    isTurn ? `${accentColor}44` : null,
  );
  ctx.save();
  // Flip-card mechanical split hinge across center
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + h * 0.5);
  ctx.lineTo(x + w - 3, y + h * 0.5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + h * 0.5 + 1.5);
  ctx.lineTo(x + w - 3, y + h * 0.5 + 1.5);
  ctx.stroke();

  ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FDF8EC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), x + w * 0.5, y + h * 0.5 + 2);
  ctx.restore();
}

function drawRemainingStonesRow(ctx, startX, y, total, remaining, color, alignRight = false) {
  const r = 6.2;
  const gap = 16;
  ctx.save();
  for (let i = 0; i < total; i += 1) {
    const idx = alignRight ? total - 1 - i : i;
    const cx = startX + idx * gap;
    const filled = i < remaining;
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, Math.PI * 2);
    if (filled) {
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#FFF0CC';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 2, y - 2, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(220, 204, 175, 0.28)';
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawPlaqueScoreboard(ctx, state, uiOptions = {}) {
  const rem = getRemainingStones(state);
  const isFinal = state.phase === MATCH_PHASES.MATCH_OVER;
  const vermScore = state.scores[TEAMS.VERMILION];
  const indScore = state.scores[TEAMS.INDIGO];
  const activeTeam = isFinal ? null : getThrowingTeam(state);

  ctx.save();

  // Artisanal Kintsugi club gold emblem (left)
  ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F6CD58';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KINTSUGI ICE', 28, 28);

  // Fine gold crack accent beneath logo
  ctx.strokeStyle = '#D9A944';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(28, 41);
  ctx.lineTo(66, 41);
  ctx.lineTo(74, 38);
  ctx.lineTo(84, 42);
  ctx.lineTo(148, 42);
  ctx.stroke();

  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(236, 218, 184, 0.78)';
  ctx.fillText('KYOTO CURLING CLUB', 28, 56);

  // END plaque card (bold >= 24px text)
  const endBoxX = 166;
  const endBoxY = 14;
  const endBoxW = 148;
  const endBoxH = 60;
  drawPlaqueCard(ctx, endBoxX, endBoxY, endBoxW, endBoxH, isFinal ? '#F6CA4C' : '#C99E4E');

  ctx.font = '900 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = isFinal ? '#FFE074' : '#FAF3E3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const endText = isFinal
    ? 'FINAL'
    : state.isExtraEnd
      ? 'EXTRA END'
      : `END ${state.currentEnd}/${state.totalEnds}`;
  ctx.fillText(endText, endBoxX + endBoxW * 0.5, endBoxY + endBoxH * 0.5 + 1);

  // Center scoreboard wood plaque: VERMILION [score] - [score] INDIGO
  const centerX = 604;
  ctx.textAlign = 'right';
  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = activeTeam === TEAMS.VERMILION ? '#FFF5E8' : '#E6DBCA';
  ctx.fillText('VERMILION', centerX - 88, 33);

  // Vermilion lacquer badge dot
  ctx.beginPath();
  ctx.arc(centerX - 246, 32, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = TEAM_META.vermilion.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFE4DC';
  ctx.stroke();

  drawRemainingStonesRow(
    ctx,
    centerX - 166,
    62,
    state.stonesPerTeam,
    rem[TEAMS.VERMILION],
    TEAM_META.vermilion.color,
    true,
  );

  // Flip score cards
  drawFlipScoreCard(ctx, centerX - 72, 13, 56, 62, vermScore, '#E04232', activeTeam === TEAMS.VERMILION);
  ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#DFBA6C';
  ctx.textAlign = 'center';
  ctx.fillText('–', centerX, 44);
  drawFlipScoreCard(ctx, centerX + 16, 13, 56, 62, indScore, '#3477D4', activeTeam === TEAMS.INDIGO);

  // Indigo side
  ctx.textAlign = 'left';
  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = activeTeam === TEAMS.INDIGO ? '#FFF5E8' : '#E6DBCA';
  ctx.fillText('INDIGO', centerX + 88, 33);

  ctx.beginPath();
  ctx.arc(centerX + 201, 32, 9.5, 0, Math.PI * 2);
  ctx.fillStyle = TEAM_META.indigo.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#D8ECFF';
  ctx.stroke();

  drawRemainingStonesRow(
    ctx,
    centerX + 94,
    62,
    state.stonesPerTeam,
    rem[TEAMS.INDIGO],
    '#3F84E0',
    false,
  );

  // Sculpted HAMMER badge plaque (unmistakable icon + team name on all 4 screenshots)
  const hamX = 836;
  const hamY = 14;
  const hamW = 242;
  const hamH = 60;
  const hamTeam = state.hammer;
  const hamMeta = TEAM_META[hamTeam];

  drawPlaqueCard(ctx, hamX, hamY, hamW, hamH, '#EBBF4E', 'rgba(235, 191, 78, 0.14)');
  drawHammerIcon(ctx, hamX + 28, hamY + 31, 1.38);

  ctx.textAlign = 'left';
  ctx.font = '800 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ECCA6E';
  ctx.fillText('HAMMER · LAST STONE', hamX + 52, hamY + 19);

  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = hamTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF';
  ctx.fillText(hamMeta.name, hamX + 52, hamY + 44);

  // Crafted timber-brass utility buttons on far right
  const btnLabels = {
    mode: state.mode === 'ai' ? 'VS AI' : '2P LOCAL',
    sound: uiOptions.muted ? 'SFX OFF' : 'SFX ON',
    menu: 'MENU',
    reset: 'RESET',
  };
  for (let i = 0; i < SCOREBOARD_BUTTONS.length; i += 1) {
    const b = SCOREBOARD_BUTTONS[i];
    const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    bg.addColorStop(0, '#322721');
    bg.addColorStop(1, '#1D1613');
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 6);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = 'rgba(222, 180, 102, 0.58)';
    ctx.stroke();
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#F3E7CE';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btnLabels[b.id], b.x + b.w * 0.5, b.y + b.h * 0.5 + 0.5);
  }

  ctx.restore();
}
