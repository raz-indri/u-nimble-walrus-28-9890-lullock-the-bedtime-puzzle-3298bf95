// sound.js — a soft generated hum that quiets as the night deepens.
// One clear job: own the WebAudio pad (two detuned sines through a low-pass
// filter) and its slow fade. No audio files, no autoplay: it starts only on
// the first user gesture, and silence is fine for screenshots.

export function makeHum() {
  return {
    ctx: null,
    gain: null,
    filter: null,
    started: false,
    level: 1, // 1 = full soft hum, 0 = silent
  };
}

// Begin the hum after a user gesture. Safe to call repeatedly; starts once.
export function startHum(hum) {
  if (hum.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(gain);
    gain.connect(ctx.destination);
    const notes = [110.0, 164.81, 220.0];
    for (const freq of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (freq === 164.81 ? 4 : -3);
      const voice = ctx.createGain();
      voice.gain.value = freq === 110.0 ? 0.5 : 0.22;
      osc.connect(voice);
      voice.connect(filter);
      osc.start();
    }
    // A slow breathing swell on the pad, barely there.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    hum.ctx = ctx;
    hum.gain = gain;
    hum.filter = filter;
    hum.started = true;
    gain.gain.linearRampToValueAtTime(0.05 * hum.level, ctx.currentTime + 4);
  } catch (_err) {
    hum.started = false;
  }
}

// Ease the hum toward a new level (0..1) over several seconds — never a jump.
export function setHumLevel(hum, level) {
  hum.level = Math.max(0, Math.min(1, level));
  if (!hum.started || !hum.ctx || !hum.gain) return;
  const t = hum.ctx.currentTime;
  hum.gain.gain.cancelScheduledValues(t);
  hum.gain.gain.setValueAtTime(hum.gain.gain.value, t);
  hum.gain.gain.linearRampToValueAtTime(0.05 * hum.level, t + 5);
}

export function stopHum(hum) {
  if (!hum.started) return;
  setHumLevel(hum, 0);
}
