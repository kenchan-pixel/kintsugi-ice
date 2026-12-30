// Top curling-club wooden flip-card scoreboard plaque: END, VERMILION vs INDIGO scores, remaining stones, and clear HAMMER emblem.
// All primary numerals & headers >= 24px at native 1280x800 so every metric stays crisp at 768x480.

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { getRemainingStones, MATCH_PHASES } from '../rules/match-ends.js';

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
  // Wooden handle
  ctx.fillStyle = '#C98F49';
  ctx.strokeStyle = '#332010';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-2.5, -2, 5, 16, 2);
  ctx.fill();
  ctx.stroke();
  // Golden brass hammer head
  ctx.fillStyle = '#F7CA4E';
  ctx.strokeStyle = '#5C3B0A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-10, -9, 20, 8.5, 2.5);
  ctx.fill();
  ctx.stroke();
  // Top highlight
  ctx.fillStyle = '#FFF6C8';
  ctx.fillRect(-8, -7.5, 16, 2.2);
  ctx.restore();
}

function drawFlipScoreCard(ctx, x, y, w, h, value, accentColor) {
  ctx.save();
  // Card body
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fillStyle = '#120F0E';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  // Subtle flip-card hinge line across center
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + h * 0.5);
  ctx.lineTo(x + w - 3, y + h * 0.5);
  ctx.stroke();

  ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FCF7EB';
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
      ctx.strokeStyle = '#F5EAD2';
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(220, 204, 175, 0.34)';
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

  ctx.save();

  // Brand emblem + END flip card (left)
  ctx.font = '900 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F3C754';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KINTSUGI ICE', 28, 28);

  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(232, 214, 182, 0.72)';
  ctx.fillText('CURLING CLUB', 28, 50);

  // END plaque card (bold >= 24px text)
  const endBoxX = 166;
  const endBoxY = 14;
  const endBoxW = 148;
  const endBoxH = 60;
  ctx.beginPath();
  ctx.roundRect(endBoxX, endBoxY, endBoxW, endBoxH, 8);
  ctx.fillStyle = '#14100E';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#B8924C';
  ctx.stroke();

  ctx.font = '800 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = isFinal ? '#F8CE57' : '#FAF3E3';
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
  // Vermilion side
  ctx.textAlign = 'right';
  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FAF2E4';
  ctx.fillText('VERMILION', centerX - 88, 33);

  // Team color badge dot
  ctx.beginPath();
  ctx.arc(centerX - 246, 32, 9, 0, Math.PI * 2);
  ctx.fillStyle = TEAM_META.vermilion.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFE2D8';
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

  // Score flip cards
  drawFlipScoreCard(ctx, centerX - 72, 13, 56, 62, vermScore, '#D93829');
  ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#D2B378';
  ctx.textAlign = 'center';
  ctx.fillText('–', centerX, 44);
  drawFlipScoreCard(ctx, centerX + 16, 13, 56, 62, indScore, '#2C6CC4');

  // Indigo side
  ctx.textAlign = 'left';
  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FAF2E4';
  ctx.fillText('INDIGO', centerX + 88, 33);

  ctx.beginPath();
  ctx.arc(centerX + 201, 32, 9, 0, Math.PI * 2);
  ctx.fillStyle = TEAM_META.indigo.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#D6E8FF';
  ctx.stroke();

  drawRemainingStonesRow(
    ctx,
    centerX + 94,
    62,
    state.stonesPerTeam,
    rem[TEAMS.INDIGO],
    '#3B7DD8',
    false,
  );

  // HAMMER badge plaque (unmistakable icon + team name on all 4 screenshots)
  const hamX = 836;
  const hamY = 14;
  const hamW = 242;
  const hamH = 60;
  const hamTeam = state.hammer;
  const hamMeta = TEAM_META[hamTeam];

  ctx.beginPath();
  ctx.roundRect(hamX, hamY, hamW, hamH, 8);
  ctx.fillStyle = '#15110E';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E6B949';
  ctx.stroke();

  drawHammerIcon(ctx, hamX + 26, hamY + 30, 1.35);

  ctx.textAlign = 'left';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#E8C56E';
  ctx.fillText('HAMMER', hamX + 48, hamY + 19);

  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = hamTeam === TEAMS.VERMILION ? '#FF8B7E' : '#8DC2FF';
  ctx.fillText(hamMeta.name, hamX + 48, hamY + 44);

  // Compact utility controls on far right
  const btnLabels = {
    mode: state.mode === 'ai' ? 'VS AI' : '2P LOCAL',
    sound: uiOptions.muted ? 'SFX OFF' : 'SFX ON',
    menu: 'MENU',
    reset: 'RESET',
  };
  for (let i = 0; i < SCOREBOARD_BUTTONS.length; i += 1) {
    const b = SCOREBOARD_BUTTONS[i];
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 6);
    ctx.fillStyle = '#251E1A';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(204, 166, 94, 0.52)';
    ctx.stroke();
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#EFE4CE';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btnLabels[b.id], b.x + b.w * 0.5, b.y + b.h * 0.5 + 0.5);
  }

  ctx.restore();
}
