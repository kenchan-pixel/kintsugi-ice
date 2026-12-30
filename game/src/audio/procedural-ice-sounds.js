// Procedural WebAudio curling foley: pebbled granite rumble, crisp ice brushing, stone clack, and Kintsugi gold chime.

export function createProceduralIceSounds() {
  let ctx = null;
  let muted = false;
  let rumbleGain = null;
  let rumbleFilter = null;
  let sweepGain = null;
  let sweepFilter = null;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      setupContinuousLoops(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx, durationSec = 2.0) {
    const length = Math.floor(audioCtx.sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.65 + white * 0.35;
      data[i] = last;
    }
    return buffer;
  }

  function setupContinuousLoops(audioCtx) {
    const noiseBuf = createNoiseBuffer(audioCtx, 2.0);

    // Granite pebble slide rumble
    const rumbleSrc = audioCtx.createBufferSource();
    rumbleSrc.buffer = noiseBuf;
    rumbleSrc.loop = true;
    rumbleFilter = audioCtx.createBiquadFilter();
    rumbleFilter.type = 'bandpass';
    rumbleFilter.frequency.value = 170;
    rumbleFilter.Q.value = 1.6;
    rumbleGain = audioCtx.createGain();
    rumbleGain.gain.value = 0;
    rumbleSrc.connect(rumbleFilter).connect(rumbleGain).connect(audioCtx.destination);
    rumbleSrc.start();

    // Bristle sweep frost hiss
    const sweepSrc = audioCtx.createBufferSource();
    sweepSrc.buffer = noiseBuf;
    sweepSrc.loop = true;
    sweepFilter = audioCtx.createBiquadFilter();
    sweepFilter.type = 'highpass';
    sweepFilter.frequency.value = 1800;
    sweepGain = audioCtx.createGain();
    sweepGain.gain.value = 0;
    sweepSrc.connect(sweepFilter).connect(sweepGain).connect(audioCtx.destination);
    sweepSrc.start();
  }

  function updateMotionAudio(maxSpeed, isSweeping, timeSec) {
    if (!ctx || muted) {
      if (rumbleGain) rumbleGain.gain.value = 0;
      if (sweepGain) sweepGain.gain.value = 0;
      return;
    }
    const now = ctx.currentTime;
    const targetRumble = Math.min(0.14, maxSpeed * 0.045);
    rumbleGain.gain.setTargetAtTime(targetRumble, now, 0.05);
    rumbleFilter.frequency.setTargetAtTime(120 + Math.min(260, maxSpeed * 75), now, 0.06);

    const pulse = 0.65 + 0.35 * Math.abs(Math.sin(timeSec * 16));
    const targetSweep = isSweeping ? 0.095 * pulse : 0;
    sweepGain.gain.setTargetAtTime(targetSweep, now, 0.03);
  }

  function playGraniteCollision(impactSpeed, crackedGoldSeam) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const vol = Math.min(0.42, 0.09 + impactSpeed * 0.11);

    // Sharp resonant granite clack
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + Math.min(340, impactSpeed * 90), now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.085);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Kintsugi crystalline gold chime when a heavy takeout cracks a new gold seam
    if (crackedGoldSeam) {
      const freqs = [1174.66, 1760.0, 2349.32];
      for (let i = 0; i < freqs.length; i += 1) {
        const chime = audioCtx.createOscillator();
        const cg = audioCtx.createGain();
        chime.type = 'sine';
        chime.frequency.setValueAtTime(freqs[i], now + i * 0.025);
        cg.gain.setValueAtTime(0.09 / (i + 1), now + i * 0.025);
        cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.72 + i * 0.08);
        chime.connect(cg).connect(audioCtx.destination);
        chime.start(now + i * 0.025);
        chime.stop(now + 0.85 + i * 0.08);
      }
    }
  }

  return {
    unlock: ensureContext,
    updateMotionAudio,
    playGraniteCollision,
    toggleMute() {
      muted = !muted;
      if (muted && rumbleGain && sweepGain) {
        rumbleGain.gain.value = 0;
        sweepGain.gain.value = 0;
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
