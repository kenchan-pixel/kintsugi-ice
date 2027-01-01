// Lacquer-and-brass delivery gauge, Gold Seam legend, skip-call strip, zoomed telemetry pill, and Match Summary card.

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { classifyShotCall, getThrowingTeam, MATCH_PHASES, weightToInitialSpeed } from '../rules/match-ends.js';
import { weightToCurlingZone } from '../rules/shot-call-weights.js';
import { computeHogToHogSplitSec, formatSplitClock, samplePebbleWearFriction } from '../physics/pebble-wear-and-split-clock.js';
import { getHeritageRinkById } from '../rules/heritage-rinks.js';
import { getRivalSkipById } from '../ai/rival-skips.js';
import { describeIceCondition } from '../physics/ice-curl-reading-and-frost.js';
import { getTeamShotPct } from '../rules/tour-career-and-telemetry.js';
import { drawPill, fillLacquerCard, uiFont as font } from './canvas-helpers.js';

export const SUMMARY_BUTTON_RECT = Object.freeze({ x: 78, y: 432, width: 244, height: 48 });
export const REPLAY_BUTTON_RECT = Object.freeze({ x: 76, y: 500, width: 268, height: 38 });
const txt = (ctx, s, x, y, w, sz, col, al = 'center') => { ctx.font = font(w, sz); ctx.fillStyle = col; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); };

export function drawDeliveryCard(ctx, state, cam = 'full') {
  const isEnd = state.phase === MATCH_PHASES.MATCH_OVER || state.phase === MATCH_PHASES.END_SUMMARY;
  if (isEnd) return;
  if (cam !== 'full') { drawZoomTelemetryPill(ctx, state, cam); return; }

  const x = 40, y = 594, w = 294, h = 130, sl = state.phase === MATCH_PHASES.SLIDING;
  const call = sl ? state.lastShotCall : classifyShotCall(state.aim.weight).call;
  const acc = getThrowingTeam(state) === TEAMS.VERMILION ? '#E85242' : '#4E94EC';

  ctx.save(); fillLacquerCard(ctx, x, y, w, h, 11, '#D8A94E');
  txt(ctx, call, x + 14, y + 22, 900, 15.5, '#FCF5E5', 'left');
  drawPill(ctx, x + w - 98, y + 11, 86, 22, 6, 'rgba(245,206,98,0.16)', 'rgba(245,206,98,0.62)', 1.2);
  txt(ctx, state.aim.spinDir > 0 ? 'IN-TURN ↻' : 'OUT-TURN ↺', x + w - 55, y + 22.5, 800, 11.5, '#F9D66B');

  const bx = x + 14, by = y + 60, bw = w - 28, bh = 14;
  const split = formatSplitClock(sl ? state.lastSplitSec : computeHogToHogSplitSec(weightToInitialSpeed(state.aim.weight)));
  txt(ctx, `WT ${weightToCurlingZone(state.aim.weight).toFixed(1)} / 10`, bx, y + 46, 800, 12, '#E6DAC2', 'left');
  drawPill(ctx, bx + bw - 104, y + 36, 104, 19, 5, 'rgba(245,206,98,0.18)', 'rgba(245,206,98,0.58)', 1.1);
  txt(ctx, `⏱ ${split} SPLIT`, bx + bw - 52, y + 46, 900, 13, '#FFE48C');

  drawPill(ctx, bx, by, bw, bh, 5, '#2B221D');
  const fw = Math.max(8, bw * state.aim.weight), g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  g.addColorStop(0, '#58B09A'); g.addColorStop(0.55, '#F0C248'); g.addColorStop(1, '#E54B38');
  drawPill(ctx, bx, by, fw, bh, 5, g);
  ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.fillRect(bx + 2, by + 2, Math.max(4, fw - 4), 3.5);
  ctx.strokeStyle = 'rgba(18,13,10,0.78)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); for (const f of [0.38, 0.68]) { ctx.moveTo(bx + bw * f, by); ctx.lineTo(bx + bw * f, by + bh); } ctx.stroke();

  if (sl) {
    drawPill(ctx, bx, y + 81, bw, 7, 3.5, '#25201D');
    drawPill(ctx, bx, y + 81, Math.max(4, bw * state.sweepEnergy), 7, 3.5, state.sweepMode === 'curl' ? '#F8C956' : '#9CE4FF');
    const hw = (bw - 8) * 0.5;
    drawModePill(ctx, bx, y + 94, hw, 26, 'SPACE · LINE ↑', state.isSweeping && state.sweepMode !== 'curl', '#9AE6FF', '#12222C', '#BCEEFF');
    drawModePill(ctx, bx + hw + 8, y + 94, hw, 26, 'SHIFT · CURL ↷', state.isSweeping && state.sweepMode === 'curl', '#F7C94E', '#24180A', '#FAD97B');
  } else {
    txt(ctx, '2 GUARD', bx + 2, by + 26, 800, 10.5, '#C9BBA3', 'left');
    txt(ctx, '6 DRAW', bx + bw * 0.5, by + 26, 800, 10.5, '#C9BBA3');
    txt(ctx, '10 PEEL', bx + bw - 2, by + 26, 800, 10.5, '#C9BBA3', 'right');
    txt(ctx, 'SWEEP: [SPACE] LINE · [SHIFT] CURL', bx + bw * 0.5, y + h - 18, 800, 10, '#BFE7F5');
    drawPill(ctx, bx, y + h - 7, bw, 3.5, 2, acc);
  }
  ctx.restore();
}

