// Playable 3D Perspective Broadcast Camera (pure Canvas 2D projection, zero external deps).
// Low-angle Kyoto/Hokkaido/Sapporo halls, automatic 3D ice-level collision close-ups on gold-seam cracks,
// perspective house & Kintsugi seams, 3D granite stones, sculpted athletic sweepers, and ray-plane aim.

import { SHEET_LAYOUT, TEAMS } from '../sheet-geometry.js';
import { getHeritageRinkById } from '../rules/heritage-rinks.js';
import { getThrowingTeam, MATCH_PHASES, simulateUnsweptTrajectory } from '../rules/match-ends.js';
import { simulateSweptForwardProjection } from './aim-prediction-line.js';
import { clipIceRect, drawCircle, drawPill, uiFont } from './canvas-helpers.js';

const FOCAL = 820, CX = 640, CY = 328;

export function getBroadcastCameraState(state) {
  const fresh = state.seams?.find((s) => s.isFresh && s.ageSec < 1.2);
  if (fresh) return { x: Math.max(-0.5, fresh.impactX - 2.45), y: Math.max(-0.6, Math.min(0.6, fresh.impactY * 0.45)), z: 1.72, pitch: 0.285, isImpact: true };
  const act = state.activeStoneId !== null ? state.stones.find((s) => s.id === state.activeStoneId && s.active) : null;
  const fx = act ? act.x : 2.2, fy = act ? act.y : state.aim.offsetY;
  return { x: Math.max(-1.6, Math.min(1.55, fx - 3.25)), y: Math.max(-0.45, Math.min(0.45, fy * 0.32)), z: 2.48, pitch: 0.358, isImpact: false };
}

export function project3D(wx, wy, wz, cam) {
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), dx = wx - cam.x, dy = wy - cam.y, dz = wz - cam.z, depth = dx * cp - dz * sp;
  if (depth < 0.25) return null;
  const scale = FOCAL / depth;
  return { sx: CX + dy * scale, sy: CY - (dx * sp + dz * cp) * scale, scale, depth };
}

export function screenToWorldBroadcast(sx, sy, state) {
  const cam = getBroadcastCameraState(state), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const vx = (sx - CX) / FOCAL, vy = (CY - sy) / FOCAL, rdz = -sp + vy * cp;
  if (rdz >= -0.02) return { x: SHEET_LAYOUT.teeX, y: 0 };
  const t = -cam.z / rdz;
  return { x: cam.x + t * (cp + vy * sp), y: cam.y + t * vx };
}

const tracePts = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(pts[0].sx, pts[0].sy); for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].sx, pts[i].sy); };
const line = (ctx, x1, y1, x2, y2, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
const ell = (ctx, x, y, rx, ry, fill, stroke, lw = 2) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };
const lgrad = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of stops) g.addColorStop(t, c); return g; };
const rgrad = (ctx, x0, y0, r0, x1, y1, r1, stops) => { const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1); for (const [t, c] of stops) g.addColorStop(t, c); return g; };

export function drawBroadcast3DScene(ctx, state, isHumanTurn) {
  const cam = getBroadcastCameraState(state), rink = getHeritageRinkById(state.rinkId);
  ctx.save(); clipIceRect(ctx);
  drawArenaBackdrop3D(ctx, cam, rink);
  drawIceSheet3D(ctx, cam, rink);
  drawGoldSeams3D(ctx, state.seams, state.currentEnd, cam);
  drawHouseAndLines3D(ctx, cam);
  drawStoneWakes3D(ctx, state, cam);
  const labels = drawTrajectoriesAndBrush3D(ctx, state, cam, isHumanTurn);
  drawEntitiesDepthSorted3D(ctx, state, cam);
  drawImpactFx3D(ctx, state, cam);
  drawTacticalCallouts3D(ctx, state, cam, labels);
  ctx.restore();
}

