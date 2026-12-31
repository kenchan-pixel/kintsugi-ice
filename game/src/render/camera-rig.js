// Multi-camera sheet rig supporting Full Sheet, Seam Tactical Zoom, Impact Close-Up, and House Measure Zoom.
// Players toggle views live with [C] or the scoreboard CAM button; screen-to-world inverse keeps aiming 1:1.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

export const CAMERA_MODES = Object.freeze({
  FULL: 'full',
  SEAM: 'seam',
  IMPACT: 'impact',
  HOUSE: 'house',
});

export const CAMERA_LABELS = Object.freeze({
  full: 'FULL',
  seam: 'SEAM',
  impact: 'IMPACT',
  house: 'HOUSE',
});

const CYCLE_ORDER = [CAMERA_MODES.FULL, CAMERA_MODES.HOUSE, CAMERA_MODES.SEAM, CAMERA_MODES.IMPACT];

export function createCameraRig(initialMode = CAMERA_MODES.FULL) {
  const mode = CYCLE_ORDER.includes(initialMode) ? initialMode : CAMERA_MODES.FULL;
  return {
    mode,
    zoom: 1,
    focusX: SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth * 0.5,
    focusY: SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight * 0.5,
  };
}

export function cycleCameraMode(rig, state) {
  const idx = CYCLE_ORDER.indexOf(rig.mode);
  rig.mode = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
  updateCameraRig(rig, state, 1, true);
  return rig.mode;
}

export function computeCameraTarget(mode, state) {
  const cx = SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth * 0.5;
  const cy = SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight * 0.5;
  if (mode === CAMERA_MODES.FULL) {
    return { zoom: 1, focusX: cx, focusY: cy };
  }
  if (mode === CAMERA_MODES.SEAM) {
    return { zoom: 1.60, focusX: worldToCanvasX(5.32), focusY: worldToCanvasY(-0.20) };
  }
  if (mode === CAMERA_MODES.IMPACT) {
    const fresh = state?.seams?.find((s) => s.isFresh);
    const wx = fresh ? fresh.impactX + 0.36 : 5.75;
    const wy = fresh ? fresh.impactY + 0.08 : 0.02;
    return { zoom: 1.88, focusX: worldToCanvasX(wx), focusY: worldToCanvasY(wy) };
  }
  // HOUSE measure close-up: frames full 12-ft house cleanly right of the summary card
  return { zoom: 1.66, focusX: worldToCanvasX(5.46), focusY: worldToCanvasY(0.02) };
}

export function updateCameraRig(rig, state, dt, snap = false) {
  const target = computeCameraTarget(rig.mode, state);
  const alpha = snap ? 1 : Math.min(1, dt * 8.5);
  rig.zoom += (target.zoom - rig.zoom) * alpha;
  rig.focusX += (target.focusX - rig.focusX) * alpha;
  rig.focusY += (target.focusY - rig.focusY) * alpha;
}

export function applySheetCameraTransform(ctx, rig) {
  const { iceX, iceY, iceWidth, iceHeight } = SHEET_LAYOUT;
  ctx.beginPath();
  ctx.rect(iceX, iceY, iceWidth, iceHeight);
  ctx.clip();
  if (Math.abs(rig.zoom - 1) < 1e-4) return;
  const vx = iceX + iceWidth * 0.5;
  const vy = iceY + iceHeight * 0.5;
  ctx.translate(vx, vy);
  ctx.scale(rig.zoom, rig.zoom);
  ctx.translate(-rig.focusX, -rig.focusY);
}

export function screenToWorldWithCamera(cx, cy, rig) {
  const vx = SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth * 0.5;
  const vy = SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight * 0.5;
  const iceCanvasX = (cx - vx) / rig.zoom + rig.focusX;
  const iceCanvasY = (cy - vy) / rig.zoom + rig.focusY;
  return {
    x: (iceCanvasX - SHEET_LAYOUT.originCanvasX) / SHEET_LAYOUT.pxPerMeter,
    y: (iceCanvasY - SHEET_LAYOUT.originCanvasY) / SHEET_LAYOUT.pxPerMeter,
  };
}
