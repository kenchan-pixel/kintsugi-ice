// Shared-integrator aim prediction arc (with golden fast-lane boost arrows & top-down thrower silhouette)
// and unswept ghost trajectory during sliding so sweeping's curve deflection reads at a glance.

import { SHEET_LAYOUT, TEAM_META, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getThrowingTeam, MATCH_PHASES, simulateUnsweptTrajectory } from '../rules/match-ends.js';

function drawTopDownThrower(ctx, stoneX, stoneY, angleRad, team) {
  const meta = TEAM_META[team];
  const jacket = team === TEAMS.VERMILION ? '#C83226' : '#1B4985';
  const jacketDark = team === TEAMS.VERMILION ? '#6E140E' : '#0D2345';

  ctx.save();
  ctx.translate(worldToCanvasX(stoneX), worldToCanvasY(stoneY));
  ctx.rotate(angleRad);

  // Grounded shadow of lunging curler behind the stone
  ctx.fillStyle = 'rgba(14, 34, 48, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-42, 4, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stabilizer broom held out on the left flank
  ctx.strokeStyle = '#3F291D';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, -14);
  ctx.lineTo(-56, -42);
  ctx.stroke();

  // Extended pushing right arm holding stone handle
  ctx.strokeStyle = jacket;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-34, 6);
  ctx.lineTo(-10, 2);
  ctx.stroke();

  // Left balancing arm
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-36, -8);
  ctx.lineTo(-42, -20);
  ctx.stroke();

  // Torso in low delivery lunge
  ctx.beginPath();
  ctx.ellipse(-42, 0, 18, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = jacket;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = jacketDark;
  ctx.stroke();

  // Gold club trim stripe across back
  ctx.strokeStyle = '#F0C85A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-48, -10);
  ctx.lineTo(-48, 10);
  ctx.stroke();

  // Head focused down the sheet
  ctx.beginPath();
  ctx.arc(-28, 0, 8.8, 0, Math.PI * 2);
  ctx.fillStyle = '#1E1A19';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = meta.soft;
  ctx.stroke();

  ctx.restore();
}

function drawPathSegments(ctx, path, isGhost, showGhostLabel = false) {
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // First pass: soft luminous glow along any seam-boosted portion during aiming
  if (!isGhost) {
    for (let i = 1; i < path.length; i += 1) {
      if (!path[i].onSeam) continue;
      ctx.beginPath();
      ctx.moveTo(worldToCanvasX(path[i - 1].x), worldToCanvasY(path[i - 1].y));
      ctx.lineTo(worldToCanvasX(path[i].x), worldToCanvasY(path[i].y));
      ctx.strokeStyle = 'rgba(255, 206, 56, 0.42)';
      ctx.lineWidth = 13;
      ctx.stroke();
    }
  }

  // Primary dashed tactical arc
  ctx.setLineDash(isGhost ? [10, 8] : [11, 7]);
  let seamLabelPos = null;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    ctx.beginPath();
    ctx.moveTo(worldToCanvasX(a.x), worldToCanvasY(a.y));
    ctx.lineTo(worldToCanvasX(b.x), worldToCanvasY(b.y));
    if (b.onSeam && !isGhost) {
      ctx.strokeStyle = '#E69F0A';
      ctx.lineWidth = 4.6;
      if (!seamLabelPos && i > 4) seamLabelPos = b;
    } else {
      ctx.strokeStyle = isGhost ? 'rgba(24, 52, 66, 0.78)' : 'rgba(20, 48, 62, 0.90)';
      ctx.lineWidth = isGhost ? 3.0 : 3.4;
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Crisp directional chevrons along the seam-boosted aim path
  if (!isGhost && seamLabelPos) {
    let drawn = 0;
    for (let i = 6; i < path.length - 4 && drawn < 3; i += 10) {
      if (!path[i].onSeam) continue;
      const a = path[i - 1];
      const b = path[i + 1];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const px = worldToCanvasX(path[i].x);
      const py = worldToCanvasY(path[i].y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.strokeStyle = '#FFF7CE';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(3, 0);
      ctx.lineTo(-5, 5);
      ctx.stroke();
      ctx.restore();
      drawn += 1;
    }

    // Compact tactical callout showing the gold-seam physics lock-on
    const lx = worldToCanvasX(seamLabelPos.x) + 44;
    const ly = worldToCanvasY(seamLabelPos.y) - 34;
    ctx.beginPath();
    ctx.roundRect(lx - 68, ly - 13, 136, 26, 6);
    ctx.fillStyle = 'rgba(24, 18, 14, 0.90)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#F2C344';
    ctx.stroke();
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FFEFA8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SEAM FAST LANE ▸', lx, ly + 0.5);
  }

  // Predicted resting target marker at end of unswept trajectory
  const endPt = path[path.length - 1];
  const ex = worldToCanvasX(endPt.x);
  const ey = worldToCanvasY(endPt.y);
  const r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;

  // Soft target fill tint
  ctx.beginPath();
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'rgba(28, 56, 68, 0.08)' : 'rgba(242, 196, 68, 0.20)';
  ctx.fill();

  ctx.beginPath();
  ctx.setLineDash([5, 4]);
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.strokeStyle = isGhost ? 'rgba(24, 52, 66, 0.72)' : '#1A3E4C';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner bullseye dot
  ctx.beginPath();
  ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'rgba(24, 52, 66, 0.80)' : '#D99B16';
  ctx.fill();

  // Crisp pill label on ghost trajectory during active sweep so brush-vs-unswept divergence reads immediately
  if (isGhost && showGhostLabel && path.length > 10) {
    const mid = path[Math.floor(path.length * 0.84)];
    const mx = worldToCanvasX(mid.x) + 12;
    const my = worldToCanvasY(mid.y) + 34;
    ctx.beginPath();
    ctx.roundRect(mx - 54, my - 10, 108, 20, 5);
    ctx.fillStyle = 'rgba(242, 249, 250, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 62, 74, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#183642';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UNSWEPT LINE', mx, my + 0.5);
  }

  ctx.restore();
}

export function drawAimAndGhostTrajectory(ctx, state, isHumanTurn) {
  if (state.phase === MATCH_PHASES.AIM && isHumanTurn) {
    const { offsetY, angleRad, weight, spinDir } = state.aim;
    const path = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir);
    drawPathSegments(ctx, path, false, false);
    drawTopDownThrower(ctx, SHEET_LAYOUT.deliveryX, offsetY, angleRad, getThrowingTeam(state));
    return;
  }

  if (state.phase === MATCH_PHASES.SLIDING && state.unsweptGhostPath.length > 2) {
    drawPathSegments(ctx, state.unsweptGhostPath, true, state.brushTrail.length > 4);
  }
}
