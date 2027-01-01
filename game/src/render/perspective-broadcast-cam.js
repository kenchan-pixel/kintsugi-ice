// Playable AAA 3D Perspective Broadcast Camera using exact 1-point projective homography matched to
// painted Kyoto/Hokkaido/Sapporo halls, recessed under-ice house rings, real-time ice mirror reflections,
// PBR-shaded 3D granite stone sprites, illustrated athletic sweepers, and exact ray-plane aiming inverse.

import { SHEET_LAYOUT, TEAMS } from '../sheet-geometry.js';
import { getThrowingTeam, MATCH_PHASES, simulateUnsweptTrajectory } from '../rules/match-ends.js';
import { simulateSweptForwardProjection } from './aim-prediction-line.js';
import { clipIceRect, drawCircle, drawPill, uiFont } from './canvas-helpers.js';

const ARENA_QUADS = Object.freeze({
  kyoto: { asset: 'arenaKyoto3d', yFar: 212, wFar: 166, yNear: 620, wNear: 602, darkIce: false },
  hokkaido: { asset: 'arenaHokkaido3d', yFar: 222, wFar: 162, yNear: 620, wNear: 730, darkIce: false },
  sapporo: { asset: 'arenaSapporo3d', yFar: 252, wFar: 128, yNear: 620, wNear: 708, darkIce: true },
});

function getArenaSpec(rinkId) {
  if (rinkId === 'hokkaido' || rinkId === 'otaru') return ARENA_QUADS.hokkaido;
  if (rinkId === 'sapporo' || rinkId === 'nagano') return ARENA_QUADS.sapporo;
  return ARENA_QUADS.kyoto;
}

export function getBroadcastCameraState(state) {
  const spec = getArenaSpec(state.rinkId);
  const fresh = state.seams?.find((s) => s.isFresh && s.ageSec < 1.2);
  const yFar = SHEET_LAYOUT.iceY + spec.yFar, yNear = SHEET_LAYOUT.iceY + spec.yNear;
  const wFar = spec.wFar, wNear = spec.wNear, ratio = wFar / wNear;
  const yH = (yFar * wNear - yNear * wFar) / (wNear - wFar);
  const farX = 8.95;
  const nearX = fresh ? Math.max(2.85, Math.min(3.60, fresh.impactX - 1.85)) : state.activePuzzle ? 2.55 : 2.75;
  return { spec, cx: SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth * 0.5, yFar, yNear, wFar, wNear, ratio, yH, nearX, farX, isImpact: Boolean(fresh) };
}

export function project3D(wx, wy, wz, cam) {
  const t = (wx - cam.nearX) / (cam.farX - cam.nearX);
  const D = cam.ratio + t * (1 - cam.ratio);
  if (D <= 0.04) return null;
  const w = cam.wFar / D, scale = w / SHEET_LAYOUT.halfWidth;
  return { sx: cam.cx + (wy / SHEET_LAYOUT.halfWidth) * w, sy: cam.yH + (cam.yNear - cam.yH) * (w / cam.wNear) - wz * scale * 0.72, scale, depth: D };
}

export function screenToWorldBroadcast(sx, sy, state) {
  const cam = getBroadcastCameraState(state), w = cam.wNear * ((sy - cam.yH) / (cam.yNear - cam.yH));
  if (w <= 8) return { x: SHEET_LAYOUT.teeX, y: 0 };
  const t = (cam.wFar / w - cam.ratio) / (1 - cam.ratio);
  return { x: cam.nearX + t * (cam.farX - cam.nearX), y: ((sx - cam.cx) / w) * SHEET_LAYOUT.halfWidth };
}

const tracePts = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(pts[0].sx, pts[0].sy); for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].sx, pts[i].sy); };
const line = (ctx, x1, y1, x2, y2, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
const ell = (ctx, x, y, rx, ry, fill, stroke, lw = 2) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } };

