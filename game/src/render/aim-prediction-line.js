// Shared-integrator aim prediction arc with Skip's Broom, NO-SEAM vs GOLD-SEAM comparison, and live swept projection.

import { SHEET_LAYOUT, TEAMS, worldToCanvasX as wx, worldToCanvasY as wy } from '../sheet-geometry.js';
import { getThrowingTeam, MATCH_PHASES, simulateUnsweptTrajectory } from '../rules/match-ends.js';
import { applySlideFriction } from '../physics/stone-slide-friction.js';
import { applyCurlFromRotation } from '../physics/curl-from-rotation.js';
import { getSweepPhysicsMultipliers } from '../physics/sweep-cuts-friction-and-curl.js';
import { applySeamLaneGuidance, sampleSeamFastLane } from '../physics/seam-fast-lanes.js';
import { samplePebbleWearFriction } from '../physics/pebble-wear-and-split-clock.js';
import { getHeritageRinkById } from '../rules/heritage-rinks.js';
import { clipIceRect, drawCircle, drawPill, uiFont } from './canvas-helpers.js';

const traceWorld = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(wx(pts[0].x), wy(pts[0].y)); for (let i = 1; i < pts.length; i += 1) ctx.lineTo(wx(pts[i].x), wy(pts[i].y)); };

export function drawAimAndGhostTrajectory(ctx, state, isHumanTurn) {
  if (state.phase === MATCH_PHASES.AIM && isHumanTurn) {
    const { offsetY, angleRad, weight, spinDir } = state.aim;
    const path = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir, 1050, state.currentEnd, state.rinkId);
    drawSkipBroomTarget(ctx, offsetY, angleRad);
    if (path.some((p) => p.onSeam)) {
      const ns = simulateUnsweptTrajectory([], offsetY, angleRad, weight, spinDir, 1050, state.currentEnd, state.rinkId);
      const sep = Math.hypot(path[path.length - 1].x - ns[ns.length - 1].x, path[path.length - 1].y - ns[ns.length - 1].y);
      if (sep >= 0.28) drawNoSeamComparisonArc(ctx, ns, path, sep);
    }
    drawPathSegments(ctx, path, false, false);
    drawTopDownThrower(ctx, SHEET_LAYOUT.deliveryX, offsetY, angleRad, getThrowingTeam(state));
    return;
  }
  if (state.phase === MATCH_PHASES.SLIDING && state.unsweptGhostPath.length > 2) {
    const swept = state.brushTrail.length > 4;
    drawPathSegments(ctx, state.unsweptGhostPath, true, swept);
    if (swept && state.activeStoneId !== null) {
      const act = state.stones.find((s) => s.id === state.activeStoneId);
      if (act?.active && Math.hypot(act.vx, act.vy) > 0.12) drawSweptForwardArc(ctx, simulateSweptForwardProjection(act, state.seams, state.sweepEnergy, state.sweepMode || 'line', state.currentEnd, state.rinkId));
    }
  }
}

export function simulateSweptForwardProjection(stone, seams, sweepEnergy, sweepMode = 'line', currentEnd = 1, rinkId = 'kyoto') {
  const rink = getHeritageRinkById(rinkId), pebble = 1 + (samplePebbleWearFriction(currentEnd) - 1) * rink.pebbleWearScale;
  const g = { x: stone.x, y: stone.y, vx: stone.vx, vy: stone.vy, spinDir: stone.spinDir, omega: stone.omega, angle: stone.angle };
  let e = sweepEnergy; const dt = SHEET_LAYOUT.fixedStep, pts = [{ x: g.x, y: g.y }];
  for (let step = 0; step < 900; step += 1) {
    const seam = sampleSeamFastLane(g.x, g.y, seams); applySeamLaneGuidance(g, seam, dt);
    const mode = e > 0.02 ? sweepMode : null; if (mode) e = Math.max(0, e - 0.22 * dt);
    const sm = getSweepPhysicsMultipliers(mode, e);
    applyCurlFromRotation(g, dt, seam.curlMult * rink.curlScale * sm.curlMult);
    const mv = applySlideFriction(g, dt, seam.frictionMult * pebble * rink.frictionScale * sm.frictionMult);
    g.x += g.vx * dt; g.y += g.vy * dt;
    if (step % 6 === 0 || !mv) pts.push({ x: g.x, y: g.y });
    if (!mv) break;
  }
  return pts;
}

