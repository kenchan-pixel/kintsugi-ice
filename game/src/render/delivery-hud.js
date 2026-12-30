// Crafted lacquer-and-brass tactical delivery gauge, right-top Kintsugi Seam Fast-Lane legend,
// bottom control strip, and non-occluding End Summary / Match Over plaque.

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { classifyShotCall, getThrowingTeam, MATCH_PHASES } from '../rules/match-ends.js';
import { weightToCurlingZone } from '../rules/shot-call-weights.js';
import { getRivalSkipById } from '../ai/rival-skips.js';

export const SUMMARY_BUTTON_RECT = Object.freeze({
  x: 78,
  y: 432,
  width: 244,
  height: 48,
});

function fillLacquerCard(ctx, x, y, w, h, radius, borderColor) {
  // Soft drop shadow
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

  // Subtle top bevel shine
  ctx.strokeStyle = 'rgba(255, 242, 206, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + radius, y + 1.5);
  ctx.lineTo(x + w - radius, y + 1.5);
  ctx.stroke();
}

export function drawDeliveryCard(ctx, state) {
  const x = 42;
  const y = 606;
  const w = 272;
  const h = 116;

  const isSliding = state.phase === MATCH_PHASES.SLIDING;
  const shotMeta = isSliding ? { call: state.lastShotCall } : classifyShotCall(state.aim.weight);
  const spinDir = state.aim.spinDir;
  const throwingTeam = getThrowingTeam(state);
  const accent = throwingTeam === TEAMS.VERMILION ? '#E85242' : '#4E94EC';

  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 11, '#D8A94E');

  // Top row: Shot call + spin turn badge
  ctx.font = '900 15.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FCF5E5';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(shotMeta.call, x + 14, y + 24);

  // Spin badge pill
  const spinText = spinDir > 0 ? 'IN-TURN ↻' : 'OUT-TURN ↺';
  ctx.beginPath();
  ctx.roundRect(x + w - 96, y + 13, 84, 22, 6);
  ctx.fillStyle = 'rgba(245, 206, 98, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 206, 98, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.font = '800 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F9D66B';
  ctx.textAlign = 'center';
  ctx.fillText(spinText, x + w - 54, y + 24.5);

  // Weight gauge bar
  const barX = x + 14;
  const barY = y + 53;
  const barW = w - 28;
  const barH = 16;

  ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#D9CBAE';
  ctx.textAlign = 'left';
  ctx.fillText(isSliding ? 'WEIGHT · SWEEP POWER' : 'CURLING WEIGHT (1–10)', barX, barY - 10);

  ctx.textAlign = 'right';
  const wtZone = weightToCurlingZone(state.aim.weight).toFixed(1);
  ctx.fillStyle = '#FFF7E6';
  ctx.fillText(`WT ${wtZone}`, barX + barW, barY - 10);

  // Track background
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 6);
  ctx.fillStyle = '#2B221D';
  ctx.fill();

  const gTick = barX + barW * 0.38;
  const dTick = barX + barW * 0.68;

  // Luminous fill bar
  const fillW = Math.max(8, barW * state.aim.weight);
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#58B09A');
  grad.addColorStop(0.55, '#F0C248');
  grad.addColorStop(1, '#E54B38');
  ctx.beginPath();
  ctx.roundRect(barX, barY, fillW, barH, 6);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle glossy highlight on gauge bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(barX + 2, barY + 2, Math.max(4, fillW - 4), 4);

  // Zone ticks
  ctx.strokeStyle = 'rgba(18, 13, 10, 0.78)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(gTick, barY);
  ctx.lineTo(gTick, barY + barH);
  ctx.moveTo(dTick, barY);
  ctx.lineTo(dTick, barY + barH);
  ctx.stroke();

  // Bottom row: Sweep energy meter (during slide) or zone labels (during aim)
  if (isSliding) {
    const sy = y + 84;
    ctx.beginPath();
    ctx.roundRect(barX, sy, barW, 11, 5);
    ctx.fillStyle = '#25201D';
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(barX, sy, Math.max(4, barW * state.sweepEnergy), 11, 5);
    ctx.fillStyle = state.isSweeping ? '#9CE4FF' : '#58A4C6';
    ctx.fill();

    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = state.isSweeping ? '#EBFBFF' : '#BFD4DC';
    ctx.textAlign = 'center';
    ctx.fillText(
      state.isSweeping ? 'SWEEPING · -18% FRIC · -44% CURL' : 'HOLD SPACE OR CLICK TO SWEEP',
      barX + barW * 0.5,
      sy + 21,
    );
  } else {
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#C2B49C';
    ctx.textAlign = 'left';
    ctx.fillText('2 GUARD', barX + 2, barY + 28);
    ctx.textAlign = 'center';
    ctx.fillText('6 DRAW', barX + barW * 0.50, barY + 28);
    ctx.textAlign = 'right';
    ctx.fillText('10 PEEL', barX + barW - 2, barY + 28);

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(barX, y + h - 8, barW, 3.5, 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawGoldSeamLegend(ctx, seamCount) {
  const x = 1012;
  const y = 118;
  const w = 230;
  const h = 62;

  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 10, '#ECC14E');

  // Mini glowing Kintsugi polyline sample
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(248, 204, 68, 0.35)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 13, y + 22);
  ctx.lineTo(x + 25, y + 15);
  ctx.lineTo(x + 37, y + 25);
  ctx.lineTo(x + 49, y + 17);
  ctx.stroke();

  ctx.strokeStyle = '#F7CA48';
  ctx.lineWidth = 3.6;
  ctx.stroke();

  ctx.strokeStyle = '#FFF9D6';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.font = '900 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FFE99D';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOLD SEAM · FAST LANE', x + 57, y + 20);

  ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#E0D4BC';
  ctx.fillText(`-15% FRIC · -30% CURL · +HIT (${seamCount})`, x + 13, y + 44);
  ctx.restore();
}

