// Authentic curling 1-to-10 weight scale and 5 tactical skip shot calls mapped directly to physical delivery speeds.

export const WEIGHT_SCALE_STOPS = Object.freeze([
  { zone: 2, label: 'FRONT GUARD', weight: 0.24 },
  { zone: 4, label: 'TIGHT GUARD', weight: 0.34 },
  { zone: 6, label: 'TEE DRAW', weight: 0.45 },
  { zone: 8, label: 'CONTROL HIT', weight: 0.74 },
  { zone: 10, label: 'HEAVY PEEL', weight: 0.94 },
]);

export const SHOT_CALL_PRESETS = Object.freeze([
  { id: 'guard', name: 'CENTER GUARD', weight: 0.28, angleRad: -0.048, offsetY: -0.18, spinDir: 1 },
  { id: 'draw', name: 'COME-AROUND DRAW', weight: 0.44, angleRad: -0.068, offsetY: -0.40, spinDir: 1 },
  { id: 'freeze', name: 'FREEZE', weight: 0.41, angleRad: 0.056, offsetY: 0.30, spinDir: -1 },
  { id: 'hit', name: 'HIT & ROLL', weight: 0.76, angleRad: -0.024, offsetY: -0.14, spinDir: 1 },
  { id: 'takeout', name: 'HEAVY TAKEOUT', weight: 0.94, angleRad: -0.020, offsetY: -0.18, spinDir: 1 },
]);

export function weightToCurlingZone(weight) {
  const w = Math.max(0.12, Math.min(1.0, weight));
  // Maps normalized weight cleanly onto classic curling 1..10 weight zones (Guard 1-4, Draw 5-7, Takeout 8-10)
  return Math.max(1.0, Math.min(10.0, 1.0 + w * 9.2));
}

export function classifyCurlingShotCall(weight) {
  const zone = weightToCurlingZone(weight);
  if (zone < 4.3) return { call: 'GUARD', zone: zone.toFixed(1), tier: 'guard' };
  if (zone < 7.2) return { call: 'DRAW', zone: zone.toFixed(1), tier: 'draw' };
  if (zone < 8.7) return { call: 'HIT & ROLL', zone: zone.toFixed(1), tier: 'control' };
  return { call: 'TAKEOUT · HEAVY', zone: zone.toFixed(1), tier: 'heavy' };
}