export function drawGoldSeamLegend(ctx, seamCount, currentEnd = 1, rinkId = 'kyoto') {
  const x = 996, y = 118, w = 246, h = 54, wear = Math.round((samplePebbleWearFriction(currentEnd) - 1) * 100);
  ctx.save(); fillLacquerCard(ctx, x, y, w, h, 9, '#E8BA4C');
  ctx.strokeStyle = '#FFD352'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 12, y + 20); ctx.lineTo(x + 21, y + 14); ctx.lineTo(x + 29, y + 22); ctx.lineTo(x + 38, y + 15); ctx.stroke();
  txt(ctx, `GOLD SEAMS (${seamCount}) · FAST LANE`, x + 46, y + 18, 900, 11.5, '#FFE48C', 'left');
  txt(ctx, `${describeIceCondition(rinkId)} · ${wear <= 0 ? 'FRESH' : `WEAR +${wear}%`}`, x + 13, y + 38, 800, 10, '#E6D8BC', 'left');
  ctx.restore();
}

export function drawRuleNotices(ctx, state) {
  const msg = state.fgzNoticeTimer > 0 ? 'FREE GUARD ZONE VIOLATION · GUARD RESTORED' : state.hogNoticeTimer > 0 ? 'SHORT OF HOG LINE · STONE REMOVED' : null;
  if (!msg) return;
  const w = 400, h = 36, x = (SHEET_LAYOUT.canvasWidth - w) * 0.5, y = SHEET_LAYOUT.iceY + 14;
  ctx.save(); fillLacquerCard(ctx, x, y, w, h, 8, state.fgzNoticeTimer > 0 ? '#FF8C7A' : '#F2C144');
  txt(ctx, msg, x + w * 0.5, y + h * 0.5 + 0.5, 800, 13, '#FFF6E2'); ctx.restore();
}

