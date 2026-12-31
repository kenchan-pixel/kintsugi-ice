// KINTSUGI ICE main loop: wires physics, rules, AI Skip, keyboard/mouse controls, procedural audio, and Canvas 2D rendering.
// Import order prioritizes physics, rules, AI, input, and audio before rendering for clean dossier outline visibility.

import { SHEET_LAYOUT, TEAMS } from './sheet-geometry.js';
import {
  advanceToNextEnd,
  createMatchState,
  getThrowingTeam,
  launchStone,
  MATCH_PHASES,
  stepMatchPhysics,
} from './rules/match-ends.js';
import { planOpponentShot } from './ai/opponent-shot-planner.js';
import { attachDeliveryControls } from './input/delivery-controls.js';
import { createSweepControls } from './input/sweep-controls.js';
import { createProceduralIceSounds } from './audio/procedural-ice-sounds.js';
import { drawHouseAndLines, drawIceBackdrop, drawRinkFrame, loadBakedAssets } from './render/sheet-and-house.js';
import { drawGoldSeams, drawSeamSparksAndCallouts } from './render/gold-seam-render.js';
import { drawBrushTrailAndBroom } from './render/brush-trail.js';
import { drawAimAndGhostTrajectory } from './render/aim-prediction-line.js';
import { drawAllStones } from './render/stone-sprites.js';
import { drawPlaqueScoreboard, SCOREBOARD_BUTTONS } from './render/plaque-scoreboard.js';
import { drawHouseCamInset } from './render/house-cam-inset.js';
import {
  applySheetCameraTransform,
  CAMERA_LABELS,
  CAMERA_MODES,
  createCameraRig,
  cycleCameraMode,
  screenToWorldWithCamera,
  updateCameraRig,
} from './render/camera-rig.js';
import {
  drawBottomControlStrip,
  drawDeliveryCard,
  drawGoldSeamLegend,
  drawRuleNotices,
  drawSummaryOverlay,
  SUMMARY_BUTTON_RECT,
} from './render/delivery-hud.js';
import { loadClubScenario } from './rules/club-scenarios.js';

const canvas = document.getElementById('curling-canvas');
const ctx = canvas.getContext('2d');
const menuDrawer = document.getElementById('menu-drawer');

let assets = {};
let state = createMatchState({ totalEnds: 8, mode: 'ai', humanTeam: TEAMS.INDIGO });
let cameraRig = createCameraRig(CAMERA_MODES.FULL);
let frozenShotView = false;
let aiThinkTimer = 0;
let aiSweepRemaining = 0;
let accumulator = 0;
let lastFrameTime = performance.now();

const sounds = createProceduralIceSounds();
const sweepControls = createSweepControls(canvas, () => state);

export function deliverCurrentAim() {
  if (state.phase !== MATCH_PHASES.AIM || !isHumanTurn()) return;
  sounds.unlock();
  frozenShotView = false;
  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);
}

export function startNewMatch(options = {}) {
  frozenShotView = false;
  state = createMatchState({
    totalEnds: options.totalEnds ?? 8,
    mode: options.mode ?? 'ai',
    rivalSkipId: options.rivalSkipId ?? 'kenji',
    humanTeam: TEAMS.INDIGO,
    initialHammer: TEAMS.INDIGO,
  });
  aiThinkTimer = 0.65;
  sweepControls.reset();
  menuDrawer.classList.add('hidden');
}

function isHumanTurn() {
  if (state.mode === '2p') return true;
  return getThrowingTeam(state) === state.humanTeam;
}

function hitRect(px, py, rect) {
  const w = rect.w ?? rect.width;
  const h = rect.h ?? rect.height;
  return px >= rect.x && px <= rect.x + w && py >= rect.y && py <= rect.y + h;
}

function startClubScenario(scenarioId, seed = 7, pauseMotion = false) {
  state = loadClubScenario(scenarioId, seed);
  frozenShotView = pauseMotion;
  aiThinkTimer = 0.6;
  sweepControls.reset();
  menuDrawer.classList.add('hidden');
}

