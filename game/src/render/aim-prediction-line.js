// Shared-integrator aim prediction arc with authentic Skip's Broom straight sightline,
// live swept forward projection during sliding, and unswept ghost comparison.

import { SHEET_LAYOUT, TEAMS, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';
import { getThrowingTeam, MATCH_PHASES, simulateUnsweptTrajectory } from '../rules/match-ends.js';
import { applySlideFriction } from '../physics/stone-slide-friction.js';
import { applyCurlFromRotation } from '../physics/curl-from-rotation.js';
import { getSweepPhysicsMultipliers } from '../physics/sweep-cuts-friction-and-curl.js';
import { applySeamLaneGuidance, sampleSeamFastLane } from '../physics/seam-fast-lanes.js';
import { samplePebbleWearFriction } from '../physics/pebble-wear-and-split-clock.js';

export function drawAimAndGhostTrajectory(ctx, state, isHumanTurn) {
  if (state.phase === MATCH_PHASES.AIM && isHumanTurn) {
    const { offsetY, angleRad, weight, spinDir } = state.aim;
    const path = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir, 1050, state.currentEnd);
    const touchesSeam = path.some((p) => p.onSeam);
    drawSkipBroomTarget(ctx, offsetY, angleRad);
    if (touchesSeam) {
      const noSeamPath = simulateUnsweptTrajectory([], offsetY, angleRad, weight, spinDir, 1050, state.currentEnd);
      const a = path[path.length - 1];
      const b = noSeamPath[noSeamPath.length - 1];
      const sepMeters = Math.hypot(a.x - b.x, a.y - b.y);
      if (sepMeters >= 0.28) {
        drawNoSeamComparisonArc(ctx, noSeamPath, path, sepMeters);
      }
    }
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
        const fwd = simulateSweptForwardProjection(active, state.seams, state.sweepEnergy, state.sweepMode || 'line', state.currentEnd);
        drawSweptForwardArc(ctx, fwd);
      }
    }
  }
}

export function simulateSweptForwardProjection(stone, seams, sweepEnergy, sweepMode = 'line', currentEnd = 1) {
  const pebbleMult = samplePebbleWearFriction(currentEnd);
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
    const activeMode = energy > 0.02 ? sweepMode : null;
    if (activeMode) energy = Math.max(0, energy - 0.22 * dt);
    const sweepMods = getSweepPhysicsMultipliers(activeMode, energy);
    applyCurlFromRotation(ghost, dt, seam.curlMult * sweepMods.curlMult);
    const moving = applySlideFriction(ghost, dt, seam.frictionMult * pebbleMult * sweepMods.frictionMult);
    ghost.x += ghost.vx * dt;
    ghost.y += ghost.vy * dt;
    if (step % 6 === 0 || !moving) pts.push({ x: ghost.x, y: ghost.y });
    if (!moving) break;
  }
  return pts;
}