function clipIceTrapezoid(ctx, cam) {
  ctx.beginPath();
  ctx.moveTo(cam.cx - cam.wFar, cam.yFar); ctx.lineTo(cam.cx + cam.wFar, cam.yFar);
  ctx.lineTo(cam.cx + cam.wNear, cam.yNear); ctx.lineTo(cam.cx - cam.wNear, cam.yNear);
  ctx.closePath(); ctx.clip();
}

export function drawBroadcast3DScene(ctx, assets, state, isHumanTurn) {
  const cam = getBroadcastCameraState(state), { iceX, iceY, iceWidth, iceHeight } = SHEET_LAYOUT;
  ctx.save(); clipIceRect(ctx);

  const bgImg = assets[cam.spec.asset] || assets.arenaKyoto3d;
  if (bgImg) ctx.drawImage(bgImg, iceX, iceY, iceWidth, iceHeight);
  else { ctx.fillStyle = '#18110E'; ctx.fillRect(iceX, iceY, iceWidth, iceHeight); }

  ctx.save();
  clipIceTrapezoid(ctx, cam);
  drawHouseAndLines3D(ctx, cam);
  drawGoldSeams3D(ctx, state.seams, state.currentEnd, cam);
  drawStoneWakes3D(ctx, state, cam);
  const labels = drawTrajectoriesAndBrush3D(ctx, state, cam, isHumanTurn);
  ctx.restore();

  drawEntitiesDepthSorted3D(ctx, assets, state, cam);
  drawImpactFx3D(ctx, state, cam);
  drawTacticalCallouts3D(ctx, state, cam, labels);
  ctx.restore();
}

function drawHouseAndLines3D(ctx, cam) {
  const { teeX, halfWidth: hw, backX } = SHEET_LAYOUT, dark = cam.spec.darkIce;
  const ring = (radM, fill, stroke, lw, blend) => {
    ctx.save(); ctx.beginPath();
    for (let i = 0; i <= 64; i += 1) {
      const a = (i / 64) * Math.PI * 2, p = project3D(teeX + Math.cos(a) * radM, Math.sin(a) * radM, 0, cam);
      if (p) i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
    }
    ctx.closePath();
    if (fill) { ctx.globalCompositeOperation = blend; ctx.fillStyle = fill; ctx.fill(); }
    ctx.globalCompositeOperation = 'source-over';
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.restore();
  };
  ring(SHEET_LAYOUT.houseR12, dark ? 'rgba(64,174,170,0.38)' : 'rgba(72,158,144,0.48)', dark ? 'rgba(130,224,218,0.85)' : 'rgba(34,92,82,0.78)', 2.4, dark ? 'source-over' : 'multiply');
  ring(SHEET_LAYOUT.houseR8, dark ? 'rgba(220,242,252,0.52)' : 'rgba(248,253,253,0.74)', dark ? 'rgba(194,224,242,0.82)' : 'rgba(128,162,156,0.72)', 1.8, 'source-over');
  ring(SHEET_LAYOUT.houseR4, dark ? 'rgba(232,162,84,0.58)' : 'rgba(218,148,82,0.58)', dark ? 'rgba(255,204,116,0.90)' : 'rgba(148,88,36,0.82)', 2.1, dark ? 'source-over' : 'multiply');
  ring(SHEET_LAYOUT.buttonRadius, 'rgba(252,254,254,0.92)', 'rgba(48,74,82,0.82)', 1.9, 'source-over');

  const lc = dark ? 'rgba(190,224,244,0.38)' : 'rgba(34,64,74,0.36)';
  for (const [x1, y1, x2, y2, lw] of [[cam.nearX, 0, backX + 0.4, 0, 1.5], [teeX, -hw, teeX, hw, 1.7], [backX, -hw, backX, hw, 2]]) {
    const a = project3D(x1, y1, 0, cam), b = project3D(x2, y2, 0, cam);
    if (a && b) line(ctx, a.sx, a.sy, b.sx, b.sy, lc, lw);
  }
}

