// Ice pebble wear across ends + authentic curling hog-to-hog split-time stopwatch (seconds).

import { SHEET_LAYOUT } from '../sheet-geometry.js';

export const PEBBLE_ICE_PARAMS = Object.freeze({ regulationHogToHogMeters: 21.95, scaleFactorToRegulation: 21.95 / (SHEET_LAYOUT.teeX - SHEET_LAYOUT.hogX), wearPerEndDelta: 0.008, maxWearDelta: 0.055 });
export const computeHogToHogSplitSec = (v) => Math.max(7.4, Math.min(18.5, 29.8 / Math.max(1.2, v)));
export const samplePebbleWearFriction = (end) => { const p = Math.max(0, end - 1); return p <= 2 ? 1 - p * 0.006 : 1 + Math.min(PEBBLE_ICE_PARAMS.maxWearDelta, (p - 2) * PEBBLE_ICE_PARAMS.wearPerEndDelta); };
export const formatSplitClock = (s) => `${s.toFixed(1)}s`;