function drawArenaBackdrop3D(ctx, cam, rink) {
  const { iceX, iceY, iceWidth: iceW, iceHeight: iceH } = SHEET_LAYOUT, hw = SHEET_LAYOUT.halfWidth + 0.35;
  const fl = project3D(9.25, -hw, 0, cam), fr = project3D(9.25, hw, 0, cam), tl = project3D(9.25, -hw, 1.9, cam), tr = project3D(9.25, hw, 1.9, cam);
  const ice = rink.id === 'hokkaido', night = rink.id === 'sapporo';

  ctx.fillStyle = lgrad(ctx, 0, iceY, 0, iceY + iceH, [[0, ice ? '#081828' : night ? '#0A1324' : '#18110E'], [0.32, ice ? '#15344E' : night ? '#13223D' : '#281B14'], [1, ice ? '#0D1E2E' : '#120E0C']]);
  ctx.fillRect(iceX, iceY, iceW, iceH);

  if (fl && fr && tl && tr) {
    ctx.fillStyle = lgrad(ctx, 0, iceY, 0, fl.sy, [[0, ice ? '#10283E' : '#241811'], [0.6, ice ? '#234C6B' : '#483220'], [1, ice ? '#0E2234' : '#20140D']]);
    ctx.beginPath(); ctx.moveTo(tl.sx - 180, iceY); ctx.lineTo(tr.sx + 180, iceY); ctx.lineTo(fr.sx + 80, fl.sy); ctx.lineTo(fl.sx - 80, fl.sy); ctx.closePath(); ctx.fill();
    const span = fr.sx - fl.sx, grid = ice ? 'rgba(18,52,78,0.52)' : 'rgba(72,46,24,0.58)';
    for (let i = 0; i < 7; i += 1) {
      const px = fl.sx + (i + 0.08) * (span / 7), pw = (span / 7) * 0.84, py = iceY + 12, ph = Math.max(24, fl.sy - py - 16);
      const pg = lgrad(ctx, px, py, px, py + ph, ice ? [[0, 'rgba(182,236,255,0.34)'], [0.65, 'rgba(120,204,240,0.16)'], [1, 'rgba(92,168,214,0.06)']] : [[0, 'rgba(255,228,154,0.34)'], [0.65, 'rgba(255,194,96,0.18)'], [1, 'rgba(255,172,76,0.08)']]);
      drawPill(ctx, px, py, pw, ph, 3, pg, ice ? 'rgba(154,224,252,0.44)' : 'rgba(218,174,88,0.42)', 1.2);
      for (let r = 1; r <= 3; r += 1) line(ctx, px + 2, py + (ph * r) / 4, px + pw - 2, py + (ph * r) / 4, grid, 1);
      line(ctx, px + pw * 0.5, py + 2, px + pw * 0.5, py + ph - 2, grid, 1);
    }
    line(ctx, fl.sx - 20, fl.sy, fr.sx + 20, fr.sy, ice ? '#9AE2FF' : '#E0B050', 2.6);
  }
  for (const side of [-1, 1]) {
    for (const lx of [3.8, 5.8, 7.8]) {
      if (!cam.isImpact && side === 1 && lx === 7.8) continue;
      const lp = project3D(lx, side * (hw + 0.14), 1.38, cam);
      if (!lp) continue;
      const r = Math.max(7, lp.scale * 0.105);
      drawCircle(ctx, lp.sx, lp.sy, r * 4.4, rgrad(ctx, lp.sx, lp.sy, 2, lp.sx, lp.sy, r * 4.4, [[0, ice ? 'rgba(162,234,255,0.60)' : 'rgba(255,216,120,0.60)'], [0.45, ice ? 'rgba(98,192,240,0.20)' : 'rgba(255,178,72,0.20)'], [1, 'rgba(0,0,0,0)']]));
      drawPill(ctx, lp.sx - r * 0.72, lp.sy - r, r * 1.44, r * 2, r * 0.55, ice ? '#E6FAFF' : '#FFF2C4', ice ? '#5BB4DA' : '#C98A2E', 1.4);
      ctx.fillStyle = ice ? '#143044' : '#332218';
      ctx.fillRect(lp.sx - r * 0.45, lp.sy - r - 2.5, r * 0.9, 3); ctx.fillRect(lp.sx - r * 0.45, lp.sy + r - 0.5, r * 0.9, 3);
    }
  }
  ctx.font = uiFont(800, 12); ctx.fillStyle = ice ? 'rgba(182,238,255,0.92)' : 'rgba(248,214,126,0.92)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`✦ ${rink.name} · SHEET 01 ✦`, CX, iceY + 24);
}

