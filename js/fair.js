// The Harvest Fair: a weekly theme with 3 tasks, Ribbons from normal play, and a 30-tier track for each 4-week season
// (a free row, and a second row for the Fair Pass). Rules only, no DOM, so it can be tested in Node.
// Things that earn Ribbons reach this file through hooks.fair(id, n), called from state.js where the game counts them.
import {
  FAIR, FAIR_TEXT, fairOpen, fairSeason, fairSeasonStart, fairSeasonEnd, fairTheme, fairTier, fairSet, fairFreeReward, fairPaidReward, fairLookFor,
  FAIR_LOOKS, PET_VALS, TREAT, weekOf, weekStart, unlockName,
} from './data.js?v=90';
import {
  G, hooks, save, today, addBoost, incomePerSec, fillJar, startRush, wornPet, addPetXp, petLevel, isUnlocked, homeUnlocked, passOwned, emitEvent, recalc, addTreats,
} from './state.js?v=90';
import { newFair } from './fairsave.js?v=90';

const COUNTERS = new Set(['taps', 'crit', 'coin', 'pick', 'buy', 'tool', 'golden', 'mini', 'daily']);
const LOOK_BY_ID = new Map(FAIR_LOOKS.map((e) => [e.id, e]));
export const fairLook = (id) => LOOK_BY_ID.get(id);

// The latest time this save has seen (a phone clock set back does not move the Fair back). Reads only: seenNow() also moves it forward.
export const fairNow = () => { const m = G.s.maxNow || 0, n = Date.now(); return m > n && m - n <= 30 * 86400e3 ? m : n; };

// ---------- season and week ----------
// Sets up this season and week (new season: unclaimed rewards are given first; new week: new tasks). True if anything changed.
export function ensureFair(now = fairNow()) {
  const f = G.s.fair;
  if (!fairOpen(now)) return false;
  const season = fairSeason(now), week = weekOf(now);
  let changed = false;
  if (f.season !== season) {
    if (f.season >= 1 && f.season < season) endSeason(f.season);
    const own = f.own;
    Object.assign(f, newFair(), { own, season, week: 0 });
    changed = true;
  }
  if (f.week !== week) {
    f.week = week;
    f.tasks = {};
    for (const t of fairTheme(week).tasks) {
      const n = typeof t.n === 'function' ? t.n(homeUnlocked()) : t.n;
      f.tasks[t.id] = { t: n, p: 0, d: 0 };
    }
    changed = true;
  }
  return changed;
}

// Everything reached and not yet claimed is given when a season ends (free, and the pass row if the pass was bought).
// The popup that says so is shown once: the summary waits in the save until the game shows it.
function endSeason(season) {
  const f = G.s.fair, reached = fairTier(f.points), pass = passOwned(season);
  const sum = { season, free: 0, paid: 0, coins: 0, treats: 0, looks: [] };
  for (let t = 1; t <= reached; t++) {
    if (!f.claimedFree.includes(t)) { f.claimedFree.push(t); sum.free++; absorb(sum, giveAll(fairFreeReward(t), season, true)); }
    if (pass && !f.claimedPaid.includes(t)) { f.claimedPaid.push(t); sum.paid++; absorb(sum, giveAll(fairPaidReward(t), season, true)); }
  }
  if (sum.free || sum.paid) {
    const old = G.s.fairSummary;
    G.s.fairSummary = old ? { season, free: old.free + sum.free, paid: old.paid + sum.paid, coins: old.coins + sum.coins, treats: (old.treats || 0) + sum.treats, looks: [...old.looks, ...sum.looks] } : sum;
    save();
  }
}
const absorb = (sum, r) => { sum.coins += r.coins; sum.treats += r.treats; sum.looks.push(...r.looks); };