export function drawBottomControlStrip(ctx, state, isHumanTurn, replayPlaying = false) {
  let s = 'AIM: MOUSE/[↑↓] · WEIGHT: WHEEL/[W/S] · SPIN: [Q/E] · CALL: [1–5] · [P] POWER PLAY · [C] CAM · [V] REPLAY';
  if (replayPlaying) s = '▶ INSTANT SHOT REPLAY (0.7× SLOW-MO) · PRESS [V] TO EXIT REPLAY';
  else if (state.phase === MATCH_PHASES.MATCH_OVER) { const w = state.winner, l = w === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION; s = `FINAL · ${TEAM_META[w]?.name ?? 'DRAW'} WINS ${state.scores[w]}–${state.scores[l]} · [V] WATCH REPLAY · [ENTER] PLAY AGAIN`; }
  else if (state.phase === MATCH_PHASES.END_SUMMARY) s = 'END COMPLETE · [V] WATCH REPLAY · [ENTER] NEXT END';
  else if (state.phase === MATCH_PHASES.SLIDING) s = `${state.isSweeping ? (state.sweepMode === 'curl' ? 'SKIP CALL: "CARVE IT — LET IT CURL!"' : 'SKIP CALL: "HARD! HARD! HOLD THE LINE!"') : 'SLIDING · [SPACE] SWEEP LINE · [SHIFT] SWEEP CURL'}  ·  [C] CAM  ·  [V] REPLAY`;
  else if (!isHumanTurn) { const sk = getRivalSkipById(state.rivalSkipId); s = `AI SKIP (${sk.name} · ${sk.style}) READING THE GOLD SEAMS…`; }
  ctx.save(); txt(ctx, s, SHEET_LAYOUT.canvasWidth * 0.5, 777, 700, 12.5, '#ECDFC3'); ctx.restore();
}

