// Every sound is synthesized with WebAudio: a puttering radial engine whose
// pitch follows the throttle, wind that rises with speed, and little chimes
// for rings and rafts. No audio files, nothing borrowed.

export function makeAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 700;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.14, delay = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    /** Engine and wind follow the aeroplane every frame. */
    update(plane, flying) {
      if (!ctx) return;
      const on = flying && !muted;
      engineGain.gain.value += ((on ? 0.028 + plane.throttle * 0.05 : 0) - engineGain.gain.value) * 0.08;
      engineOsc.frequency.value = 52 + plane.throttle * 74 + plane.speed * 0.35;
      windGain.gain.value += ((on ? Math.min(0.05, plane.speed * 0.0007) : 0) - windGain.gain.value) * 0.08;
    },
    play(event) {
      if (!ctx || muted) return;
      if (event === 'chime') { tone(880, 0.35); tone(1318, 0.5, 'sine', 0.12, 0.09); }
      else if (event === 'drop') tone(520, 0.5, 'sine', 0.08, 0, 190);
      else if (event === 'splash' || event === 'splashdown') tone(240, 0.4, 'triangle', 0.12, 0, 90);
      else if (event === 'touchdown' || event === 'hard' || event === 'rough') tone(110, 0.3, 'triangle', 0.16, 0, 60);
      else if (event === 'stall') tone(1560, 0.16, 'square', 0.035);
      else if (event === 'liftoff') tone(392, 0.3, 'sine', 0.08, 0, 587);
      else if (event === 'crash' || event === 'down') { tone(90, 0.9, 'sawtooth', 0.18, 0, 38); tone(196, 0.7, 'triangle', 0.1, 0.15, 98); }
      else if (event === 'fanfare') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.13, i * 0.13));
    },
  };
}
