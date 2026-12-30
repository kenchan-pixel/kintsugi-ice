// Ice pebble wear across ends + authentic curling hog-to-hog split-time stopwatch (seconds).
// Gives players & skip real weight-to-time feedback (e.g., ~14.2s tee draw vs ~8.5s heavy peel).

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const PEBBLE_ICE_PARAMS = Object.freeze({
  regulationHogToHogMeters: 21.95,
  scaleFactorToRegulation: 21.95 / (SHEET_LAYOUT.teeX - SHEET_LAYOUT.hogX),
  wearPerEndDelta: 0.008,
  maxWearDelta: 0.055,
});

export function computeHogToHogSplitSec(initialSpeedMps) {
  const v = Math.max(1.2, initialSpeedMps);
  // Real regulation hog-to-hog timing calibrated so tee draw (~2.08 m/s) reads ~14.3s and heavy peel (~3.55 m/s) reads ~8.5s
  const raw = 29.8 / v;
  return Math.max(7.4, Math.min(18.5, raw));
}

export function samplePebbleWearFriction(currentEnd) {
  // Freshly pebbled ice starts slightly keen in End 1-2, settles mid-match, and frosts subtly in late ends
  const progress = Math.max(0, currentEnd - 1);
  if (progress <= 2) return 1.0 - progress * 0.006;
  return 1.0 + Math.min(PEBBLE_ICE_PARAMS.maxWearDelta, (progress - 2) * PEBBLE_ICE_PARAMS.wearPerEndDelta);
}

export function formatSplitClock(splitSec) {
  return `${splitSec.toFixed(1)}s`;
}
