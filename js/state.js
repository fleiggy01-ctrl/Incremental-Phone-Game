// Game state and all rules. No DOM access here so it can be tested in Node.
import {
  TOOLS, UPGRADES, SKILLS, MILESTONES, TUNE_MAX, DEFAULT_LOOK, DAILY_TEMPLATES, COIN_CHANCE, LOOK_OPTS, BODY_DEFAULTS, UNLOCKS,
  mapDef, coinValue, upgCost, toolCost, tuneCost, skillCost, unlockAt,
} from './data.js';
import { rng, dayKey } from './util.js';

export const SAVE_KEY = 'spudillion_save_v1';
export const OFFLINE_CAP_SEC = 8 * 3600;

export function newState() {
  return {
    v: 1,
    seed: Math.floor(Math.random() * 1e9),
    name: 'Farmer',
    created: Date.now(),
    lastSeen: Date.now(),
    cash: 0, coins: 0,
    total: 0,            // lifetime potatoes picked (leaderboard score)
    delivered: 0, trips: 0, taps: 0, crits: 0, coinsFound: 0, lookUnlocks: 0,
    carried: 0, carriedCash: 0,
    map: 0, unlockedMax: 0,
    maps: {},
    upg: {}, tools: {}, tune: {}, skills: {},
    look: { ...DEFAULT_LOOK },
    daily: { day: '', tasks: [], streak: 0, streakCounted: false },
    settings: { muted: false, master: 0.8, music: 0.5, sfx: 0.8 },
    seenIntro: false,
  };
}

export const G = {
  s: newState(),
  st: {},          // derived stats
  haul: null,      // { t, dur, delivered }
  listeners: [],
};
export const on = (fn) => G.listeners.push(fn);
const emit = (type, data = {}) => { for (const fn of G.listeners) fn(type, data); };

// ---------- derived stats ----------
const lvl = (o, id) => o[id] || 0;
export function toolMilestoneMult(n) { let m = 1; for (const t of MILESTONES) if (n >= t) m *= 2; return m; }

export function recalc() {
  const s = G.s, st = G.st;
  const sk = (id) => lvl(s.skills, id), up = (id) => lvl(s.upg, id);
  st.handPower = (1 + up('grip')) * (1 + 0.25 * sk('h1'));
  st.critChance = Math.min(0.75, 0.03 + 0.02 * up('lucky') + 0.03 * sk('h2'));
  st.critMult = 5 + sk('h3');
  st.capacity = Math.floor(20 * Math.pow(1.3, up('basket')) * (1 + 0.2 * sk('c1')));
  st.trip = Math.max(0.35, 5 * Math.pow(0.9, up('boots')) * Math.pow(0.85, up('conveyor')) * Math.pow(0.94, sk('c2')));
  st.dual = sk('c3') > 0;
  st.hauler = up('hauler') > 0;
  st.valueMult = (1 + 0.25 * up('value')) * (1 + 0.15 * sk('f1')) * (1 + 0.1 * sk('f2'));
  const common = (1 + 0.2 * sk('t1')) * Math.pow(1.1, sk('t2'));
  st.toolRates = {};
  st.toolRate = 0;
  TOOLS.forEach((t, idx) => {
    const n = lvl(s.tools, t.id);
    let spec = 1;
    if (t.id === 'pitchfork') spec = 1 + 0.5 * sk('t3');
    else if (t.id === 'vacuum') spec = 1 + 0.5 * sk('t4');
    else if (idx >= 2) spec = 1 + 0.25 * sk('t5');
    const r = n * t.rate * toolMilestoneMult(n) * Math.pow(2, lvl(s.tune, t.id)) * common * spec;
    st.toolRates[t.id] = r;
    st.toolRate += r;
  });
}

export function mapState(i) {
  const s = G.s;
  if (!s.maps[i]) s.maps[i] = { picked: 0, clears: 0 };
  return s.maps[i];
}
export const mapProgress = (i) => mapState(i).picked / mapDef(i).target;

export function valuePerPotato(i = G.s.map) {
  return mapDef(i).value * G.st.valueMult * (1 + 0.1 * mapState(i).clears);
}

// ---------- picking ----------
export function pick(n) {
  const s = G.s, def = mapDef(s.map), m = mapState(s.map);
  const amt = Math.min(n, G.st.capacity - s.carried, def.target - m.picked);
  if (!(amt > 0)) return 0;
  s.carried += amt;
  s.carriedCash += amt * valuePerPotato();
  s.total += amt;
  m.picked += amt;
  dailyAdd('pick', amt);
  checkMap();
  return amt;
}

function checkMap() {
  const s = G.s, def = mapDef(s.map), m = mapState(s.map);
  if (m.picked >= def.target - 1e-9) {
    m.clears++;
    m.picked = 0;
    emit('mapclear', { map: s.map, clears: m.clears });
  }
  const done = m.clears > 0 || m.picked / def.target >= 0.98;
  if (done && s.unlockedMax === s.map) {
    s.unlockedMax = s.map + 1;
    emit('mapunlock', { map: s.map + 1 });
  }
}