function drawGoldSeams3D(ctx, seams, currentEnd, cam) {
  if (!seams?.length) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const seam of seams) {
    const pts = seam.points.map((p) => project3D(p.x, p.y, 0, cam)).filter(Boolean);
    if (pts.length < 2) continue;
    const ws = Math.max(0.55, (pts.reduce((a, p) => a + p.scale, 0) / pts.length) / 145), f = seam.bornEnd === currentEnd;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    tracePts(ctx, pts); ctx.strokeStyle = f ? 'rgba(255,204,54,0.62)' : 'rgba(255,194,48,0.46)'; ctx.lineWidth = (f ? 34 : 26) * ws; ctx.stroke();
    ctx.restore();
    for (const [col, w] of [['rgba(46,24,4,0.86)', f ? 10 : 8], ['#F8C632', f ? 6.4 : 5], ['#FFFBE0', f ? 2.2 : 1.8]]) {
      tracePts(ctx, pts); ctx.strokeStyle = col; ctx.lineWidth = w * ws; ctx.stroke();
    }
    const mid = pts[Math.floor(pts.length * 0.5)];
    if (mid) {
      const r = (f ? 15 : 10) * ws;
      ctx.save(); ctx.translate(mid.sx, mid.sy); ctx.fillStyle = 'rgba(255,254,232,0.95)'; ctx.beginPath();
      for (let i = 0; i < 8; i += 1) { const rad = i % 2 === 0 ? r : r * 0.22, a = (i * Math.PI) / 4; i === 0 ? ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad) : ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}

function drawStoneWakes3D(ctx, state, cam) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of state.stones) {
    if (!s.active || Math.hypot(s.vx, s.vy) < 0.25 || !s.trail || s.trail.length < 2 || (s.id === state.activeStoneId && state.brushTrail.length > 3)) continue;
    const pts = s.trail.slice(-22).map((p) => project3D(p.x, p.y, 0.01, cam)).filter(Boolean);
    for (let k = 1; k < pts.length; k += 1) {
      const t = k / (pts.length - 1), sc = pts[k].scale / 160;
      line(ctx, pts[k - 1].sx, pts[k - 1].sy, pts[k].sx, pts[k].sy, s.team === TEAMS.VERMILION ? `rgba(232,58,38,${0.18 + 0.68 * t})` : `rgba(34,118,218,${0.18 + 0.68 * t})`, (8 + 22 * t) * sc);
      line(ctx, pts[k - 1].sx, pts[k - 1].sy, pts[k].sx, pts[k].sy, `rgba(255,255,255,${0.16 + 0.64 * t})`, (3 + 7 * t) * sc);
    }
  }
  ctx.restore();
}

