// Tactical lacquer-and-brass delivery gauge, Kintsugi seam & pebble watermark,
// bottom control strip, zoomed telemetry pill, and non-occluding End Summary / Match Over plaque.

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { classifyShotCall, getThrowingTeam, MATCH_PHASES, weightToInitialSpeed } from '../rules/match-ends.js';
import { weightToCurlingZone } from '../rules/shot-call-weights.js';
import {
  computeHogToHogSplitSec,
  formatSplitClock,
  samplePebbleWearFriction,
} from '../physics/pebble-wear-and-split-clock.js';
import { getRivalSkipById } from '../ai/rival-skips.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
const font = (weight, px) => `${weight} ${px}px ${FONT}`;

export const SUMMARY_BUTTON_RECT = Object.freeze({ x: 78, y: 432, width: 244, height: 48 });

export function drawDeliveryCard(ctx, state, cameraMode = 'full') {
  const isEndCard = state.phase === MATCH_PHASES.MATCH_OVER || state.phase === MATCH_PHASES.END_SUMMARY;
  if (cameraMode !== 'full') {
    if (!isEndCard) drawZoomTelemetryPill(ctx, state, cameraMode);
    return;
  }

  const x = 40;
  const y = 594;
  const w = 294;
  const h = 130;
  const isSliding = state.phase === MATCH_PHASES.SLIDING;
  const shotMeta = isSliding ? { call: state.lastShotCall } : classifyShotCall(state.aim.weight);
  const accent = getThrowingTeam(state) === TEAMS.VERMILION ? '#E85242' : '#4E94EC';

  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 11, '#D8A94E');

  ctx.font = font(900, 15.5);
  ctx.fillStyle = '#FCF5E5';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(shotMeta.call, x + 14, y + 22);

  // Spin turn badge
  ctx.beginPath();
  ctx.roundRect(x + w - 98, y + 11, 86, 22, 6);
  ctx.fillStyle = 'rgba(245, 206, 98, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 206, 98, 0.62)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = font(800, 11.5);
  ctx.fillStyle = '#F9D66B';
  ctx.textAlign = 'center';
  ctx.fillText(state.aim.spinDir > 0 ? 'IN-TURN ↻' : 'OUT-TURN ↺', x + w - 55, y + 22.5);

  const barX = x + 14;
  const barY = y + 60;
  const barW = w - 28;
  const barH = 14;
  const wtZone = weightToCurlingZone(state.aim.weight).toFixed(1);
  const splitStr = formatSplitClock(
    isSliding ? state.lastSplitSec : computeHogToHogSplitSec(weightToInitialSpeed(state.aim.weight)),
  );

  ctx.font = font(800, 12);
  ctx.fillStyle = '#E6DAC2';
  ctx.textAlign = 'left';
  ctx.fillText(`WT ${wtZone} / 10`, barX, y + 46);

  const splitPillW = 104;
  const splitPillX = barX + barW - splitPillW;
  ctx.beginPath();
  ctx.roundRect(splitPillX, y + 36, splitPillW, 19, 5);
  ctx.fillStyle = 'rgba(245, 206, 98, 0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 206, 98, 0.58)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.font = font(900, 13);
  ctx.fillStyle = '#FFE48C';
  ctx.textAlign = 'center';
  ctx.fillText(`⏱ ${splitStr} SPLIT`, splitPillX + splitPillW * 0.5, y + 46);

  // Weight track & gradient bar
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 5);
  ctx.fillStyle = '#2B221D';
  ctx.fill();

  const fillW = Math.max(8, barW * state.aim.weight);
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#58B09A');
  grad.addColorStop(0.55, '#F0C248');
  grad.addColorStop(1, '#E54B38');
  ctx.beginPath();
  ctx.roundRect(barX, barY, fillW, barH, 5);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(barX + 2, barY + 2, Math.max(4, fillW - 4), 3.5);

  ctx.strokeStyle = 'rgba(18, 13, 10, 0.78)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (const frac of [0.38, 0.68]) {
    ctx.moveTo(barX + barW * frac, barY);
    ctx.lineTo(barX + barW * frac, barY + barH);
  }
  ctx.stroke();

  if (isSliding) {
    const sy = y + 81;
    ctx.beginPath();
    ctx.roundRect(barX, sy, barW, 7, 3.5);
    ctx.fillStyle = '#25201D';
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(barX, sy, Math.max(4, barW * state.sweepEnergy), 7, 3.5);
    ctx.fillStyle = state.sweepMode === 'curl' ? '#F8C956' : '#9CE4FF';
    ctx.fill();

    const pillY = y + 94;
    const pillH = 26;
    const halfW = (barW - 8) * 0.5;
    const lineOn = state.isSweeping && state.sweepMode !== 'curl';
    const curlOn = state.isSweeping && state.sweepMode === 'curl';
    drawModePill(ctx, barX, pillY, halfW, pillH, 'SPACE · LINE ↑', lineOn, '#9AE6FF', '#12222C', '#BCEEFF');
    drawModePill(ctx, barX + halfW + 8, pillY, halfW, pillH, 'SHIFT · CURL ↷', curlOn, '#F7C94E', '#24180A', '#FAD97B');
  } else {
    ctx.font = font(800, 10.5);
    ctx.fillStyle = '#C9BBA3';
    ctx.textAlign = 'left';
    ctx.fillText('2 GUARD', barX + 2, barY + 26);
    ctx.textAlign = 'center';
    ctx.fillText('6 DRAW', barX + barW * 0.5, barY + 26);
    ctx.textAlign = 'right';
    ctx.fillText('10 PEEL', barX + barW - 2, barY + 26);

    ctx.font = font(800, 10);
    ctx.fillStyle = '#BFE7F5';
    ctx.textAlign = 'center';
    ctx.fillText('SWEEP: [SPACE] LINE · [SHIFT] CURL', barX + barW * 0.5, y + h - 18);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(barX, y + h - 7, barW, 3.5, 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGoldSeamLegend(ctx, seamCount, currentEnd = 1) {
  const x = 1236;
  const y = 142;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  if (seamCount > 0) {
    ctx.font = font(900, 11.5);
    ctx.fillStyle = 'rgba(130, 76, 6, 0.94)';
    ctx.fillText(`✦ ${seamCount} KINTSUGI SEAM${seamCount > 1 ? 'S' : ''}`, x, y);
    ctx.font = font(800, 9.5);
    ctx.fillStyle = 'rgba(116, 72, 12, 0.84)';
    ctx.fillText('FAST LANE ICE', x, y + 14);
  }
  const wearPct = Math.round((samplePebbleWearFriction(currentEnd) - 1) * 100);
  ctx.font = font(800, 9.5);
  ctx.fillStyle = 'rgba(42, 84, 96, 0.82)';
  ctx.fillText(wearPct <= 0 ? 'KEEN PEBBLE' : `PEBBLE +${wearPct}%`, x, seamCount > 0 ? y + 30 : y);
  ctx.restore();
}

export function drawRuleNotices(ctx, state) {
  const msg = state.fgzNoticeTimer > 0
    ? 'FREE GUARD ZONE VIOLATION · GUARD RESTORED'
    : state.hogNoticeTimer > 0
      ? 'SHORT OF HOG LINE · STONE REMOVED'
      : null;
  if (!msg) return;
  const w = 400;
  const h = 36;
  const x = (SHEET_LAYOUT.canvasWidth - w) * 0.5;
  const y = SHEET_LAYOUT.iceY + 14;
  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 8, state.fgzNoticeTimer > 0 ? '#FF8C7A' : '#F2C144');
  ctx.font = font(800, 13);
  ctx.fillStyle = '#FFF6E2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(msg, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.restore();
}

export function drawBottomControlStrip(ctx, state, isHumanTurn) {
  let status = '';
  if (state.phase === MATCH_PHASES.MATCH_OVER) {
    const w = state.winner;
    const l = w === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION;
    status = `FINAL · ${TEAM_META[w]?.name ?? 'DRAW'} WINS ${state.scores[w]}–${state.scores[l]} · CLICK PLAY AGAIN OR PRESS ENTER`;
  } else if (state.phase === MATCH_PHASES.END_SUMMARY) {
    status = 'END COMPLETE · PRESS ENTER OR CLICK NEXT END TO CONTINUE';
  } else if (state.phase === MATCH_PHASES.SLIDING) {
    status = 'SLIDING · [SPACE / CLICK] SWEEP LINE (STRAIGHTEN) · [SHIFT] SWEEP CURL (CARVE BREAK)';
  } else if (!isHumanTurn) {
    const skip = getRivalSkipById(state.rivalSkipId);
    status = `AI SKIP (${skip.name} · ${skip.style}) PLANNING SHOT…`;
  } else {
    status = 'AIM: MOUSE / [↑↓] · WEIGHT: WHEEL / [W/S] · SPIN: [Q/E] · CALL: [1–5] · [C] CAM · SWEEP: [SPACE] LINE / [SHIFT] CURL';
  }
  ctx.save();
  ctx.font = font(700, 13);
  ctx.fillStyle = '#ECDFC3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(status, SHEET_LAYOUT.canvasWidth * 0.5, 777);
  ctx.restore();
}

export function drawSummaryOverlay(ctx, state, cameraMode = 'full') {
  if (state.phase !== MATCH_PHASES.END_SUMMARY && state.phase !== MATCH_PHASES.MATCH_OVER) return;

  const isFinal = state.phase === MATCH_PHASES.MATCH_OVER;
  const zoomed = cameraMode !== 'full';
  const x = zoomed ? 44 : 56;
  const y = zoomed ? 198 : 212;
  const w = zoomed ? 332 : 310;
  const h = zoomed ? 348 : 294;

  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 14, '#F0C552');
  ctx.beginPath();
  ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 10);
  ctx.strokeStyle = 'rgba(240, 197, 82, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(zoomed ? 900 : 800, zoomed ? 15.5 : 13);
  ctx.fillStyle = '#F2CA60';
  ctx.fillText(isFinal ? '✦ MATCH COMPLETE ✦' : `END ${state.currentEnd} RESULT`, x + w * 0.5, y + (zoomed ? 38 : 34));

  if (isFinal) {
    const winTeam = state.winner;
    const loseTeam = winTeam === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION;
    ctx.font = font(900, zoomed ? 34 : 28);
    ctx.fillStyle = winTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF';
    ctx.fillText(`${TEAM_META[winTeam].name} WINS`, x + w * 0.5, y + (zoomed ? 88 : 74));
    ctx.font = font(900, zoomed ? 52 : 40);
    ctx.fillStyle = '#FFF9EC';
    ctx.fillText(`${state.scores[winTeam]} – ${state.scores[loseTeam]}`, x + w * 0.5, y + (zoomed ? 148 : 122));
  } else {
    const res = state.lastEndResult;
    ctx.font = font(900, zoomed ? 30 : 26);
    ctx.fillStyle = res?.scoringTeam
      ? res.scoringTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF'
      : '#EFE6D5';
    ctx.fillText(res?.scoringTeam ? `${TEAM_META[res.scoringTeam].name} +${res.points}` : 'BLANK END (0–0)', x + w * 0.5, y + 86);
    ctx.font = font(700, 15.5);
    ctx.fillStyle = '#E4D6BC';
    ctx.fillText(`NEXT HAMMER: ${TEAM_META[state.hammer].name}`, x + w * 0.5, y + 128);
  }

  ctx.font = font(zoomed ? 900 : 800, zoomed ? 15.5 : 13);
  ctx.fillStyle = '#F4CE6A';
  ctx.fillText(`GOLD SEAMS FORGED: ${state.seams.length}`, x + w * 0.5, y + (zoomed ? 202 : 168));

  if (state.lastEndResult?.countingStones?.length > 0) {
    const closestCm = Math.round(state.lastEndResult.countingStones[0].distance * 100);
    ctx.font = font(zoomed ? 800 : 700, zoomed ? 14.5 : 12);
    ctx.fillStyle = '#E8DFCC';
    ctx.fillText(`CLOSEST #1 · ${closestCm} cm TO BUTTON`, x + w * 0.5, y + (zoomed ? 232 : 194));
  }

  const b = zoomed ? { x: x + 32, y: y + h - 74, width: w - 64, height: 52 } : SUMMARY_BUTTON_RECT;
  const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.height);
  bg.addColorStop(0, '#F7CE59');
  bg.addColorStop(1, '#D8A332');
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#FFF5CC';
  ctx.stroke();

  ctx.font = font(900, zoomed ? 22 : 18);
  ctx.fillStyle = '#1B1410';
  ctx.fillText(isFinal ? 'PLAY AGAIN' : 'NEXT END', b.x + b.width * 0.5, b.y + b.height * 0.5 + 1);
  ctx.restore();
}

