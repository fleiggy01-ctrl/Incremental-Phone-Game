// What Mysterious Pet Treats keep in a save, and how two copies of it are cleaned and merged (no DOM, no game state).
// Shape: { got, used, by: { season: n } }
//   got  - Treats earned so far (always the sum of `by`: the Treats claimed from paid Fair Pass tiers in each season)
//   used - Treats spent (always worked out from the pets by state.js: rarity upgrades and skill levels past the usual cap)
// Available = got - used. A Treat can't be traded, and comes only from the paid row of the Fair Pass.
// Pet upgrades live on the pets: pets[id].rarity, and skill levels in pets[id].sk.
import { RARITY_ORDER, TREAT, FAIR } from './data.js?v=83';

const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : d);

export const newTreats = () => ({ got: 0, used: 0, by: {} });
// Treats a season's claimed paid tiers hold
export const treatsInTiers = (claimedPaid) => (claimedPaid || []).filter((t) => t % TREAT.every === 0).length * TREAT.per;
export const treatsTotal = (by) => Object.values(by).reduce((a, b) => a + b, 0);

export function cleanTreats(raw) {
  const t = newTreats();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return t;
  const most = Math.floor(FAIR.tiers / TREAT.every) * TREAT.per;   // no season holds more than this
  if (raw.by && typeof raw.by === 'object') {
    for (const [k, v] of Object.entries(raw.by)) {
      const season = Math.floor(num(k, -1));
      if (season >= 1 && season <= 9999) t.by[season] = Math.min(most, Math.max(0, Math.floor(num(v))));
    }
  }
  t.got = treatsTotal(t.by);
  t.used = Math.max(0, Math.floor(num(raw.used)));
  return t;
}
// this phone and the cloud: the most of each
export function mergeTreats(a, b) {
  const x = cleanTreats(a), y = cleanTreats(b), t = newTreats();
  for (const k of new Set([...Object.keys(x.by), ...Object.keys(y.by)])) t.by[k] = Math.max(x.by[k] || 0, y.by[k] || 0);
  t.got = treatsTotal(t.by);
  t.used = Math.max(x.used, y.used);
  return t;
}
// Pets from two copies of a save: `base` is the one whose pets are used, and every rarity upgrade and skill level past the
// usual cap (the parts Treats paid for) that `other` has is added, so an upgrade is never lost.
export function mergePets(base, other, cap) {
  const out = {};
  const B = base && typeof base === 'object' ? base : {}, O = other && typeof other === 'object' ? other : {};
  const rank = (x) => RARITY_ORDER.indexOf(x.rarity);
  for (const val of new Set([...Object.keys(B), ...Object.keys(O)])) {
    const b = B[val], o = O[val];
    if (!b || typeof b !== 'object') { out[val] = o; continue; }
    if (!o || typeof o !== 'object') { out[val] = b; continue; }
    const r = { ...b };
    if (rank(o) > rank(b)) r.rarity = o.rarity;
    const sk = { ...(b.sk || {}) };
    for (const [id, lv] of Object.entries(o.sk || {})) if (num(lv) > cap && num(lv) > num(sk[id])) sk[id] = lv;
    r.sk = sk;
    out[val] = r;
  }
  return out;
}
