// Rotational curl acceleration: In-Turn (+1) curls toward +Y; Out-Turn (-1) toward -Y with late deceleration break.

export const CURL_PHYSICS_PARAMS = Object.freeze({ baseCurlAccel: 0.132, slowBoostFactor: 1.02, slowSpeedRef: 1.15, minCurlSpeed: 0.04, handleVisualSpinRate: 2.35 });

export function computeCurlAcceleration(speed, spinDir, curlMultiplier = 1) {
  if (spinDir === 0 || speed < CURL_PHYSICS_PARAMS.minCurlSpeed) return 0;
  return spinDir * CURL_PHYSICS_PARAMS.baseCurlAccel * (0.42 + CURL_PHYSICS_PARAMS.slowBoostFactor / (1 + speed / CURL_PHYSICS_PARAMS.slowSpeedRef)) * curlMultiplier;
}

export function applyCurlFromRotation(stone, dt, curlMultiplier = 1) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < CURL_PHYSICS_PARAMS.minCurlSpeed || stone.spinDir === 0) return;
  const lat = computeCurlAcceleration(speed, stone.spinDir, curlMultiplier);
  stone.vx += (-stone.vy / speed) * lat * dt;
  stone.vy += (stone.vx / speed) * lat * dt;
  const ns = Math.hypot(stone.vx, stone.vy);
  if (ns > 1e-6) { const p = speed / ns; stone.vx *= p; stone.vy *= p; }
  stone.angle += stone.omega * dt;
}