export function drawSummaryOverlay(ctx, state, cam = 'full', assets = {}) {
  if (state.phase !== MATCH_PHASES.END_SUMMARY && state.phase !== MATCH_PHASES.MATCH_OVER) return;
  const fin = state.phase === MATCH_PHASES.MATCH_OVER, z = true;
  const x = 44, y = 132, w = 326, h = 448, cx = x + w * 0.5;
  ctx.save(); fillLacquerCard(ctx, x, y, w, h, 14, '#F0C552');
  drawPill(ctx, x + 7, y + 7, w - 14, h - 14, 10, null, 'rgba(240,197,82,0.30)', 1.2);

  let topOff = 34;
  if (fin && assets.bonspielTrophy) {
    const th = z ? 74 : 58, tw = th * (assets.bonspielTrophy.width / assets.bonspielTrophy.height);
    const halo = ctx.createRadialGradient(cx, y + 52, 4, cx, y + 52, 48);
    halo.addColorStop(0, 'rgba(255,214,88,0.42)'); halo.addColorStop(1, 'rgba(255,214,88,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, y + 52, 48, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(assets.bonspielTrophy, cx - tw * 0.5, y + 14, tw, th);
    topOff = z ? 102 : 84;
  }
  txt(ctx, fin ? `✦ ${state.bonspielStage || 'MATCH COMPLETE'} ✦` : `END ${state.currentEnd} RESULT`, cx, y + topOff, 900, z ? 14.5 : 13, '#F2CA60');

  if (fin) {
    const wt = state.winner, lt = wt === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION;
    txt(ctx, `${TEAM_META[wt].name} WINS`, cx, y + topOff + 34, 900, z ? 32 : 26, wt === TEAMS.VERMILION ? '#FF9486' : '#96CAFF');
    txt(ctx, `${state.scores[wt]} – ${state.scores[lt]}`, cx, y + topOff + 80, 900, z ? 48 : 38, '#FFF9EC');
  } else {
    const r = state.lastEndResult;
    txt(ctx, r?.scoringTeam ? `${TEAM_META[r.scoringTeam].name} +${r.points}` : 'BLANK END (0–0)', cx, y + 84, 900, z ? 30 : 26, r?.scoringTeam ? (r.scoringTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF') : '#EFE6D5');
    txt(ctx, `NEXT HAMMER: ${TEAM_META[state.hammer].name}`, cx, y + 124, 700, 15, '#E4D6BC');
  }
  const statY = y + topOff + 118;
  txt(ctx, `SEAMS FORGED: ${state.seams.length} · SHOT ACC ${getTeamShotPct(state, state.winner ?? TEAMS.INDIGO)}%`, cx, statY, 900, z ? 13 : 12, '#F4CE6A');
  if (state.lastEndResult?.countingStones?.length > 0) txt(ctx, `CLOSEST #1 · ${Math.round(state.lastEndResult.countingStones[0].distance * 100)} cm TO BUTTON`, cx, statY + 24, 800, z ? 13.5 : 12, '#E8DFCC');
  if (fin && state.earnedMedals?.length > 0) {
    const ms = state.earnedMedals.slice(0, 3), cw = Math.floor((w - 40) / ms.length) - 5;
    ms.forEach((m, i) => { const mx = x + 20 + i * (cw + 7); drawPill(ctx, mx, statY + 46, cw, 24, 5, 'rgba(246,202,78,0.16)', 'rgba(246,202,78,0.62)', 1.1); txt(ctx, `★ ${m.name}`, mx + cw * 0.5, statY + 58.5, 800, 9.5, '#FFE48C'); });
  }
  const b = z ? { x: x + 32, y: y + h - 108, width: w - 64, height: 46 } : SUMMARY_BUTTON_RECT;
  const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.height); bg.addColorStop(0, '#F7CE59'); bg.addColorStop(1, '#D8A332');
  drawPill(ctx, b.x, b.y, b.width, b.height, 10, bg, '#FFF5CC', 2.2);
  txt(ctx, fin ? 'PLAY AGAIN' : 'NEXT END', b.x + b.width * 0.5, b.y + b.height * 0.5 + 1, 900, z ? 20 : 18, '#1B1410');

  const rb = z ? { x: x + 32, y: y + h - 52, width: w - 64, height: 34 } : { x: b.x, y: b.y + 56, width: b.width, height: 34 };
  drawPill(ctx, rb.x, rb.y, rb.width, rb.height, 8, 'rgba(154,230,255,0.14)', 'rgba(154,230,255,0.62)', 1.4);
  txt(ctx, '▶ WATCH SHOT REPLAY [V]', rb.x + rb.width * 0.5, rb.y + rb.height * 0.5 + 0.5, 800, 14, '#D2F4FF');
  ctx.restore();
}

function drawModePill(ctx, x, y, w, h, label, active, color, darkText, idleText) {
  drawPill(ctx, x, y, w, h, 6, active ? color : `${color}20`, active ? '#FFFFFF' : `${color}88`, active ? 1.8 : 1.1);
  txt(ctx, label, x + w * 0.5, y + h * 0.5 + 0.5, 900, 11.5, active ? darkText : idleText);
}

function drawZoomTelemetryPill(ctx, state, cam) {
  const sl = state.phase === MATCH_PHASES.SLIDING, call = sl ? state.lastShotCall : classifyShotCall(state.aim.weight).call;
  const wt = weightToCurlingZone(state.aim.weight).toFixed(1), sp = formatSplitClock(sl ? state.lastSplitSec : computeHogToHogSplitSec(weightToInitialSpeed(state.aim.weight)));
  const rink = getHeritageRinkById(state.rinkId);
  const title = state.activePuzzle ? `SHOT BOOK #${String(state.activePuzzle.id).padStart(2, '0')}/24 · ${rink.shortName}` : state.bonspielStage ? `${state.bonspielStage} · ${rink.shortName}` : `${cam.toUpperCase()} CAM · ${call}`;
  ctx.save(); fillLacquerCard(ctx, 42, 650, 472, 68, 11, '#E6B74E');
  txt(ctx, title, 58, 674, 900, 20.5, '#FFE48C', 'left');
  txt(ctx, `${call} · WT ${wt}/10 · ⏱ ${sp} · [C] CAM`, 58, 699, 800, 15, '#F5ECDA', 'left');
  ctx.restore();
}