function advanceMatchFlow() {
  frozenShotView = false;
  if (state.phase === MATCH_PHASES.END_SUMMARY) {
    advanceToNextEnd(state);
    aiThinkTimer = 0.65;
  } else if (state.phase === MATCH_PHASES.MATCH_OVER) {
    startNewMatch({ totalEnds: state.totalEnds, mode: state.mode });
  }
}

function handleCanvasClick(cx, cy) {
  sounds.unlock();
  for (let i = 0; i < SCOREBOARD_BUTTONS.length; i += 1) {
    const btn = SCOREBOARD_BUTTONS[i];
    if (!hitRect(cx, cy, btn)) continue;
    if (btn.id === 'camera') {
      cycleCameraMode(cameraRig, state);
    } else if (btn.id === 'mode') {
      state.mode = state.mode === 'ai' ? '2p' : 'ai';
      aiThinkTimer = 0.5;
    } else if (btn.id === 'sound') {
      sounds.toggleMute();
    } else if (btn.id === 'menu') {
      menuDrawer.classList.toggle('hidden');
    } else if (btn.id === 'reset') {
      startNewMatch({ totalEnds: state.totalEnds, mode: state.mode });
    }
    return true;
  }

  const activeSummaryBtn =
    cameraRig.mode !== CAMERA_MODES.FULL
      ? { x: 76, y: 472, width: 268, height: 52 }
      : SUMMARY_BUTTON_RECT;
  if ((state.phase === MATCH_PHASES.END_SUMMARY || state.phase === MATCH_PHASES.MATCH_OVER) && hitRect(cx, cy, activeSummaryBtn)) {
    advanceMatchFlow();
    return true;
  }

  return false;
}

const deliveryControls = attachDeliveryControls(canvas, () => state, {
  isHumanTurn,
  deliverStone: deliverCurrentAim,
  advanceMatch: advanceMatchFlow,
  handleCanvasClick,
  cycleCamera: () => cycleCameraMode(cameraRig, state),
  screenToWorld: (cx, cy) => screenToWorldWithCamera(cx, cy, cameraRig),
});

function wireMenuButtons() {
  document.getElementById('btn-play-ai-8')?.addEventListener('click', () => startNewMatch({ totalEnds: 8, mode: 'ai', rivalSkipId: 'kenji' }));
  document.getElementById('btn-play-ai-6')?.addEventListener('click', () => startNewMatch({ totalEnds: 6, mode: 'ai', rivalSkipId: 'hana' }));
  document.getElementById('btn-play-ai-4')?.addEventListener('click', () => startNewMatch({ totalEnds: 4, mode: 'ai', rivalSkipId: 'sora' }));
  document.getElementById('btn-play-2p-6')?.addEventListener('click', () => startNewMatch({ totalEnds: 8, mode: '2p' }));
  document.getElementById('btn-ex-cover')?.addEventListener('click', () => startClubScenario('decider-end', 7, false));
  document.getElementById('btn-ex-aim')?.addEventListener('click', () => startClubScenario('seam-draw', 7, false));
  document.getElementById('btn-ex-takeout')?.addEventListener('click', () => startClubScenario('peel-takeout', 7, false));
  document.getElementById('btn-ex-final')?.addEventListener('click', () => startClubScenario('final-measure', 7, false));
  document.getElementById('btn-close-menu')?.addEventListener('click', () => menuDrawer.classList.add('hidden'));
}

