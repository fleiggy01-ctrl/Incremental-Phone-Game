// What the Harvest Fair keeps in a save, and how two copies of it are cleaned and merged (no DOM, no game state).
// Shape: { season, points, claimedFree: [tier], claimedPaid: [tier], week, tasks: { id: { t: goal, p: progress, d: paid } },
//          own: [look ids the player earned, for good], day, mins }
// (`day` and `mins`: the local day and the minutes of play that already earned Ribbons that day, for the daily cap.)
import { FAIR, FAIR_LOOKS, FAIR_THEMES } from './data.js?v=89';

const OWN_IDS = new Set(FAIR_LOOKS.map((e) => e.id));
const TASK_IDS = new Set(FAIR_THEMES.flatMap((t) => t.tasks.map((k) => k.id)));
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : d);
const uniq = (a) => [...new Set(a)];

export const newFair = () => ({ season: 0, points: 0, claimedFree: [], claimedPaid: [], week: 0, tasks: {}, own: [], day: '', mins: 0 });

const tiers = (v) => (Array.isArray(v) ? uniq(v.map((x) => Math.floor(num(x))).filter((x) => x >= 1 && x <= FAIR.tiers)).sort((a, b) => a - b) : []);

// Anything odd in a saved Fair is dropped rather than trusted.
export function cleanFair(raw) {
  const f = newFair();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return f;
  f.season = Math.min(9999, Math.max(0, Math.floor(num(raw.season))));
  f.points = Math.min(1e6, Math.max(0, Math.floor(num(raw.points))));
  f.claimedFree = tiers(raw.claimedFree);
  f.claimedPaid = tiers(raw.claimedPaid);
  f.week = Math.min(99999, Math.max(0, Math.floor(num(raw.week))));
  if (raw.tasks && typeof raw.tasks === 'object') {
    for (const [id, k] of Object.entries(raw.tasks)) {
      if (!TASK_IDS.has(id) || !k || typeof k !== 'object') continue;
      const t = num(k.t);
      if (!(t > 0)) continue;
      f.tasks[id] = { t: Math.min(1e300, t), p: Math.min(t, Math.max(0, num(k.p))), d: k.d ? 1 : 0 };
    }
  }
  f.own = Array.isArray(raw.own) ? uniq(raw.own.filter((x) => typeof x === 'string' && OWN_IDS.has(x))) : [];
  f.day = typeof raw.day === 'string' ? raw.day.slice(0, 12) : '';
  f.mins = Math.min(1e4, Math.max(0, num(raw.mins)));
  return f;
}

// Two copies of the same player's Fair (this phone and the cloud): the later season wins; in the same season the
// higher Ribbons, every claim and every earned look from both, and the further along each weekly task.
// Earned looks are always kept from both, whatever the season.
export function mergeFair(a, b) {
  const x = cleanFair(a), y = cleanFair(b);
  const own = uniq([...x.own, ...y.own]);
  if (x.season !== y.season) { const w = x.season > y.season ? x : y; return { ...w, own }; }
  const f = { ...x, own, points: Math.max(x.points, y.points), claimedFree: tiers([...x.claimedFree, ...y.claimedFree]), claimedPaid: tiers([...x.claimedPaid, ...y.claimedPaid]) };
  if (x.week !== y.week) { const w = x.week > y.week ? x : y; f.week = w.week; f.tasks = w.tasks; }
  else {
    f.tasks = {};
    for (const id of new Set([...Object.keys(x.tasks), ...Object.keys(y.tasks)])) {
      const p = x.tasks[id], q = y.tasks[id];
      f.tasks[id] = p && q ? { t: p.t, p: Math.max(p.p, q.p), d: p.d || q.d ? 1 : 0 } : { ...(p || q) };
    }
  }
  if (x.day === y.day) f.mins = Math.max(x.mins, y.mins); else { const w = x.day > y.day ? x : y; f.day = w.day; f.mins = w.mins; }
  return f;
}

// Heirloom Potatoes in a save: { have: { id: count }, today: { day, n } }
export const newHeir = () => ({ have: {}, day: '', today: 0, found: 0 });
export function cleanHeir(raw, ids) {
  const h = newHeir();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return h;
  if (raw.have && typeof raw.have === 'object') for (const id of ids) { const n = Math.floor(num(raw.have[id])); if (n > 0) h.have[id] = Math.min(9999, n); }
  h.day = typeof raw.day === 'string' ? raw.day.slice(0, 12) : '';
  h.today = Math.min(999, Math.max(0, Math.floor(num(raw.today))));
  h.found = Math.min(1e6, Math.max(Object.values(h.have).reduce((s, n) => s + n, 0), Math.floor(num(raw.found))));
  return h;
}