export const isFull = () => G.s.carried >= G.st.capacity - 1e-6;

export function tap() {
  if (G.haul) return { r: 'hauling' };
  if (isFull()) return { r: 'full' };
  const s = G.s;
  const crit = Math.random() < G.st.critChance;
  const got = pick(G.st.handPower * (crit ? G.st.critMult : 1));
  s.taps++;
  dailyAdd('taps', 1);
  if (crit) { s.crits++; dailyAdd('crit', 1); }
  // Hidden coin: one roll per dig, regardless of how many potatoes it turned up.
  let coin = 0;
  if (got > 0 && Math.random() < COIN_CHANCE) {
    coin = coinValue(s.map);
    s.coins += coin;
    s.coinsFound++;
    dailyAdd('coin', 1);
  }
  return { r: 'ok', got, crit, coin };
}

export function startHaul() {
  if (G.haul || G.s.carried <= 0) return false;
  G.haul = { t: 0, dur: G.st.trip, delivered: false };
  emit('haulstart');
  return true;
}

function deliver() {
  const s = G.s;
  const n = s.carried, cash = s.carriedCash;
  s.cash += cash;
  s.delivered += n;
  s.trips++;
  s.carried = 0;
  s.carriedCash = 0;
  dailyAdd('trips', 1);
  emit('deliver', { n, cash });
}

export function tick(dt) {
  const s = G.s;
  if (G.haul) {
    G.haul.t += dt;
    if (!G.haul.delivered && G.haul.t >= G.haul.dur / 2) { G.haul.delivered = true; deliver(); }
    if (G.haul.t >= G.haul.dur) G.haul = null;
  }
  if (G.st.toolRate > 0 && (!G.haul || G.st.dual)) pick(G.st.toolRate * dt);
  if (G.st.hauler && !G.haul && isFull()) startHaul();
  s.lastSeen = Date.now();
}

// ---------- look unlocks ----------
export const isUnlocked = (slot, val) => G.s.total >= unlockAt(slot, val);
export const unlockedCount = () => UNLOCKS.filter((u) => G.s.total >= u.at).length;
export const nextUnlock = () => UNLOCKS.find((u) => G.s.total < u.at) || null;

// Pick a body. Swaps hair to that body's default only if the current hair is a default one.
export function setBody(body) {
  const look = G.s.look;
  if (look.hair === BODY_DEFAULTS[look.body].hair) look.hair = BODY_DEFAULTS[body].hair;
  look.body = body;
}
// Puts anything the player has not unlocked (or that no longer exists) back to the default.
function sanitizeLook() {
  const look = G.s.look, def = BODY_DEFAULTS[look.body] ? look.body : 'male';
  look.body = def;
  if (!(look.skin >= 0 && look.skin < LOOK_OPTS.skin.length)) look.skin = DEFAULT_LOOK.skin;
  for (const slot of Object.keys(BODY_DEFAULTS.male)) {
    const opts = LOOK_OPTS[slot];
    const v = look[slot];
    const valid = typeof v === 'number' ? v >= 0 && v < opts.length : opts.includes(v);
    if (!valid || !isUnlocked(slot, v)) look[slot] = BODY_DEFAULTS[def][slot];
  }
}

// ---------- purchases ----------
export const BUY_MODES = [1, 10, 'max'];

// Total cost and count for buying up to `qty` (or max) of something with an indexed cost function.
export function bulkCost(costAt, owned, max, budget, qty) {
  let total = 0, n = 0;
  const limit = qty === 'max' ? 1000 : qty;
  while (n < limit && owned + n < max) {
    const c = costAt(owned + n);
    if (qty === 'max' ? total + c > budget : false) break;
    total += c; n++;
  }
  if (qty === 'max' && n === 0 && owned < max) return { n: 1, total: costAt(owned) };
  return { n, total };
}

function spend(cash) { G.s.cash -= cash; }

export function buyUpgrade(id, qty = 1) {
  const u = UPGRADES.find((x) => x.id === id), s = G.s;
  const owned = lvl(s.upg, id);
  const b = bulkCost((l) => upgCost(u, l), owned, u.max, s.cash, qty);
  if (b.n < 1 || b.total > s.cash) return false;
  spend(b.total);
  s.upg[id] = owned + b.n;
  dailyAdd('buy', b.n);
  recalc();
  return true;
}
export function buyTool(id, qty = 1) {
  const t = TOOLS.find((x) => x.id === id), s = G.s;
  const owned = lvl(s.tools, id);
  const b = bulkCost((l) => toolCost(t, l), owned, Infinity, s.cash, qty);
  if (b.n < 1 || b.total > s.cash) return false;
  spend(b.total);
  s.tools[id] = owned + b.n;
  dailyAdd('buy', b.n);
  recalc();
  return true;
}
export function tuneTool(id) {
  const t = TOOLS.find((x) => x.id === id), s = G.s;
  const l = lvl(s.tune, id);
  if (l >= TUNE_MAX || !lvl(s.tools, id) || s.cash < tuneCost(t, l)) return false;
  spend(tuneCost(t, l));
  s.tune[id] = l + 1;
  dailyAdd('buy', 1);
  recalc();
  return true;
}
export function skillState(id) {
  const sk = SKILLS.find((x) => x.id === id);
  const l = lvl(G.s.skills, id);
  const unlocked = !sk.req || lvl(G.s.skills, sk.req) > 0;
  return { sk, l, unlocked, maxed: l >= sk.max, cost: skillCost(sk, l) };
}
export function buySkill(id) {
  const { l, unlocked, maxed, cost } = skillState(id);
  if (!unlocked || maxed || G.s.coins < cost) return false;
  G.s.coins -= cost;
  G.s.skills[id] = l + 1;
  recalc();
  return true;
}