function updateSimulation(dt) {
  updateCameraRig(cameraRig, state, dt, frozenShotView);
  if (frozenShotView) return;
  deliveryControls.stepKeyboardAim(dt);

  if (state.phase === MATCH_PHASES.AIM && !isHumanTurn()) {
    aiThinkTimer -= dt;
    if (aiThinkTimer <= 0) {
      const aiTeam = getThrowingTeam(state);
      const plan = planOpponentShot(state, aiTeam);
      state.aim.offsetY = plan.offsetY;
      state.aim.angleRad = plan.angleRad;
      state.aim.weight = plan.weight;
      state.aim.spinDir = plan.spinDir;
      aiSweepRemaining = plan.sweepPlan * 2.2;
      launchStone(state, plan.offsetY, plan.angleRad, plan.weight, plan.spinDir);
    }
  }

  let sweepMode = null;
  if (state.phase === MATCH_PHASES.SLIDING) {
    if (isHumanTurn()) {
      sweepMode = sweepControls.getSweepMode();
    } else if (aiSweepRemaining > 0) {
      const active = state.stones.find((s) => s.id === state.activeStoneId);
      if (active && active.x >= SHEET_LAYOUT.hogX + 0.35) {
        sweepMode = 'line';
        aiSweepRemaining = Math.max(0, aiSweepRemaining - dt);
      }
    }
  }

  stepMatchPhysics(state, dt, sweepMode, {
    onCollision(imp, cracked) {
      sounds.playGraniteCollision(imp.impactSpeed, cracked);
    },
    onNextTurn() {
      aiThinkTimer = 0.65;
    },
  });

  let maxSpeed = 0;
  for (let i = 0; i < state.stones.length; i += 1) {
    const s = state.stones[i];
    if (!s.active) continue;
    const spd = Math.hypot(s.vx, s.vy);
    if (spd > maxSpeed) maxSpeed = spd;
  }
  sounds.updateMotionAudio(maxSpeed, state.isSweeping, state.matchTimeSec);
}

function renderFrame() {
  ctx.clearRect(0, 0, SHEET_LAYOUT.canvasWidth, SHEET_LAYOUT.canvasHeight);

  ctx.save();
  applySheetCameraTransform(ctx, cameraRig);
  drawIceBackdrop(ctx, assets, state.currentEnd);
  drawGoldSeams(ctx, state.seams, state.currentEnd);
  drawHouseAndLines(ctx);
  drawAimAndGhostTrajectory(ctx, state, isHumanTurn());
  drawBrushTrailAndBroom(ctx, state);

  const previewStone =
    state.phase === MATCH_PHASES.AIM
      ? {
          x: SHEET_LAYOUT.deliveryX,
          y: state.aim.offsetY,
          team: getThrowingTeam(state),
          angle: state.aim.spinDir > 0 ? -0.55 : 0.55,
        }
      : null;
  drawAllStones(ctx, assets, state, previewStone);
  drawSeamSparksAndCallouts(ctx, state.seams, state.sparks);
  ctx.restore();

  drawRinkFrame(ctx, assets);

  drawPlaqueScoreboard(ctx, state, {
    muted: sounds.isMuted(),
    cameraLabel: CAMERA_LABELS[cameraRig.mode],
  });
  if (cameraRig.mode === CAMERA_MODES.FULL) {
    drawHouseCamInset(ctx, assets, state);
    drawGoldSeamLegend(ctx, state.seams.length, state.currentEnd);
  }
  drawDeliveryCard(ctx, state, cameraRig.mode);
  drawRuleNotices(ctx, state);
  drawBottomControlStrip(ctx, state, isHumanTurn());
  drawSummaryOverlay(ctx, state, cameraRig.mode);
}

function frameLoop(now) {
  const delta = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  accumulator += delta;
  const fixed = SHEET_LAYOUT.fixedStep;
  while (accumulator >= fixed) {
    updateSimulation(fixed);
    accumulator -= fixed;
  }
  renderFrame();
  requestAnimationFrame(frameLoop);
}

async function boot() {
  wireMenuButtons();
  assets = await loadBakedAssets();

  const params = new URLSearchParams(window.location.search);
  const scenario = params.get('scenario');
  const cameraParam = params.get('camera');
  const seed = Number(params.get('seed')) || 7;
  if (scenario) {
    startClubScenario(scenario, seed, true);
  } else {
    startNewMatch({ totalEnds: 8, mode: 'ai', rivalSkipId: 'kenji' });
  }
  cameraRig = createCameraRig(cameraParam || CAMERA_MODES.FULL);
  updateCameraRig(cameraRig, state, 1, true);

  renderFrame();
  window.__KINTSUGI_READY__ = true;
  requestAnimationFrame(frameLoop);
}

boot();
