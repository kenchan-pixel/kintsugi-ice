// Keyboard + mouse aiming, hack lateral offset, weight gauge adjustment, turn toggle, and stone release.

import { canvasToWorld, SHEET_LAYOUT } from '../sheet-geometry.js';
import { MATCH_PHASES } from '../rules/match-ends.js';
import { SHOT_CALL_PRESETS } from '../rules/shot-call-weights.js';

export function attachDeliveryControls(canvas, getState, actions) {
  const keys = new Set();

  function clientToCanvas(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * SHEET_LAYOUT.canvasWidth,
      y: ((ev.clientY - rect.top) / rect.height) * SHEET_LAYOUT.canvasHeight,
    };
  }

  function updateAimFromPointer(cx, cy) {
    const state = getState();
    if (state.phase !== MATCH_PHASES.AIM || !actions.isHumanTurn()) return;
    if (cy < SHEET_LAYOUT.iceY || cy > SHEET_LAYOUT.iceY + SHEET_LAYOUT.iceHeight) return;

    const world = actions.screenToWorld ? actions.screenToWorld(cx, cy) : canvasToWorld(cx, cy);
    if (world.x < SHEET_LAYOUT.hogX + 0.1) {
      // Near hack: drag vertically to shift starting hack offset
      state.aim.offsetY = Math.max(-1.1, Math.min(1.1, world.y));
      return;
    }

    const dx = Math.max(0.45, world.x - SHEET_LAYOUT.deliveryX);
    const dy = world.y - state.aim.offsetY;
    state.aim.angleRad = Math.max(-0.42, Math.min(0.42, Math.atan2(dy, dx)));
  }

  canvas.addEventListener('mousemove', (ev) => {
    const pt = clientToCanvas(ev);
    updateAimFromPointer(pt.x, pt.y);
  });

  canvas.addEventListener('wheel', (ev) => {
    const state = getState();
    if (state.phase !== MATCH_PHASES.AIM || !actions.isHumanTurn()) return;
    ev.preventDefault();
    const step = ev.deltaY < 0 ? 0.035 : -0.035;
    state.aim.weight = Math.max(0.18, Math.min(1.0, state.aim.weight + step));
  }, { passive: false });

  canvas.addEventListener('contextmenu', (ev) => {
    const state = getState();
    if (state.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) {
      ev.preventDefault();
      state.aim.spinDir *= -1;
    }
  });

  canvas.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    const pt = clientToCanvas(ev);
    if (actions.handleCanvasClick(pt.x, pt.y)) return;

    const state = getState();
    if (state.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) {
      updateAimFromPointer(pt.x, pt.y);
      actions.deliverStone();
    }
  });

  window.addEventListener('keydown', (ev) => {
    keys.add(ev.code);
    const state = getState();

    if (ev.code === 'KeyQ' || ev.code === 'KeyE') {
      if (state.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) {
        state.aim.spinDir = ev.code === 'KeyE' ? 1 : -1;
      }
    } else if (ev.code === 'Enter' || ev.code === 'Space') {
      if (state.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) {
        ev.preventDefault();
        actions.deliverStone();
      } else if (state.phase === MATCH_PHASES.END_SUMMARY || state.phase === MATCH_PHASES.MATCH_OVER) {
        ev.preventDefault();
        actions.advanceMatch();
      }
    } else if (ev.code === 'KeyC') {
      actions.cycleCamera?.();
    } else if (ev.code === 'KeyR' && state.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) {
      state.aim.offsetY = 0;
      state.aim.angleRad = -0.055;
      state.aim.weight = 0.45;
    } else if (/^Digit[1-5]$/.test(ev.code) && state.phase === MATCH_PHASES.AIM && actions.isHumanTurn()) {
      const preset = SHOT_CALL_PRESETS[Number(ev.code.slice(5)) - 1];
      if (preset) {
        state.aim.offsetY = preset.offsetY;
        state.aim.angleRad = preset.angleRad;
        state.aim.weight = preset.weight;
        state.aim.spinDir = preset.spinDir;
      }
    }
  });

  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.code);
  });

  return {
    stepKeyboardAim(dt) {
      const state = getState();
      if (state.phase !== MATCH_PHASES.AIM || !actions.isHumanTurn()) return;
      if (keys.has('ArrowUp')) state.aim.angleRad = Math.max(-0.42, state.aim.angleRad - 0.32 * dt);
      if (keys.has('ArrowDown')) state.aim.angleRad = Math.min(0.42, state.aim.angleRad + 0.32 * dt);
      if (keys.has('KeyW') || keys.has('ArrowRight')) state.aim.weight = Math.min(1.0, state.aim.weight + 0.45 * dt);
      if (keys.has('KeyS') || keys.has('ArrowLeft')) state.aim.weight = Math.max(0.18, state.aim.weight - 0.45 * dt);
      if (keys.has('KeyA')) state.aim.offsetY = Math.max(-1.1, state.aim.offsetY - 1.1 * dt);
      if (keys.has('KeyD')) state.aim.offsetY = Math.min(1.1, state.aim.offsetY + 1.1 * dt);
    },
  };
}