export function setMap(i) {
  if (i > G.s.unlockedMax || i < 0 || G.haul) return false;
  G.s.map = i;
  mapState(i);
  emit('mapchange', { map: i });
  return true;
}

// ---------- daily challenges ----------
function prevDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}
export function ensureDaily() {
  const s = G.s, key = dayKey();
  if (s.daily.day === key) return false;
  const old = s.daily;
  const streak = old.day === prevDay(key) && old.tasks.some((t) => t.claimed) ? old.streak : 0;
  const r = rng(`daily-${key}-${s.seed}`);
  const pool = DAILY_TEMPLATES.slice();
  const tasks = [];
  while (tasks.length < 3 && pool.length) {
    const t = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const target = t.target(s.unlockedMax);
    tasks.push({ id: t.id, text: t.text(target), target, prog: 0, claimed: false, base: 3 + Math.floor(s.unlockedMax * 0.6) });
  }
  s.daily = { day: key, tasks, streak, streakCounted: false };
  emit('daily');
  return true;
}
export function dailyAdd(id, n) {
  for (const t of G.s.daily.tasks) if (t.id === id && t.prog < t.target) t.prog = Math.min(t.target, t.prog + n);
}
export const dailyReward = (t) =>
  Math.ceil(t.base * (1 + 0.2 * lvl(G.s.skills, 'f4'))) + Math.min(G.s.daily.streak, 7);
export function claimDaily(i) {
  const t = G.s.daily.tasks[i];
  if (!t || t.claimed || t.prog < t.target) return 0;
  if (!G.s.daily.streakCounted) { G.s.daily.streak++; G.s.daily.streakCounted = true; }
  t.claimed = true;
  const r = dailyReward(t);
  G.s.coins += r;
  return r;
}

// ---------- offline progress ----------
export function applyOffline(now = Date.now()) {
  const s = G.s;
  const elapsed = Math.min((now - s.lastSeen) / 1000, OFFLINE_CAP_SEC);
  const rate = G.st.toolRate;
  if (elapsed < 60 || rate <= 0) return null;
  const eff = 0.5 + 0.15 * lvl(s.skills, 'f3');
  const def = mapDef(s.map), m = mapState(s.map);
  let perSec = rate;
  if (G.st.hauler && !G.st.dual) {
    const fill = G.st.capacity / rate;
    perSec = G.st.capacity / (fill + G.st.trip);
  } else if (!G.st.hauler) perSec = 0;
  let amt;
  if (G.st.hauler) {
    amt = Math.min(perSec * elapsed * eff, def.target - m.picked - 1e-6);
    if (amt <= 0) return null;
    const cash = amt * valuePerPotato();
    s.cash += cash; s.total += amt; s.delivered += amt; m.picked += amt;
    checkMap();
    return { elapsed, amt, cash, hauled: true };
  }
  amt = Math.min(rate * elapsed * eff, G.st.capacity - s.carried, def.target - m.picked - 1e-6);
  if (amt <= 0) return null;
  const got = pick(amt);
  return { elapsed, amt: got, cash: 0, hauled: false };
}

// ---------- save / load ----------
export function save() {
  try { G.s.lastSeen = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(G.s)); } catch (e) { /* storage full or blocked */ }
}
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { /* ignore */ }
  const base = newState();
  if (raw) {
    try {
      const p = JSON.parse(raw);
      G.s = { ...base, ...p, look: { ...base.look, ...p.look }, settings: { ...base.settings, ...p.settings }, daily: { ...base.daily, ...p.daily } };
      migrate(p);
    } catch (e) { G.s = base; }
  } else G.s = base;
  sanitizeLook();
  recalc();
  mapState(G.s.map);
  return !!raw;
}
// Older saves: secret locations were replaced by hidden coins, and sound on/off by volume settings.
function migrate(p) {
  const s = G.s;
  if (p.settings && p.settings.sound === false && p.settings.muted === undefined) s.settings.muted = true;
  delete s.settings.sound;
  for (const k of Object.keys(s.maps)) delete s.maps[k].secrets;
  for (const t of s.daily.tasks) if (t.id === 'secret') { t.id = 'coin'; t.text = 'Find 1 hidden coin while digging'; }
  if (p.lookUnlocks === undefined) s.lookUnlocks = unlockedCount();
}
export function resetSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  G.s = newState(); G.haul = null; recalc(); mapState(0);
}
