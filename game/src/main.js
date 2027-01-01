// KINTSUGI ICE main loop: wires physics, 6 Heritage Rinks, 18 Shot Book puzzles, Bonspiel Cup,
// Instant Shot Replay, 8 AI Skips, 3D Broadcast & 2D multi-camera rig, procedural audio, and Canvas 2D rendering.

import { SHEET_LAYOUT, TEAMS } from './sheet-geometry.js';
import { advanceToNextEnd, createMatchState, getThrowingTeam, launchStone, MATCH_PHASES, stepMatchPhysics } from './rules/match-ends.js';
import { getHeritageRinkById, nextHeritageRinkId } from './rules/heritage-rinks.js';
import { BONSPIEL_ROUNDS, createBonspielProgress, evaluateMatchMedals } from './rules/bonspiel-cup.js';
import { activatePowerPlay } from './rules/power-play-and-grading.js';
import { recordTourMatchResult } from './rules/tour-career-and-telemetry.js';
import { loadClubScenario, loadShotBookPuzzle } from './rules/shot-book-puzzles.js';
import { beginShotRecording, captureReplayFrame, createReplayRecorder, stepShotReplay, stopShotReplay, toggleShotReplay } from './rules/shot-replay-recorder.js';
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
import { drawBroadcast3DScene, screenToWorldBroadcast } from './render/perspective-broadcast-cam.js';
import { applySheetCameraTransform, CAMERA_LABELS, CAMERA_MODES, createCameraRig, cycleCameraMode, screenToWorldWithCamera, updateCameraRig } from './render/camera-rig.js';
import { drawBottomControlStrip, drawDeliveryCard, drawGoldSeamLegend, drawRuleNotices, drawSummaryOverlay, REPLAY_BUTTON_RECT, SUMMARY_BUTTON_RECT } from './render/delivery-hud.js';

const canvas = document.getElementById('curling-canvas'), ctx = canvas.getContext('2d');
const menuDrawer = document.getElementById('menu-drawer'), replayRecorder = createReplayRecorder();
const sounds = createProceduralIceSounds(), sweepControls = createSweepControls(canvas, () => state);

let assets = {}, state = createMatchState({ totalEnds: 8, mode: 'ai', rinkId: 'kyoto', humanTeam: TEAMS.INDIGO });
let cameraRig = createCameraRig(CAMERA_MODES.BROADCAST), bonspiel = null;
let frozenShotView = false, aiThinkTimer = 0, aiSweepRemaining = 0, accumulator = 0, lastFrameTime = performance.now();

const isHumanTurn = () => state.mode === '2p' || getThrowingTeam(state) === state.humanTeam;
const hitRect = (px, py, r) => px >= r.x && px <= r.x + (r.w ?? r.width) && py >= r.y && py <= r.y + (r.h ?? r.height);

export function deliverCurrentAim() {
  if (state.phase !== MATCH_PHASES.AIM || !isHumanTurn()) return;
  sounds.unlock(); stopShotReplay(replayRecorder, state); frozenShotView = false;
  const { offsetY, angleRad, weight, spinDir } = state.aim;
  launchStone(state, offsetY, angleRad, weight, spinDir);
  beginShotRecording(replayRecorder, state);
}

export function startNewMatch(o = {}) {
  stopShotReplay(replayRecorder, state); frozenShotView = false; bonspiel = o.bonspiel ?? null;
  state = createMatchState({ totalEnds: o.totalEnds ?? 8, mode: o.mode ?? 'ai', rinkId: o.rinkId ?? 'kyoto', rivalSkipId: o.rivalSkipId ?? 'kenji', bonspielStage: o.bonspielStage ?? null, humanTeam: TEAMS.INDIGO, initialHammer: TEAMS.INDIGO });
  aiThinkTimer = 0.65; sweepControls.reset(); menuDrawer.classList.add('hidden');
}

export function startBonspielCup(stageIndex = 0) {
  const progress = createBonspielProgress(stageIndex), rd = progress.stage;
  startNewMatch({ totalEnds: rd.ends, mode: 'ai', rinkId: rd.rinkId, rivalSkipId: rd.rivalSkipId, bonspielStage: `BONSPIEL ${rd.title}`, bonspiel: progress });
}

function startClubScenario(scenarioId, seed = 7, pauseMotion = false) {
  stopShotReplay(replayRecorder, state); state = loadClubScenario(scenarioId, seed);
  frozenShotView = pauseMotion; aiThinkTimer = 0.6; sweepControls.reset(); menuDrawer.classList.add('hidden');
}

function startShotBook(puzzleId = 7) {
  stopShotReplay(replayRecorder, state); state = loadShotBookPuzzle(puzzleId, 7);
  frozenShotView = false; sweepControls.reset(); menuDrawer.classList.add('hidden');
}

