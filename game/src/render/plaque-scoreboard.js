// Authentic curling-club wooden flip-card Linescore scoreboard (Ends 1-8 + TOTAL + remaining rocks + brass HAMMER emblem).
// Designed in the sport's true spirit while keeping END, TOTAL scores, and HAMMER ultra-legible at 768x480.

import { TEAM_META, TEAMS } from '../sheet-geometry.js';
import { getRemainingStones, getThrowingTeam, MATCH_PHASES } from '../rules/match-ends.js';

export const SCOREBOARD_BUTTONS = Object.freeze([
  { id: 'mode', x: 1094, y: 14, w: 80, h: 28 },
  { id: 'sound', x: 1182, y: 14, w: 72, h: 28 },
  { id: 'menu', x: 1094, y: 48, w: 80, h: 28 },
  { id: 'reset', x: 1182, y: 48, w: 72, h: 28 },
]);

export function drawPlaqueScoreboard(ctx, state, uiOptions = {}) {
  const rem = getRemainingStones(state);
  const isFinal = state.phase === MATCH_PHASES.MATCH_OVER;
  const vermScore = state.scores[TEAMS.VERMILION];
  const indScore = state.scores[TEAMS.INDIGO];
  const activeTeam = isFinal ? null : getThrowingTeam(state);

  ctx.save();

  // 1. Artisanal club emblem (far left)
  ctx.font = '900 17.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F6CD58';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('KINTSUGI ICE', 24, 27);

  ctx.strokeStyle = '#D9A944';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(24, 40);
  ctx.lineTo(62, 40);
  ctx.lineTo(70, 37);
  ctx.lineTo(80, 41);
  ctx.lineTo(142, 41);
  ctx.stroke();

  ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(236, 218, 184, 0.78)';
  ctx.fillText('KYOTO CURLING CLUB', 24, 55);

  // 2. END flip plaque (large >= 25px)
  const endBoxX = 156;
  const endBoxY = 12;
  const endBoxW = 132;
  const endBoxH = 64;
  drawPlaqueCard(ctx, endBoxX, endBoxY, endBoxW, endBoxH, isFinal ? '#F6CA4C' : '#C99E4E');

  ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = isFinal ? '#FFE074' : '#FAF3E3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const endText = isFinal
    ? 'FINAL'
    : state.isExtraEnd
      ? 'EXTRA'
      : `END ${state.currentEnd}/${state.totalEnds}`;
  ctx.fillText(endText, endBoxX + endBoxW * 0.5, endBoxY + endBoxH * 0.5 + 1);

  // 3. Authentic Club Linescore Flip-Card Board (Ends 1..N + TOTAL + Remaining Rocks)
  const boardX = 298;
  const boardY = 10;
  const boardW = 528;
  const boardH = 68;
  drawPlaqueCard(ctx, boardX, boardY, boardW, boardH, '#C89E4F');

  const cols = Math.min(8, Math.max(6, state.totalEnds));
  const nameColW = 148;
  const totalColW = 64;
  const gridX = boardX + nameColW;
  const gridW = boardW - nameColW - totalColW - 6;
  const cellW = gridW / cols;
  const headerH = 16;
  const rowH = (boardH - headerH - 4) * 0.5;
  const row1Y = boardY + headerH + 2;
  const row2Y = row1Y + rowH;

  // Column header strip (1 2 3 4 5 6 7 8 | TOT)
  ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#CFAF6E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let c = 0; c < cols; c += 1) {
    const cx = gridX + c * cellW + cellW * 0.5;
    const isCurrent = !isFinal && c + 1 === state.currentEnd;
    ctx.fillStyle = isCurrent ? '#FFE484' : '#BFA36D';
    ctx.fillText(String(c + 1), cx, boardY + 9);
  }
  ctx.fillStyle = '#F7D26A';
  ctx.fillText('TOT', boardX + boardW - totalColW * 0.5 - 3, boardY + 9);

  // Subtle row divider
  ctx.strokeStyle = 'rgba(224, 184, 102, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(boardX + 8, row2Y);
  ctx.lineTo(boardX + boardW - 8, row2Y);
  ctx.stroke();

  // Team rows (Vermilion top, Indigo bottom)
  drawTeamLinescoreRow(ctx, {
    boardX,
    rowY: row1Y,
    rowH,
    gridX,
    cellW,
    cols,
    totalX: boardX + boardW - totalColW - 3,
    totalW: totalColW,
    team: TEAMS.VERMILION,
    label: 'VERMILION',
    dotColor: TEAM_META.vermilion.color,
    dotStroke: '#FFE2D8',
    totalScore: vermScore,
    remaining: rem[TEAMS.VERMILION],
    totalStones: state.stonesPerTeam,
    isActive: activeTeam === TEAMS.VERMILION,
    state,
    isFinal,
  });

  drawTeamLinescoreRow(ctx, {
    boardX,
    rowY: row2Y,
    rowH,
    gridX,
    cellW,
    cols,
    totalX: boardX + boardW - totalColW - 3,
    totalW: totalColW,
    team: TEAMS.INDIGO,
    label: 'INDIGO',
    dotColor: '#2B6EC8',
    dotStroke: '#D8ECFF',
    totalScore: indScore,
    remaining: rem[TEAMS.INDIGO],
    totalStones: state.stonesPerTeam,
    isActive: activeTeam === TEAMS.INDIGO,
    state,
    isFinal,
  });

  // 4. Sculpted HAMMER badge plaque (shows active last-stone holder during play; winning hammer result on FINAL)
  const hamX = 836;
  const hamY = 12;
  const hamW = 246;
  const hamH = 64;
  const displayTeam = isFinal && state.winner ? state.winner : state.hammer;
  const displayMeta = TEAM_META[displayTeam];

  drawPlaqueCard(ctx, hamX, hamY, hamW, hamH, '#EBBF4E', 'rgba(235, 191, 78, 0.14)');
  drawHammerIcon(ctx, hamX + 28, hamY + 33, 1.42);

  ctx.textAlign = 'left';
  ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ECCA6E';
  ctx.fillText(isFinal ? 'FINAL · HAMMER WINNER' : 'HAMMER · LAST STONE', hamX + 52, hamY + 20);

  ctx.font = '900 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = displayTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF';
  ctx.fillText(displayMeta.name, hamX + 52, hamY + 46);

  // 5. Compact utility controls on far right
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

