// Keyboard + mouse aiming, hack lateral offset, weight gauge adjustment, turn toggle, and stone release.

import { canvasToWorld, SHEET_LAYOUT } from '../sheet-geometry.js';
import { MATCH_PHASES } from '../rules/match-ends.js';
import { SHOT_CALL_PRESETS } from '../rules/shot-call-weights.js';

export function attachDeliveryControls(canvas, getState, actions) {
  const keys = new Set();
  const toCanvas = (ev) => { const r = canvas.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * SHEET_LAYOUT.canvasWidth, y: ((ev.clientY - r.top) / r.height) * SHEET_LAYOUT.canvasHeight }; };

  function updateAim(cx, cy) {
    const st = getState();
    if (st.phase !== MATCH_PHASES.AIM || !actions.isHumanTurn() || cy < SHEET_LAYOUT.iceY || cy > SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight) return;
    const w = actions.screenToWorld ? actions.screenToWorld(cx, cy) : canvasToWorld(cx, cy);
    if (w.x < SHEET_LAYOUT.hogX + 0.1) { st.aim.offsetY = Math.max(-1.1, Math.min(1.1, w.y)); return; }
    st.aim.angleRad = Math.max(-0.42, Math.min(0.42, Math.atan2(w.y - st.aim.offsetY, Math.max(0.45, w.x - SHEET_LAYOUT.deliveryX))));
  }

  canvas.addEventListener('mousemove', (ev) => { const p = toCanvas(ev); updateAim(p.x, p.y); });
  canvas.addEventListener('wheel', (ev) => {
    const st = getState();
    if (st.phase !== MATCH_PHASES.AIM || !actions.isHumanTurn()) return;
    ev.preventDefault();
    st.aim.weight = Math.max(0.18, Math.min(1, st.aim.weight + (ev.deltaY < 0 ? 0.035 : -0.035)));
  }, { passive: false });
  canvas.addEventListener('contextmenu', (ev) => {
    const st = getState();
    if (st.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) { ev.preventDefault(); st.aim.spinDir *= -1; }
  });
  canvas.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    const p = toCanvas(ev);
    if (actions.handleCanvasClick(p.x, p.y)) return;
    const st = getState();
    if (st.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) { updateAim(p.x, p.y); actions.deliverStone(); }
  });

  window.addEventListener('keydown', (ev) => {
    keys.add(ev.code);
    const st = getState(), canAim = st.phase === MATCH_PHASES.AIM && actions.isHumanTurn();
    if ((ev.code === 'KeyQ' || ev.code === 'KeyE') && canAim) st.aim.spinDir = ev.code === 'KeyE' ? 1 : -1;
    else if (ev.code === 'Enter' || ev.code === 'Space') {
      if (canAim) { ev.preventDefault(); actions.deliverStone(); }
      else if (st.phase === MATCH_PHASES.END_SUMMARY || st.phase === MATCH_PHASES.MATCH_OVER) { ev.preventDefault(); actions.advanceMatch(); }
    } else if (ev.code === 'KeyC') actions.cycleCamera?.();
    else if (ev.code === 'KeyV') actions.toggleReplay?.();
    else if (ev.code === 'KeyP' && canAim) actions.triggerPowerPlay?.();
    else if (ev.code === 'KeyR' && canAim) Object.assign(st.aim, { offsetY: 0, angleRad: -0.055, weight: 0.45 });
    else if (/^Digit[1-5]$/.test(ev.code) && canAim) {
      const p = SHOT_CALL_PRESETS[Number(ev.code.slice(5)) - 1];
      if (p) Object.assign(st.aim, { offsetY: p.offsetY, angleRad: p.angleRad, weight: p.weight, spinDir: p.spinDir });
    }
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.code));

  return {
    stepKeyboardAim(dt) {
      const st = getState();
      if (st.phase !== MATCH_PHASES.AIM || !actions.isHumanTurn()) return;
      if (keys.has('ArrowUp')) st.aim.angleRad = Math.max(-0.42, st.aim.angleRad - 0.32 * dt);
      if (keys.has('ArrowDown')) st.aim.angleRad = Math.min(0.42, st.aim.angleRad + 0.32 * dt);
      if (keys.has('KeyW') || keys.has('ArrowRight')) st.aim.weight = Math.min(1, st.aim.weight + 0.45 * dt);
      if (keys.has('KeyS') || keys.has('ArrowLeft')) st.aim.weight = Math.max(0.18, st.aim.weight - 0.45 * dt);
      if (keys.has('KeyA')) st.aim.offsetY = Math.max(-1.1, st.aim.offsetY - 1.1 * dt);
      if (keys.has('KeyD')) st.aim.offsetY = Math.min(1.1, st.aim.offsetY + 1.1 * dt);
    },
  };
}
