// Heirloom Potatoes: rare finds while digging. Rules only (the find's sparkle and toast are in main.js).
// Starts at the first Replant or farm 20, whichever comes first (the starter set, 4 of the 24, from farm 8); kept through Replant, cleared by Reset all progress.
import { HEIR, HEIRLOOMS, HEIRLOOM_SETS, HEIR_BY_ID, heirloomsOf } from './data.js?v=89';
import { rng } from './util.js?v=89';
import { G, hooks, today, onCoFarm, mainFarms, emitEvent, recalc } from './state.js?v=89';

export const heirOn = () => !onCoFarm() && ((G.s.replants || 0) >= 1 || mainFarms() + 1 >= HEIR.fromFarm);
export const heirHave = (id) => (G.s.heir.have[id] || 0) > 0;
export const heirCount = () => HEIRLOOMS.filter((h) => heirHave(h.id)).length;
export const heirSetDone = (set) => HEIRLOOMS.every((h) => h.set !== set || heirHave(h.id));
// The starter set is on from farm 8 until all 4 are found; the whole collection takes over at farm 20 or the first Replant.
export const starterOn = () => !onCoFarm() && !heirOn() && mainFarms() + 1 >= HEIR.starterFromFarm && !heirSetDone(HEIR.starterSet);

// Only HEIR.perDay finds a day, so a long session doesn't finish the collection.
export const findChance = (src, amount = 1) => {
  const h = G.s.heir, found = h.day === today() ? h.today : 0;
  if (found >= HEIR.perDay) return 0;
  return (src === 'hand' ? HEIR.hand : HEIR.tool * Math.min(1, amount)) * (heirOn() ? 1 : HEIR.starterRate);
};

// Adds a heirloom (a new one or a duplicate). Returns { id, dupe, seeds, coins }.
export function addHeirloom(id) {
  const s = G.s, h = s.heir, out = { id, dupe: false, seeds: 0, coins: 0 };
  if (h.day !== today()) { h.day = today(); h.today = 0; }
  h.today++; h.found++;
  if (heirHave(id)) {
    out.dupe = true;
    if ((s.replants || 0) >= 1) { out.seeds = Math.max(1, Math.floor((s.seeds || 0) * HEIR.dupeSeeds)); s.seeds += out.seeds; }
    else { out.coins = HEIR.dupeCoins; s.coins += out.coins; }
  }
  h.have[id] = (h.have[id] || 0) + 1;
  recalc();
  return out;
}
// Which one turns up: a new one with chance HEIR.fresh (if any are missing), else any of the 24.
// (drawn from the save's seed and the number of finds so far, not from the random numbers that decided there was a find)
export function pickHeirloom(rand = rng(`${G.s.seed}-heir-${G.s.heir.found}`)) {
  const left = heirloomsOf(HEIR.starterSet).filter((h) => !heirHave(h.id));
  if (!heirOn() && left.length) return left[Math.floor(rand() * left.length)].id;   // the starter set: always a new one
  const missing = HEIRLOOMS.filter((h) => !heirHave(h.id));
  const from = missing.length && rand() < HEIR.fresh ? missing : HEIRLOOMS;
  return from[Math.floor(rand() * from.length)].id;
}
// The dice for finds come from their own stream (seeded from the save and the time the game started), not Math.random:
// a find is a very small chance, and this keeps it independent of everything else that rolls.
let dice = null;
// (a test can put its own dice in globalThis.__SPUD_DICE)
const roll01 = () => (globalThis.__SPUD_DICE || dice || (dice = rng(`${G.s.seed}-heirdice-${Date.now()}`)))();
function roll(src, amount) {
  if (!heirOn() && !starterOn()) return;
  const p = findChance(src, amount);
  if (!(p > 0) || !(roll01() < p)) return;
  const id = pickHeirloom(), r = addHeirloom(id);
  emitEvent('heirloom', { ...r, heirloom: HEIR_BY_ID.get(id), completed: !r.dupe && heirSetDone(HEIR_BY_ID.get(id).set) ? HEIRLOOM_SETS[HEIR_BY_ID.get(id).set] : null });
}
hooks.heir = roll;
