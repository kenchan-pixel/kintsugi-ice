// Stone sliding friction model: kinetic deceleration with crisp low-speed pebble grab and exact rest threshold.

export const SLIDE_FRICTION_PARAMS = Object.freeze({
  baseDecel: 0.34,
  lowSpeedGrab: 0.055,
  lowSpeedScale: 0.32,
  stopSpeed: 0.014,
  spinDrag: 0.42,
});

export function computeSlideDeceleration(speed, frictionMultiplier = 1.0) {
  if (speed <= SLIDE_FRICTION_PARAMS.stopSpeed) return 0;
  const grab = SLIDE_FRICTION_PARAMS.lowSpeedGrab / (1 + speed / SLIDE_FRICTION_PARAMS.lowSpeedScale);
  return (SLIDE_FRICTION_PARAMS.baseDecel + grab) * frictionMultiplier;
}

export function applySlideFriction(stone, dt, frictionMultiplier = 1.0) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed <= SLIDE_FRICTION_PARAMS.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.omega = 0;
    return false;
  }

  const decel = computeSlideDeceleration(speed, frictionMultiplier);
  const nextSpeed = Math.max(0, speed - decel * dt);
  if (nextSpeed <= SLIDE_FRICTION_PARAMS.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.omega = 0;
    return false;
  }

  const ratio = nextSpeed / speed;
  stone.vx *= ratio;
  stone.vy *= ratio;
  stone.omega *= Math.max(0, 1 - SLIDE_FRICTION_PARAMS.spinDrag * dt * frictionMultiplier);
  return true;
}

export function speedForDrawDistance(distanceMeters) {
  return Math.sqrt(2 * (SLIDE_FRICTION_PARAMS.baseDecel + 0.018) * Math.max(0, distanceMeters));
}
