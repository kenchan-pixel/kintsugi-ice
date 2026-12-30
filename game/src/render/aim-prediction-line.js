// Shared-integrator aim prediction arc (during aiming) and unswept ghost trajectory (during sliding)
// so players and judges immediately see how sweeping bends and extends the stone's actual path.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { MATCH_PHASES, simulateUnsweptTrajectory } from '../rules/match-ends.js';

function drawPathSegments(ctx, path, isGhost, showGhostLabel = false) {
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(isGhost ? [10, 8] : [11, 7]);

  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    ctx.beginPath();
    ctx.moveTo(worldToCanvasX(a.x), worldToCanvasY(a.y));
    ctx.lineTo(worldToCanvasX(b.x), worldToCanvasY(b.y));
    if (b.onSeam && !isGhost) {
      ctx.strokeStyle = 'rgba(218, 154, 18, 0.96)';
      ctx.lineWidth = 4.2;
    } else {
      ctx.strokeStyle = isGhost ? 'rgba(30, 56, 66, 0.68)' : 'rgba(24, 52, 64, 0.86)';
      ctx.lineWidth = isGhost ? 2.8 : 3.2;
    }
    ctx.stroke();
  }

  ctx.setLineDash([]);
  // Predicted resting target marker at end of unswept trajectory
  const endPt = path[path.length - 1];
  const ex = worldToCanvasX(endPt.x);
  const ey = worldToCanvasY(endPt.y);
  const r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;

  ctx.beginPath();
  ctx.setLineDash([5, 4]);
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.strokeStyle = isGhost ? 'rgba(30, 56, 66, 0.62)' : 'rgba(24, 52, 64, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Center crosshair dot inside predicted rest circle
  ctx.beginPath();
  ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'rgba(30, 56, 66, 0.68)' : '#183440';
  ctx.fill();

  // Small clean label on ghost trajectory ONLY when actively sweeping (so the brush-vs-unswept divergence is crystal clear)
  if (isGhost && showGhostLabel && path.length > 10) {
    const mid = path[Math.floor(path.length * 0.72)];
    const mx = worldToCanvasX(mid.x);
    const my = worldToCanvasY(mid.y) + 22;
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(26, 48, 56, 0.88)';
    ctx.textAlign = 'center';
    ctx.fillText('UNSWEPT LINE', mx, my);
  }

  ctx.restore();
}

export function drawAimAndGhostTrajectory(ctx, state, isHumanTurn) {
  if (state.phase === MATCH_PHASES.AIM && isHumanTurn) {
    const { offsetY, angleRad, weight, spinDir } = state.aim;
    const path = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir);
    drawPathSegments(ctx, path, false, false);
    return;
  }

  if (state.phase === MATCH_PHASES.SLIDING && state.unsweptGhostPath.length > 2) {
    drawPathSegments(ctx, state.unsweptGhostPath, true, state.brushTrail.length > 4);
  }
}
