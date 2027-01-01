// Equal-mass 2D elastic granite collisions (e=0.85), positional separation, gear-effect spin transfer, and impulse report.

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const COLLISION_PARAMS = Object.freeze({ restitution: 0.85, tangentialTransfer: 0.14, gearSpinTransfer: 0.28, separationSlop: 0.0005 });

export function resolveStoneCollisions(stones) {
  const impacts = [], minDist = SHEET_LAYOUT.stoneRadius * 2;
  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i]; if (!a.active) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j]; if (!b.active) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 >= minDist * minDist || d2 < 1e-10) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (minDist - d) * 0.5 + COLLISION_PARAMS.separationSlop;
      a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
      if (vn >= 0) continue;
      const imp = -0.5 * (1 + COLLISION_PARAMS.restitution) * vn;
      a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
      // Tangential friction + authentic curling granite gear-effect (opposite spin imparted to struck stone)
      const kick = (-rvx * ny + rvy * nx) * COLLISION_PARAMS.tangentialTransfer;
      const gear = (a.omega - b.omega) * COLLISION_PARAMS.gearSpinTransfer;
      a.omega -= kick + gear * 0.5; b.omega += kick - gear;
      if (Math.hypot(b.vx, b.vy) > 0.2 && b.spinDir === 0) b.spinDir = Math.sign(b.omega) || -a.spinDir;
      impacts.push({ x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, nx, ny, impactSpeed: Math.abs(vn), stoneA: a, stoneB: b });
    }
  }
  return impacts;
}