function drawTrajectoriesAndBrush3D(ctx, state, cam, isHumanTurn) {
  const labels = { unswept: null, noSeam: null, seamBoost: null };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (state.brushTrail?.length >= 2) {
    const pts = state.brushTrail.map((p) => project3D(p.x, p.y, 0, cam)).filter(Boolean);
    if (pts.length >= 2) for (const [c, w] of [['rgba(72,184,244,0.36)', 34], ['rgba(202,244,255,0.68)', 20], ['rgba(255,255,255,0.92)', 8.5]]) { tracePts(ctx, pts); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
  }
  if (!cam.isImpact && state.phase === MATCH_PHASES.SLIDING && state.unsweptGhostPath.length > 2) {
    const gPts = state.unsweptGhostPath.map((p) => project3D(p.x, p.y, 0, cam)).filter(Boolean);
    if (gPts.length >= 2) {
      ctx.setLineDash([8, 7]); tracePts(ctx, gPts); ctx.strokeStyle = 'rgba(20,44,58,0.78)'; ctx.lineWidth = 2.8; ctx.stroke();
      const last = gPts[gPts.length - 1];
      ctx.setLineDash([5, 4]); ell(ctx, last.sx, last.sy, last.scale * 0.175, last.scale * 0.068, 'rgba(20,44,58,0.16)', 'rgba(20,44,58,0.88)', 2.2); ctx.setLineDash([]);
      labels.unswept = last;
    }
    const act = state.stones.find((s) => s.id === state.activeStoneId && s.active);
    if (act && Math.hypot(act.vx, act.vy) > 0.12) {
      const fPts = simulateSweptForwardProjection(act, state.seams, state.sweepEnergy, state.sweepMode || 'line', state.currentEnd, state.rinkId).map((p) => project3D(p.x, p.y, 0, cam)).filter(Boolean);
      if (fPts.length >= 2) {
        tracePts(ctx, fPts); ctx.strokeStyle = 'rgba(72,188,248,0.44)'; ctx.lineWidth = 12; ctx.stroke();
        ctx.setLineDash([9, 6]); tracePts(ctx, fPts); ctx.strokeStyle = '#1282C6'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
        const end = fPts[fPts.length - 1]; ell(ctx, end.sx, end.sy, end.scale * 0.18, end.scale * 0.072, 'rgba(66,176,234,0.28)', '#1282C6', 2.6);
      }
    }
  } else if (state.phase === MATCH_PHASES.AIM && isHumanTurn) {
    const { offsetY, angleRad, weight, spinDir } = state.aim;
    const raw = simulateUnsweptTrajectory(state.seams, offsetY, angleRad, weight, spinDir, 1050, state.currentEnd, state.rinkId);
    const pts = raw.map((p) => { const pr = project3D(p.x, p.y, 0, cam); return pr ? { ...pr, onSeam: p.onSeam } : null; }).filter(Boolean);
    if (raw.some((p) => p.onSeam)) {
      const nsRaw = simulateUnsweptTrajectory([], offsetY, angleRad, weight, spinDir, 1050, state.currentEnd, state.rinkId);
      const sep = Math.hypot(raw[raw.length - 1].x - nsRaw[nsRaw.length - 1].x, raw[raw.length - 1].y - nsRaw[nsRaw.length - 1].y);
      const nsPts = nsRaw.map((p) => project3D(p.x, p.y, 0, cam)).filter(Boolean);
      if (sep >= 0.25 && nsPts.length >= 2) {
        ctx.setLineDash([8, 7]); tracePts(ctx, nsPts); ctx.strokeStyle = cam.spec.darkIce ? 'rgba(210,234,252,0.72)' : 'rgba(28,52,66,0.78)'; ctx.lineWidth = 3; ctx.stroke();
        const nsEnd = nsPts[nsPts.length - 1];
        ctx.setLineDash([5, 4]); ell(ctx, nsEnd.sx, nsEnd.sy, nsEnd.scale * 0.18, nsEnd.scale * 0.072, 'rgba(180,210,230,0.18)', cam.spec.darkIce ? '#D8EEFF' : '#244052', 2.2); ctx.setLineDash([]);
        labels.noSeam = nsEnd;
        const smMid = pts.find((p, i) => p.onSeam && i > 8) || pts[Math.floor(pts.length * 0.45)];
        if (smMid) labels.seamBoost = { sx: smMid.sx, sy: smMid.sy, cm: Math.round(sep * 100) };
      }
    }
    // Draw live aim trajectory (glowing golden highway on Kintsugi seam segments!)
    for (let i = 1; i < pts.length; i += 1) {
      if (pts[i].onSeam) {
        line(ctx, pts[i - 1].sx, pts[i - 1].sy, pts[i].sx, pts[i].sy, 'rgba(255,212,56,0.52)', 18);
        line(ctx, pts[i - 1].sx, pts[i - 1].sy, pts[i].sx, pts[i].sy, '#FFC92E', 6);
        line(ctx, pts[i - 1].sx, pts[i - 1].sy, pts[i].sx, pts[i].sy, '#FFFBE4', 2);
      } else {
        ctx.setLineDash([10, 6]); line(ctx, pts[i - 1].sx, pts[i - 1].sy, pts[i].sx, pts[i].sy, cam.spec.darkIce ? '#7CD4FF' : '#14528A', 3.8); ctx.setLineDash([]);
      }
    }
    if (pts.length >= 2) {
      const end = pts[pts.length - 1];
      ell(ctx, end.sx, end.sy, end.scale * 0.19, end.scale * 0.076, 'rgba(72,196,255,0.34)', '#5ED2FF', 2.8);
    }
  }
  ctx.restore();
  return labels;
}

function drawEntitiesDepthSorted3D(ctx, assets, state, cam) {
  const list = [];
  for (const s of state.stones) {
    if (!s.active) continue;
    const p = project3D(s.x, s.y, 0, cam);
    if (p && p.sy > cam.yFar - 10 && p.sy < cam.yNear + 60) list.push({ k: 0, d: p.depth, s, p });
  }
  if (state.phase === MATCH_PHASES.AIM) {
    const p = project3D(cam.nearX + 0.55, state.aim.offsetY, 0, cam);
    if (p) list.push({ k: 0, d: p.depth, s: { team: getThrowingTeam(state), angle: state.aim.spinDir > 0 ? -0.5 : 0.5 }, p });
  }
  if (!cam.isImpact && state.isSweeping && state.activeStoneId !== null) {
    const act = state.stones.find((s) => s.id === state.activeStoneId && s.active);
    if (act) {
      for (const spc of [{ side: 'left', bdx: 0.14, bdy: -0.18, ph: 0 }, { side: 'right', bdx: -0.02, bdy: 0.24, ph: 1.8 }]) {
        const bp = project3D(act.x + spc.bdx, act.y + spc.bdy, 0, cam);
        if (bp) list.push({ k: 1, d: bp.depth - (spc.side === 'right' ? 0.015 : -0.008), side: spc.side, team: act.team, bp, phase: state.sweepTimeSec * 22 + spc.ph });
      }
    }
  }
  list.sort((a, b) => b.d - a.d);
  for (const it of list) it.k === 0 ? drawStone3D(ctx, assets, it.s, it.p) : drawSweeper3D(ctx, assets, it);
}

function drawStone3D(ctx, assets, stone, bp) {
  const rx = SHEET_LAYOUT.stoneRadius * bp.scale * 1.16;
  const img = stone.team === TEAMS.VERMILION ? assets.stone3dVermilion : assets.stone3dIndigo;
  const w = rx * 2.08, h = img ? w * (img.height / img.width) : rx * 1.75;
  const flipX = Math.sin(stone.angle || 0) < 0 ? -1 : 1;

  ctx.save();
  if (img) {
    ctx.save(); ctx.translate(bp.sx, bp.sy + h * 0.04); ctx.scale(flipX, -0.34); ctx.globalAlpha = 0.26;
    ctx.drawImage(img, -w * 0.5, -h * 0.88, w, h); ctx.restore();
  }
  const sg = ctx.createRadialGradient(bp.sx + rx * 0.1, bp.sy + rx * 0.06, rx * 0.2, bp.sx + rx * 0.1, bp.sy + rx * 0.06, rx * 1.24);
  sg.addColorStop(0, 'rgba(6,18,30,0.52)'); sg.addColorStop(0.65, 'rgba(6,18,30,0.24)'); sg.addColorStop(1, 'rgba(6,18,30,0)');
  ell(ctx, bp.sx + rx * 0.1, bp.sy + rx * 0.06, rx * 1.24, rx * 0.44, sg);
  if (stone.onSeam && Math.hypot(stone.vx || 0, stone.vy || 0) > 0.15) ell(ctx, bp.sx, bp.sy, rx * 1.28, rx * 0.48, null, 'rgba(255,216,64,0.9)', 3);
  if (img) {
    ctx.save(); ctx.translate(bp.sx, bp.sy); ctx.scale(flipX, 1); ctx.drawImage(img, -w * 0.5, -h * 0.84, w, h); ctx.restore();
  } else ell(ctx, bp.sx, bp.sy - rx * 0.3, rx, rx * 0.5, stone.team === TEAMS.VERMILION ? '#D93829' : '#1E549F', '#222', 2);
  ctx.restore();
}

function drawSweeper3D(ctx, assets, { bp, side, team, phase }) {
  const key = team === TEAMS.VERMILION
    ? (side === 'left' ? 'sweeperVermilionLeft' : 'sweeperVermilionRight')
    : (side === 'left' ? 'sweeperIndigoLeft' : 'sweeperIndigoRight');
  const img = assets[key], s = bp.scale * 1.06, scrub = Math.sin(phase) * (bp.scale * 0.032);
  const tipX = bp.sx + scrub, tipY = bp.sy;

  ctx.save();
  const mist = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, bp.scale * 0.28);
  mist.addColorStop(0, 'rgba(255,255,255,0.95)'); mist.addColorStop(0.45, 'rgba(182,238,255,0.52)'); mist.addColorStop(1, 'rgba(182,238,255,0)');
  drawCircle(ctx, tipX, tipY, bp.scale * 0.28, mist);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 9; i += 1) { const a = (i / 9) * Math.PI * 2 + phase * 0.25; ctx.fillRect(tipX + Math.cos(a) * bp.scale * (0.10 + (i % 3) * 0.055), tipY + Math.sin(a) * bp.scale * 0.065 - 2, 3.2, 2.2); }

  if (img) {
    const drawW = s * 1.06, drawH = drawW * (img.height / img.width);
    const ax = side === 'left' ? 0.928 : 0.070, ay = side === 'left' ? 0.870 : 0.880;
    const dx = tipX - ax * drawW, dy = tipY - ay * drawH;
    const footX = dx + (side === 'left' ? 0.36 : 0.64) * drawW, footY = dy + drawH * 0.92;
    const fsg = ctx.createRadialGradient(footX, footY, 6, footX, footY, drawW * 0.36);
    fsg.addColorStop(0, 'rgba(10,24,38,0.40)'); fsg.addColorStop(1, 'rgba(10,24,38,0)');
    ell(ctx, footX, footY, drawW * 0.36, drawH * 0.09, fsg);
    ctx.save(); ctx.translate(dx, dy + drawH * 1.02); ctx.scale(1, -0.26); ctx.globalAlpha = 0.18;
    ctx.drawImage(img, 0, -drawH, drawW, drawH); ctx.restore();
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }
  ctx.restore();
}

