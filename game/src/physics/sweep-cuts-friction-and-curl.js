// Sweeping melts pebble crests ahead of the running band, cutting friction (~17%) and curl (~35%) simultaneously.

export const SWEEP_MODIFIERS = Object.freeze({
  frictionMultiplier: 0.82,
  curlMultiplier: 0.56,
  staminaDrainPerSec: 0.22,
  staminaRecoverPerSec: 0.34,
  minSweepSpeed: 0.14,
  trailSampleSpacing: 0.055,
});

export function getSweepPhysicsMultipliers(isSweeping, sweepEnergy = 1.0) {
  if (!isSweeping || sweepEnergy <= 0.02) {
    return { frictionMult: 1.0, curlMult: 1.0, intensity: 0 };
  }
  const intensity = 0.55 + 0.45 * Math.min(1, sweepEnergy / 0.35);
  return {
    frictionMult: 1.0 - (1.0 - SWEEP_MODIFIERS.frictionMultiplier) * intensity,
    curlMult: 1.0 - (1.0 - SWEEP_MODIFIERS.curlMultiplier) * intensity,
    intensity,
  };
}

export function recordBrushTrailPoint(brushTrail, stone, sweepIntensity, timeSec) {
  if (sweepIntensity <= 0) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < SWEEP_MODIFIERS.minSweepSpeed) return;

  const last = brushTrail.length > 0 ? brushTrail[brushTrail.length - 1] : null;
  if (last && Math.hypot(stone.x - last.x, stone.y - last.y) < SWEEP_MODIFIERS.trailSampleSpacing) {
    return;
  }
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  brushTrail.push({
    x: stone.x + ux * 0.16,
    y: stone.y + uy * 0.16,
    ux,
    uy,
    intensity: sweepIntensity,
    age: 0,
    phase: Math.sin(timeSec * 24),
  });
}