// ---------- Ribbons ----------
// where this session's Ribbons came from (for the playtests)
export const fairStats = {};
function addPoints(n, src = '') {
  fairStats[src] = (fairStats[src] || 0) + n;
  const f = G.s.fair;
  const before = fairTier(f.points);
  f.points += n;
  if (fairTier(f.points) > before) emitEvent('fairtier', { tier: fairTier(f.points) });
}
// One thing happened in play: `id` is what the game counts (state.js dailyAdd and friends), n how much.
export function fairEvent(id, n = 1) {
  const now = fairNow();
  if (!fairOpen(now)) return;
  const f = G.s.fair;
  if (f.season !== fairSeason(now) || f.week !== weekOf(now)) ensureFair(now);
  if (COUNTERS.has(id)) {
    fairStats[`n:${id}`] = (fairStats[`n:${id}`] || 0) + n;
    const k = f.tasks[id], spec = fairTheme(f.week).tasks.find((t) => t.id === id);
    if (k && spec && !k.d) {
      k.p = Math.min(k.t, k.p + n);
      if (k.p >= k.t) { k.d = 1; addPoints(spec.pts, 'tasks'); emitEvent('fairtask', { id, pts: spec.pts }); }
    }
  }
  if (id === 'daily') addPoints(FAIR.pts.daily, 'dailies');
  else if (id === 'gift') addPoints(FAIR.pts.gift, 'gift');
  else if (id === 'order') addPoints(FAIR.pts.order, 'orders');   // a Greengrocer's order claimed (orders.js allows 3 a day)
  else if (id === 'minipts') addPoints(FAIR.pts.mini, 'minis');
  else if (id === 'play') {
    const day = today();
    if (f.day !== day) { f.day = day; f.mins = 0; }
    const cap = FAIR.pts.minuteCap / FAIR.pts.minute;   // minutes of play that earn Ribbons each day
    const add = Math.min(n / 60, Math.max(0, cap - f.mins));
    if (add > 0) { f.mins += add; f.points += add * FAIR.pts.minute; fairStats.play = (fairStats.play || 0) + add * FAIR.pts.minute; }
  }
}
hooks.fair = fairEvent;

// ---------- what the player sees ----------
export const passBought = () => passOwned(G.s.fair.season);
export function fairInfo(now = fairNow()) {
  const f = G.s.fair, season = f.season || fairSeason(now), tier = fairTier(f.points);
  const theme = fairTheme(f.week || weekOf(now));
  const claimable = { free: [], paid: [] };
  for (let t = 1; t <= tier; t++) {
    if (!f.claimedFree.includes(t)) claimable.free.push(t);
    if (passOwned(season) && !f.claimedPaid.includes(t)) claimable.paid.push(t);
  }
  const into = f.points - tier * FAIR.tierPts;
  return {
    open: fairOpen(now), season, set: fairSet(season), tier, points: Math.floor(f.points), into: Math.floor(into), pass: passOwned(season), claimable,
    week: f.week, theme, weekLeft: (weekEnd(now) - now) / 1000, seasonLeft: (fairSeasonEnd(season) - now) / 1000, opensIn: (fairSeasonStart(1) - now) / 1000,
    tasks: theme.tasks.map((t) => { const k = f.tasks[t.id] || { t: 0, p: 0, d: 0 }; return { id: t.id, text: FAIR_TEXT[t.id](k.t), goal: k.t, prog: k.p, done: !!k.d, pts: t.pts }; }),
  };
}
const weekEnd = (now) => weekStart(weekOf(now) + 1);
export const fairClaimable = () => { const c = fairInfo().claimable; return c.free.length + c.paid.length; };
// a fingerprint of what can be claimed, for the alert dot
export const fairSig = () => { const i = fairInfo(); return i.open ? `${i.season}|${i.claimable.free.join(',')}|${i.claimable.paid.join(',')}` : 'closed'; };