function drawIceSheet3D(ctx, cam, rink) {
  const hw = SHEET_LAYOUT.halfWidth + 0.12, nearX = Math.max(0.1, cam.x + 0.55), farX = 9.25;
  const pNL = project3D(nearX, -hw, 0, cam), pNR = project3D(nearX, hw, 0, cam), pFL = project3D(farX, -hw, 0, cam), pFR = project3D(farX, hw, 0, cam);
  if (!pNL || !pNR || !pFL || !pFR) return;
  const ice = rink.id === 'hokkaido', night = rink.id === 'sapporo';
  ctx.beginPath(); ctx.moveTo(pFL.sx, pFL.sy); ctx.lineTo(pFR.sx, pFR.sy); ctx.lineTo(pNR.sx, pNR.sy); ctx.lineTo(pNL.sx, pNL.sy); ctx.closePath();
  ctx.fillStyle = lgrad(ctx, 0, pFL.sy, 0, pNL.sy, [[0, ice ? '#A8D0E4' : night ? '#A4BED6' : '#BAD7D6'], [0.45, ice ? '#D2ECF8' : night ? '#C4DAEC' : '#E2F2F0'], [1, ice ? '#EBF7FC' : night ? '#DCEBF6' : '#EFF8F7']]);
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = lgrad(ctx, 0, pFL.sy, 0, pFL.sy + 90, [[0, ice ? 'rgba(164,232,255,0.30)' : 'rgba(255,212,126,0.28)'], [1, 'rgba(255,255,255,0)']]);
  ctx.fillRect(pFL.sx - 60, pFL.sy, pFR.sx - pFL.sx + 120, 90);
  for (const ry of [-1.85, 0, 1.85]) {
    const a = project3D(nearX, ry, 0, cam), b = project3D(farX, ry, 0, cam);
    if (a && b) line(ctx, b.sx, b.sy, a.sx, a.sy, lgrad(ctx, b.sx, b.sy, a.sx, a.sy, [[0, ry === 0 ? 'rgba(255,255,255,0.24)' : ice ? 'rgba(148,224,255,0.26)' : 'rgba(255,204,114,0.26)'], [1, 'rgba(255,255,255,0)']]), ry === 0 ? 110 : 62);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  for (let i = 0; i < 64; i += 1) { const pt = project3D(nearX + ((i * 1.37) % (farX - nearX)), ((i * 2.13) % 4.4) - 2.2, 0, cam); if (pt) ctx.fillRect(pt.sx, pt.sy, Math.max(1.2, pt.scale * 0.011), 1.4); }
  ctx.restore();
  for (const [f, n] of [[pFL, pNL], [pFR, pNR]]) { line(ctx, f.sx, f.sy, n.sx, n.sy, ice ? '#18364A' : '#3B281B', 10); line(ctx, f.sx, f.sy, n.sx, n.sy, ice ? '#8ED8F8' : '#E0B254', 2.2); }
}

function drawGoldSeams3D(ctx, seams, currentEnd, cam) {
  if (!seams?.length) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const seam of seams) {
    const pts = seam.points.map((p) => project3D(p.x, p.y, 0.002, cam)).filter(Boolean);
    if (pts.length < 2) continue;
    const ws = (pts.reduce((a, p) => a + p.scale, 0) / pts.length) / 145, f = seam.bornEnd === currentEnd;
    for (const [col, w] of [[f ? 'rgba(255,212,54,0.56)' : 'rgba(240,182,36,0.38)', f ? 30 : 24], ['rgba(58,30,4,0.95)', f ? 12.5 : 10.5], ['#FFD43E', f ? 7.8 : 6.5], ['#FFFDE6', f ? 2.8 : 2.3]]) {
      tracePts(ctx, pts); ctx.strokeStyle = col; ctx.lineWidth = w * ws; ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHouseAndLines3D(ctx, cam) {
  const { teeX, halfWidth: hw, backX } = SHEET_LAYOUT;
  for (const [radM, fill, stroke, lw] of [[SHEET_LAYOUT.houseR12, 'rgba(84,158,142,0.42)', '#2B685B', 2.8], [SHEET_LAYOUT.houseR8, 'rgba(242,250,249,0.82)', '#8CAEA7', 2], [SHEET_LAYOUT.houseR4, 'rgba(214,156,98,0.58)', '#9A6332', 2.2], [SHEET_LAYOUT.buttonRadius, '#FCFDFD', '#3B5258', 2]]) {
    ctx.beginPath();
    for (let i = 0; i <= 64; i += 1) { const a = (i / 64) * Math.PI * 2, p = project3D(teeX + Math.cos(a) * radM, Math.sin(a) * radM, 0, cam); if (p) i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
  }
  for (const [x1, y1, x2, y2, c, lw] of [[Math.max(0.2, cam.x + 0.6), 0, backX + 0.3, 0, 'rgba(42,74,84,0.38)', 1.5], [teeX, -hw, teeX, hw, 'rgba(42,74,84,0.42)', 1.6], [backX, -hw, backX, hw, 'rgba(44,72,82,0.62)', 2]]) {
    const a = project3D(x1, y1, 0, cam), b = project3D(x2, y2, 0, cam); if (a && b) line(ctx, a.sx, a.sy, b.sx, b.sy, c, lw);
  }
}

function drawStoneWakes3D(ctx, state, cam) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of state.stones) {
    if (!s.active || Math.hypot(s.vx, s.vy) < 0.25 || !s.trail || s.trail.length < 2 || (s.id === state.activeStoneId && state.brushTrail.length > 3)) continue;
    const pts = s.trail.slice(-22).map((p) => project3D(p.x, p.y, 0.015, cam)).filter(Boolean);
    for (let k = 1; k < pts.length; k += 1) {
      const t = k / (pts.length - 1), sc = pts[k].scale / 160;
      line(ctx, pts[k - 1].sx, pts[k - 1].sy, pts[k].sx, pts[k].sy, s.team === TEAMS.VERMILION ? `rgba(232,58,38,${0.18 + 0.66 * t})` : `rgba(34,118,218,${0.18 + 0.66 * t})`, (8 + 20 * t) * sc);
      line(ctx, pts[k - 1].sx, pts[k - 1].sy, pts[k].sx, pts[k].sy, `rgba(255,255,255,${0.16 + 0.62 * t})`, (3 + 7 * t) * sc);
    }
  }
  ctx.restore();
}

function drawTrajectoriesAndBrush3D(ctx, state, cam, isHumanTurn) {
  const labels = { unswept: null };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (state.brushTrail?.length >= 2) {
    const pts = state.brushTrail.map((p) => project3D(p.x, p.y, 0.004, cam)).filter(Boolean);
    if (pts.length >= 2) for (const [c, w] of [['rgba(78,186,240,0.46)', 36], ['rgba(205,244,255,0.80)', 22], ['rgba(255,255,255,0.96)', 10]]) { tracePts(ctx, pts); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
  }
  if (!cam.isImpact && state.phase === MATCH_PHASES.SLIDING && state.unsweptGhostPath.length > 2) {
    const gPts = state.unsweptGhostPath.map((p) => project3D(p.x, p.y, 0.005, cam)).filter(Boolean);
    if (gPts.length >= 2) {
      ctx.setLineDash([8, 7]); tracePts(ctx, gPts); ctx.strokeStyle = 'rgba(26,48,60,0.78)'; ctx.lineWidth = 3; ctx.stroke();
      const last = gPts[gPts.length - 1]; ctx.setLineDash([5, 4]); ell(ctx, last.sx, last.sy, last.scale * 0.175, last.scale * 0.075, 'rgba(26,48,60,0.16)', 'rgba(24,48,62,0.88)', 2.4); ctx.setLineDash([]);
      labels.unswept = last;
    }
    const act = state.stones.find((s) => s.id === state.activeStoneId && s.active);
    if (act && Math.hypot(act.vx, act.vy) > 0.12) {
      const fPts = simulateSweptForwardProjection(act, state.seams, state.sweepEnergy, state.sweepMode || 'line', state.currentEnd, state.rinkId).map((p) => project3D(p.x, p.y, 0.008, cam)).filter(Boolean);
      if (fPts.length >= 2) {
        tracePts(ctx, fPts); ctx.strokeStyle = 'rgba(72,186,245,0.46)'; ctx.lineWidth = 14; ctx.stroke();
        ctx.setLineDash([10, 7]); tracePts(ctx, fPts); ctx.strokeStyle = '#1484C6'; ctx.lineWidth = 4.4; ctx.stroke(); ctx.setLineDash([]);
        const end = fPts[fPts.length - 1]; ell(ctx, end.sx, end.sy, end.scale * 0.18, end.scale * 0.078, 'rgba(66,176,234,0.30)', '#1484C6', 2.8);
      }
    }
  } else if (state.phase === MATCH_PHASES.AIM && isHumanTurn) {
    const { offsetY, angleRad, weight, spinDir } = state.aim;
    const pts = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir, 1050, state.currentEnd, state.rinkId).map((p) => project3D(p.x, p.y, 0.008, cam)).filter(Boolean);
    if (pts.length >= 2) { ctx.setLineDash([10, 6]); tracePts(ctx, pts); ctx.strokeStyle = '#155084'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]); }
  }
  ctx.restore(); return labels;
}

