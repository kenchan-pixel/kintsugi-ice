// Kintsugi Seam Fast Lanes: -38% friction, -48% curl, glide carry preservation, and shallow-angle guidance.

export const SEAM_LANE_PARAMS = Object.freeze({ halfWidthMeters: 0.25, frictionMultiplier: 0.62, curlMultiplier: 0.52, glideCarryBoost: 0.145, maxGuideAngleRad: (38 * Math.PI) / 180, guideTurnRate: 1.15 });

export function sampleSeamFastLane(x, y, seams) {
  let best = 0, tx = 1, ty = 0, active = null;
  for (const seam of seams) {
    const q = nearestSegment(x, y, seam.points);
    if (q.dist < SEAM_LANE_PARAMS.halfWidthMeters) {
      const st = Math.min(1, (1 - q.dist / SEAM_LANE_PARAMS.halfWidthMeters) * 1.55) * (seam.laneStrength ?? 1);
      if (st > best) { best = st; tx = q.tx; ty = q.ty; active = seam; }
    }
  }
  if (best <= 0) return { onSeam: false, strength: 0, frictionMult: 1, curlMult: 1, tx: 1, ty: 0, seam: null };
  return { onSeam: true, strength: best, frictionMult: 1 - (1 - SEAM_LANE_PARAMS.frictionMultiplier) * best, curlMult: 1 - (1 - SEAM_LANE_PARAMS.curlMultiplier) * best, tx, ty, seam: active };
}

export function applySeamLaneGuidance(stone, sample, dt) {
  if (!sample.onSeam) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 0.08) return;
  const ux = stone.vx / speed, uy = stone.vy / speed;
  let tx = sample.tx, ty = sample.ty, dot = ux * tx + uy * ty;
  if (dot < 0) { tx = -tx; ty = -ty; dot = -dot; }
  if (speed > 0.35 && dot > 0.6) { const b = SEAM_LANE_PARAMS.glideCarryBoost * sample.strength * dot * dt; stone.vx += tx * b; stone.vy += ty * b; }
  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  if (angle > SEAM_LANE_PARAMS.maxGuideAngleRad || angle < 1e-4) return;
  const delta = Math.sign(ux * ty - uy * tx) * Math.min(angle, SEAM_LANE_PARAMS.guideTurnRate * sample.strength * dt);
  const c = Math.cos(delta), s = Math.sin(delta), ovx = stone.vx, ovy = stone.vy;
  stone.vx = ovx * c - ovy * s; stone.vy = ovx * s + ovy * c;
}

function nearestSegment(px, py, pts) {
  let dist = Infinity, tx = 1, ty = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    if (l2 < 1e-8) continue;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2));
    const d = Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
    if (d < dist) { dist = d; const l = Math.sqrt(l2); tx = dx / l; ty = dy / l; }
  }
  return { dist, tx, ty };
}
