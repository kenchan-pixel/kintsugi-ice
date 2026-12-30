// Left-bottom tactical delivery gauge, right-top Kintsugi Seam legend, bottom control strip,
// and non-occluding End Summary / Match Over plaque (placed left of the house so the winning stones remain fully visible).

import { SHEET_LAYOUT, TEAM_META, TEAMS } from '../sheet-geometry.js';
import { classifyShotCall, getThrowingTeam, MATCH_PHASES } from '../rules/match-ends.js';

export const SUMMARY_BUTTON_RECT = Object.freeze({
  x: 78,
  y: 432,
  width: 244,
  height: 48,
});

export function drawDeliveryCard(ctx, state) {
  const x = 42;
  const y = 608;
  const w = 268;
  const h = 114;

  const isSliding = state.phase === MATCH_PHASES.SLIDING;
  const shotMeta = isSliding ? { call: state.lastShotCall } : classifyShotCall(state.aim.weight);
  const spinDir = state.aim.spinDir;
  const throwingTeam = getThrowingTeam(state);
  const accent = throwingTeam === TEAMS.VERMILION ? '#E65242' : '#4E92E8';

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = 'rgba(24, 19, 17, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#C9A054';
  ctx.stroke();

  // Top row: Shot call + spin turn badge
  ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FAF3E3';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(shotMeta.call, x + 14, y + 24);

  // Spin badge
  const spinText = spinDir > 0 ? 'IN-TURN ↻' : 'OUT-TURN ↺';
  ctx.font = '800 12.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#F5CE62';
  ctx.textAlign = 'right';
  ctx.fillText(spinText, x + w - 14, y + 24);

  // Weight gauge bar
  const barX = x + 14;
  const barY = y + 52;
  const barW = w - 28;
  const barH = 16;

  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#D6C8AF';
  ctx.textAlign = 'left';
  ctx.fillText(isSliding ? 'WEIGHT · SWEEP POWER' : 'WEIGHT GAUGE', barX, barY - 10);

  ctx.textAlign = 'right';
  const pct = Math.round(state.aim.weight * 100);
  ctx.fillStyle = '#FAF3E3';
  ctx.fillText(`${pct}%`, barX + barW, barY - 10);

  // Track background
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 6);
  ctx.fillStyle = '#2F2622';
  ctx.fill();

  // Zone ticks (Guard / Draw / Takeout)
  const gTick = barX + barW * 0.38;
  const dTick = barX + barW * 0.68;

  // Fill bar
  const fillW = Math.max(8, barW * state.aim.weight);
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#5FA896');
  grad.addColorStop(0.55, '#E4B846');
  grad.addColorStop(1, '#DF4A38');
  ctx.beginPath();
  ctx.roundRect(barX, barY, fillW, barH, 6);
  ctx.fillStyle = grad;
  ctx.fill();

  // Zone markers
  ctx.strokeStyle = 'rgba(20, 15, 13, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gTick, barY);
  ctx.lineTo(gTick, barY + barH);
  ctx.moveTo(dTick, barY);
  ctx.lineTo(dTick, barY + barH);
  ctx.stroke();

  // Bottom bar: Sweep energy meter (active during slide) or zone legend (during aim)
  if (isSliding) {
    const sy = y + 84;
    ctx.beginPath();
    ctx.roundRect(barX, sy, barW, 11, 5);
    ctx.fillStyle = '#2A2421';
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(barX, sy, Math.max(4, barW * state.sweepEnergy), 11, 5);
    ctx.fillStyle = state.isSweeping ? '#9CE2FF' : '#5EA8C8';
    ctx.fill();

    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = state.isSweeping ? '#E8FAFF' : '#B8CFD8';
    ctx.textAlign = 'center';
    ctx.fillText(state.isSweeping ? 'SWEEPING · -17% FRIC / -35% CURL' : 'HOLD SPACE OR CLICK TO SWEEP', barX + barW * 0.5, sy + 20);
  } else {
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#B8AC99';
    ctx.textAlign = 'left';
    ctx.fillText('GUARD', barX + 2, barY + 28);
    ctx.textAlign = 'center';
    ctx.fillText('DRAW', barX + barW * 0.52, barY + 28);
    ctx.textAlign = 'right';
    ctx.fillText('TAKEOUT', barX + barW - 2, barY + 28);

    // Subtle team turn strip
    ctx.fillStyle = accent;
    ctx.fillRect(barX, y + h - 8, barW, 3);
  }

  ctx.restore();
}

