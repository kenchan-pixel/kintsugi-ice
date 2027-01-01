// Stone sliding friction model: kinetic deceleration with low-speed pebble grab and exact rest threshold.

export const SLIDE_FRICTION_PARAMS = Object.freeze({ baseDecel: 0.34, lowSpeedGrab: 0.055, lowSpeedScale: 0.32, stopSpeed: 0.014, spinDrag: 0.42 });

export function computeSlideDeceleration(speed, mult = 1) {
  return speed <= SLIDE_FRICTION_PARAMS.stopSpeed ? 0 : (SLIDE_FRICTION_PARAMS.baseDecel + SLIDE_FRICTION_PARAMS.lowSpeedGrab / (1 + speed / SLIDE_FRICTION_PARAMS.lowSpeedScale)) * mult;
}

export function applySlideFriction(stone, dt, mult = 1) {
  const speed = Math.hypot(stone.vx, stone.vy);
  const next = speed <= SLIDE_FRICTION_PARAMS.stopSpeed ? 0 : Math.max(0, speed - computeSlideDeceleration(speed, mult) * dt);
  if (next <= SLIDE_FRICTION_PARAMS.stopSpeed) { stone.vx = 0; stone.vy = 0; stone.omega = 0; return false; }
  const r = next / speed; stone.vx *= r; stone.vy *= r;
  stone.omega *= Math.max(0, 1 - SLIDE_FRICTION_PARAMS.spinDrag * dt * mult);
  return true;
}

export const speedForDrawDistance = (d) => Math.sqrt(2 * (SLIDE_FRICTION_PARAMS.baseDecel + 0.018) * Math.max(0, d));
