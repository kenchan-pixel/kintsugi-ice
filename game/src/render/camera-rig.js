// Multi-camera sheet rig: 3D Broadcast View, Full Sheet, Seam Zoom, Impact Close-Up, and House Measure Zoom.

import { SHEET_LAYOUT, worldToCanvasX, worldToCanvasY } from '../sheet-geometry.js';

export const CAMERA_MODES = Object.freeze({ BROADCAST: 'broadcast', FULL: 'full', SEAM: 'seam', IMPACT: 'impact', HOUSE: 'house' });
export const CAMERA_LABELS = Object.freeze({ broadcast: '3D TV', full: 'FULL', seam: 'SEAM', impact: 'IMPACT', house: 'HOUSE' });
const CYCLE_ORDER = [CAMERA_MODES.BROADCAST, CAMERA_MODES.FULL, CAMERA_MODES.HOUSE, CAMERA_MODES.SEAM, CAMERA_MODES.IMPACT];

export function createCameraRig(initialMode = CAMERA_MODES.BROADCAST) {
  return { mode: CYCLE_ORDER.includes(initialMode) ? initialMode : CAMERA_MODES.BROADCAST, zoom: 1, focusX: SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth * 0.5, focusY: SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight * 0.5 };
}

export function cycleCameraMode(rig, state) {
  rig.mode = CYCLE_ORDER[(CYCLE_ORDER.indexOf(rig.mode) + 1) % CYCLE_ORDER.length];
  updateCameraRig(rig, state, 1, true);
  return rig.mode;
}

export function computeCameraTarget(mode, state) {
  const cx = SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth * 0.5, cy = SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight * 0.5;
  if (mode === CAMERA_MODES.FULL || mode === CAMERA_MODES.BROADCAST) return { zoom: 1, focusX: cx, focusY: cy };
  if (mode === CAMERA_MODES.SEAM) return { zoom: 1.56, focusX: worldToCanvasX(5.30), focusY: worldToCanvasY(-0.27) };
  if (mode === CAMERA_MODES.IMPACT) {
    const f = state?.seams?.find((s) => s.isFresh);
    return { zoom: 1.88, focusX: worldToCanvasX(f ? f.impactX + 0.36 : 5.75), focusY: worldToCanvasY(f ? f.impactY + 0.08 : 0.02) };
  }
  return { zoom: 1.66, focusX: worldToCanvasX(5.46), focusY: worldToCanvasY(0.02) };
}

export function updateCameraRig(rig, state, dt, snap = false) {
  const t = computeCameraTarget(rig.mode, state), a = snap ? 1 : Math.min(1, dt * 8.5);
  rig.zoom += (t.zoom - rig.zoom) * a; rig.focusX += (t.focusX - rig.focusX) * a; rig.focusY += (t.focusY - rig.focusY) * a;
}

export function applySheetCameraTransform(ctx, rig) {
  const { iceX, iceY, iceWidth: w, iceHeight: h } = SHEET_LAYOUT;
  ctx.beginPath(); ctx.rect(iceX, iceY, w, h); ctx.clip();
  if (Math.abs(rig.zoom - 1) < 1e-4) return;
  ctx.translate(iceX + w * 0.5, iceY + h * 0.5); ctx.scale(rig.zoom, rig.zoom); ctx.translate(-rig.focusX, -rig.focusY);
}

export function screenToWorldWithCamera(cx, cy, rig) {
  const vx = SHEET_LAYOUT.iceX + SHEET_LAYOUT.iceWidth * 0.5, vy = SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight * 0.5;
  return { x: (((cx - vx) / rig.zoom + rig.focusX) - SHEET_LAYOUT.originCanvasX) / SHEET_LAYOUT.pxPerMeter, y: (((cy - vy) / rig.zoom + rig.focusY) - SHEET_LAYOUT.originCanvasY) / SHEET_LAYOUT.pxPerMeter };
}