export function drawRuleNotices(ctx, state) {
  let msg = null;
  let accent = '#F2C144';
  if (state.fgzNoticeTimer > 0) {
    msg = 'FREE GUARD ZONE VIOLATION · GUARD RESTORED';
    accent = '#FF8C7A';
  } else if (state.hogNoticeTimer > 0) {
    msg = 'SHORT OF HOG LINE · STONE REMOVED';
    accent = '#F2C144';
  }
  if (!msg) return;

  ctx.save();
  const w = 400;
  const h = 36;
  const x = (SHEET_LAYOUT.canvasWidth - w) * 0.5;
  const y = SHEET_LAYOUT.iceY + 14;
  fillLacquerCard(ctx, x, y, w, h, 8, accent);

  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FFF6E2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(msg, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.restore();
}

export function drawBottomControlStrip(ctx, state, isHumanTurn) {
  const y = 754;
  const h = 46;
  ctx.save();
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';

  let status = '';
  if (state.phase === MATCH_PHASES.MATCH_OVER) {
    const winName = TEAM_META[state.winner]?.name ?? 'DRAW';
    const winScore = state.scores[state.winner];
    const loseScore = state.scores[state.winner === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION];
    status = `FINAL · ${winName} WINS ${winScore}–${loseScore} · CLICK PLAY AGAIN OR PRESS ENTER`;
  } else if (state.phase === MATCH_PHASES.END_SUMMARY) {
    status = 'END COMPLETE · PRESS ENTER OR CLICK NEXT END TO CONTINUE';
  } else if (state.phase === MATCH_PHASES.SLIDING) {
    status = 'SLIDING · HOLD [SPACE] OR [LEFT MOUSE] TO SWEEP & STRAIGHTEN LINE';
  } else if (!isHumanTurn) {
    const skip = getRivalSkipById(state.rivalSkipId);
    status = `AI SKIP (${skip.name} · ${skip.style}) PLANNING SHOT…`;
  } else {
    status = 'AIM: MOUSE / [↑↓] · WEIGHT: WHEEL / [W/S] · SPIN: [Q/E] · SHOT CALL: [1–5] · SWEEP: HOLD [SPACE / CLICK]';
  }

  ctx.fillStyle = '#ECDFC3';
  ctx.textAlign = 'center';
  ctx.fillText(status, SHEET_LAYOUT.canvasWidth * 0.5, y + h * 0.5);
  ctx.restore();
}

export function drawSummaryOverlay(ctx, state) {
  if (state.phase !== MATCH_PHASES.END_SUMMARY && state.phase !== MATCH_PHASES.MATCH_OVER) return;

  const isFinal = state.phase === MATCH_PHASES.MATCH_OVER;
  const x = 56;
  const y = 212;
  const w = 310;
  const h = 294;

  ctx.save();
  fillLacquerCard(ctx, x, y, w, h, 14, '#F0C552');

  // Subtle double-gold inner ceremonial border
  ctx.beginPath();
  ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 10);
  ctx.strokeStyle = 'rgba(240, 197, 82, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F2CA60';
  ctx.fillText(isFinal ? '✦ MATCH COMPLETE ✦' : `END ${state.currentEnd} RESULT`, x + w * 0.5, y + 34);

  if (isFinal) {
    const winMeta = TEAM_META[state.winner];
    const winScore = state.scores[state.winner];
    const loseScore = state.scores[state.winner === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION];
    ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = state.winner === TEAMS.VERMILION ? '#FF9486' : '#96CAFF';
    ctx.fillText(`${winMeta.name} WINS`, x + w * 0.5, y + 74);

    ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FFF9EC';
    ctx.fillText(`${winScore} – ${loseScore}`, x + w * 0.5, y + 122);
  } else {
    const res = state.lastEndResult;
    ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
    if (res && res.scoringTeam) {
      const m = TEAM_META[res.scoringTeam];
      ctx.fillStyle = res.scoringTeam === TEAMS.VERMILION ? '#FF9486' : '#96CAFF';
      ctx.fillText(`${m.name} +${res.points}`, x + w * 0.5, y + 84);
    } else {
      ctx.fillStyle = '#EFE6D5';
      ctx.fillText('BLANK END (0–0)', x + w * 0.5, y + 84);
    }
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#E4D6BC';
    ctx.fillText(`NEXT HAMMER: ${TEAM_META[state.hammer].name}`, x + w * 0.5, y + 124);
  }

  // Kintsugi match heritage line
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F4CE6A';
  ctx.fillText(`GOLD SEAMS FORGED: ${state.seams.length}`, x + w * 0.5, y + 168);

  if (state.lastEndResult && state.lastEndResult.countingStones.length > 0) {
    const closestCm = Math.round(state.lastEndResult.countingStones[0].distance * 100);
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#D8CCB6';
    ctx.fillText(`CLOSEST STONE: ${closestCm} cm FROM BUTTON`, x + w * 0.5, y + 194);
  }

  // Sculpted golden CTA button (PLAY AGAIN / NEXT END)
  const b = SUMMARY_BUTTON_RECT;
  const bg = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.height);
  bg.addColorStop(0, '#F7CE59');
  bg.addColorStop(1, '#D8A332');
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, 9);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFF5CC';
  ctx.stroke();

  ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#1B1410';
  ctx.fillText(isFinal ? 'PLAY AGAIN' : 'NEXT END', b.x + b.width * 0.5, b.y + b.height * 0.5 + 1);
  ctx.restore();
}