export function drawGoldSeamLegend(ctx, seamCount) {
  const x = 1020;
  const y = 118;
  const w = 222;
  const h = 58;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fillStyle = 'rgba(24, 19, 17, 0.92)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#E8BC4B';
  ctx.stroke();

  // Mini Kintsugi polyline sample
  ctx.strokeStyle = '#F5C94B';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 20);
  ctx.lineTo(x + 24, y + 14);
  ctx.lineTo(x + 36, y + 23);
  ctx.lineTo(x + 48, y + 16);
  ctx.stroke();

  ctx.strokeStyle = '#FFF7CE';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FCE6A2';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOLD SEAM · FAST LANE', x + 55, y + 19);

  ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#DDD2BC';
  ctx.fillText(`-15% FRIC · -30% CURL (${seamCount} ACTIVE)`, x + 12, y + 42);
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
  const w = 390;
  const h = 34;
  const x = (SHEET_LAYOUT.canvasWidth - w) * 0.5;
  const y = SHEET_LAYOUT.iceY + 14;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fillStyle = 'rgba(24, 18, 16, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();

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
    status = 'AI SKIP PLANNING SHOT…';
  } else {
    status = 'AIM: MOUSE / [↑↓] · WEIGHT: WHEEL / [W/S] · SPIN: [Q/E] OR RIGHT-CLICK · DELIVER: [CLICK / SPACE / ENTER]';
  }

  ctx.fillStyle = '#E6D8BC';
  ctx.textAlign = 'center';
  ctx.fillText(status, SHEET_LAYOUT.canvasWidth * 0.5, y + h * 0.5);
  ctx.restore();
}

export function drawSummaryOverlay(ctx, state) {
  if (state.phase !== MATCH_PHASES.END_SUMMARY && state.phase !== MATCH_PHASES.MATCH_OVER) return;

  const isFinal = state.phase === MATCH_PHASES.MATCH_OVER;
  const x = 56;
  const y = 214;
  const w = 310;
  const h = 290;

  ctx.save();
  // Placed cleanly on the left ice so the right-side house & measuring rings remain 100% unobstructed
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = 'rgba(22, 17, 15, 0.94)';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#E8BE50';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#E8C15A';
  ctx.fillText(isFinal ? 'MATCH COMPLETE' : `END ${state.currentEnd} RESULT`, x + w * 0.5, y + 32);

  if (isFinal) {
    const winMeta = TEAM_META[state.winner];
    const winScore = state.scores[state.winner];
    const loseScore = state.scores[state.winner === TEAMS.VERMILION ? TEAMS.INDIGO : TEAMS.VERMILION];
    ctx.font = '900 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = state.winner === TEAMS.VERMILION ? '#FF8F82' : '#94C6FF';
    ctx.fillText(`${winMeta.name} WINS`, x + w * 0.5, y + 72);

    ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FCF5E6';
    ctx.fillText(`${winScore} – ${loseScore}`, x + w * 0.5, y + 120);
  } else {
    const res = state.lastEndResult;
    ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
    if (res && res.scoringTeam) {
      const m = TEAM_META[res.scoringTeam];
      ctx.fillStyle = res.scoringTeam === TEAMS.VERMILION ? '#FF8F82' : '#94C6FF';
      ctx.fillText(`${m.name} +${res.points}`, x + w * 0.5, y + 84);
    } else {
      ctx.fillStyle = '#E8DFCF';
      ctx.fillText('BLANK END (0–0)', x + w * 0.5, y + 84);
    }
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#E0D2B8';
    ctx.fillText(`NEXT HAMMER: ${TEAM_META[state.hammer].name}`, x + w * 0.5, y + 124);
  }

  // Kintsugi match heritage line
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#EBC668';
  ctx.fillText(`GOLD SEAMS FORGED: ${state.seams.length}`, x + w * 0.5, y + 168);

  if (state.lastEndResult && state.lastEndResult.countingStones.length > 0) {
    const closestCm = Math.round(state.lastEndResult.countingStones[0].distance * 100);
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#CFC3AE';
    ctx.fillText(`CLOSEST STONE: ${closestCm} cm FROM BUTTON`, x + w * 0.5, y + 194);
  }

  // Action button (PLAY AGAIN / NEXT END)
  const b = SUMMARY_BUTTON_RECT;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, 9);
  ctx.fillStyle = '#E8BC49';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFF2C2';
  ctx.stroke();

  ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#1B1410';
  ctx.fillText(isFinal ? 'PLAY AGAIN' : 'NEXT END', b.x + b.width * 0.5, b.y + b.height * 0.5 + 1);
  ctx.restore();
}
