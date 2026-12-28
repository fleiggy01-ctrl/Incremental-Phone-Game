// Tiny WebAudio blips. Nothing is loaded from disk.
import { G } from './state.js';

let ctx = null;
export function unlockAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { ctx = null; }
}
function beep(f0, f1, dur, type = 'square', vol = 0.05, delay = 0) {
  if (!ctx || !G.s.settings.sound) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  dig: () => beep(180 + Math.random() * 60, 90, 0.08, 'triangle', 0.08),
  crit: () => { beep(500, 900, 0.12, 'square', 0.05); beep(900, 1300, 0.12, 'square', 0.04, 0.08); },
  full: () => beep(140, 100, 0.15, 'sawtooth', 0.04),
  deliver: () => { beep(660, 660, 0.08, 'square', 0.05); beep(880, 880, 0.12, 'square', 0.05, 0.08); },
  secret: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.14, 'square', 0.05, i * 0.09)),
  buy: () => beep(400, 700, 0.1, 'square', 0.04),
  unlock: () => [392, 523, 659, 784].forEach((f, i) => beep(f, f, 0.2, 'triangle', 0.07, i * 0.12)),
};
