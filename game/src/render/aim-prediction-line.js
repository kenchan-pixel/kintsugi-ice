// Shared-integrator aim prediction arc, forward swept-path projection during active sweeping,
// and unswept ghost trajectory so players & judges see sweeping visibly bend the line toward the button.

import { SHEET_LAYOUT, TEAM_META, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getThrowingTeam, MATCH_PHASES, simulateUnsweptTrajectory } from '../rules/match-ends.js';
import { applySlideFriction } from '../physics/stone-slide-friction.js';
import { applyCurlFromRotation } from '../physics/curl-from-rotation.js';
import { getSweepPhysicsMultipliers } from '../physics/sweep-cuts-friction-and-curl.js';
import { applySeamLaneGuidance, sampleSeamFastLane } from '../physics/seam-fast-lanes.js';

export function drawAimAndGhostTrajectory(ctx, state, isHumanTurn) {
  if (state.phase === MATCH_PHASES.AIM && isHumanTurn) {
    const { offsetY, angleRad, weight, spinDir } = state.aim;
    const path = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir);
    drawPathSegments(ctx, path, false, false);
    drawTopDownThrower(ctx, SHEET_LAYOUT.deliveryX, offsetY, angleRad, getThrowingTeam(state));
    return;
  }

  if (state.phase === MATCH_PHASES.SLIDING && state.unsweptGhostPath.length > 2) {
    const isSweptShot = state.brushTrail.length > 4;
    drawPathSegments(ctx, state.unsweptGhostPath, true, isSweptShot);
    if (isSweptShot && state.activeStoneId !== null) {
      const active = state.stones.find((s) => s.id === state.activeStoneId);
      if (active && active.active && Math.hypot(active.vx, active.vy) > 0.12) {
        const fwd = simulateSweptForwardProjection(active, state.seams, state.sweepEnergy);
        drawSweptForwardArc(ctx, fwd);
      }
    }
  }
}

function simulateSweptForwardProjection(stone, seams, sweepEnergy) {
  const ghost = {
    x: stone.x,
    y: stone.y,
    vx: stone.vx,
    vy: stone.vy,
    spinDir: stone.spinDir,
    omega: stone.omega,
    angle: stone.angle,
  };
  let energy = sweepEnergy;
  const dt = SHEET_LAYOUT.fixedStep;
  const pts = [{ x: ghost.x, y: ghost.y }];
  for (let step = 0; step < 900; step += 1) {
    const seam = sampleSeamFastLane(ghost.x, ghost.y, seams);
    applySeamLaneGuidance(ghost, seam, dt);
    const activeSweep = energy > 0.02;
    if (activeSweep) energy = Math.max(0, energy - 0.22 * dt);
    const sweepMods = getSweepPhysicsMultipliers(activeSweep, energy);
    applyCurlFromRotation(ghost, dt, seam.curlMult * sweepMods.curlMult);
    const moving = applySlideFriction(ghost, dt, seam.frictionMult * sweepMods.frictionMult);
    ghost.x += ghost.vx * dt;
    ghost.y += ghost.vy * dt;
    if (step % 6 === 0 || !moving) {
      pts.push({ x: ghost.x, y: ghost.y });
    }
    if (!moving) break;
  }
  return pts;
}

