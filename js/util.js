// Small shared helpers: seeded RNG, number formatting, colour helpers.

export function hashStr(s) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function rng(seed) {
  let a = typeof seed === 'string' ? hashStr(seed) : seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
// What each short number ending means (short scale); shown in Settings > Number guide
export const NUMBER_NAMES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
export const NUMBER_SUFFIXES = SUF;
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const tenTo = (e) => `10${String(e).split('').map((d) => SUP[d]).join('')}`;
// "3.20Qa" -> "3.20Qa = 3.20 quadrillion"; small numbers -> null
export function numberInWords(n) {
  if (!(n >= 1000) || !isFinite(n)) return null;
  const e = Math.floor(Math.log10(n) / 3);
  if (e >= SUF.length) return `${fmt(n)} = ${(n / Math.pow(10, Math.floor(Math.log10(n)))).toFixed(2)} × ${tenTo(Math.floor(Math.log10(n)))}`;
  const short = fmt(n);
  return `${short} = ${short.slice(0, -SUF[e].length)} ${NUMBER_NAMES[e]}`;
}

// Number style (Settings): 'letters' (3.20Qa) or 'sci' (scientific, 3.20e15, from a million up).
let sci = false;
export function setNumberStyle(style) { sci = style === 'sci'; }
export const numberStyle = () => (sci ? 'sci' : 'letters');
export function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 ? (Math.floor(n * 10) / 10).toString() : Math.floor(n).toString();
  if (sci && n >= 1e6) return n.toExponential(2).replace('+', '');
  let e = Math.floor(Math.log10(n) / 3);
  if (e >= SUF.length) return n.toExponential(2).replace('+', '');
  let v = n / Math.pow(10, e * 3);
  let s = v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0);
  if (parseFloat(s) >= 1000 && e + 1 < SUF.length) { e++; s = (v / 1000).toFixed(2); }
  return s + SUF[e];
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${s}s` : `${s}s`;
}

export const hsl = (h, s, l) => `hsl(${Math.round(h) % 360},${Math.round(s)}%,${Math.round(l)}%)`;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// ---------- Australian time (AEST, UTC+10 all year, no daylight saving) ----------
// The shop's daily and seasonal timers all run on this clock so every player sees the same day.
export const AEST_OFFSET = 10 * 3600e3;
// Calendar parts of an instant as seen in AEST.
export function aest(ms = Date.now()) {
  const d = new Date(ms + AEST_OFFSET);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}
// The instant of 00:00 AEST on a calendar date (month 1-12; days past the month's end roll over).
export const aestMidnight = (y, m, d) => Date.UTC(y, m - 1, d) - AEST_OFFSET;
// Whole days since 1 Jan 2026 in AEST: the shop's day number.
export const aestDay = (ms = Date.now()) => Math.floor((ms + AEST_OFFSET - Date.UTC(2026, 0, 1)) / 86400e3);
// Short countdown: "3d 4h", "5h 12m", "12m 30s".
export function fmtCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(s % 60).padStart(2, '0')}s`;
}
// Easter Sunday (Gregorian), as [month, day].
export function easterDate(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
}

