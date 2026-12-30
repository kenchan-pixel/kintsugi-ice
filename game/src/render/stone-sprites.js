// Renders curling stones with fixed directional shadow, glossy ice reflection, fixed top-lit granite base,
// rotating colored lacquer handle, dynamic collision wakes, and brass measuring caliper rings.

import { SHEET_LAYOUT, TEAM_META, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { getRemainingStones, MATCH_PHASES } from '../rules/match-ends.js';

export function drawReserveStoneRack(ctx, assets, state) {
  const rem = getRemainingStones(state);
  const rackX = 46;
  const rackY = 122;
  const rackW = 108;
  const rackH = 68;

  ctx.save();
  // Recessed dark timber tray behind the hog line holding physical unplayed stones
  ctx.beginPath();
  ctx.roundRect(rackX, rackY, rackW, rackH, 8);
  ctx.fillStyle = 'rgba(22, 17, 14, 0.78)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(204, 166, 94, 0.52)';
  ctx.stroke();

  ctx.font = '800 9px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#DFC384';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESERVE STONES', rackX + rackW * 0.5, rackY + 10);

  const drawRow = (team, count, rowY) => {
    const shown = Math.min(8, count);
    for (let i = 0; i < shown; i += 1) {
      const sx = rackX + 13 + i * 11.6;
      drawSingleStone(ctx, assets, sx, rowY, 6.2, team, -0.4, { skipShadow: true });
    }
    if (shown === 0) {
      ctx.font = '700 8.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(218, 206, 184, 0.44)';
      ctx.fillText('ALL PLAYED', rackX + rackW * 0.5, rowY + 0.5);
    }
  };

  drawRow(TEAMS.VERMILION, rem[TEAMS.VERMILION], rackY + 30);
  drawRow(TEAMS.INDIGO, rem[TEAMS.INDIGO], rackY + 52);
  ctx.restore();
}

export function drawSingleStone(ctx, assets, cx, cy, radiusPx, team, angle, options = {}) {
  const spriteSize = radiusPx * 2.26;
  const half = spriteSize * 0.5;

  // 1. Fixed directional contact shadow (never rotated)
  if (!options.skipShadow) {
    if (assets.stoneShadow) {
      ctx.drawImage(assets.stoneShadow, cx - half, cy - half, spriteSize, spriteSize);
    } else {
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, radiusPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(18, 28, 34, 0.36)';
      ctx.fill();
    }
  }

  // Radiant golden fast-lane aura when riding a Kintsugi seam
  if (options.onSeam) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radiusPx + 5.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 212, 68, 0.96)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radiusPx + 10, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 224, 110, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // 2. Fixed-lighting granite base (never rotated)
  if (assets.stoneBase) {
    ctx.drawImage(assets.stoneBase, cx - half, cy - half, spriteSize, spriteSize);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
    ctx.fillStyle = '#8F969A';
    ctx.fill();
    ctx.strokeStyle = '#383E42';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 3. Rotating high-saturation lacquer cap + sculpted gooseneck handle
  const handleImg = team === TEAMS.VERMILION ? assets.handleVermilion : assets.handleIndigo;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  if (handleImg) {
    ctx.drawImage(handleImg, -half, -half, spriteSize, spriteSize);
  } else {
    const meta = TEAM_META[team];
    ctx.beginPath();
    ctx.arc(0, 0, radiusPx * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = meta.color;
    ctx.fill();
    ctx.strokeStyle = meta.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFF4DC';
    ctx.fillRect(0, -3, radiusPx * 0.5, 6);
  }
  ctx.restore();
}

export function drawAllStones(ctx, assets, state, previewStone = null) {
  const radiusPx = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;
  const activeStones = state.stones.filter((s) => s.active);

  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  // Dynamic motion trails & velocity wakes behind fast-moving stones (vivid during take-out collisions)
  for (let i = 0; i < activeStones.length; i += 1) {
    const s = activeStones[i];
    const spd = Math.hypot(s.vx, s.vy);
    if (spd < 0.25 || !s.trail || s.trail.length < 2) continue;
    const isAct = s.id === state.activeStoneId;
    if (isAct && state.brushTrail.length > 3) continue;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const n = s.trail.length;
    const startIdx = Math.max(1, n - 24);
    for (let k = startIdx; k < n; k += 1) {
      const t = (k - startIdx + 1) / (n - startIdx);
      const a = s.trail[k - 1];
      const b = s.trail[k];
      ctx.beginPath();
      ctx.moveTo(worldToCanvasX(a.x), worldToCanvasY(a.y));
      ctx.lineTo(worldToCanvasX(b.x), worldToCanvasY(b.y));
      ctx.strokeStyle =
        s.team === TEAMS.VERMILION
          ? `rgba(222, 62, 46, ${0.08 + 0.42 * t})`
          : `rgba(38, 102, 186, ${0.08 + 0.42 * t})`;
      ctx.lineWidth = 4 + 14 * t;
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${0.06 + 0.42 * t})`;
      ctx.lineWidth = 1.5 + 4.5 * t;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw active stones
  for (let i = 0; i < activeStones.length; i += 1) {
    const s = activeStones[i];
    const cx = worldToCanvasX(s.x);
    const cy = worldToCanvasY(s.y);
    drawSingleStone(ctx, assets, cx, cy, radiusPx, s.team, s.angle, {
      onSeam: (s.onSeam || (s.goldCharge ?? 0) > 0.25) && Math.hypot(s.vx, s.vy) > 0.15,
    });
  }

  // Draw stone waiting in the hack during AIM phase
  if (previewStone) {
    drawSingleStone(
      ctx,
      assets,
      worldToCanvasX(previewStone.x),
      worldToCanvasY(previewStone.y),
      radiusPx,
      previewStone.team,
      previewStone.angle,
      {},
    );
  }

  // Brass measuring caliper rings & #1/#2 badges on End Summary / Match Over
  if (state.phase === MATCH_PHASES.END_SUMMARY || state.phase === MATCH_PHASES.MATCH_OVER) {
    const standing = evaluateHouseStanding(state.stones);
    const teeX = worldToCanvasX(SHEET_LAYOUT.teeX);
    const teeY = worldToCanvasY(0);
    const topCount = Math.min(2, standing.rankedStones.length);

    for (let i = 0; i < topCount; i += 1) {
      const entry = standing.rankedStones[i];
      const distPx = entry.distance * SHEET_LAYOUT.pxPerMeter;
      const sx = worldToCanvasX(entry.stone.x);
      const sy = worldToCanvasY(entry.stone.y);
      const isCounting = i < standing.points;

      ctx.save();
      // Measuring radius arm line from tee button to #1 stone
      if (i === 0) {
        ctx.strokeStyle = 'rgba(242, 194, 48, 0.90)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(teeX, teeY);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        // Winning stone golden highlight ring
        ctx.beginPath();
        ctx.arc(sx, sy, radiusPx + 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#F6CA48';
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }

      // Crisp caliper circle
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(teeX, teeY, distPx, 0, Math.PI * 2);
      ctx.strokeStyle = isCounting ? 'rgba(232, 178, 36, 0.94)' : 'rgba(54, 78, 88, 0.68)';
      ctx.lineWidth = isCounting ? 2.6 : 1.8;
      ctx.stroke();
      ctx.setLineDash([]);

      // High-contrast rank badge (#1, #2)
      const bx = sx + radiusPx + 18;
      const by = sy - radiusPx * 0.65;
      ctx.beginPath();
      ctx.roundRect(bx - 18, by - 13, 36, 26, 7);
      ctx.fillStyle = isCounting ? '#19130F' : '#31424A';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = isCounting ? '#F5C948' : '#C2D4DA';
      ctx.stroke();

      ctx.font = '900 13.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = isCounting ? '#FFF3BD' : '#F4F9FA';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${i + 1}`, bx, by + 0.5);
      ctx.restore();
    }
  }

  ctx.restore();
}
