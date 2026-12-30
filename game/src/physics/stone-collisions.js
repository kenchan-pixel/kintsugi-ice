// Equal-mass 2D elastic granite collisions with restitution ~0.85, positional separation, and impulse reporting.

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const COLLISION_PARAMS = Object.freeze({
  restitution: 0.85,
  tangentialTransfer: 0.14,
  separationSlop: 0.0005,
});

export function resolveStoneCollisions(stones) {
  const impacts = [];
  const minDist = SHEET_LAYOUT.stoneRadius * 2;

  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (!a.active) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (!b.active) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq < 1e-10) continue;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;

      // Separate overlapping stones symmetrically
      const overlap = (minDist - dist) * 0.5 + COLLISION_PARAMS.separationSlop;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const normalSpeed = rvx * nx + rvy * ny;
      if (normalSpeed >= 0) continue;

      const impulse = -0.5 * (1 + COLLISION_PARAMS.restitution) * normalSpeed;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;

      // Mild tangential spin coupling for authentic granite throw-off
      const tx = -ny;
      const ty = nx;
      const tangVel = rvx * tx + rvy * ty;
      const spinKick = tangVel * COLLISION_PARAMS.tangentialTransfer;
      a.omega -= spinKick;
      b.omega += spinKick;
      if (Math.hypot(b.vx, b.vy) > 0.2 && b.spinDir === 0) {
        b.spinDir = Math.sign(b.omega) || a.spinDir;
      }

      impacts.push({
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
        nx,
        ny,
        impactSpeed: Math.abs(normalSpeed),
        stoneA: a,
        stoneB: b,
      });
    }
  }

  return impacts;
}
