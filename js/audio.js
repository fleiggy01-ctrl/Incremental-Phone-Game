// All sound is synthesised with WebAudio. Nothing is loaded from disk.
//
// Music: an original, procedurally composed easy-listening loop. It plays common
// diatonic chord progressions (I-V-vi-IV and similar, which are building blocks
// of music, not anyone's song) with a soft pad, a bass line and a gentle
// pentatonic melody chosen at random, so it never repeats exactly.
import { G } from './state.js?v=83';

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
    if (ctx.state !== 'running' && !document.hidden) resumeAudio();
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

// Going to the background / coming back (Android app and browser tabs): the sound fades out
// over a quarter of a second, then stops; coming back it fades in over most of a second.
let fadeTimer = 0, faded = false;
export function suspendAudio() {
  if (!ctx || faded) return;
  faded = true;
  clearTimeout(fadeTimer);
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(0, t + 0.25);
  fadeTimer = setTimeout(() => { if (faded) ctx.suspend().catch(() => {}); }, 300);
}
export function resumeAudio() {
  if (!ctx || document.hidden) return;
  clearTimeout(fadeTimer);
  const wasFaded = faded;
  faded = false;
  ctx.resume().then(() => {
    if (!wasFaded) return;
    const t = ctx.currentTime, st = G.s.settings;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(0, t);
    master.gain.linearRampToValueAtTime(st.muted ? 0 : st.master, t + 0.8);
  }).catch(() => { faded = wasFaded; });
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) suspendAudio(); else resumeAudio();
});
// Any tap retries a resume, for browsers that refuse to resume without a gesture.
document.addEventListener('pointerdown', () => { if (ctx && (ctx.state !== 'running' || faded)) resumeAudio(); }, true);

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
  // interface: soft, short and quieter than the game sounds
  open: () => beep(520, 640, 0.06, 'triangle', 0.035),
  close: () => beep(640, 480, 0.06, 'triangle', 0.03),
  tab: () => beep(740, 740, 0.035, 'triangle', 0.03),
  denied: () => { beep(220, 200, 0.07, 'square', 0.035); beep(196, 180, 0.09, 'square', 0.03, 0.08); },
  land: () => beep(1568, 1568, 0.05, 'triangle', 0.025),
  sparkle: () => [1047, 1319, 1568, 2093].forEach((f, i) => beep(f, f, 0.12, 'triangle', 0.03, 0.05 + i * 0.06)),
  // Replant: a slow rising arpeggio, like something growing
  replant: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => beep(f, f, 0.28, 'triangle', 0.06, i * 0.1)),
};

// Each farm look has its own musical mood: a home key, a tempo and a melody scale, so a lavender
// field sounds a little different from a sandy one. Called when the farm changes.
const MOODS = [
  { key: 55, bpm: 76, penta: [0, 2, 4, 7, 9] },  // Mossy
  { key: 53, bpm: 70, penta: [0, 2, 4, 7, 9] },  // Whispering
  { key: 57, bpm: 80, penta: [0, 2, 4, 7, 9] },  // Crimson
  { key: 60, bpm: 82, penta: [0, 2, 4, 7, 9] },  // Golden
  { key: 57, bpm: 68, penta: [0, 3, 5, 7, 10] }, // Misty: minor pentatonic, slower
  { key: 53, bpm: 64, penta: [0, 2, 4, 7, 9] },  // Sleepy: slowest
  { key: 55, bpm: 74, penta: [0, 3, 5, 7, 10] }, // Thunder
  { key: 60, bpm: 78, penta: [0, 2, 4, 7, 9] },  // Emerald
  { key: 57, bpm: 72, penta: [0, 2, 5, 7, 9] },  // Dusty
  { key: 53, bpm: 66, penta: [0, 3, 5, 7, 10] }, // Lonely
  { key: 55, bpm: 68, penta: [0, 2, 4, 7, 11] }, // Starlit
  { key: 60, bpm: 76, penta: [0, 2, 4, 7, 9] },  // Crooked
];
let mood = MOODS[0];
export function setMusicMood(i) { mood = MOODS[((i % 12) + 12) % 12]; key = mood.key; }

// ---------- music ----------
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const beatLen = () => 60 / mood.bpm;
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
  for (let o = 0; o < 3; o++) for (const p of mood.penta) scale.push(key + 12 + o * 12 + p);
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
      // now and then wander to a neighbouring key, always coming home to the farm's own key
      key = Math.random() < 0.2 ? mood.key + (Math.random() < 0.5 ? 5 : -5) : mood.key;
    }
    const chord = chordNotes(prog[bar % 4]);
    const BEAT = beatLen(), EIGHTH = BEAT / 2;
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
  key = mood.key;
  timer = setInterval(schedule, 100);
}

// ---------- ambient sounds ----------
// Very quiet background life: birds by day, crickets at night, and rain while it rains.
// They play on the effects volume (Settings > Effects).
export const ambient = {
  bird: () => {
    const f = 2200 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) beep(f, f * (1.15 + Math.random() * 0.2), 0.07, 'sine', 0.012, i * (0.09 + Math.random() * 0.04));
  },
  cricket: () => {
    const f = 4200 + Math.random() * 500;
    for (let i = 0; i < 3; i++) beep(f, f, 0.025, 'sine', 0.006, i * 0.06);
  },
};
let rainSrc = null, rainGain = null;
export function setRain(on) {
  if (!ctx || ctx.state !== 'running') { if (!on) rainSrc = null; return; }
  const t = ctx.currentTime;
  if (on && !rainSrc) {
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    rainSrc = ctx.createBufferSource(); rainSrc.buffer = buf; rainSrc.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300;
    rainGain = ctx.createGain(); rainGain.gain.setValueAtTime(0, t); rainGain.gain.linearRampToValueAtTime(0.035, t + 2);
    rainSrc.connect(lp).connect(hp).connect(rainGain).connect(sfxBus);
    rainSrc.start();
  } else if (!on && rainSrc) {
    const src = rainSrc, g = rainGain;
    rainSrc = null; rainGain = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 2);
    setTimeout(() => { try { src.stop(); } catch (e) { /* already stopped */ } g.disconnect(); }, 2200);
  }
}
