// Directional sweeping: LINE sweep (Space/LMB) straightens (-44% curl) & carries (-18% friction);
// CURL sweep (Shift) enhances late break (+24% curl) with mild carry (-8% friction).

export const SWEEP_MODIFIERS = Object.freeze({ lineFrictionMult: 0.82, lineCurlMult: 0.56, curlFrictionMult: 0.92, curlBoostMult: 1.24, staminaDrainPerSec: 0.22, staminaRecoverPerSec: 0.34, minSweepSpeed: 0.14, trailSampleSpacing: 0.055 });

export function getSweepPhysicsMultipliers(sweepMode, sweepEnergy = 1) {
  if (!sweepMode || sweepEnergy <= 0.02) return { frictionMult: 1, curlMult: 1, intensity: 0, mode: null };
  const mode = sweepMode === 'curl' ? 'curl' : 'line', k = 0.55 + 0.45 * Math.min(1, sweepEnergy / 0.35);
  return mode === 'curl'
    ? { frictionMult: 1 - (1 - SWEEP_MODIFIERS.curlFrictionMult) * k, curlMult: 1 + (SWEEP_MODIFIERS.curlBoostMult - 1) * k, intensity: k, mode }
    : { frictionMult: 1 - (1 - SWEEP_MODIFIERS.lineFrictionMult) * k, curlMult: 1 - (1 - SWEEP_MODIFIERS.lineCurlMult) * k, intensity: k, mode };
}

export function recordBrushTrailPoint(trail, stone, intensity, timeSec, mode = 'line') {
  const spd = Math.hypot(stone.vx, stone.vy);
  if (intensity <= 0 || spd < SWEEP_MODIFIERS.minSweepSpeed) return;
  const last = trail[trail.length - 1];
  if (last && Math.hypot(stone.x - last.x, stone.y - last.y) < SWEEP_MODIFIERS.trailSampleSpacing) return;
  const ux = stone.vx / spd, uy = stone.vy / spd;
  trail.push({ x: stone.x + ux * 0.16, y: stone.y + uy * 0.16, ux, uy, intensity, mode, onSeam: Boolean(stone.onSeam), age: 0, phase: Math.sin(timeSec * 24) });
}