function drawImpactFx3D(ctx, state, cam) {
  ctx.save();
  for (const seam of state.seams) {
    if (!seam.isFresh || seam.ageSec > 1.2) continue;
    const p = project3D(seam.impactX, seam.impactY, 0.02, cam);
    if (!p) continue;
    const prog = Math.min(1, seam.ageSec / 1), a = Math.max(0.25, 1 - prog * 0.72), rx = (0.35 + prog * 1.15) * p.scale, ry = rx * 0.44;
    drawCircle(ctx, p.sx, p.sy, rx * 0.85, rgrad(ctx, p.sx, p.sy, 4, p.sx, p.sy, rx * 0.85, [[0, `rgba(255,254,220,${0.72 * a})`], [0.45, `rgba(255,204,52,${0.36 * a})`], [1, 'rgba(255,204,52,0)']]));
    ell(ctx, p.sx, p.sy, rx, ry, null, `rgba(255,206,46,${0.95 * a})`, 5.5);
    ell(ctx, p.sx, p.sy, rx * 0.62, ry * 0.62, null, `rgba(255,255,255,${0.92 * a})`, 3);
  }
  for (const s of state.sparks) {
    const r = Math.max(0, s.life / s.maxLife), p = project3D(s.x, s.y, 0.06 + (1 - r) * 0.34, cam);
    if (!p) continue;
    const sz = Math.max(2.6, s.size * (p.scale / 115) * (0.7 + 0.8 * r));
    if (s.gold) { drawCircle(ctx, p.sx, p.sy, sz * 1.9, `rgba(255,204,48,${0.48 * r})`); drawCircle(ctx, p.sx, p.sy, sz, `rgba(255,250,192,${Math.min(1, r * 1.3)})`, `rgba(142,80,8,${0.85 * r})`, 1.1); }
    else {
      ctx.save(); ctx.translate(p.sx, p.sy); ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.beginPath(); ctx.moveTo(sz * 2.2, 0); ctx.lineTo(0, sz * 0.9); ctx.lineTo(-sz * 1.5, 0); ctx.lineTo(0, -sz * 0.9); ctx.closePath();
      ctx.fillStyle = `rgba(242,253,255,${Math.min(1, r * 1.3)})`; ctx.fill(); ctx.strokeStyle = `rgba(54,142,190,${0.9 * r})`; ctx.lineWidth = 1.1; ctx.stroke(); ctx.restore();
    }
  }
  ctx.restore();
}

