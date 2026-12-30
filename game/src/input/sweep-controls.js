// Active sweeping input controller: hold Space or Left Mouse Button during stone slide to sweep.

import { MATCH_PHASES } from '../rules/match-ends.js';

export function createSweepControls(canvas, getState) {
  let pointerHeld = false;
  let keyHeld = false;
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
    if (ev.code === 'Space') {
      if (getState().phase === MATCH_PHASES.SLIDING) {
        ev.preventDefault();
        keyHeld = true;
      }
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') {
      keyHeld = false;
    }
  });

  return {
    isSweepingActive() {
      if (getState().phase !== MATCH_PHASES.SLIDING) return false;
      return keyHeld || (pointerHeld && !releaseGuard);
    },
    reset() {
      pointerHeld = false;
      keyHeld = false;
      releaseGuard = false;
    },
  };
}