function drawModePill(ctx, x, y, w, h, label, active, color, darkText, idleText) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fillStyle = active ? color : `${color}20`;
  ctx.fill();
  ctx.strokeStyle = active ? '#FFFFFF' : `${color}88`;
  ctx.lineWidth = active ? 1.8 : 1.1;
  ctx.stroke();
  ctx.font = font(900, 11.5);
  ctx.fillStyle = active ? darkText : idleText;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
}

function drawZoomTelemetryPill(ctx, state, cameraMode) {
  const isSliding = state.phase === MATCH_PHASES.SLIDING;
  const shotCall = isSliding ? state.lastShotCall : classifyShotCall(state.aim.weight).call;
  const wtZone = weightToCurlingZone(state.aim.weight).toFixed(1);
  const splitStr = formatSplitClock(
    isSliding ? state.lastSplitSec : computeHogToHogSplitSec(weightToInitialSpeed(state.aim.weight)),
  );
  const camTag = cameraMode === 'impact' ? 'IMPACT CAM' : cameraMode === 'seam' ? 'SEAM CAM' : 'HOUSE CAM';

  const x = 42;
  const y = 650;
  const w = 446;
  const h = 68;
  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 11, '#E6B74E');
  ctx.font = font(900, 21);
  ctx.fillStyle = '#FFE48C';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${camTag} · ${shotCall}`, x + 16, y + 24);
  ctx.font = font(800, 15.5);
  ctx.fillStyle = '#F5ECDA';
  ctx.fillText(`WT ${wtZone}/10  ·  ⏱ ${splitStr} SPLIT  ·  [C] VIEW`, x + 16, y + 49);
  ctx.restore();
}

function fillLacquerCard(ctx, x, y, w, h, radius, borderColor) {
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 5, w, h, radius);
  ctx.fillStyle = 'rgba(10, 22, 30, 0.34)';
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(38, 29, 24, 0.96)');
  grad.addColorStop(1, 'rgba(18, 14, 11, 0.96)');
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = borderColor;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 242, 206, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + radius, y + 1.5);
  ctx.lineTo(x + w - radius, y + 1.5);
  ctx.stroke();
}
