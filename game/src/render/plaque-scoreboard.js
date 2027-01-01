// Club scoreboard: giant instant-read [4] - [4] score boxes, 8-stone pips, END & HAMMER plaques, and CAM [C] toggle.

import { TEAM_META, TEAMS } from '../sheet-geometry.js';
import { getRemainingStones, getThrowingTeam, MATCH_PHASES } from '../rules/match-ends.js';
import { getHeritageRinkById } from '../rules/heritage-rinks.js';
import { getTeamShotPct } from '../rules/tour-career-and-telemetry.js';
import { drawCircle, drawPill, uiFont as fnt } from './canvas-helpers.js';

export const SCOREBOARD_BUTTONS = Object.freeze([
  { id: 'camera', x: 1054, y: 14, w: 62, h: 62 }, { id: 'mode', x: 1122, y: 14, w: 66, h: 28 },
  { id: 'sound', x: 1194, y: 14, w: 66, h: 28 }, { id: 'menu', x: 1122, y: 48, w: 66, h: 28 }, { id: 'reset', x: 1194, y: 48, w: 66, h: 28 },
]);

export function drawPlaqueScoreboard(ctx, state, ui = {}) {
  const rem = getRemainingStones(state), isFinal = state.phase === MATCH_PHASES.MATCH_OVER;
  const active = isFinal ? null : getThrowingTeam(state), rink = getHeritageRinkById(state.rinkId);
  ctx.save();
  ctx.font = fnt(900, 17.5); ctx.fillStyle = '#F6CD58'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('KINTSUGI ICE', 22, 27);
  ctx.strokeStyle = '#D9A944'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(22, 40); ctx.lineTo(60, 40); ctx.lineTo(68, 37); ctx.lineTo(78, 41); ctx.lineTo(140, 41); ctx.stroke();
  ctx.font = fnt(700, 10.2); ctx.fillStyle = 'rgba(236,218,184,0.88)'; ctx.fillText(rink.subtitle || rink.name, 22, 55);

  drawPlaqueCard(ctx, 156, 12, 134, 64, isFinal ? '#F6CA4C' : '#C99E4E');
  ctx.font = fnt(900, 26); ctx.fillStyle = isFinal ? '#FFE074' : '#FAF3E3'; ctx.textAlign = 'center';
  ctx.fillText(isFinal ? 'FINAL' : state.isExtraEnd ? 'EXTRA' : `END ${state.currentEnd}/${state.totalEnds}`, 223, 45);

  const midX = 562;
  drawScoreBox(ctx, midX - 66, 13, 56, 62, state.scores[TEAMS.VERMILION], TEAM_META.vermilion.color, active === TEAMS.VERMILION);
  drawScoreBox(ctx, midX + 10, 13, 56, 62, state.scores[TEAMS.INDIGO], '#2B6EC8', active === TEAMS.INDIGO);
  ctx.font = fnt(900, 24); ctx.fillStyle = '#D7BC86'; ctx.textAlign = 'center'; ctx.fillText('–', midX, 44);

  // Vermilion label + shot % + 8 remaining stone pips
  drawCircle(ctx, 314, 29, 7, TEAM_META.vermilion.color, '#FFE2D8', 1.6);
  ctx.font = fnt(900, 19); ctx.fillStyle = active === TEAMS.VERMILION ? '#FFFDF6' : '#E7DAC4'; ctx.textAlign = 'left'; ctx.fillText('VERMILION', 327, 30);
  ctx.font = fnt(800, 11); ctx.fillStyle = '#EBBF7E'; ctx.fillText(`${getTeamShotPct(state, TEAMS.VERMILION)}%`, 444, 30);
  drawStonePips(ctx, 327, 56, rem[TEAMS.VERMILION], state.stonesPerTeam, TEAM_META.vermilion.color);

  // Indigo label + shot % + 8 remaining stone pips
  drawCircle(ctx, 798, 29, 7, '#2B6EC8', '#D8ECFF', 1.6);
  ctx.font = fnt(900, 19); ctx.fillStyle = active === TEAMS.INDIGO ? '#FFFDF6' : '#E7DAC4'; ctx.textAlign = 'right'; ctx.fillText('INDIGO', 785, 30);
  ctx.font = fnt(800, 11); ctx.fillStyle = '#A8D8FF'; ctx.fillText(`${getTeamShotPct(state, TEAMS.INDIGO)}%`, 704, 30);
  drawStonePips(ctx, 682, 56, rem[TEAMS.INDIGO], state.stonesPerTeam, '#2B6EC8');

  const disp = isFinal && state.winner ? state.winner : state.hammer;
  drawPlaqueCard(ctx, 830, 12, 214, 64, '#EBBF4E', 'rgba(235,191,78,0.14)');
  drawHammerIcon(ctx, 856, 45, 1.38);
  ctx.textAlign = 'left'; ctx.font = fnt(800, 10.5); ctx.fillStyle = '#ECCA6E'; ctx.fillText(isFinal ? 'FINAL · WINNER' : 'HAMMER · LAST STONE', 878, 32);
  ctx.font = fnt(900, 23); ctx.fillStyle = disp === TEAMS.VERMILION ? '#FF9486' : '#96CAFF'; ctx.fillText(TEAM_META[disp].name, 878, 58);

  const labels = { camera: ui.cameraLabel ?? '3D TV', mode: state.mode === 'ai' ? 'VS AI' : '2P', sound: ui.muted ? 'SFX OFF' : 'SFX ON', menu: 'MENU', reset: 'RESET' };
  for (const b of SCOREBOARD_BUTTONS) {
    const isCam = b.id === 'camera', bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    bg.addColorStop(0, isCam ? '#3B2C16' : '#322721'); bg.addColorStop(1, '#1D1613');
    drawPill(ctx, b.x, b.y, b.w, b.h, 6, bg, isCam ? '#F5CA58' : 'rgba(222,180,102,0.58)', isCam ? 1.6 : 1.3);
    ctx.textAlign = 'center';
    if (isCam) {
      ctx.font = fnt(800, 9.5); ctx.fillStyle = '#D9BE84'; ctx.fillText('CAM [C]', b.x + b.w * 0.5, b.y + 20);
      ctx.font = fnt(900, 12.5); ctx.fillStyle = '#FFE48C'; ctx.fillText(labels.camera, b.x + b.w * 0.5, b.y + 42);
    } else { ctx.font = fnt(800, 10.5); ctx.fillStyle = '#F3E7CE'; ctx.fillText(labels[b.id], b.x + b.w * 0.5, b.y + b.h * 0.5 + 0.5); }
  }
  ctx.restore();
}

