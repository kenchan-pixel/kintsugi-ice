// Frame-by-frame Shot Replay recorder & slow-motion playback controller ([V] key or WATCH REPLAY).

export const REPLAY_CONFIG = Object.freeze({ sampleEverySteps: 2, maxFrames: 420, playbackSpeed: 0.72 });

export function createReplayRecorder() { return { frames: [], stepCounter: 0, playing: false, cursor: 0, snapshot: null }; }

export function beginShotRecording(rec, state) {
  rec.frames.length = 0; rec.stepCounter = 0; rec.playing = false; rec.cursor = 0;
  captureReplayFrame(rec, state, true);
}

export function captureReplayFrame(rec, state, force = false) {
  rec.stepCounter += 1;
  if ((!force && rec.stepCounter % REPLAY_CONFIG.sampleEverySteps !== 0) || rec.frames.length >= REPLAY_CONFIG.maxFrames) return;
  rec.frames.push({
    stones: state.stones.map((s) => ({ id: s.id, team: s.team, x: s.x, y: s.y, vx: s.vx, vy: s.vy, angle: s.angle, active: s.active, onSeam: s.onSeam, trail: s.trail.slice(-16) })),
    brushLen: state.brushTrail.length, isSweeping: state.isSweeping, sweepMode: state.sweepMode, seamCount: state.seams.length,
  });
}

export function toggleShotReplay(rec, state) {
  if (rec.frames.length < 4) return false;
  if (rec.playing) { stopShotReplay(rec, state); return false; }
  rec.snapshot = { stones: state.stones.map((s) => ({ ...s, trail: [...s.trail] })), brushTrail: [...state.brushTrail], isSweeping: state.isSweeping };
  rec.playing = true; rec.cursor = 0;
  return true;
}

export function stepShotReplay(rec, state, dt) {
  if (!rec.playing || !rec.frames.length) return false;
  rec.cursor += dt * 60 * REPLAY_CONFIG.playbackSpeed;
  const idx = Math.floor(rec.cursor);
  if (idx >= rec.frames.length) { stopShotReplay(rec, state); return false; }
  const f = rec.frames[idx];
  state.stones = f.stones.map((s) => ({ ...s, trail: [...s.trail] })); state.isSweeping = f.isSweeping; state.sweepMode = f.sweepMode;
  return true;
}

export function stopShotReplay(rec, state) {
  if (!rec.playing) return;
  rec.playing = false;
  if (rec.snapshot) { state.stones = rec.snapshot.stones; state.brushTrail = rec.snapshot.brushTrail; state.isSweeping = rec.snapshot.isSweeping; rec.snapshot = null; }
}