function drawTeamLinescoreRow(ctx, opts) {
  const {
    boardX,
    rowY,
    rowH,
    gridX,
    cellW,
    cols,
    totalX,
    totalW,
    team,
    label,
    dotColor,
    dotStroke,
    totalScore,
    remaining,
    totalStones,
    isActive,
    state,
    isFinal,
  } = opts;
  const midY = rowY + rowH * 0.5;

  // Subtle highlight strip for active throwing team
  if (isActive) {
    ctx.fillStyle = team === TEAMS.VERMILION ? 'rgba(217, 56, 41, 0.14)' : 'rgba(43, 110, 200, 0.16)';
    ctx.fillRect(boardX + 4, rowY + 1, gridX - boardX - 6, rowH - 2);
  }

  // Team dot
  ctx.beginPath();
  ctx.arc(boardX + 16, midY - 3, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = dotColor;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = dotStroke;
  ctx.stroke();

  // Team name
  ctx.font = '900 13.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = isActive ? '#FFF9ED' : '#E7DAC4';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, boardX + 27, midY - 4);

  // Remaining stones row (up to 8 crisp high-contrast stone pips directly beneath team name)
  const pipCount = Math.min(8, totalStones);
  for (let i = 0; i < pipCount; i += 1) {
    const px = boardX + 30 + i * 11.5;
    const py = rowY + rowH - 4.5;
    const hasRock = i < remaining;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = hasRock ? dotColor : 'rgba(255, 255, 255, 0.10)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = hasRock ? '#FFF2CE' : 'rgba(220, 200, 165, 0.34)';
    ctx.stroke();
  }

  // Per-end score flip cells (1..8)
  for (let c = 0; c < cols; c += 1) {
    const endNum = c + 1;
    const cx = gridX + c * cellW;
    const hist = state.endHistory.find((e) => e.end === endNum);
    const isCurrent = !isFinal && endNum === state.currentEnd;

    // Cell tile background
    ctx.beginPath();
    ctx.roundRect(cx + 2, rowY + 2, cellW - 4, rowH - 4, 4);
    if (hist && hist.scoringTeam === team && hist.points > 0) {
      ctx.fillStyle = team === TEAMS.VERMILION ? 'rgba(217, 56, 41, 0.34)' : 'rgba(43, 110, 200, 0.36)';
    } else if (isCurrent) {
      ctx.fillStyle = 'rgba(244, 202, 86, 0.12)';
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    }
    ctx.fill();

    if (isCurrent) {
      ctx.strokeStyle = 'rgba(244, 202, 86, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (hist) {
      const pts = hist.scoringTeam === team ? hist.points : 0;
      ctx.font = pts > 0 ? '900 14.5px "Segoe UI", system-ui, sans-serif' : '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = pts > 0 ? '#FFF9E8' : 'rgba(210, 198, 176, 0.45)';
      ctx.fillText(String(pts), cx + cellW * 0.5, midY + 0.5);
    } else if (isCurrent) {
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#F6CF62';
      ctx.fillText('•', cx + cellW * 0.5, midY);
    }
  }

  // Prominent TOTAL flip card (bold 22px+ crisp numeral per row)
  ctx.beginPath();
  ctx.roundRect(totalX + 4, rowY + 1.5, totalW - 8, rowH - 3, 5);
  ctx.fillStyle = '#0F0B0A';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = dotColor;
  ctx.stroke();

  ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FFFDF6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(totalScore), totalX + totalW * 0.5, midY + 1);
}

function drawHammerIcon(ctx, cx, cy, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(-0.55);
  const aura = ctx.createRadialGradient(0, -2, 2, 0, -2, 16);
  aura.addColorStop(0, 'rgba(255, 218, 92, 0.36)');
  aura.addColorStop(1, 'rgba(255, 218, 92, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -2, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#C9893E';
  ctx.strokeStyle = '#2B190B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-2.6, -2, 5.2, 16.5, 2.2);
  ctx.fill();
  ctx.stroke();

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

  ctx.fillStyle = 'rgba(255, 255, 240, 0.9)';
  ctx.fillRect(-8, -7.8, 16, 2.0);
  ctx.restore();
}

function drawPlaqueCard(ctx, x, y, w, h, borderColor, glowColor = null) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 3, w, h, 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();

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

  ctx.strokeStyle = 'rgba(255, 242, 208, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 1.5);
  ctx.lineTo(x + w - 8, y + 1.5);
  ctx.stroke();
  ctx.restore();
}