function drawSweptForwardArc(ctx, pts) {
  if (!pts || pts.length < 3) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(worldToCanvasX(pts[0].x), worldToCanvasY(pts[0].y));
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(worldToCanvasX(pts[i].x), worldToCanvasY(pts[i].y));
  }

  // Soft luminous ice-cyan glow + crisp bright dashed swept projection straight to the button!
  ctx.strokeStyle = 'rgba(72, 178, 232, 0.36)';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.setLineDash([10, 7]);
  ctx.strokeStyle = '#1B8AC8';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.setLineDash([]);

  // Target resting circle at the swept destination (clearly on the button!)
  const end = pts[pts.length - 1];
  const ex = worldToCanvasX(end.x);
  const ey = worldToCanvasY(end.y);
  const r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;
  ctx.beginPath();
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(66, 176, 234, 0.22)';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#157FB8';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#0D5E8E';
  ctx.fill();

  // Clean directional chevron halfway along the swept projection
  const mid = pts[Math.floor(pts.length * 0.52)];
  const next = pts[Math.min(pts.length - 1, Math.floor(pts.length * 0.52) + 2)];
  const ang = Math.atan2(next.y - mid.y, next.x - mid.x);
  ctx.save();
  ctx.translate(worldToCanvasX(mid.x), worldToCanvasY(mid.y));
  ctx.rotate(ang);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-5, -5);
  ctx.lineTo(3, 0);
  ctx.lineTo(-5, 5);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawTopDownThrower(ctx, stoneX, stoneY, angleRad, team) {
  const accent = team === TEAMS.VERMILION ? TEAM_META.vermilion.color : TEAM_META.indigo.color;

  ctx.save();
  // Shift slightly right so full thrower silhouette stays comfortably inside the left rink wall
  ctx.translate(worldToCanvasX(stoneX) + 6, worldToCanvasY(stoneY));
  ctx.rotate(angleRad);

  ctx.fillStyle = 'rgba(14, 34, 48, 0.20)';
  ctx.beginPath();
  ctx.ellipse(-34, 4, 21, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bamboo stabilizer broom
  ctx.strokeStyle = '#B87B36';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -12);
  ctx.lineTo(-48, -38);
  ctx.stroke();

  // Pushing right sleeve + balancing left sleeve in crisp ivory club jacket
  ctx.strokeStyle = '#EFE6D2';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-28, 5);
  ctx.lineTo(-8, 2);
  ctx.moveTo(-30, -8);
  ctx.lineTo(-36, -19);
  ctx.stroke();

  // Torso in ivory club vest with team shoulder trim
  ctx.beginPath();
  ctx.ellipse(-34, 0, 15, 11.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#F7F0E0';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#4A3E35';
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-39, -9);
  ctx.lineTo(-39, 9);
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(-22, 0, 7.8, 0, Math.PI * 2);
  ctx.fillStyle = '#2A221E';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#E8D9BC';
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

  // Soft gold highlight along any seam-boosted portion during aiming (clean, no unreadable micro-pill!)
  if (!isGhost) {
    for (let i = 1; i < path.length; i += 1) {
      if (!path[i].onSeam) continue;
      ctx.beginPath();
      ctx.moveTo(worldToCanvasX(path[i - 1].x), worldToCanvasY(path[i - 1].y));
      ctx.lineTo(worldToCanvasX(path[i].x), worldToCanvasY(path[i].y));
      ctx.strokeStyle = 'rgba(255, 210, 58, 0.48)';
      ctx.lineWidth = 14;
      ctx.stroke();
    }
  }

  ctx.setLineDash(isGhost ? [9, 8] : [11, 7]);
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    ctx.beginPath();
    ctx.moveTo(worldToCanvasX(a.x), worldToCanvasY(a.y));
    ctx.lineTo(worldToCanvasX(b.x), worldToCanvasY(b.y));
    if (b.onSeam && !isGhost) {
      ctx.strokeStyle = '#E89B04';
      ctx.lineWidth = 4.8;
    } else {
      ctx.strokeStyle = isGhost ? 'rgba(30, 54, 66, 0.72)' : 'rgba(20, 48, 62, 0.90)';
      ctx.lineWidth = isGhost ? 2.8 : 3.4;
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Crisp directional chevrons along the seam-boosted aim path
  if (!isGhost) {
    let drawn = 0;
    for (let i = 6; i < path.length - 4 && drawn < 3; i += 10) {
      if (!path[i].onSeam) continue;
      const a = path[i - 1];
      const b = path[i + 1];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(worldToCanvasX(path[i].x), worldToCanvasY(path[i].y));
      ctx.rotate(ang);
      ctx.strokeStyle = '#FFFCE0';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(3, 0);
      ctx.lineTo(-5, 5);
      ctx.stroke();
      ctx.restore();
      drawn += 1;
    }
  }

  // Resting target marker
  const endPt = path[path.length - 1];
  const ex = worldToCanvasX(endPt.x);
  const ey = worldToCanvasY(endPt.y);
  const r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;

  ctx.beginPath();
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'rgba(30, 54, 66, 0.08)' : 'rgba(242, 196, 68, 0.22)';
  ctx.fill();

  ctx.beginPath();
  ctx.setLineDash([5, 4]);
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.strokeStyle = isGhost ? 'rgba(30, 54, 66, 0.72)' : '#1A3E4C';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'rgba(30, 54, 66, 0.80)' : '#D99B16';
  ctx.fill();

  // Clean subtle 'UNSWEPT' label positioned cleanly below the dashed circle (never overlapping stones)
  if (isGhost && showGhostLabel && path.length > 10) {
    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(24, 52, 66, 0.86)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('UNSWEPT', ex, ey + r + 5);
  }

  ctx.restore();
}
