// Procedural WebAudio curling foley: pebbled granite rumble, ice brushing, stone clack, and Kintsugi gold chime.

export function createProceduralIceSounds() {
  let ctx = null, muted = false, rumbleGain = null, rumbleFilter = null, sweepGain = null;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 2), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
      for (let i = 0, last = 0; i < len; i += 1) { last = last * 0.65 + (Math.random() * 2 - 1) * 0.35; data[i] = last; }
      const makeLoop = (type, freq, q) => {
        const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = buf; src.loop = true; flt.type = type; flt.frequency.value = freq; if (q) flt.Q.value = q; g.gain.value = 0;
        src.connect(flt).connect(g).connect(ctx.destination); src.start();
        return { flt, g };
      };
      const r = makeLoop('bandpass', 170, 1.6); rumbleFilter = r.flt; rumbleGain = r.g;
      sweepGain = makeLoop('highpass', 1800, 0).g;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  return {
    unlock: ensureContext,
    updateMotionAudio(maxSpeed, isSweeping, timeSec) {
      if (!ctx || muted) { if (rumbleGain) rumbleGain.gain.value = 0; if (sweepGain) sweepGain.gain.value = 0; return; }
      const now = ctx.currentTime;
      rumbleGain.gain.setTargetAtTime(Math.min(0.14, maxSpeed * 0.045), now, 0.05);
      rumbleFilter.frequency.setTargetAtTime(120 + Math.min(260, maxSpeed * 75), now, 0.06);
      sweepGain.gain.setTargetAtTime(isSweeping ? 0.095 * (0.65 + 0.35 * Math.abs(Math.sin(timeSec * 16))) : 0, now, 0.03);
    },
    playGraniteCollision(speed, cracked) {
      const ac = ensureContext(); if (!ac) return;
      const now = ac.currentTime, osc = ac.createOscillator(), g = ac.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(520 + Math.min(340, speed * 90), now); osc.frequency.exponentialRampToValueAtTime(165, now + 0.085);
      g.gain.setValueAtTime(Math.min(0.42, 0.09 + speed * 0.11), now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g).connect(ac.destination); osc.start(now); osc.stop(now + 0.12);
      if (cracked) {
        [1174.66, 1760, 2349.32].forEach((f, i) => {
          const c = ac.createOscillator(), cg = ac.createGain();
          c.type = 'sine'; c.frequency.setValueAtTime(f, now + i * 0.025);
          cg.gain.setValueAtTime(0.09 / (i + 1), now + i * 0.025); cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.72 + i * 0.08);
          c.connect(cg).connect(ac.destination); c.start(now + i * 0.025); c.stop(now + 0.85 + i * 0.08);
        });
      }
    },
    playVictoryKoto() {
      const ac = ensureContext(); if (!ac) return;
      const now = ac.currentTime;
      [293.66, 329.63, 440, 587.33, 659.25, 880].forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(f, now + i * 0.085);
        g.gain.setValueAtTime(0.08, now + i * 0.085); g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.085 + 0.65);
        o.connect(g).connect(ac.destination); o.start(now + i * 0.085); o.stop(now + i * 0.085 + 0.7);
      });
    },
    toggleMute() { muted = !muted; if (muted && rumbleGain && sweepGain) { rumbleGain.gain.value = 0; sweepGain.gain.value = 0; } return muted; },
    isMuted: () => muted,
  };
}
