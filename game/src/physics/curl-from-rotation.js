// Rotational curl acceleration: In-Turn (+1, clockwise) curls toward +Y; Out-Turn (-1, counter-clockwise) toward -Y.
// Lateral curl intensifies as the stone decelerates toward its stopping point, matching real granite-on-pebble ice.

export const CURL_PHYSICS_PARAMS = Object.freeze({
  baseCurlAccel: 0.108,
  slowBoostFactor: 0.96,
  slowSpeedRef: 1.15,
  minCurlSpeed: 0.04,
  handleVisualSpinRate: 2.35,
});

export function computeCurlAcceleration(speed, spinDir, curlMultiplier = 1.0) {
  if (spinDir === 0 || speed < CURL_PHYSICS_PARAMS.minCurlSpeed) return 0;
  const lateBreak = 0.42 + CURL_PHYSICS_PARAMS.slowBoostFactor / (1 + speed / CURL_PHYSICS_PARAMS.slowSpeedRef);
  return spinDir * CURL_PHYSICS_PARAMS.baseCurlAccel * lateBreak * curlMultiplier;
}

export function applyCurlFromRotation(stone, dt, curlMultiplier = 1.0) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < CURL_PHYSICS_PARAMS.minCurlSpeed || stone.spinDir === 0) return;

  const lateralAccel = computeCurlAcceleration(speed, stone.spinDir, curlMultiplier);
  // Perpendicular to current velocity: for +X motion, right-hand normal is (0, +1)
  const nx = -stone.vy / speed;
  const ny = stone.vx / speed;
  stone.vx += nx * lateralAccel * dt;
  stone.vy += ny * lateralAccel * dt;

  // Keep kinetic speed governed strictly by friction (curl redirects velocity without adding energy)
  const newSpeed = Math.hypot(stone.vx, stone.vy);
  if (newSpeed > 1e-6) {
    const preserve = speed / newSpeed;
    stone.vx *= preserve;
    stone.vy *= preserve;
  }

  stone.angle += stone.omega * dt;
}
