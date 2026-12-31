// Directional sweeping: LINE sweep (Space/LMB) melts pebble ahead to straighten (-44% curl) & carry (-18% friction);
// CURL sweep (Shift) carves the inside edge to enhance late break (+24% curl) with mild carry (-8% friction).

export const SWEEP_MODIFIERS = Object.freeze({
  lineFrictionMult: 0.82,
  lineCurlMult: 0.56,
  curlFrictionMult: 0.92,
  curlBoostMult: 1.24,
  staminaDrainPerSec: 0.22,
  staminaRecoverPerSec: 0.34,
  minSweepSpeed: 0.14,
  trailSampleSpacing: 0.055,
});

export function getSweepPhysicsMultipliers(sweepMode, sweepEnergy = 1.0) {
  if (!sweepMode || sweepEnergy <= 0.02) {
    return { frictionMult: 1.0, curlMult: 1.0, intensity: 0, mode: null };
  }
  const mode = sweepMode === 'curl' ? 'curl' : 'line';
  const intensity = 0.55 + 0.45 * Math.min(1, sweepEnergy / 0.35);
  if (mode === 'curl') {
    return {
      frictionMult: 1.0 - (1.0 - SWEEP_MODIFIERS.curlFrictionMult) * intensity,
      curlMult: 1.0 + (SWEEP_MODIFIERS.curlBoostMult - 1.0) * intensity,
      intensity,
      mode,
    };
  }
  return {
    frictionMult: 1.0 - (1.0 - SWEEP_MODIFIERS.lineFrictionMult) * intensity,
    curlMult: 1.0 - (1.0 - SWEEP_MODIFIERS.lineCurlMult) * intensity,
    intensity,
    mode,
  };
}

export function recordBrushTrailPoint(brushTrail, stone, sweepIntensity, timeSec, mode = 'line') {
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
    mode,
    onSeam: Boolean(stone.onSeam),
    age: 0,
    phase: Math.sin(timeSec * 24),
  });
}
