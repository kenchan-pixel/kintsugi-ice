// Renders curling stones with fixed directional shadow + fixed top-lit granite base + rotating colored handle.
// Never rotates lighting or shadow when the stone spins.

import { SHEET_LAYOUT, TEAM_META, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { evaluateHouseStanding } from '../rules/end-scoring-closest-stones.js';
import { MATCH_PHASES } from '../rules/match-ends.js';

export function drawSingleStone(ctx, assets, cx, cy, radiusPx, team, angle, options = {}) {
  const spriteSize = radiusPx * 2.24;
  const half = spriteSize * 0.5;

  // 1. Fixed directional contact shadow (unrotated)
  if (!options.skipShadow) {
    if (assets.stoneShadow) {
      ctx.drawImage(assets.stoneShadow, cx - half, cy - half, spriteSize, spriteSize);
    } else {
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, radiusPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(18, 28, 34, 0.34)';
      ctx.fill();
    }
  }

  // Optional golden fast-lane aura when gliding on a Kintsugi seam
  if (options.onSeam) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radiusPx + 4.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(244, 198, 66, 0.92)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // 2. Fixed-lighting granite base (unrotated)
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

  // 3. Rotating high-saturation colored cap + gooseneck handle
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

  // Draw motion trails behind fast moving stones (especially vivid on takeout collisions)
  for (let i = 0; i < activeStones.length; i += 1) {
    const s = activeStones[i];
    const spd = Math.hypot(s.vx, s.vy);
    if (spd < 0.25 || !s.trail || s.trail.length < 2) continue;
    const isAct = s.id === state.activeStoneId;
    if (isAct && state.brushTrail.length > 3) continue; // swept stone already shows bright frost brush trail
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(worldToCanvasX(s.trail[0].x), worldToCanvasY(s.trail[0].y));
    for (let k = 1; k < s.trail.length; k += 1) {
      ctx.lineTo(worldToCanvasX(s.trail[k].x), worldToCanvasY(s.trail[k].y));
    }
    ctx.strokeStyle = s.team === TEAMS.VERMILION ? 'rgba(217, 56, 41, 0.34)' : 'rgba(30, 78, 140, 0.34)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Draw active stones
  for (let i = 0; i < activeStones.length; i += 1) {
    const s = activeStones[i];
    const cx = worldToCanvasX(s.x);
    const cy = worldToCanvasY(s.y);
    drawSingleStone(ctx, assets, cx, cy, radiusPx, s.team, s.angle, { onSeam: s.onSeam && Math.hypot(s.vx, s.vy) > 0.15 });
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

  // Draw measuring rank rings & #1/#2 badges when scoring or match over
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

      // Crisp caliper circle from tee center to stone center
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(teeX, teeY, distPx, 0, Math.PI * 2);
      ctx.strokeStyle = isCounting ? 'rgba(226, 174, 42, 0.92)' : 'rgba(66, 86, 94, 0.60)';
      ctx.lineWidth = isCounting ? 2.4 : 1.6;
      ctx.stroke();
      ctx.setLineDash([]);

      // Rank pill (#1, #2)
      const bx = sx + radiusPx + 14;
      const by = sy - radiusPx * 0.7;
      ctx.beginPath();
      ctx.roundRect(bx - 16, by - 12, 32, 24, 6);
      ctx.fillStyle = isCounting ? '#1B1614' : '#3C4B50';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isCounting ? '#F2C649' : '#B8C8CC';
      ctx.stroke();

      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = isCounting ? '#FFF2BD' : '#F2F7F8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${i + 1}`, bx, by + 0.5);
      ctx.restore();
    }
  }

  ctx.restore();
}