function advanceMatchFlow() {
  stopShotReplay(replayRecorder, state); frozenShotView = false;
  if (state.phase === MATCH_PHASES.END_SUMMARY) { advanceToNextEnd(state); aiThinkTimer = 0.65; }
  else if (state.phase === MATCH_PHASES.MATCH_OVER) {
    if (bonspiel && state.winner === state.humanTeam && bonspiel.stageIndex + 1 < BONSPIEL_ROUNDS.length) startBonspielCup(bonspiel.stageIndex + 1);
    else startNewMatch({ totalEnds: state.totalEnds, mode: state.mode, rinkId: state.rinkId, rivalSkipId: state.rivalSkipId });
  }
}

function handleCanvasClick(cx, cy) {
  sounds.unlock();
  for (const btn of SCOREBOARD_BUTTONS) {
    if (!hitRect(cx, cy, btn)) continue;
    if (btn.id === 'camera') cycleCameraMode(cameraRig, state);
    else if (btn.id === 'mode') { state.mode = state.mode === 'ai' ? '2p' : 'ai'; aiThinkTimer = 0.5; }
    else if (btn.id === 'sound') sounds.toggleMute();
    else if (btn.id === 'menu') menuDrawer.classList.toggle('hidden');
    else if (btn.id === 'reset') startNewMatch({ totalEnds: state.totalEnds, mode: state.mode, rinkId: state.rinkId });
    return true;
  }
  if (state.phase === MATCH_PHASES.END_SUMMARY || state.phase === MATCH_PHASES.MATCH_OVER) {
    const zoomed = cameraRig.mode !== CAMERA_MODES.FULL && cameraRig.mode !== CAMERA_MODES.BROADCAST;
    if (hitRect(cx, cy, zoomed ? { x: 76, y: 446, width: 268, height: 48 } : SUMMARY_BUTTON_RECT)) { advanceMatchFlow(); return true; }
    if (hitRect(cx, cy, zoomed ? REPLAY_BUTTON_RECT : { x: 78, y: 488, width: 244, height: 34 })) { toggleShotReplay(replayRecorder, state); return true; }
  }
  return false;
}

const deliveryControls = attachDeliveryControls(canvas, () => state, {
  isHumanTurn, deliverStone: deliverCurrentAim, advanceMatch: advanceMatchFlow, handleCanvasClick,
  cycleCamera: () => cycleCameraMode(cameraRig, state), toggleReplay: () => toggleShotReplay(replayRecorder, state),
  triggerPowerPlay: () => activatePowerPlay(state, 1),
  screenToWorld: (cx, cy) => (cameraRig.mode === CAMERA_MODES.BROADCAST ? screenToWorldBroadcast(cx, cy, state) : screenToWorldWithCamera(cx, cy, cameraRig)),
});

function wireMenuButtons() {
  const on = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
  on('btn-play-bonspiel', () => startBonspielCup(0));
  on('btn-play-ai-8', () => startNewMatch({ totalEnds: 8, mode: 'ai', rinkId: state.rinkId, rivalSkipId: 'kenji' }));
  on('btn-play-2p-6', () => startNewMatch({ totalEnds: 8, mode: '2p', rinkId: state.rinkId }));
  on('btn-cycle-rink', () => {
    const nextId = nextHeritageRinkId(state.rinkId);
    startNewMatch({ totalEnds: state.totalEnds, mode: state.mode, rinkId: nextId, rivalSkipId: state.rivalSkipId });
    const el = document.getElementById('btn-cycle-rink');
    if (el) el.textContent = `Rink: ${getHeritageRinkById(nextId).shortName}`;
  });
  for (const id of [7, 9, 14, 18]) on(`btn-puzzle-${id}`, () => startShotBook(id));
  for (const [el, sc] of [['btn-ex-cover', 'decider-end'], ['btn-ex-aim', 'seam-draw'], ['btn-ex-takeout', 'peel-takeout'], ['btn-ex-final', 'final-measure']]) on(el, () => startClubScenario(sc, 7, false));
  on('btn-close-menu', () => menuDrawer.classList.add('hidden'));
}