function drawTacticalCallouts3D(ctx, state, cam, labels) {
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const fresh = state.seams?.find((s) => s.isFresh && s.ageSec < 1.2);
  if (fresh) {
    const p = project3D(fresh.impactX, fresh.impactY, 0.42, cam);
    if (p) { drawPill(ctx, p.sx - 102, p.sy - 20, 204, 34, 8, 'rgba(22,14,6,0.94)', '#FFD44E', 2.2); ctx.font = uiFont(900, 15.5); ctx.fillStyle = '#FFE68C'; ctx.fillText('✦ + NEW GOLD SEAM', p.sx, p.sy - 3); }
    ctx.restore(); return;
  }
  if (labels.unswept) {
    const u = labels.unswept; drawPill(ctx, u.sx - 40, u.sy - 34, 80, 21, 5, 'rgba(18,30,38,0.92)', 'rgba(204,228,240,0.65)', 1.2);
    ctx.font = uiFont(800, 10.5); ctx.fillStyle = '#EAF4F8'; ctx.fillText('UNSWEPT', u.sx, u.sy - 23.5);
  }
  if (state.seams?.length > 0) {
    const tip = state.seams[state.seams.length - 1].points[0], p = tip ? project3D(tip.x, tip.y, 0.04, cam) : null;
    if (p && p.sx > 220 && p.sx < 1040 && p.sy > 260 && p.sy < 650) {
      drawPill(ctx, p.sx - 10, p.sy + 14, 134, 22, 6, 'rgba(24,16,8,0.92)', '#F6C94E', 1.6);
      ctx.font = uiFont(900, 10.5); ctx.fillStyle = '#FFE488'; ctx.fillText('✦ GOLD FAST LANE', p.sx + 57, p.sy + 25);
    }
  }
  ctx.restore();
}