function drawScoreBox(ctx, x, y, w, h, score, border, active) {
  drawPlaqueCard(ctx, x, y, w, h, border, active ? `${border}35` : null);
  ctx.font = fnt(900, 38); ctx.fillStyle = '#FFFDF6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(score), x + w * 0.5, y + h * 0.5 + 2);
}

function drawStonePips(ctx, sx, y, rem, total, color) {
  for (let i = 0; i < Math.min(8, total); i += 1) drawCircle(ctx, sx + i * 14, y, 4.8, i < rem ? color : 'rgba(255,255,255,0.10)', i < rem ? '#FFF2CE' : 'rgba(220,200,165,0.36)', 1.3);
}

function drawHammerIcon(ctx, cx, cy, scale = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale); ctx.rotate(-0.55);
  const aura = ctx.createRadialGradient(0, -2, 2, 0, -2, 16); aura.addColorStop(0, 'rgba(255,218,92,0.36)'); aura.addColorStop(1, 'rgba(255,218,92,0)');
  drawCircle(ctx, 0, -2, 16, aura);
  drawPill(ctx, -2.6, -2, 5.2, 16.5, 2.2, '#C9893E', '#2B190B', 1.5);
  const hg = ctx.createLinearGradient(-10, -9, -10, 0); hg.addColorStop(0, '#FFF4BA'); hg.addColorStop(0.45, '#F5C442'); hg.addColorStop(1, '#B37A18');
  drawPill(ctx, -10.5, -9.5, 21, 9, 2.8, hg, '#4B2F08', 1.5);
  ctx.fillStyle = 'rgba(255,255,240,0.9)'; ctx.fillRect(-8, -7.8, 16, 2);
  ctx.restore();
}

function drawPlaqueCard(ctx, x, y, w, h, border, glow = null) {
  ctx.save(); drawPill(ctx, x + 1, y + 3, w, h, 8, 'rgba(0,0,0,0.45)');
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#261D18'); g.addColorStop(0.45, '#16110E'); g.addColorStop(1, '#100C0A');
  if (glow) drawPill(ctx, x, y, w, h, 8, g, glow, 4);
  drawPill(ctx, x, y, w, h, 8, glow ? null : g, border, 2.1);
  ctx.strokeStyle = 'rgba(255,242,208,0.16)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 8, y + 1.5); ctx.lineTo(x + w - 8, y + 1.5); ctx.stroke();
  ctx.restore();
}
