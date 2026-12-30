// KINTSUGI ICE main loop: wires physics, rules, AI Skip, layered Canvas 2D rendering, audio, and Exhibition mode.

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
import { loadBakedAssets } from './render/asset-loader.js';
import { drawHouseAndLines, drawIceBackdrop, drawRinkFrame } from './render/sheet-and-house.js';
import { drawGoldSeams, drawSeamSparksAndCallouts } from './render/gold-seam-render.js';
import { drawBrushTrailAndBroom } from './render/brush-trail.js';
import { drawAimAndGhostTrajectory } from './render/aim-prediction-line.js';
import { drawAllStones } from './render/stone-sprites.js';
import { drawPlaqueScoreboard, SCOREBOARD_BUTTONS } from './render/plaque-scoreboard.js';
import { drawHouseCamInset } from './render/house-cam-inset.js';
import {
  drawBottomControlStrip,
  drawDeliveryCard,
  drawGoldSeamLegend,
  drawRuleNotices,
  drawSummaryOverlay,
  SUMMARY_BUTTON_RECT,
} from './render/delivery-hud.js';
import { attachDeliveryControls } from './input/delivery-controls.js';
import { createSweepControls } from './input/sweep-controls.js';
import { createProceduralIceSounds } from './audio/procedural-ice-sounds.js';
import { loadClubScenario } from './rules/club-scenarios.js';

const canvas = document.getElementById('curling-canvas');
const ctx = canvas.getContext('2d');
const menuDrawer = document.getElementById('menu-drawer');

let assets = {};
let state = createMatchState({ totalEnds: 6, mode: 'ai', humanTeam: TEAMS.INDIGO });
let frozenShotView = false;
let aiThinkTimer = 0;
let aiSweepRemaining = 0;
let accumulator = 0;
let lastFrameTime = performance.now();

const sounds = createProceduralIceSounds();
const sweepControls = createSweepControls(canvas, () => state);

function isHumanTurn() {
  if (state.mode === '2p') return true;
  return getThrowingTeam(state) === state.humanTeam;
}

function hitRect(px, py, rect) {
  const w = rect.w ?? rect.width;
  const h = rect.h ?? rect.height;
  return px >= rect.x && px <= rect.x + w && py >= rect.y && py <= rect.y + h;
}

function startNewMatch(options = {}) {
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

function startClubScenario(scenarioId, seed = 7, pauseMotion = false) {
  state = loadClubScenario(scenarioId, seed);
  frozenShotView = pauseMotion;
  aiThinkTimer = 0.6;
  sweepControls.reset();
  menuDrawer.classList.add('hidden');
}

function deliverCurrentAim() {
  if (state.phase !== MATCH_PHASES.AIM || !isHumanTurn()) return;
  sounds.unlock();
  frozenShotView = false;
  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);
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
  // Check top plaque utility buttons
  for (let i = 0; i < SCOREBOARD_BUTTONS.length; i += 1) {
    const btn = SCOREBOARD_BUTTONS[i];
    if (!hitRect(cx, cy, btn)) continue;
    if (btn.id === 'mode') {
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

  // Check End Summary / Match Over button
  if ((state.phase === MATCH_PHASES.END_SUMMARY || state.phase === MATCH_PHASES.MATCH_OVER) && hitRect(cx, cy, SUMMARY_BUTTON_RECT)) {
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

  let sweeping = false;
  if (state.phase === MATCH_PHASES.SLIDING) {
    if (isHumanTurn()) {
      sweeping = sweepControls.isSweepingActive();
    } else if (aiSweepRemaining > 0) {
      const active = state.stones.find((s) => s.id === state.activeStoneId);
      if (active && active.x >= SHEET_LAYOUT.hogX + 0.35) {
        sweeping = true;
        aiSweepRemaining = Math.max(0, aiSweepRemaining - dt);
      }
    }
  }

  stepMatchPhysics(state, dt, sweeping, {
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

  // Layer 1: Celadon frost ice backdrop
  drawIceBackdrop(ctx, assets);

  // Layer 2: Kintsugi gold seams (strictly BELOW house rings)
  drawGoldSeams(ctx, state.seams, state.currentEnd);

  // Layer 3: House rings (12-ft celadon, 8-ft porcelain, 4-ft ochre) & curling lines ABOVE gold seams
  drawHouseAndLines(ctx);

  // Layer 4: Unswept dashed prediction arc & luminous silver-white swept brush trail
  drawAimAndGhostTrajectory(ctx, state, isHumanTurn());
  drawBrushTrailAndBroom(ctx, state);

  // Layer 5: Stones (fixed shadow -> fixed top-lit granite base -> rotating colored handle) + reserve rack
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

  // Layer 6: Gold impact sparks & "+ NEW SEAM" in-world callout
  drawSeamSparksAndCallouts(ctx, state.seams, state.sparks);

  // Layer 7: Shou Sugi Ban wood rink frame + warm corner lantern glow
  drawRinkFrame(ctx, assets);

  // Layer 8: Wooden flip-card scoreboard, HOUSE CAM inset, tactical gauges & non-occluding summary card
  drawPlaqueScoreboard(ctx, state, { muted: sounds.isMuted() });
  drawHouseCamInset(ctx, assets, state);
  drawDeliveryCard(ctx, state);
  drawGoldSeamLegend(ctx, state.seams.length);
  drawRuleNotices(ctx, state);
  drawBottomControlStrip(ctx, state, isHumanTurn());
  drawSummaryOverlay(ctx, state);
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
  const seed = Number(params.get('seed')) || 7;
  if (scenario) {
    startClubScenario(scenario, seed, true);
  } else {
    // Open straight into an authentic 8-end, 16-stone championship match vs AI Skip Kenji Sato
    startNewMatch({ totalEnds: 8, mode: 'ai', rivalSkipId: 'kenji' });
  }

  renderFrame();
  window.__KINTSUGI_READY__ = true;
  requestAnimationFrame(frameLoop);
}

boot();