function updateSimulation(dt) {
  updateCameraRig(cameraRig, state, dt, frozenShotView);
  if (replayRecorder.playing) { stepShotReplay(replayRecorder, state, dt); return; }
  if (frozenShotView) return;
  deliveryControls.stepKeyboardAim(dt);

  if (state.phase === MATCH_PHASES.AIM && !isHumanTurn()) {
    aiThinkTimer -= dt;
    if (aiThinkTimer <= 0) {
      const p = planOpponentShot(state, getThrowingTeam(state));
      Object.assign(state.aim, { offsetY: p.offsetY, angleRad: p.angleRad, weight: p.weight, spinDir: p.spinDir });
      aiSweepRemaining = p.sweepPlan * 2.2;
      launchStone(state, p.offsetY, p.angleRad, p.weight, p.spinDir);
      beginShotRecording(replayRecorder, state);
    }
  }
  let sweepMode = null;
  if (state.phase === MATCH_PHASES.SLIDING) {
    if (isHumanTurn()) sweepMode = sweepControls.getSweepMode();
    else if (aiSweepRemaining > 0) {
      const act = state.stones.find((s) => s.id === state.activeStoneId);
      if (act && act.x >= SHEET_LAYOUT.hogX + 0.35) { sweepMode = 'line'; aiSweepRemaining = Math.max(0, aiSweepRemaining - dt); }
    }
  }
  const prevPhase = state.phase;
  stepMatchPhysics(state, dt, sweepMode, {
    onCollision(imp, cracked) { sounds.playGraniteCollision(imp.impactSpeed, cracked); },
    onNextTurn() { aiThinkTimer = 0.65; },
  });
  if (state.phase === MATCH_PHASES.SLIDING) captureReplayFrame(replayRecorder, state);
  if (prevPhase !== MATCH_PHASES.MATCH_OVER && state.phase === MATCH_PHASES.MATCH_OVER) {
    state.earnedMedals = evaluateMatchMedals(state);
    recordTourMatchResult(state.winner === state.humanTeam, Boolean(bonspiel && bonspiel.stageIndex === BONSPIEL_ROUNDS.length - 1), state.earnedMedals);
    sounds.playVictoryKoto?.();
  }

  let maxSpd = 0;
  for (const s of state.stones) if (s.active) maxSpd = Math.max(maxSpd, Math.hypot(s.vx, s.vy));
  sounds.updateMotionAudio(maxSpd, state.isSweeping, state.matchTimeSec);
}

function renderFrame() {
  ctx.clearRect(0, 0, SHEET_LAYOUT.canvasWidth, SHEET_LAYOUT.canvasHeight);
  if (cameraRig.mode === CAMERA_MODES.BROADCAST) {
    drawBroadcast3DScene(ctx, assets, state, isHumanTurn());
  } else {
    ctx.save(); applySheetCameraTransform(ctx, cameraRig);
    drawIceBackdrop(ctx, assets, state.currentEnd, state.rinkId);
    drawGoldSeams(ctx, state.seams, state.currentEnd);
    drawHouseAndLines(ctx);
    drawAimAndGhostTrajectory(ctx, state, isHumanTurn());
    drawBrushTrailAndBroom(ctx, state);
    const preview = state.phase === MATCH_PHASES.AIM ? { x: SHEET_LAYOUT.deliveryX, y: state.aim.offsetY, team: getThrowingTeam(state), angle: state.aim.spinDir > 0 ? -0.55 : 0.55 } : null;
    drawAllStones(ctx, assets, state, preview);
    drawSeamSparksAndCallouts(ctx, state.seams, state.sparks);
    ctx.restore();
  }
  drawRinkFrame(ctx, assets, state.rinkId);
  drawPlaqueScoreboard(ctx, state, { muted: sounds.isMuted(), cameraLabel: CAMERA_LABELS[cameraRig.mode] });
  const isClean3D = cameraRig.mode === CAMERA_MODES.BROADCAST && (state.seams.some((s) => s.isFresh && s.ageSec < 1.2) || Boolean(state.activePuzzle));
  const isFullHud = (cameraRig.mode === CAMERA_MODES.FULL || cameraRig.mode === CAMERA_MODES.BROADCAST) && !isClean3D;
  if (isFullHud) { drawHouseCamInset(ctx, assets, state); drawGoldSeamLegend(ctx, state.seams.length, state.currentEnd, state.rinkId); }
  drawDeliveryCard(ctx, state, isFullHud ? 'full' : isClean3D ? 'seam' : cameraRig.mode);
  drawRuleNotices(ctx, state);
  drawBottomControlStrip(ctx, state, isHumanTurn(), replayRecorder.playing);
  drawSummaryOverlay(ctx, state, isFullHud ? 'full' : cameraRig.mode, assets);
}

function frameLoop(now) {
  accumulator += Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000)); lastFrameTime = now;
  while (accumulator >= SHEET_LAYOUT.fixedStep) { updateSimulation(SHEET_LAYOUT.fixedStep); accumulator -= SHEET_LAYOUT.fixedStep; }
  renderFrame(); requestAnimationFrame(frameLoop);
}

async function boot() {
  wireMenuButtons(); assets = await loadBakedAssets();
  const params = new URLSearchParams(window.location.search);
  const scenario = params.get('scenario'), puzzle = params.get('puzzle'), cam = params.get('camera'), seed = Number(params.get('seed')) || 7;
  if (puzzle) { state = loadShotBookPuzzle(Number(puzzle), seed); frozenShotView = true; }
  else if (scenario) startClubScenario(scenario, seed, true);
  else startNewMatch({ totalEnds: 8, mode: 'ai', rinkId: 'kyoto', rivalSkipId: 'kenji' });
  cameraRig = createCameraRig(cam || CAMERA_MODES.BROADCAST);
  updateCameraRig(cameraRig, state, 1, true);
  renderFrame(); window.__KINTSUGI_READY__ = true; requestAnimationFrame(frameLoop);
}
boot();