function drawNoSeamComparisonArc(ctx, noSeamPath, seamPath, sepMeters) {
  if (!noSeamPath || noSeamPath.length < 4) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  // Baseline NO-SEAM path (proves physically how much extra carry & straightening the Kintsugi seam creates)
  ctx.lineCap = 'round';
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(42, 64, 78, 0.72)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(worldToCanvasX(noSeamPath[0].x), worldToCanvasY(noSeamPath[0].y));
  for (let i = 1; i < noSeamPath.length; i += 1) {
    ctx.lineTo(worldToCanvasX(noSeamPath[i].x), worldToCanvasY(noSeamPath[i].y));
  }
  ctx.stroke();
  ctx.setLineDash([]);

  const end = noSeamPath[noSeamPath.length - 1];
  const ex = worldToCanvasX(end.x);
  const ey = worldToCanvasY(end.y);
  const r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;

  ctx.beginPath();
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(38, 60, 74, 0.14)';
  ctx.fill();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(34, 58, 72, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp NO SEAM pill directly above the short/wide baseline rock
  ctx.beginPath();
  ctx.roundRect(ex - 42, ey - r - 24, 84, 19, 5);
  ctx.fillStyle = 'rgba(24, 34, 42, 0.86)';
  ctx.fill();
  ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#E6F0F5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NO SEAM', ex, ey - r - 14);

  // Bold diegetic KINTSUGI BOOST callout above the golden fast-lane segment (readable even at 250px thumbnail!)
  const seamMid = seamPath.find((p, idx) => p.onSeam && idx > 8) || seamPath[Math.floor(seamPath.length * 0.5)];
  const sx = worldToCanvasX(seamMid.x) + 18;
  const sy = worldToCanvasY(seamMid.y) - 34;
  const cmBoost = Math.round(sepMeters * 100);
  const label = `✦ GOLD SEAM +${cmBoost}cm`;
  const pillW = 148;
  ctx.beginPath();
  ctx.roundRect(sx - pillW * 0.5, sy - 13, pillW, 25, 7);
  ctx.fillStyle = 'rgba(24, 16, 8, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#FFD24C';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.font = '900 11.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#FFE488';
  ctx.fillText(label, sx, sy);

  ctx.restore();
}

function drawSkipBroomTarget(ctx, offsetY, angleRad) {
  // Authentic curling Skip's Broom planted on the straight release sightline at the tee (proves curl-break visually!)
  const dx = SHEET_LAYOUT.teeX - SHEET_LAYOUT.deliveryX;
  const rawBroomY = offsetY + Math.tan(angleRad) * dx;
  const broomY = Math.max(-SHEET_LAYOUT.halfWidth + 0.3, Math.min(SHEET_LAYOUT.halfWidth - 0.3, rawBroomY));
  const sx = worldToCanvasX(SHEET_LAYOUT.deliveryX);
  const sy = worldToCanvasY(offsetY);
  const bx = worldToCanvasX(SHEET_LAYOUT.teeX);
  const by = worldToCanvasY(broomY);

  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_LAYOUT.iceX, SHEET_LAYOUT.iceY, SHEET_LAYOUT.iceWidth, SHEET_LAYOUT.iceHeight);
  ctx.clip();

  // Faint straight release line from hack to Skip's Broom
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle = 'rgba(42, 74, 88, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.setLineDash([]);

  // Planted Skip's Broom head & angled handle resting on ice at target point
  ctx.translate(bx, by);
  ctx.fillStyle = 'rgba(18, 36, 46, 0.24)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 15, 7, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Handle rising away from house
  ctx.strokeStyle = '#9C6226';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(28, -22);
  ctx.stroke();

  // Crisp gold-trimmed Skip's broom target pad
  ctx.fillStyle = '#183244';
  ctx.strokeStyle = '#F7CE58';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-14, -5.5, 28, 11, 4);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(30, 58, 70, 0.84)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText("SKIP'S BROOM", 0, -10);
  ctx.restore();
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

  ctx.strokeStyle = 'rgba(72, 178, 232, 0.38)';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.setLineDash([10, 7]);
  ctx.strokeStyle = '#1988C6';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.setLineDash([]);

  const end = pts[pts.length - 1];
  const ex = worldToCanvasX(end.x);
  const ey = worldToCanvasY(end.y);
  const r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;
  ctx.beginPath();
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(66, 176, 234, 0.24)';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#157FB8';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#0D5E8E';
  ctx.fill();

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
  const isVerm = team === TEAMS.VERMILION;
  const jacket = isVerm ? '#B82E22' : '#1A457C';
  const jacketDark = isVerm ? '#5E130C' : '#0B203E';

  ctx.save();
  ctx.translate(worldToCanvasX(stoneX) + 8, worldToCanvasY(stoneY));
  ctx.rotate(angleRad);

  ctx.fillStyle = 'rgba(14, 34, 48, 0.20)';
  ctx.beginPath();
  ctx.ellipse(-34, 4, 21, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stabilizer broom
  ctx.strokeStyle = '#9C6226';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -12);
  ctx.lineTo(-48, -38);
  ctx.stroke();

  // Articulated team-jacket arms
  ctx.strokeStyle = jacket;
  ctx.lineWidth = 7.4;
  ctx.beginPath();
  ctx.moveTo(-28, 5);
  ctx.lineTo(-8, 2);
  ctx.moveTo(-30, -8);
  ctx.lineTo(-36, -19);
  ctx.stroke();

  // Shoulders in team athletic jacket with gold trim
  ctx.beginPath();
  ctx.roundRect(-48, -12, 26, 24, 9);
  ctx.fillStyle = jacket;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = jacketDark;
  ctx.stroke();

  ctx.strokeStyle = '#F5CF62';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-38, -10);
  ctx.lineTo(-38, 10);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-22, 0, 7.6, 0, Math.PI * 2);
  ctx.fillStyle = '#1F1A17';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#F3E5C8';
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

  // Bright gold seam-boost highlight (bold enough to read cleanly at 250px thumbnail scale!)
  if (!isGhost) {
    for (let i = 1; i < path.length; i += 1) {
      if (!path[i].onSeam) continue;
      ctx.beginPath();
      ctx.moveTo(worldToCanvasX(path[i - 1].x), worldToCanvasY(path[i - 1].y));
      ctx.lineTo(worldToCanvasX(path[i].x), worldToCanvasY(path[i].y));
      ctx.strokeStyle = 'rgba(255, 214, 52, 0.56)';
      ctx.lineWidth = 17;
      ctx.stroke();
    }
  }

  ctx.setLineDash(isGhost ? [9, 8] : [12, 7]);
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    ctx.beginPath();
    ctx.moveTo(worldToCanvasX(a.x), worldToCanvasY(a.y));
    ctx.lineTo(worldToCanvasX(b.x), worldToCanvasY(b.y));
    if (b.onSeam && !isGhost) {
      ctx.strokeStyle = '#EB9B00';
      ctx.lineWidth = 5.6;
    } else {
      ctx.strokeStyle = isGhost ? 'rgba(30, 54, 66, 0.72)' : 'rgba(18, 46, 62, 0.94)';
      ctx.lineWidth = isGhost ? 2.8 : 4.0;
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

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
      ctx.strokeStyle = '#FFFEE4';
      ctx.lineWidth = 2.8;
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
  ctx.fillStyle = isGhost ? 'rgba(30, 54, 66, 0.08)' : 'rgba(36, 120, 198, 0.24)';
  ctx.fill();

  ctx.beginPath();
  ctx.setLineDash([5, 4]);
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.strokeStyle = isGhost ? 'rgba(30, 54, 66, 0.72)' : '#155084';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = isGhost ? 'rgba(30, 54, 66, 0.80)' : '#E49B08';
  ctx.fill();

  if (isGhost && showGhostLabel && path.length > 10) {
    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(24, 52, 66, 0.86)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('UNSWEPT', ex, ey + r + 5);
  }

  ctx.restore();
}