function drawEntitiesDepthSorted3D(ctx, state, cam) {
  const list = [];
  for (const s of state.stones) { if (s.active) { const p = project3D(s.x, s.y, 0, cam); if (p) list.push({ k: 0, d: p.depth, s, p }); } }
  if (state.phase === MATCH_PHASES.AIM) { const p = project3D(SHEET_LAYOUT.deliveryX + 0.5, state.aim.offsetY, 0, cam); if (p) list.push({ k: 0, d: p.depth, s: { team: getThrowingTeam(state), angle: state.aim.spinDir > 0 ? -0.5 : 0.5 }, p }); }
  if (!cam.isImpact && state.isSweeping && state.activeStoneId !== null) {
    const act = state.stones.find((s) => s.id === state.activeStoneId && s.active);
    if (act) for (const spc of [{ side: -1, dx: 0.12, dy: -0.86, bdx: 0.26, bdy: -0.02, ph: 0 }, { side: 1, dx: -0.24, dy: 0.94, bdx: 0.14, bdy: 0.08, ph: 1.7 }]) {
      const sp = project3D(act.x + spc.dx, act.y + spc.dy, 0, cam), bp = project3D(act.x + spc.bdx, act.y + spc.bdy, 0, cam);
      if (sp && bp) list.push({ k: 1, d: sp.depth, side: spc.side, team: act.team, sp, bp, phase: state.sweepTimeSec * 22 + spc.ph });
    }
  }
  list.sort((a, b) => b.d - a.d);
  for (const it of list) it.k === 0 ? drawStone3D(ctx, it.s, it.p) : drawSweeper3D(ctx, it);
}

