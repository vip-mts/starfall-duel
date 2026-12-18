// Tiny WebAudio synth: no audio files, every sound is a few oscillators.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  draw() { tone(620, 0.12, 'triangle', 0.06, 880); },
  play() { tone(220, 0.18, 'triangle', 0.14, 330); tone(440, 0.22, 'sine', 0.08, null, 0.05); },
  spell() { tone(880, 0.3, 'sine', 0.1, 1320); tone(1174, 0.35, 'sine', 0.06, null, 0.08); },
  resonance() { [523, 659, 784].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, null, i * 0.07)); },
  attack() { tone(160, 0.16, 'sawtooth', 0.1, 70); },
  hurt() { tone(110, 0.25, 'square', 0.08, 60); },
  shield() { tone(392, 0.2, 'sine', 0.1, 523); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.11, null, i * 0.16)); },
  click() { tone(700, 0.06, 'triangle', 0.05); },
  error() { tone(180, 0.15, 'square', 0.06, 140); },
};
