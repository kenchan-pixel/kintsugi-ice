// Authentic curling-club wooden flip-card Linescore scoreboard (Ends 1-8 + TOTAL + remaining rocks + brass HAMMER emblem).
// Designed in the sport's true spirit while keeping END, TOTAL scores, and HAMMER ultra-legible at 768x480.

import { TEAM_META, TEAMS } from '../sheet-geometry.js';
import { getRemainingStones, getThrowingTeam, MATCH_PHASES } from '../rules/match-ends.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
const fnt = (w, px) => `${w} ${px}px ${FONT}`;

export const SCOREBOARD_BUTTONS = Object.freeze([
  { id: 'camera', x: 1054, y: 14, w: 60, h: 62 },
  { id: 'mode', x: 1120, y: 14, w: 68, h: 28 },
  { id: 'sound', x: 1194, y: 14, w: 66, h: 28 },
  { id: 'menu', x: 1120, y: 48, w: 68, h: 28 },
  { id: 'reset', x: 1194, y: 48, w: 66, h: 28 },
]);

export function drawPlaqueScoreboard(ctx, state, uiOptions = {}) {
  const rem = getRemainingStones(state);
  const isFinal = state.phase === MATCH_PHASES.MATCH_OVER;
  const activeTeam = isFinal ? null : getThrowingTeam(state);

  ctx.save();
  ctx.font = fnt(900, 17.5);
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

  ctx.font = fnt(700, 10.5);
  ctx.fillStyle = 'rgba(236, 218, 184, 0.78)';
  ctx.fillText('KYOTO CURLING CLUB', 24, 55);

  drawPlaqueCard(ctx, 156, 12, 132, 64, isFinal ? '#F6CA4C' : '#C99E4E');
  ctx.font = fnt(900, 26);
  ctx.fillStyle = isFinal ? '#FFE074' : '#FAF3E3';
  ctx.textAlign = 'center';
  ctx.fillText(isFinal ? 'FINAL' : state.isExtraEnd ? 'EXTRA' : `END ${state.currentEnd}/${state.totalEnds}`, 222, 45);

  const boardX = 298;
  const boardY = 10;
  const boardW = 528;
  const boardH = 68;
  drawPlaqueCard(ctx, boardX, boardY, boardW, boardH, '#C89E4F');

  const cols = Math.min(8, Math.max(6, state.totalEnds));
  const gridX = boardX + 148;
  const totalColW = 64;
  const cellW = (boardW - 148 - totalColW - 6) / cols;
  const rowH = (boardH - 20) * 0.5;
  const row1Y = boardY + 18;
  const row2Y = row1Y + rowH;

  ctx.font = fnt(800, 10);
  ctx.textAlign = 'center';
  for (let c = 0; c < cols; c += 1) {
    ctx.fillStyle = !isFinal && c + 1 === state.currentEnd ? '#FFE484' : '#BFA36D';
    ctx.fillText(String(c + 1), gridX + c * cellW + cellW * 0.5, boardY + 9);
  }
  ctx.fillStyle = '#F7D26A';
  ctx.fillText('TOT', boardX + boardW - totalColW * 0.5 - 3, boardY + 9);

  ctx.strokeStyle = 'rgba(224, 184, 102, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(boardX + 8, row2Y);
  ctx.lineTo(boardX + boardW - 8, row2Y);
  ctx.stroke();

  const shared = { boardX, rowH, gridX, cellW, cols, totalX: boardX + boardW - totalColW - 3, totalW: totalColW, totalStones: state.stonesPerTeam, state, isFinal };
  drawTeamLinescoreRow(ctx, { ...shared, rowY: row1Y, team: TEAMS.VERMILION, label: 'VERMILION', dotColor: TEAM_META.vermilion.color, dotStroke: '#FFE2D8', totalScore: state.scores[TEAMS.VERMILION], remaining: rem[TEAMS.VERMILION], isActive: activeTeam === TEAMS.VERMILION });
  drawTeamLinescoreRow(ctx, { ...shared, rowY: row2Y, team: TEAMS.INDIGO, label: 'INDIGO', dotColor: '#2B6EC8', dotStroke: '#D8ECFF', totalScore: state.scores[TEAMS.INDIGO], remaining: rem[TEAMS.INDIGO], isActive: activeTeam === TEAMS.INDIGO });

  const displayTeam = isFinal && state.winner ? state.winner : state.hammer;
  drawPlaqueCard(ctx, 834, 12, 212, 64, '#EBBF4E', 'rgba(235, 191, 78, 0.14)');
  drawHammerIcon(ctx, 860, 45, 1.35);
  ctx.textAlign = 'left';
  ctx.font = fnt(800, 10.5);
  ctx.fillStyle = '#ECCA6E';
  ctx.fillText(isFinal ? 'FINAL · WINNER' : 'HAMMER · LAST STONE', 882, 32);
  ctx.font = fnt(900, 22.5);
  ctx.fillStyle = displayTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF';
  ctx.fillText(TEAM_META[displayTeam].name, 882, 58);

  const btnLabels = {
    camera: uiOptions.cameraLabel ?? 'FULL',
    mode: state.mode === 'ai' ? 'VS AI' : '2P',
    sound: uiOptions.muted ? 'SFX OFF' : 'SFX ON',
    menu: 'MENU',
    reset: 'RESET',
  };
  for (let i = 0; i < SCOREBOARD_BUTTONS.length; i += 1) {
    const b = SCOREBOARD_BUTTONS[i];
    const isCam = b.id === 'camera';
    const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    bg.addColorStop(0, isCam && btnLabels.camera !== 'FULL' ? '#3B2C16' : '#322721');
    bg.addColorStop(1, '#1D1613');
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 6);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = isCam ? 1.5 : 1.3;
    ctx.strokeStyle = isCam && btnLabels.camera !== 'FULL' ? '#F5CA58' : 'rgba(222, 180, 102, 0.58)';
    ctx.stroke();
    ctx.textAlign = 'center';
    if (isCam) {
      ctx.font = fnt(800, 9.5);
      ctx.fillStyle = '#D9BE84';
      ctx.fillText('CAM [C]', b.x + b.w * 0.5, b.y + 20);
      ctx.font = fnt(900, 12.5);
      ctx.fillStyle = '#FFE48C';
      ctx.fillText(btnLabels.camera, b.x + b.w * 0.5, b.y + 42);
    } else {
      ctx.font = fnt(800, 10.5);
      ctx.fillStyle = '#F3E7CE';
      ctx.fillText(btnLabels[b.id], b.x + b.w * 0.5, b.y + b.h * 0.5 + 0.5);
    }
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
