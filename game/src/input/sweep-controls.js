// Directional sweeping controls: hold Space or Left Mouse for LINE sweep (straighten + carry),
// or hold Shift for CURL sweep (carve extra late break).

import { MATCH_PHASES } from '../rules/match-ends.js';

export function createSweepControls(canvas, getState) {
  let pointerHeld = false;
  let lineKeyHeld = false;
  let curlKeyHeld = false;
  let releaseGuard = false;

  canvas.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    if (getState().phase === MATCH_PHASES.SLIDING) {
      pointerHeld = true;
    } else {
      releaseGuard = true;
    }
  });

  window.addEventListener('mouseup', () => {
    pointerHeld = false;
    releaseGuard = false;
  });

  window.addEventListener('keydown', (ev) => {
    if (getState().phase !== MATCH_PHASES.SLIDING) return;
    if (ev.code === 'Space') {
      ev.preventDefault();
      lineKeyHeld = true;
    } else if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') {
      curlKeyHeld = true;
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') lineKeyHeld = false;
    if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') curlKeyHeld = false;
  });

  return {
    getSweepMode() {
      if (getState().phase !== MATCH_PHASES.SLIDING) return null;
      if (curlKeyHeld) return 'curl';
      if (lineKeyHeld || (pointerHeld && !releaseGuard)) return 'line';
      return null;
    },
    reset() {
      pointerHeld = false;
      lineKeyHeld = false;
      curlKeyHeld = false;
      releaseGuard = false;
    },
  };
}
