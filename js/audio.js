// All sound is synthesised with WebAudio. Nothing is loaded from disk.
//
// Music: an original, procedurally composed easy-listening loop. It plays common
// diatonic chord progressions (I-V-vi-IV and similar, which are building blocks
// of music, not anyone's song) with a soft pad, a bass line and a gentle
// pentatonic melody chosen at random, so it never repeats exactly.
import { G } from './state.js?v=17';

let ctx = null, master = null, musicBus = null, sfxBus = null, melodyBus = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      // a soft echo on the melody for warmth
      melodyBus = ctx.createGain(); melodyBus.connect(musicBus);
      const delay = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
      delay.delayTime.value = 0.375; fb.gain.value = 0.28; wet.gain.value = 0.25;
      melodyBus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(musicBus);
      setVolumesNow();
      startMusic();
    }
    // iOS can leave the context 'suspended' or 'interrupted' (calls, lock screen); a tap may resume it.
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  } catch (e) { ctx = null; }
}

function setVolumesNow() {
  const s = G.s.settings;
  master.gain.value = s.muted ? 0 : s.master;
  musicBus.gain.value = s.music * 0.5;
  sfxBus.gain.value = s.sfx;
}

export function applyVolumes() {
  if (!ctx) return;
  const s = G.s.settings, t = ctx.currentTime;
  master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.05);
  musicBus.gain.setTargetAtTime(s.music * 0.5, t, 0.05);
  sfxBus.gain.setTargetAtTime(s.sfx, t, 0.05);
}

// Called by the Android app when it goes to the background / comes back.
export function suspendAudio() { if (ctx) ctx.suspend().catch(() => {}); }
export function resumeAudio() { if (ctx && !document.hidden) ctx.resume().catch(() => {}); }

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
});
// Any tap retries a resume, for browsers that refuse to resume without a gesture.
document.addEventListener('pointerdown', () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }, true);

// ---------- sound effects ----------
function beep(f0, f1, dur, type = 'square', vol = 0.05, delay = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus);
  o.onended = () => g.disconnect();
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  dig: () => beep(180 + Math.random() * 60, 90, 0.08, 'triangle', 0.08),
  crit: () => { beep(500, 900, 0.12, 'square', 0.05); beep(900, 1300, 0.12, 'square', 0.04, 0.08); },
  full: () => beep(140, 100, 0.15, 'sawtooth', 0.04),
  deliver: () => { beep(660, 660, 0.08, 'square', 0.05); beep(880, 880, 0.12, 'square', 0.05, 0.08); },
  coin: () => [988, 1319].forEach((f, i) => beep(f, f, i ? 0.3 : 0.08, 'square', 0.05, i * 0.08)),
  buy: () => beep(400, 700, 0.1, 'square', 0.04),
  unlock: () => [392, 523, 659, 784].forEach((f, i) => beep(f, f, 0.2, 'triangle', 0.07, i * 0.12)),
};

// ---------- music ----------
const BPM = 76, BEAT = 60 / BPM, EIGHTH = BEAT / 2;
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const PENTA = [0, 2, 4, 7, 9];
const PROGRESSIONS = [[1, 5, 6, 4], [1, 4, 6, 5], [6, 4, 1, 5], [1, 6, 4, 5], [4, 1, 5, 6], [1, 4, 1, 5]];
const KEYS = [53, 55, 57, 60]; // F, G, A, C (MIDI root of the pad octave)
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let nextTime = 0, step = 0, prog = PROGRESSIONS[0], key = KEYS[0], melIdx = 7, timer = 0;

function chordNotes(degree) {
  const i = degree - 1;
  return [0, 2, 4].map((k) => key + MAJOR[(i + k) % 7] + 12 * Math.floor((i + k) / 7));
}
function voice(type, freq, t, dur, vol, attack, bus) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.onended = () => g.disconnect();
  o.start(t); o.stop(t + dur + 0.05);
  return o;
}
function pad(notes, t, dur) {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(musicBus);
  let last = null;
  for (const n of notes) { voice('triangle', hz(n), t, dur, 0.045, 0.5, lp); last = voice('sine', hz(n + 12), t, dur, 0.015, 0.7, lp); }
  const prev = last.onended;
  last.onended = () => { prev(); lp.disconnect(); };
}
function melodyNote(t, chord) {
  // walk a two-octave pentatonic scale in small steps, landing on chord tones at bar starts
  const scale = [];
  for (let o = 0; o < 3; o++) for (const p of PENTA) scale.push(key + 12 + o * 12 + p);
  const moves = [-2, -1, -1, 0, 1, 1, 2];
  melIdx = Math.max(2, Math.min(scale.length - 3, melIdx + moves[Math.floor(Math.random() * moves.length)]));
  let n = scale[melIdx];
  if (step % 8 === 0) {
    const tones = chord.map((c) => c + 12);
    n = tones.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
  }
  voice('sine', hz(n), t, 0.9, 0.06, 0.01, melodyBus);
  voice('triangle', hz(n), t, 0.35, 0.025, 0.005, melodyBus);
}

function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  const s = G.s.settings;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + 0.4) {
    const bar = Math.floor(step / 8), pos = step % 8;
    if (step % 64 === 0) {
      // every 8 bars, maybe move to a new progression or key
      if (Math.random() < 0.6) prog = PROGRESSIONS[Math.floor(Math.random() * PROGRESSIONS.length)];
      if (Math.random() < 0.25) key = KEYS[Math.floor(Math.random() * KEYS.length)];
    }
    const chord = chordNotes(prog[bar % 4]);
    const audible = !s.muted && s.music > 0;
    if (audible) {
      if (pos === 0) pad(chord, nextTime, BEAT * 4.2);
      if (pos === 0 || pos === 4) voice('sine', hz(chord[0] - 24), nextTime, BEAT * 1.8, 0.11, 0.02, musicBus);
      if (pos === 6 && Math.random() < 0.4) voice('sine', hz(chord[2] - 24), nextTime, BEAT * 0.9, 0.07, 0.02, musicBus);
      // phrases of 4 bars: busier in the 1st and 3rd, sparse in the 2nd and 4th
      const busy = bar % 2 === 0 ? 0.5 : 0.22;
      if (Math.random() < (pos % 2 === 0 ? busy + 0.15 : busy * 0.5)) melodyNote(nextTime, chord);
    }
    nextTime += EIGHTH;
    step++;
  }
}
function startMusic() {
  if (timer) return;
  prog = PROGRESSIONS[Math.floor(Math.random() * PROGRESSIONS.length)];
  key = KEYS[Math.floor(Math.random() * KEYS.length)];
  timer = setInterval(schedule, 100);
}
