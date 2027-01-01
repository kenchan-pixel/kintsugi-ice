// Directional sweeping controls: Space/LMB for LINE sweep (straighten + carry), Shift for CURL sweep (late break).

import { MATCH_PHASES } from '../rules/match-ends.js';

export function createSweepControls(canvas, getState) {
  let ptr = false, line = false, curl = false, guard = false;
  canvas.addEventListener('mousedown', (ev) => { if (ev.button !== 0) return; if (getState().phase === MATCH_PHASES.SLIDING) ptr = true; else guard = true; });
  window.addEventListener('mouseup', () => { ptr = false; guard = false; });
  window.addEventListener('keydown', (ev) => {
    if (getState().phase !== MATCH_PHASES.SLIDING) return;
    if (ev.code === 'Space') { ev.preventDefault(); line = true; }
    else if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') curl = true;
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') line = false;
    if (ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') curl = false;
  });
  return {
    getSweepMode: () => (getState().phase !== MATCH_PHASES.SLIDING ? null : curl ? 'curl' : (line || (ptr && !guard)) ? 'line' : null),
    reset() { ptr = false; line = false; curl = false; guard = false; },
  };
}
