// Kintsugi Seam Fast Lanes: stones gliding over repaired gold cracks experience -32% friction,
// -45% curl, subtle glide preservation, and alignment guidance when entering at shallow angles.

export const SEAM_LANE_PARAMS = Object.freeze({
  halfWidthMeters: 0.25,
  frictionMultiplier: 0.62,
  curlMultiplier: 0.52,
  glideCarryBoost: 0.145,
  maxGuideAngleRad: (38 * Math.PI) / 180,
  guideTurnRate: 1.15,
});

export function sampleSeamFastLane(x, y, seams) {
  let strongest = 0;
  let guideTx = 1;
  let guideTy = 0;
  let activeSeam = null;

  for (let i = 0; i < seams.length; i += 1) {
    const seam = seams[i];
    const q = nearestSegmentQuery(x, y, seam.points);
    if (q.dist < SEAM_LANE_PARAMS.halfWidthMeters) {
      const falloff = 1 - q.dist / SEAM_LANE_PARAMS.halfWidthMeters;
      const strength = Math.min(1, falloff * 1.55) * (seam.laneStrength ?? 1.0);
      if (strength > strongest) {
        strongest = strength;
        guideTx = q.tx;
        guideTy = q.ty;
        activeSeam = seam;
      }
    }
  }

  if (strongest <= 0) {
    return { onSeam: false, strength: 0, frictionMult: 1.0, curlMult: 1.0, tx: 1, ty: 0, seam: null };
  }

  return {
    onSeam: true,
    strength: strongest,
    frictionMult: 1.0 - (1.0 - SEAM_LANE_PARAMS.frictionMultiplier) * strongest,
    curlMult: 1.0 - (1.0 - SEAM_LANE_PARAMS.curlMultiplier) * strongest,
    tx: guideTx,
    ty: guideTy,
    seam: activeSeam,
  };
}

export function applySeamLaneGuidance(stone, sample, dt) {
  if (!sample.onSeam) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 0.08) return;

  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  let tx = sample.tx;
  let ty = sample.ty;
  let dot = ux * tx + uy * ty;
  if (dot < 0) {
    tx = -tx;
    ty = -ty;
    dot = -dot;
  }

  // Polished molten-gold lacquer seam preserves momentum along the fracture channel
  if (speed > 0.35 && dot > 0.6) {
    const boost = SEAM_LANE_PARAMS.glideCarryBoost * sample.strength * dot * dt;
    stone.vx += tx * boost;
    stone.vy += ty * boost;
  }

  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  if (angle > SEAM_LANE_PARAMS.maxGuideAngleRad || angle < 1e-4) return;

  const cross = ux * ty - uy * tx;
  const maxTurn = SEAM_LANE_PARAMS.guideTurnRate * sample.strength * dt;
  const delta = Math.sign(cross) * Math.min(angle, maxTurn);
  const c = Math.cos(delta);
  const s = Math.sin(delta);
  const oldVx = stone.vx;
  const oldVy = stone.vy;
  stone.vx = oldVx * c - oldVy * s;
  stone.vy = oldVx * s + oldVy * c;
}

function nearestSegmentQuery(px, py, points) {
  let bestDist = Infinity;
  let bestTx = 1;
  let bestTy = 0;

  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-8) continue;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / lenSq));
    const qx = a.x + t * dx;
    const qy = a.y + t * dy;
    const d = Math.hypot(px - qx, py - qy);
    if (d < bestDist) {
      bestDist = d;
      const len = Math.sqrt(lenSq);
      bestTx = dx / len;
      bestTy = dy / len;
    }
  }
  return { dist: bestDist, tx: bestTx, ty: bestTy };
}