function drawStone3D(ctx, stone, bp) {
  const rx = SHEET_LAYOUT.stoneRadius * bp.scale, ry = rx * 0.46, h = rx * 0.60, ty = bp.sy - h, v = stone.team === TEAMS.VERMILION;
  const cap = v ? '#D93829' : '#1E549F', hi = v ? '#FF8270' : '#74B8FF', dark = v ? '#6E140C' : '#0B2347';
  ctx.save();
  ell(ctx, bp.sx + rx * 0.14, bp.sy + ry * 0.22, rx * 1.12, ry * 1.08, 'rgba(10,24,34,0.36)');
  ctx.beginPath(); ctx.ellipse(bp.sx, bp.sy, rx, ry, 0, 0, Math.PI); ctx.lineTo(bp.sx - rx, ty); ctx.ellipse(bp.sx, ty, rx, ry, 0, Math.PI, Math.PI * 2); ctx.closePath();
  ctx.fillStyle = lgrad(ctx, bp.sx - rx, 0, bp.sx + rx, 0, [[0, '#464E54'], [0.28, '#989FA4'], [0.58, '#CECFCC'], [0.84, '#6A7177'], [1, '#30363B']]); ctx.fill();
  ctx.strokeStyle = '#22282C'; ctx.lineWidth = Math.max(1.2, rx * 0.045); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(bp.sx, bp.sy - h * 0.42, rx * 0.99, ry * 0.92, 0, 0.08, Math.PI - 0.08); ctx.strokeStyle = 'rgba(232,230,222,0.75)'; ctx.lineWidth = Math.max(2.2, h * 0.34); ctx.stroke();
  ell(ctx, bp.sx, ty, rx, ry, rgrad(ctx, bp.sx - rx * 0.25, ty - ry * 0.25, rx * 0.1, bp.sx, ty, rx, [[0, '#8E979E'], [0.7, '#586066'], [1, '#343A3F']]), '#22282C', Math.max(1, rx * 0.04));
  ell(ctx, bp.sx, ty, rx * 0.64, ry * 0.64, null, '#E6B84C', Math.max(1.4, rx * 0.06));
  ell(ctx, bp.sx, ty, rx * 0.56, ry * 0.56, rgrad(ctx, bp.sx - rx * 0.18, ty - ry * 0.2, 1, bp.sx, ty, rx * 0.58, [[0, hi], [0.55, cap], [1, dark]]));
  const rise = h * 0.62, hx = Math.sin(stone.angle) * rx * 0.52, hy = Math.cos(stone.angle) * ry * 0.42;
  ctx.lineCap = 'round';
  for (const [col, lw] of [[dark, Math.max(3.6, rx * 0.20)], [cap, Math.max(2.4, rx * 0.13)]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(bp.sx, ty); ctx.lineTo(bp.sx, ty - rise); ctx.lineTo(bp.sx + hx, ty - rise + hy); ctx.stroke(); }
  line(ctx, bp.sx, ty - rise, bp.sx + hx * 0.85, ty - rise + hy * 0.85, 'rgba(255,250,236,0.86)', Math.max(1.1, rx * 0.05));
  ctx.restore();
}

function drawSweeper3D(ctx, { sp, bp, side, team, phase }) {
  const s = sp.scale * 0.58, v = team === TEAMS.VERMILION, jDark = v ? '#7C170F' : '#0E2952', jMid = v ? '#C83426' : '#1F549B', jHi = v ? '#F27464' : '#589BEE';
  const fx = sp.sx, fy = sp.sy, hipX = fx - side * s * 0.02, hipY = fy - s * 0.34, shX = fx - side * s * 0.22, shY = fy - s * 0.54;
  const headX = shX - side * s * 0.09, headY = shY - s * 0.13, padX = bp.sx + Math.sin(phase) * s * 0.07, padY = bp.sy;
  ctx.save();
  ell(ctx, fx, fy + 3, s * 0.30, s * 0.095, 'rgba(12,28,40,0.30)');
  drawCircle(ctx, padX, padY, s * 0.34, rgrad(ctx, padX, padY, 2, padX, padY, s * 0.34, [[0, 'rgba(255,255,255,0.96)'], [0.5, 'rgba(174,234,255,0.54)'], [1, 'rgba(174,234,255,0)']]));
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2 + phase * 0.2; ctx.fillRect(padX + Math.cos(a) * s * (0.14 + (i % 3) * 0.065), padY + Math.sin(a) * s * 0.095 - 2, 3.4, 2.3); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [kx, ky, ax, ay, back] of [[fx + side * s * 0.10, fy - s * 0.16, fx + s * 0.16, fy - s * 0.02, true], [fx - side * s * 0.12, fy - s * 0.18, fx - s * 0.14, fy, false]]) {
    ctx.strokeStyle = back ? '#131922' : '#1E2734'; ctx.lineWidth = Math.max(6.2, s * 0.125); ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.quadraticCurveTo(kx - side * s * 0.04, ky - s * 0.02, ax, ay); ctx.stroke();
    ctx.strokeStyle = back ? '#253140' : '#3A4A5E'; ctx.lineWidth = Math.max(2.2, s * 0.044); ctx.beginPath(); ctx.moveTo(hipX - side * s * 0.02, hipY); ctx.quadraticCurveTo(kx - side * s * 0.05, ky - s * 0.03, kx, ky); ctx.stroke();
    drawPill(ctx, ax - s * 0.09, ay - s * 0.032, s * 0.18, s * 0.07, 3.5, '#10151C', '#E8F4FA', 1.2);
  }
  ctx.beginPath(); ctx.moveTo(hipX - s * 0.13, hipY + s * 0.03); ctx.quadraticCurveTo((hipX + shX) * 0.5 - s * 0.17, (hipY + shY) * 0.5 - s * 0.04, shX - s * 0.14, shY); ctx.quadraticCurveTo(shX, shY - s * 0.08, shX + s * 0.15, shY + s * 0.04); ctx.quadraticCurveTo((hipX + shX) * 0.5 + s * 0.14, (hipY + shY) * 0.5 + s * 0.05, hipX + s * 0.12, hipY + s * 0.05); ctx.closePath();
  ctx.fillStyle = lgrad(ctx, shX - s * 0.14, shY - s * 0.06, hipX + s * 0.16, hipY + s * 0.06, [[0, jHi], [0.52, jMid], [1, jDark]]); ctx.fill(); ctx.strokeStyle = '#091830'; ctx.lineWidth = 1.6; ctx.stroke();
  line(ctx, shX - s * 0.12, shY + s * 0.07, shX + s * 0.12, shY + s * 0.095, '#F6D266', Math.max(2.4, s * 0.04));
  drawPill(ctx, shX - s * 0.075, shY - s * 0.04, s * 0.15, s * 0.055, 3, '#F4F8FC');
  const hr = Math.max(6.2, s * 0.108);
  drawCircle(ctx, headX, headY, hr, rgrad(ctx, headX - hr * 0.25, headY - hr * 0.2, 1, headX, headY, hr, [[0, '#F6D3B2'], [1, '#C4926B']]), '#2B1D14', 1.3);
  ctx.beginPath(); ctx.arc(headX, headY - hr * 0.12, hr * 1.04, Math.PI * 0.98, Math.PI * 2.08); ctx.closePath(); ctx.fillStyle = '#1E1A18'; ctx.fill();
  const topX = shX + side * s * 0.16, topY = shY - s * 0.08;
  line(ctx, topX, topY, padX, padY, '#5E3814', Math.max(4.4, s * 0.052)); line(ctx, topX, topY, padX, padY, '#D99E4E', Math.max(2.2, s * 0.026)); line(ctx, topX, topY, padX, padY, 'rgba(255,244,208,0.78)', Math.max(1, s * 0.01));
  drawPill(ctx, padX - s * 0.16, padY - s * 0.042, s * 0.32, s * 0.082, 3.5, '#132738', '#FAFEFF', 1.8);
  for (const [t, front] of [[0.24, false], [0.56, true]]) {
    const gx = topX + (padX - topX) * t, gy = topY + (padY - topY) * t, sx = shX + (front ? side : -side) * s * 0.06, sy = shY + s * 0.05;
    ctx.strokeStyle = front ? jHi : jMid; ctx.lineWidth = Math.max(5.2, s * 0.088);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + gx) * 0.5 - side * s * 0.04, (sy + gy) * 0.5 + s * 0.05, gx, gy); ctx.stroke();
    drawCircle(ctx, gx, gy, Math.max(3.6, s * 0.046), '#171C24', '#F3CB5C', 1.3);
  }
  ctx.restore();
}