function drawNoSeamComparisonArc(ctx, ns, seamPath, sep) {
  if (!ns || ns.length < 4) return;
  ctx.save(); clipIceRect(ctx); ctx.lineCap = 'round'; ctx.setLineDash([7, 7]);
  traceWorld(ctx, ns); ctx.strokeStyle = 'rgba(42,64,78,0.78)'; ctx.lineWidth = 2.8; ctx.stroke(); ctx.setLineDash([]);
  const end = ns[ns.length - 1], ex = wx(end.x), ey = wy(end.y), r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;
  ctx.setLineDash([4, 4]); drawCircle(ctx, ex, ey, r, 'rgba(38,60,74,0.16)', 'rgba(34,58,72,0.88)', 2.4); ctx.setLineDash([]);
  drawPill(ctx, ex - 42, ey - r - 24, 84, 19, 5, 'rgba(24,34,42,0.88)');
  ctx.font = uiFont(800, 10.5); ctx.fillStyle = '#E6F0F5'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NO SEAM', ex, ey - r - 14);
  const mid = seamPath.find((p, i) => p.onSeam && i > 8) || seamPath[Math.floor(seamPath.length * 0.5)], sx = wx(mid.x) + 18, sy = wy(mid.y) - 34;
  drawPill(ctx, sx - 76, sy - 13, 152, 26, 7, 'rgba(24,16,8,0.92)', '#FFD24C', 1.8);
  ctx.font = uiFont(900, 11.5); ctx.fillStyle = '#FFE488'; ctx.fillText(`✦ GOLD SEAM +${Math.round(sep * 100)}cm`, sx, sy); ctx.restore();
}

function drawSkipBroomTarget(ctx, offsetY, angleRad) {
  const bx = wx(SHEET_LAYOUT.teeX), by = wy(Math.max(-SHEET_LAYOUT.halfWidth + 0.3, Math.min(SHEET_LAYOUT.halfWidth - 0.3, offsetY + Math.tan(angleRad) * (SHEET_LAYOUT.teeX - SHEET_LAYOUT.deliveryX))));
  ctx.save(); clipIceRect(ctx); ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(42,74,88,0.42)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(wx(SHEET_LAYOUT.deliveryX), wy(offsetY)); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
  ctx.translate(bx, by); ctx.strokeStyle = '#9C6226'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -20); ctx.stroke();
  drawPill(ctx, -13, -5, 26, 10, 4, '#183244', '#F7CE58', 1.8); ctx.restore();
}

function drawSweptForwardArc(ctx, pts) {
  if (!pts || pts.length < 3) return;
  ctx.save(); clipIceRect(ctx); ctx.lineCap = 'round';
  traceWorld(ctx, pts); ctx.strokeStyle = 'rgba(72,178,232,0.38)'; ctx.lineWidth = 9; ctx.stroke();
  ctx.setLineDash([10, 7]); ctx.strokeStyle = '#1988C6'; ctx.lineWidth = 3.2; ctx.stroke(); ctx.setLineDash([]);
  const end = pts[pts.length - 1]; drawCircle(ctx, wx(end.x), wy(end.y), SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter, 'rgba(66,176,234,0.24)', '#157FB8', 2.4); ctx.restore();
}

function drawTopDownThrower(ctx, sx, sy, ang, team) {
  const j = team === TEAMS.VERMILION ? '#B82E22' : '#1A457C';
  ctx.save(); ctx.translate(wx(sx) + 8, wy(sy)); ctx.rotate(ang);
  drawPill(ctx, -46, -11, 24, 22, 8, j, '#141A20', 1.8); drawCircle(ctx, -22, 0, 7, '#1F1A17', '#F3E5C8', 1.5); ctx.restore();
}

function drawPathSegments(ctx, path, isGhost, showLabel = false) {
  if (!path || path.length < 2) return;
  ctx.save(); clipIceRect(ctx); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!isGhost) for (let i = 1; i < path.length; i += 1) if (path[i].onSeam) { ctx.beginPath(); ctx.moveTo(wx(path[i - 1].x), wy(path[i - 1].y)); ctx.lineTo(wx(path[i].x), wy(path[i].y)); ctx.strokeStyle = 'rgba(255,214,52,0.58)'; ctx.lineWidth = 17; ctx.stroke(); }
  ctx.setLineDash(isGhost ? [9, 8] : [12, 7]);
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1], b = path[i]; ctx.beginPath(); ctx.moveTo(wx(a.x), wy(a.y)); ctx.lineTo(wx(b.x), wy(b.y));
    ctx.strokeStyle = b.onSeam && !isGhost ? '#EB9B00' : isGhost ? 'rgba(30,54,66,0.72)' : 'rgba(18,46,62,0.94)';
    ctx.lineWidth = b.onSeam && !isGhost ? 5.6 : isGhost ? 2.8 : 4; ctx.stroke();
  }
  ctx.setLineDash([]);
  const end = path[path.length - 1], ex = wx(end.x), ey = wy(end.y), r = SHEET_LAYOUT.stoneRadius * SHEET_LAYOUT.pxPerMeter;
  ctx.setLineDash([5, 4]); drawCircle(ctx, ex, ey, r, isGhost ? 'rgba(30,54,66,0.08)' : 'rgba(36,120,198,0.24)', isGhost ? 'rgba(30,54,66,0.72)' : '#155084', 2.8);
  ctx.setLineDash([]); drawCircle(ctx, ex, ey, 4.2, isGhost ? 'rgba(30,54,66,0.80)' : '#E49B08');
  if (isGhost && showLabel && path.length > 10) { ctx.font = uiFont(800, 10.5); ctx.fillStyle = 'rgba(24,52,66,0.86)'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('UNSWEPT', ex, ey + r + 5); }
  ctx.restore();
}