// ---------- rewards ----------
export function rewardText(r, season = G.s.fair.season) {
  switch (r.k) {
    case 'coins': return `${r.n} Skill Coins`;
    case 'cash': return `${r.n} minutes of earnings`;
    case 'boost': return `cash x2 for ${r.n} hours`;
    case 'rush': return 'Golden Rush';
    case 'market': return 'Market Rush';
    case 'warp': return 'Time Warp';
    case 'petxp': return `${r.n} pet XP`;
    case 'treat': return r.n === 1 ? `${r.n} ${TREAT.name}` : `${r.n} ${TREAT.name}s`;
    case 'look': { const e = fairLookFor(season, r.kind); return e ? unlockName(e.key) : ''; }
    default: return '';
  }
}
// The pet that gets Fair XP: the worn one, else the highest-level pet the player has.
function xpPet() {
  const w = wornPet();
  if (w) return w;
  return PET_VALS.filter((v) => isUnlocked('pet', v)).sort((a, b) => petLevel(b) - petLevel(a))[0] || null;
}
// Gives one reward. auto: given at the end of a season without the player there (a Golden Rush would be wasted, so it is cash).
function give(r, season, auto = false) {
  const s = G.s, out = { coins: 0, treats: 0, looks: [], text: rewardText(r, season), icon: r.k === 'treat' ? 'treat' : 'ribbon' };
  const coins = (n) => { s.coins += n; fillJar(n); out.coins += n; };
  switch (r.k) {
    case 'coins': coins(r.n); break;
    case 'cash': s.cash += incomePerSec() * 60 * r.n; break;
    case 'boost': addBoost(Date.now(), r.n); break;
    case 'rush': if (auto) s.cash += incomePerSec() * 60 * 5; else startRush(Date.now(), true); break;
    case 'market': s.boostInv.market = (s.boostInv.market || 0) + 1; break;
    case 'warp': s.boostInv.warp = (s.boostInv.warp || 0) + 1; break;
    case 'treat': addTreats(r.n, season); out.treats += r.n; break;
    case 'petxp': { const v = xpPet(); if (v) addPetXp(v, r.n); else coins(3); break; }
    case 'look': {
      const e = fairLookFor(season, r.kind);
      if (!e) break;
      if (s.fair.own.includes(e.id)) { coins(10); out.text = '10 Skill Coins'; out.dupe = true; break; }   // earned again when its season comes round: coins instead
      s.fair.own.push(e.id); out.looks.push(e.id); break;
    }
    default: break;
  }
  return out;
}
function giveAll(list, season, auto) {
  const out = { coins: 0, treats: 0, looks: [], text: [], icons: [] };
  for (const r of list) { const g = give(r, season, auto); out.coins += g.coins; out.treats += g.treats; out.looks.push(...g.looks); out.text.push(g.text); out.icons.push(g.icon); }
  return out;
}
// Claim one tier of a row ('free' or 'paid'). Returns { ok, text: [..], coins, looks } or { ok: false, why }.
export function claimTier(row, tier, now = fairNow()) {
  ensureFair(now);
  const f = G.s.fair, info = fairInfo(now);
  if (!info.open) return { ok: false, why: 'closed' };
  if (!(tier >= 1 && tier <= info.tier)) return { ok: false, why: 'tier' };
  const list = row === 'paid' ? f.claimedPaid : f.claimedFree;
  if (list.includes(tier)) return { ok: false, why: 'claimed' };
  if (row === 'paid' && !info.pass) return { ok: false, why: 'pass' };
  list.push(tier); list.sort((a, b) => a - b);
  const r = giveAll(row === 'paid' ? fairPaidReward(tier) : fairFreeReward(tier), f.season, false);
  recalc(); save();
  return { ok: true, ...r };
}
export function claimAll(now = fairNow()) {
  ensureFair(now);
  const c = fairInfo(now).claimable, tot = { ok: false, coins: 0, treats: 0, looks: [], text: [], icons: [], n: 0 };
  for (const row of ['free', 'paid']) for (const t of c[row]) {
    const r = claimTier(row, t, now);
    if (r.ok) { tot.ok = true; tot.n++; tot.coins += r.coins; tot.treats += r.treats; tot.looks.push(...r.looks); tot.text.push(...r.text); tot.icons.push(...r.icons); }
  }
  return tot;
}