function drawImpactFx3D(ctx, state, cam) {
  ctx.save();
  for (const seam of state.seams) {
    if (!seam.isFresh || seam.ageSec > 1.2) continue;
    const p = project3D(seam.impactX, seam.impactY, 0.02, cam);
    if (!p) continue;
    const prog = Math.min(1, seam.ageSec), a = Math.max(0.28, 1 - prog * 0.7), rx = (0.38 + prog * 1.1) * p.scale, ry = rx * 0.38;
    const flash = ctx.createRadialGradient(p.sx, p.sy, 4, p.sx, p.sy, rx * 0.85);
    flash.addColorStop(0, `rgba(255,254,220,${0.75 * a})`); flash.addColorStop(0.45, `rgba(255,204,52,${0.38 * a})`); flash.addColorStop(1, 'rgba(255,204,52,0)');
    drawCircle(ctx, p.sx, p.sy, rx * 0.85, flash);
    ell(ctx, p.sx, p.sy, rx, ry, null, `rgba(255,208,48,${0.95 * a})`, 5.2);
    ell(ctx, p.sx, p.sy, rx * 0.62, ry * 0.62, null, `rgba(255,255,255,${0.92 * a})`, 2.8);
  }
  for (const s of state.sparks) {
    const r = Math.max(0, s.life / s.maxLife), p = project3D(s.x, s.y, 0.06 + (1 - r) * 0.35, cam);
    if (!p) continue;
    const sz = Math.max(2.6, s.size * (p.scale / 110) * (0.7 + 0.8 * r));
    if (s.gold) { drawCircle(ctx, p.sx, p.sy, sz * 1.9, `rgba(255,204,48,${0.50 * r})`); drawCircle(ctx, p.sx, p.sy, sz, `rgba(255,250,192,${Math.min(1, r * 1.3)})`, `rgba(142,80,8,${0.85 * r})`, 1.1); }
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
    const p = project3D(fresh.impactX, fresh.impactY, 0.25, cam);
    if (p) {
      const bx = Math.min(980, Math.max(460, p.sx + 108)), by = Math.max(250, p.sy - 64);
      drawPill(ctx, bx - 102, by - 17, 204, 34, 8, 'rgba(22,14,6,0.94)', '#FFD44E', 2.2);
      ctx.font = uiFont(900, 15.5); ctx.fillStyle = '#FFE68C'; ctx.fillText('✦ + NEW GOLD SEAM', bx, by);
    }
    ctx.restore(); return;
  }
  if (labels.seamBoost) {
    const b = labels.seamBoost, bx = Math.max(260, b.sx - 122), by = Math.min(590, b.sy - 16);
    drawPill(ctx, bx - 92, by - 16, 184, 32, 8, 'rgba(22,14,6,0.94)', '#FFD44E', 2);
    ctx.font = uiFont(900, 13.5); ctx.fillStyle = '#FFE68C'; ctx.fillText(`✦ GOLD SEAM +${b.cm}cm`, bx, by);
  }
  if (labels.noSeam) {
    const n = labels.noSeam;
    drawPill(ctx, n.sx - 98, n.sy - 12, 78, 22, 5, 'rgba(18,30,38,0.92)', 'rgba(204,228,240,0.75)', 1.2);
    ctx.font = uiFont(800, 11); ctx.fillStyle = '#EAF4F8'; ctx.fillText('NO SEAM', n.sx - 59, n.sy - 1);
  }
  if (labels.unswept) {
    // Positioned cleanly to the RIGHT of the unswept ring — 100% clear of the button & right sweeper!
    const u = labels.unswept, ux = u.sx + 74, uy = u.sy - 4;
    line(ctx, u.sx + 20, u.sy - 2, ux - 42, uy, 'rgba(24,48,62,0.78)', 1.6);
    drawPill(ctx, ux - 40, uy - 11, 80, 22, 5, 'rgba(18,30,38,0.92)', 'rgba(204,228,240,0.72)', 1.2);
    ctx.font = uiFont(800, 10.5); ctx.fillStyle = '#EAF4F8'; ctx.fillText('UNSWEPT', ux, uy);
  }
  if (!labels.seamBoost && state.seams?.length > 0) {
    const seam = state.seams[0], tip = seam.points[Math.min(seam.points.length - 1, 3)];
    const p = tip ? project3D(tip.x, tip.y, 0.04, cam) : null;
    if (p && p.sx > 220 && p.sx < 1040 && p.sy > 320 && p.sy < 670) {
      const lx = Math.max(352, p.sx - 148), ly = Math.min(558, p.sy - 14);
      drawPill(ctx, lx, ly, 134, 22, 6, 'rgba(24,16,8,0.92)', '#F6C94E', 1.6);
      ctx.font = uiFont(900, 10.5); ctx.fillStyle = '#FFE488'; ctx.fillText('✦ GOLD FAST LANE', lx + 67, ly + 11);
    }
  }
  ctx.restore();
}
