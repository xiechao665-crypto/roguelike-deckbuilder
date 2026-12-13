// Tiny WebAudio synth: no audio files, every sound is a few oscillators.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  playCard() { tone(520, 0.12, 'triangle', 0.06, 780); },
  hit() { tone(180, 0.16, 'sawtooth', 0.07, 70); },
  block() { tone(320, 0.14, 'square', 0.04, 240); },
  hurt() { tone(140, 0.22, 'sawtooth', 0.08, 60); },
  coin() { tone(990, 0.09, 'sine', 0.06); tone(1320, 0.14, 'sine', 0.06, null, 0.07); },
  reward() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, null, i * 0.09)); },
  death() { tone(300, 0.5, 'sawtooth', 0.07, 50); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, null, i * 0.13)); },
  click() { tone(700, 0.05, 'triangle', 0.04); },
};
