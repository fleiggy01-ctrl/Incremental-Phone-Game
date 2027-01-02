// Game state and all rules. No DOM access here so it can be tested in Node.
import {
  TOOLS, UPGRADES, SKILLS, MILESTONES, TUNE_MAX, DEFAULT_LOOK, DAILY_TEMPLATES, COIN_CHANCE, LOOK_OPTS, BODY_DEFAULTS, UNLOCKS,
  GOLDEN, ACHIEVEMENTS, basketBonus, eventNow, CALENDAR, WEATHER, MERCHANT, mapDef, coinValue, upgCost, toolCost, tuneCost, skillCost, unlockAt, PREMIUM, SHOP, lookKey, firstId, prestigeFor, prestigeItem, PRESTIGE_MAX,
  CO, HYBRID, HYBRID_MAX, CO_BOOSTS, CO_OUTFITS, setPriceMult, farmEnd, TAP_TOOL_SEC, TAP_COINS_PER_DAY, TAP_COIN_CASH_MIN, DAILY_MAX_COINS,
  PET_RARITY, PET_SKILLS, PET_SKILL_MAX, PET_VALS, petInfo, petUpgrade, petSkillsAt, basePetInfo, RARITY_ORDER, nextRarity, TREAT, petXpFor, MINI, MINI_IDS, LEGEND_PETS, FARM_PETS, PRODUCTS_FOR,
  FAIR_LOOK_BY_KEY, HEIRLOOMS, HEIRLOOM_SETS, HEIR, GUIDE, AWAY, STORY,
} from './data.js?v=91';
import { newFair, cleanFair, newHeir, cleanHeir } from './fairsave.js?v=91';
import { newOrders, cleanOrders } from './orderssave.js?v=91';
import { newTreats, cleanTreats, treatsInTiers, treatsTotal } from './treatsave.js?v=91';
import { checkName } from './namecheck.js?v=91';
import { rng, dayKey, fmt, setNumberStyle } from './util.js?v=91';

export const SAVE_KEY = 'spudillion_save_v1';
// The purchase ledger remembers every consumable order id (the store's history is replayed at every start, so an order the
// ledger forgot would be paid again). 2000 orders is about 70 KB.
export const LEDGER_MAX = 2000;
const PAID_KEEP = 50;   // the newest orders are also written into the save itself (see rememberOrder)
export const OFFLINE_CAP_SEC = 8 * 3600;
export const TRIP_MIN = 0.35;          // fastest possible round trip, in seconds
export const TUT_STEPS = 6;    // steps of the guided start in js/tutorial.js (a test checks they match)
export const TUT_DONE = 99;    // what G.s.tut holds once the guided start is over, finished or skipped
export const CLEAR_BONUS_MAX = 10;     // regrow bonus stops at +100% (10 clears)
export const SEED_BONUS = 0.1;         // Replant: each Seed Potato adds +10% to hands, tools and basket
export const REPLANT_AT = 11;          // map index: reaching farm 12 unlocks Replant

// ---------- "Your farming story" (Me > My stats) ----------
// t: { id: seconds of play when it first happened; -1 = it had happened before this was recorded }, returns: time-away returns, claims: of those, the ones that paid.
export const newStory = () => ({ t: {}, returns: 0, claims: 0 });
function cleanStory(raw) {
  const out = newStory();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id] of STORY) { const v = raw.t && raw.t[id]; if (typeof v === 'number' && Number.isFinite(v) && v >= -1) out.t[id] = Math.min(1e9, Math.floor(v)); }
  out.returns = Math.min(1e6, Math.max(0, Math.floor(num(raw.returns)))); out.claims = Math.min(out.returns, Math.max(0, Math.floor(num(raw.claims))));
  return out;
}
// what has happened so far, by id
const storyDone = (s) => ({
  tut: s.tut >= TUT_STEPS, upg: Object.values(s.upg || {}).some((n) => n > 0), tool: Object.values(s.tools || {}).some((n) => n > 0), hauler: (s.upg || {}).hauler > 0,
  pet: PET_VALS.some((v) => isUnlocked('pet', v)), farm2: mainFarms() >= 1, farm5: mainFarms() >= 4, replant: (s.replants || 0) >= 1,
  mini: Object.keys(s.petBest || {}).length > 0 || (s.petGames && s.petGames.n > 0), season: !!(s.fair && (s.fair.claimedFree.length || s.fair.claimedPaid.length)),
});
// Writes the time of each first, once. `at` is the play time; -1 marks what was already done by a save from before the log.
export function storyCheck(at = Math.floor(G.s.playTime || 0)) {
  const st = G.s.story, done = storyDone(G.s);
  for (const [id] of STORY) if (done[id] && st.t[id] === undefined) st.t[id] = at;
}
export function newState() {
  return {
    v: 1,
    seed: Math.floor(Math.random() * 1e9),
    name: 'Farmer',
    created: Date.now(),
    lastSeen: Date.now(),
    cash: 0, coins: 0,
    total: 0,            // lifetime potatoes picked (leaderboard score)
    runTotal: 0,         // potatoes picked since the last Replant
    seeds: 0, replants: 0, bestMap: 0,
    delivered: 0, trips: 0, taps: 0, crits: 0, coinsFound: 0, lookUnlocks: 0,
    carried: 0, carriedCash: 0,
    map: 0, unlockedMax: 0,
    maps: {},
    upg: {}, tools: {}, tune: {}, skills: {},
    look: { ...DEFAULT_LOOK },
    daily: { day: '', tasks: [], streak: 0, streakCounted: false },
    settings: { muted: false, master: 0.8, music: 0.5, sfx: 0.8, haptics: true, immersive: true, battery: false, manager: true, textSize: 1, notify: false, lang: 'auto', numbers: 'letters', daynight: true, contrast: false },
    seenIntro: false, eventSeen: 0, paid: [],
    boostUntil: 0,       // ad boost: cash x2 until this time (ms)
    marketUntil: 0,      // Market Rush (bought with Skill Coins): cash per potato x3 until this time (ms)
    boostInv: { market: 0, warp: 0 }, // coin boosts bought and not used yet
    jar: 0, jarLevel: 0, // Spud Jar
    ach: {},             // achievements claimed: id -> true
    rushes: 0, bestStreak: 0,
    playTime: 0,         // seconds played with the game open (Me > My stats)
    cal: { day: '', n: 0 }, // daily gift calendar
    tut: 0,                 // guided start step (99 = done)
    reviewAsked: 0,
    house: null,            // Me > House: farmhouse upgrades picked by the player (null = automatic)
    co: null,               // Commune membership and the Commune farm (see commune.js), null until joined
    hybrid: {},             // Hybridisations won in Communes: { value: 2 } = picked twice
    coWins: 0,              // Commune weeks won
    coIntro: false,           // the "you can join" popup has been shown
    coSeen: false,            // the menu has been opened since it opened up (hides its alert dot)
    pets: {},                 // pet progress: { pet10: { xp, lvl, sk: { farmhand: 2 }, name, renames } }
    petGames: { day: '', n: 0 },  // pet games (any of the three) with XP today
    petBest: {},              // best score in each pet game: { voles, sort, tractor }
    reported: [],             // Commune members whose names this player reported: hidden from then on
    petsKept: null,           // every pet unlocked so far: they stay, whatever happens (null until the first check)
    fair: newFair(),          // Harvest Fair: this season's Ribbons, claims, the week's tasks and the looks earned (js/fair.js)
    treats: newTreats(),      // Mysterious Pet Treats from the Fair Pass: { got, used, by: { season: n } } (treatsave.js). Kept through Replant and Reset.
    fairIntro: false,         // the "Harvest Fair is open" popup has been shown
    fairSummary: null,        // what the last season gave automatically, until the player has seen the popup
    heir: newHeir(),          // Heirloom Potatoes found: { have: { h01: 2 }, ... } (js/heirloom.js)
    story: newStory(),        // "Your farming story": play time (s) at each first (data.js STORY), and how many returns and offline claims there were. Stays on the phone.
    orders: newOrders(),      // Greengrocer's orders: the board, its timer and today's caps (js/orders.js, orderssave.js). Cleared by Reset all progress.
    guide: { step: 0, until: 0 },   // guided first Replant: 0 not shown yet, 1 pointing at Maps, 2 pointing at Replant (until: when the pointing stops), 3 the tip after it is due, 9 done or skipped
  };
}

export const G = {
  s: newState(),
  st: {},          // derived stats
  haul: null,      // { t, dur, delivered }
  listeners: [],
  ready: false,    // set once a save has been loaded; nothing is written to storage before that
};
export const on = (fn) => G.listeners.push(fn);
const emit = (type, data = {}) => { for (const fn of G.listeners) fn(type, data); };
export const emitEvent = emit;
// The Harvest Fair (fair.js) and Heirloom Potatoes (heirloom.js) plug in here when they are loaded, so the rules below
// don't depend on them (the older tests run without them).
export const hooks = { fair: null, heir: null, orders: null };

// ---------- derived stats ----------
const lvl = (o, id) => o[id] || 0;
// ---------- Commune farm ----------
// While the player is on the Commune farm (G.s.co.active), the farm fields of the save hold the Commune
// farm and G.s.co.other holds their own farm, so every rule below works on either farm.
export const CO_FIELDS = ['cash', 'carried', 'carriedCash', 'map', 'unlockedMax', 'maps', 'upg', 'tools', 'tune'];
export const onCoFarm = () => !!(G.s.co && G.s.co.active);
// the furthest farm reached at home (what opens the Commune)
// the player's own farm's highest farm (also while on the Commune farm)
export const homeUnlocked = () => (onCoFarm() ? G.s.co.other.unlockedMax : G.s.unlockedMax);
export const mainFarms = () => Math.max(G.s.bestMap || 0, onCoFarm() ? G.s.co.other.unlockedMax : G.s.unlockedMax);
export const hybridLevel = (id) => Math.min(HYBRID_MAX, lvl(G.s.hybrid || {}, id));
export const hybridBonus = (id) => hybridLevel(id) * HYBRID.find((d) => d.id === id).per;
export const freshCoFarm = () => ({ cash: 0, carried: 0, carriedCash: 0, map: 0, unlockedMax: 0, maps: {}, upg: {}, tools: {}, tune: {} });
export function toolMilestoneMult(n) { let m = 1; for (const t of MILESTONES) if (n >= t) m *= 2; return m; }

// Golden Rush multiplier, with Legendary Rush (L7) on top: the banner and the toast show it
export const rushMult = () => GOLDEN.mult * Math.pow(1.05, lvl(G.s.skills, 'L7'));
// Heirloom Potatoes: what the ones found add up to. Each heirloom adds HEIR.per to potato value; a whole set adds its own bonus.
const NO_HEIR = { hand: 0, tools: 0, value: 0, basket: 0, luck: 0, count: 0, sets: 0 };
export function heirFx() {
  const have = (G.s.heir && G.s.heir.have) || {}, fx = { hand: 0, tools: 0, value: 0, basket: 0, luck: 0, count: 0, sets: 0 };
  HEIRLOOMS.forEach((h) => { if (have[h.id] > 0) fx.count++; });
  fx.value += HEIR.per * fx.count;
  HEIRLOOM_SETS.forEach((set, i) => {
    if (!HEIRLOOMS.every((h) => h.set !== i || have[h.id] > 0)) return;
    fx.sets++;
    for (const [k, v] of Object.entries(set.bonus)) fx[k] += v;
  });
  return fx;
}
export function recalc() {
  const s = G.s, st = G.st;
  const sk = (id) => lvl(s.skills, id), up = (id) => lvl(s.upg, id);
  const onCo = onCoFarm();
  st.seedMult = onCo ? 1 : 1 + SEED_BONUS * (s.seeds || 0);   // Seed Potatoes stay on the home farm
  const hf = st.heir = onCo ? NO_HEIR : heirFx();   // Heirloom Potatoes work on the home farm only
  st.frenzy = onCo && (s.co.frenzyUntil || 0) > Date.now() ? CO_BOOSTS[0].mult : 1;   // Dig Frenzy sent by a Commune member
  setPriceMult(1 - hybridBonus('price'));
  st.rush = G.rushUntil > Date.now() ? rushMult() : 1; // Golden Rush: tools and basket x5 (Legendary Rush adds to it)
  const pf = petFx();
  st.pet = pf;
  st.mythic = onCo ? 1 : 1 + pf.own;   // a Mythical pet adds to everything the player's own farm earns (on the Commune farm it adds to the team bonus instead)
  // everyone's pets add a little on the Commune farm (commune.js works it out for the group)
  st.teamPet = onCo ? 1 + (s.co.petBonus || 0) : 1;
  const w = G.weather && G.weather.until > Date.now() ? WEATHER[G.weather.kind] : null;
  st.weatherHand = (w && w.hand) || 1; st.weatherTools = (w && w.tools) || 1;
  st.merchant = G.merchantUntil > Date.now() ? MERCHANT.boostMult : 1;
  st.handPower = (1 + up('grip')) * (1 + 0.25 * sk('h1')) * st.seedMult * Math.pow(1.05, sk('L1')) * st.weatherHand * (1 + hybridBonus('hand')) * (1 + pf.digger) * st.teamPet * (1 + hf.hand);
  st.critChance = Math.min(0.75, 0.03 + 0.02 * up('lucky') + 0.03 * sk('h2') + pf.lucky + hf.luck);
  st.critMult = (5 + sk('h3') + pf.nose) * Math.pow(1.05, sk('L6'));
  const rawTrip = 5 * Math.pow(0.9, up('boots')) * Math.pow(0.85, up('conveyor')) * Math.pow(0.94, sk('c2')) * Math.pow(0.97, sk('L8')) * (1 - pf.swift);
  st.trip = Math.max(TRIP_MIN, rawTrip);
  st.tripCapped = rawTrip <= TRIP_MIN;
  // past the fastest trip, extra speed becomes basket size: carrying per second keeps growing
  // exactly as if the trip had got faster, so Sturdy Boots, the Chute and Swift Feet can all be maxed
  st.tripBonus = TRIP_MIN / Math.min(TRIP_MIN, rawTrip);
  st.capacity = Math.floor(20 * Math.pow(1.3, up('basket')) * (1 + 0.2 * sk('c1')) * st.seedMult * Math.pow(1.05, sk('L3')) * st.rush * st.tripBonus * (1 + basketBonus(s.map)) * (1 + hybridBonus('basket')) * (1 + pf.farmhand) * (1 + hf.basket));
  st.dual = sk('c3') > 0;
  // most potatoes per second the basket and trips can carry to the storehouse
  st.hauler = up('hauler') > 0;
  st.boost = (s.boostUntil || 0) > Date.now() ? SHOP.boost.mult : 1;
  st.starter = ownsProduct(SHOP.starter.id) ? SHOP.starter.cashMult : 1;
  st.market = (s.marketUntil || 0) > Date.now() ? SHOP.coinBoosts[0].mult : 1;
  st.valueMult = (1 + 0.25 * up('value')) * (1 + 0.15 * sk('f1')) * (1 + 0.1 * sk('f2')) * Math.pow(1.05, sk('L4')) * Math.pow(1.1, sk('M1')) * st.boost * st.starter * st.market * (1 + hybridBonus('value')) * (1 + pf.charm) * (1 + hf.value) * st.mythic;
  const common = (1 + 0.2 * sk('t1')) * Math.pow(1.1, sk('t2')) * Math.pow(1.05, sk('L2')) * Math.pow(1.1, sk('M2')) * st.rush * st.weatherTools * st.merchant * (1 + hybridBonus('tools')) * st.frenzy * (1 + pf.guard) * st.teamPet * (1 + hf.tools);
  st.toolRates = {};
  st.toolRate = 0;
  TOOLS.forEach((t, idx) => {
    const n = lvl(s.tools, t.id);
    let spec = 1;
    if (t.id === 'pitchfork') spec = 1 + 0.5 * sk('t3');
    else if (t.id === 'vacuum') spec = 1 + 0.5 * sk('t4');
    else if (idx >= 2) spec = 1 + 0.25 * sk('t5');
    const r = n * t.rate * toolMilestoneMult(n) * Math.pow(2, lvl(s.tune, t.id)) * common * spec * st.seedMult;
    st.toolRates[t.id] = r;
    st.toolRate += r;
  });
  st.haulLimit = st.capacity / (st.dual ? st.trip / 2 : st.trip);
  // tools dig noticeably faster than the basket can carry: Bigger Basket / faster trips are what help
  st.bottleneck = st.hauler && st.toolRate > st.haulLimit * 1.25;
}

export function mapState(i) {
  const s = G.s;
  if (!s.maps[i]) s.maps[i] = { picked: 0, clears: 0 };
  return s.maps[i];
}
export const mapProgress = (i) => mapState(i).picked / mapDef(i).target;

export function valuePerPotato(i = G.s.map) {
  return mapDef(i).value * G.st.valueMult * (1 + 0.1 * Math.min(CLEAR_BONUS_MAX, mapState(i).clears));
}

// ---------- picking ----------
// Picks up to n potatoes, limited by basket room. If the field is cleared part way,
// it regrows and picking carries on into the new crop.
// direct: the potatoes skip the basket and are sold at the storehouse straight away (hand digs
// while the Hired Hauler's trips keep the basket busy).
export function pick(n, direct = false) {
  const s = G.s;
  let got = 0;
  for (let k = 0; k < 50 && n - got > 1e-9; k++) {
    const def = mapDef(s.map), m = mapState(s.map);
    const bulk = m.clears >= CLEAR_BONUS_MAX;   // the regrow bonus is maxed, so every crop pays the same
    const amt = Math.min(n - got, direct ? Infinity : G.st.capacity - s.carried, bulk ? Infinity : def.target - m.picked);
    if (!(amt > 0)) break;
    if (direct) { s.cash += amt * valuePerPotato(); s.delivered += amt; }
    else { s.carried += amt; s.carriedCash += amt * valuePerPotato(); }
    s.total += amt;
    if (onCoFarm()) { if (Date.now() < farmEnd(s.co.week)) s.co.pots += amt; } else s.runTotal += amt;   // Commune potatoes count for the group (Monday to Saturday), not for Replant
    m.picked += amt;
    got += amt;
    if (bulk) wholeCrops(m, def);
    checkMap();
  }
  if (got > 0) dailyAdd('pick', got);
  return got;
}

// More than one crop picked in one go (a tiny farm and a huge rate): count the whole crops at once,
// and leave the last one for checkMap. Without this the loops in pick and awayPay stopped after
// 50 and 200 crops and threw the rest of the potatoes away.
function wholeCrops(m, def) {
  if (!(m.picked >= def.target * 2)) return;
  const extra = Math.floor(m.picked / def.target) - 1;
  m.clears += extra;
  m.picked = Math.max(0, m.picked % def.target);
}

function checkMap() {
  const s = G.s, def = mapDef(s.map), m = mapState(s.map);
  if (m.picked >= def.target - 1e-9) {
    m.clears++;
    m.picked = 0;
    emit('mapclear', { map: s.map, clears: m.clears });
  }
  const done = m.clears > 0 || m.picked / def.target >= 0.98;
  if (done && s.unlockedMax === s.map && !(onCoFarm() && s.map >= CO.maxLevel)) {
    s.unlockedMax = s.map + 1;
    emit('mapunlock', { map: s.map + 1 });
  }
}

export const isFull = () => G.s.carried >= G.st.capacity - 1e-6;

// Skill Coins dug up today, up to TAP_COINS_PER_DAY. takeTapCoins returns how many of n may be given.
export const tapCoinsLeft = () => { const t = G.s.tapCoins; return t && t.day === today() ? Math.max(0, TAP_COINS_PER_DAY - t.n) : TAP_COINS_PER_DAY; };
function takeTapCoins(n) {
  const day = today();
  if (!G.s.tapCoins || G.s.tapCoins.day !== day) G.s.tapCoins = { day, n: 0 };
  const got = Math.min(n, tapCoinsLeft());
  G.s.tapCoins.n += got;
  return got;
}
// A hand dig. Before the Hired Hauler, the basket has to be hauled by hand, so digs wait for it.
// Once the Hired Hauler is working the basket is nearly always full or on its way, so a dig never
// waits: what it turns up goes straight to the storehouse. Every dig also brings up TAP_TOOL_SEC
// seconds of the tools' work, so tapping stays worth it when the tools are big.
export function tap() {
  const direct = G.st.hauler && (!!G.haul || isFull());
  if (!direct) {
    if (G.haul) return { r: 'hauling' };
    if (isFull()) return { r: 'full' };
  }
  const s = G.s;
  const crit = Math.random() < G.st.critChance;
  const cash0 = s.cash;
  const got = pick(G.st.handPower * (crit ? G.st.critMult : 1) + G.st.toolRate * TAP_TOOL_SEC, direct);
  const sold = direct ? s.cash - cash0 : 0;
  s.taps++;
  dailyAdd('taps', 1);
  if (hooks.heir) hooks.heir('hand', 1);
  if (crit) { s.crits++; dailyAdd('crit', 1); }
  // Hidden coin: one roll per dig, regardless of how many potatoes it turned up.
  let coin = 0, coinCash = 0;
  if (got > 0 && Math.random() < COIN_CHANCE) {
    coin = takeTapCoins(coinValue(s.map));
    if (coin) { s.coins += coin; fillJar(coin); }
    else { coinCash = incomePerSec() * 60 * TAP_COIN_CASH_MIN; s.cash += coinCash; }
    s.coinsFound++;
    dailyAdd('coin', 1);
  }
  return { r: 'ok', got, crit, coin, coinCash, sold };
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
  if (G.st.rush > 1 && G.rushUntil <= Date.now()) recalc(); // Golden Rush ended
  if ((G.st.boost > 1 && (s.boostUntil || 0) <= Date.now()) || (G.st.market > 1 && (s.marketUntil || 0) <= Date.now())) recalc(); // a cash boost ended
  if ((G.st.weatherHand > 1 || G.st.weatherTools > 1) && !(G.weather && G.weather.until > Date.now())) recalc(); // weather passed
  if (G.st.merchant > 1 && G.merchantUntil <= Date.now()) recalc(); // merchant boost ended
  if (G.st.frenzy > 1 && !((s.co && s.co.frenzyUntil) > Date.now())) recalc(); // Dig Frenzy ended
  if (G.haul) {
    G.haul.t += dt;
    if (!G.haul.delivered && G.haul.t >= G.haul.dur / 2) { G.haul.delivered = true; deliver(); }
    if (G.haul.t >= G.haul.dur) G.haul = null;
  }
  if (G.st.toolRate > 0 && (!G.haul || G.st.dual)) {
    const got = pick(G.st.toolRate * dt);
    if (hooks.fair && got > 0) hooks.fair('tool', got);
    if (hooks.heir && got > 0) hooks.heir('tool', dt);
  }
  if (hooks.fair) hooks.fair('play', dt);
  if (G.st.hauler && !G.haul && isFull()) startHaul();
  if (s.co && s.co.active) s.co.playT = (s.co.playT || 0) + dt;   // time played on the Commune farm this week
  s.lastSeen = G.seenAtAway !== undefined ? G.seenAtAway : Date.now(); seenNow(s.lastSeen);
  storyAcc += dt; if (storyAcc >= 1) { storyAcc = 0; storyCheck(); }
}
let storyAcc = 0;

// ---------- look unlocks ----------
// Prestige tier = number of Replants, up to 100. Each tier unlocks one reward.
export const prestigeTier = () => Math.min(PRESTIGE_MAX, G.s.replants || 0);
export function isUnlocked(slot, val) {
  const fl = FAIR_LOOK_BY_KEY.get(lookKey(slot, val));   // a Harvest Fair look: only once earned
  if (fl) return G.s.fair.own.includes(fl.id);
  const co = slot === 'outfit' && CO_OUTFITS.find((o) => o.id === val);
  if (co) return (G.s.coWins || 0) >= co.wins;
  const pr = prestigeFor(slot, val);
  if (pr) return prestigeTier() >= pr.tier;
  if (slot === 'pet') {
    if ((G.s.petsKept || []).includes(val)) return true;   // a pet stays once it has been unlocked (even after Reset all progress)
    const lp = [...LEGEND_PETS, ...FARM_PETS].find((p) => p.val === val);
    if (lp) { if (legendEarned(lp)) return true; if (!LEGEND_PETS.includes(lp)) return false; }
  }
  const products = PRODUCTS_FOR.get(lookKey(slot, val));
  if (products) return products.some(ownsProduct); // shop-only looks: owned or not (a legendary pet can also be earned)
  return G.s.total >= unlockAt(slot, val);
}
// legendary pets earned late in the game (data.js LEGEND_PETS)
export function legendEarned(lp) {
  const e = lp.earn, s = G.s;
  if (e.farm) return mainFarms() + 1 >= e.farm;
  if (e.total) return s.total >= e.total;
  if (e.replants) return (s.replants || 0) >= e.replants;
  if (e.coWins) return (s.coWins || 0) >= e.coWins;
  if (e.petLevel) return bestPetLevel() >= e.petLevel;
  return false;
}
export function legendProgress(lp) {
  const e = lp.earn, s = G.s;
  if (e.farm) return [mainFarms() + 1, e.farm];
  if (e.total) return [Math.min(Math.floor(s.total), e.total), e.total];
  if (e.replants) return [s.replants || 0, e.replants];
  if (e.coWins) return [s.coWins || 0, e.coWins];
  return [bestPetLevel(), e.petLevel];
}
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
  if (!(Number.isInteger(look.skin) && look.skin >= 0 && look.skin < LOOK_OPTS.skin.length)) look.skin = DEFAULT_LOOK.skin;
  for (const slot of Object.keys(BODY_DEFAULTS.male)) {
    const opts = LOOK_OPTS[slot];
    const v = look[slot];
    const valid = typeof DEFAULT_LOOK[slot] === 'number' ? Number.isInteger(v) && v >= 0 && v < opts.length : opts.includes(v);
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
  // replant: true opens after the first Replant, a number after that many
  const unlocked = (!sk.req || lvl(G.s.skills, sk.req) > 0) && (!sk.replant || (G.s.replants || 0) >= (sk.replant === true ? 1 : sk.replant));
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
  if (!Number.isInteger(i) || i > G.s.unlockedMax || i < 0) return false;
  G.s.map = i;
  mapState(i);
  recalc(); // farms from 14 on have a bigger basket
  emit('mapchange', { map: i });
  return true;
}

// ---------- Golden Rush ----------
G.rushUntil = 0;
// (free: a Rush given as a reward, which isn't a golden potato caught)
export function startRush(now = Date.now(), free = false) { G.rushUntil = now + GOLDEN.rush * 1000; G.rushExtended = false; G.s.rushes = (G.s.rushes || 0) + 1; if (!free && hooks.fair) hooks.fair('golden', 1); recalc(); emit('rush'); }
// ad reward: one extra minute, once per rush
export function extendRush(now = Date.now()) {
  if (G.rushUntil <= now || G.rushExtended) return false;
  G.rushUntil += SHOP.rushAdSec * 1000; G.rushExtended = true; return true;
}
// how often golden potatoes sprout (seconds), and from which farm: the festival doubles it
export function goldenTiming(now = Date.now()) {
  const fest = eventNow(now) && eventNow(now).id === 'golden';
  const sooner = 1 - ((G.st.pet && G.st.pet.gold) || 0);   // the pet skill Gold Sniffer
  return { every: (fest ? GOLDEN.every.map((x) => x / 2) : GOLDEN.every).map((x) => x * sooner), fromMap: fest ? 0 : GOLDEN.fromMap };
}
export const rushLeft = (now = Date.now()) => Math.max(0, (G.rushUntil - now) / 1000);

// ---------- pausing ----------
// While the game is in the background, a Golden Rush, the weather and the merchant's boost wait
// for the player, and carry on with exactly the time they had left. (Hauls already wait: they
// only move while the game is drawing.) Ad and shop boosts run on the clock, as they say.
let pausedAt = 0;
// The game went to the background: remember how far the game clock had got, for applyOffline.
export function markAway() { if (G.seenAtAway === undefined && G.ready) G.seenAtAway = Math.max(G.s.maxNow || 0, Number(G.s.lastSeen) || 0); }
export function pauseTimers(now = Date.now()) { if (!pausedAt) pausedAt = now; }
export function resumeTimers(now = Date.now()) {
  if (!pausedAt) return;
  const at = pausedAt, gone = Math.max(0, now - at);
  pausedAt = 0;
  if (G.rushUntil > at) G.rushUntil += gone;
  if (G.weather && G.weather.until > at) G.weather.until += gone;
  if (G.merchantUntil > at) G.merchantUntil += gone;
  recalc();
}
export const goldenUnlocked = (now = Date.now()) => G.s.unlockedMax >= goldenTiming(now).fromMap;

// ---------- pets ----------
// Pets stay unlocked once they have been unlocked. Called every second: returns the pets that are new since the
// last check (the first check after an update only records what the player has, without announcing it).
export function keepPets() {
  const s = G.s, first = !Array.isArray(s.petsKept);
  if (first) s.petsKept = [];
  const fresh = [];
  for (const v of PET_VALS) if (!s.petsKept.includes(v) && isUnlocked('pet', v)) { s.petsKept.push(v); fresh.push(v); }
  return first ? [] : fresh;
}
// Each pet has its own level. The pet games (petgame.js, shedgame.js, tractorgame.js) gives XP to the pet being worn; every level gives
// a pet skill point. The worn pet's skills work on whichever farm the player is on.
// A pet can also be upgraded with Mysterious Pet Treats (pets[val].rarity, see upgradePet), and a Mythical pet's skills go past level 10 with Treats.
petUpgrade.get = (val) => { const p = G.s.pets && G.s.pets[val]; return p ? p.rarity : null; };
const newPetRecord = () => ({ xp: 0, lvl: 1, sk: {}, name: '', renames: 0 });
export const petRecord = (val) => {
  if (!petInfo(val)) return null;
  const p = G.s.pets[val] || (G.s.pets[val] = newPetRecord());
  return p;
};
const peekPet = (val) => G.s.pets[val] || newPetRecord();
export const petLevel = (val) => peekPet(val).lvl;
export const bestPetLevel = () => Object.values(G.s.pets || {}).reduce((m, p) => Math.max(m, p.lvl || 1), 1);
// skill points to spend: one per level, less the ones spent on skills (up to the usual cap: levels past it cost Treats instead) and on renaming
const pointLevels = (sk) => Object.values(sk).reduce((a, b) => a + Math.min(b, PET_SKILL_MAX), 0);
export function petPoints(val) {
  const p = peekPet(val);
  return Math.max(0, p.lvl - 1 - pointLevels(p.sk) - p.renames);
}
// ---------- Mysterious Pet Treats ----------
// Treats come only from the paid Fair Pass tiers (fair.js gives them). Spent: upgrading a pet one rarity up, and each skill
// level of a Mythical pet past the usual cap. `used` is always worked out from the pets, so it can't drift.
const MAX_SKILL_LEVEL = 100000;   // far past anything a player can pay for: only there so a broken save can't hold absurd numbers
export const petSkillCap = (val) => (petInfo(val).rarity === 'mythical' ? Infinity : PET_SKILL_MAX);
export const petUpgradeCost = (val) => { const n = nextRarity(petInfo(val).rarity); return n ? PET_RARITY[n].cost : 0; };
// Treats a pet has used so far: its upgrades and its skill levels past the cap
export function petTreatsUsed(val, p = peekPet(val)) {
  const b = basePetInfo(val).rarity, r = p.rarity && RARITY_ORDER.indexOf(p.rarity) > RARITY_ORDER.indexOf(b) ? p.rarity : b;
  let n = 0;
  for (let i = RARITY_ORDER.indexOf(b) + 1; i <= RARITY_ORDER.indexOf(r); i++) n += PET_RARITY[RARITY_ORDER[i]].cost;
  return n + Object.values(p.sk || {}).reduce((a, lv) => a + Math.max(0, lv - PET_SKILL_MAX), 0);
}
const treatsSpent = () => Object.keys(G.s.pets).reduce((a, v) => a + (petInfo(v) ? petTreatsUsed(v, G.s.pets[v]) : 0), 0);
export const treatsGot = () => G.s.treats.got;
export const treatsLeft = () => Math.max(0, G.s.treats.got - G.s.treats.used);
// The Fair Pass gave n Treats (for a season's tiers)
export function addTreats(n, season) {
  const t = G.s.treats;
  t.by[season] = (t.by[season] || 0) + n;
  t.got = treatsTotal(t.by);
}
// After a merge or load: Treats from this season's claimed paid tiers are never less than what those tiers hold
export function syncTreats() {
  const s = G.s, t = s.treats;
  if (s.fair && s.fair.season >= 1) t.by[s.fair.season] = Math.max(t.by[s.fair.season] || 0, treatsInTiers(s.fair.claimedPaid));
  t.got = treatsTotal(t.by);
  t.used = treatsSpent();
}
export const wornPet = () => (petInfo(G.s.look.pet) ? G.s.look.pet : null);
export function petFx() {
  const out = { own: 0 };
  for (const k of PET_SKILLS) out[k.id] = 0;
  const val = wornPet();
  if (!val) return out;
  const info = petInfo(val), p = peekPet(val);
  for (const id of info.skills) out[id] = (p.sk[id] || 0) * PET_SKILLS.find((k) => k.id === id).per;
  out.own = PET_RARITY[info.rarity].own;
  return out;
}
// Learn a skill level: up to the cap it costs a skill point, and a Mythical pet's levels past the cap cost 1 Treat each.
export function buyPetSkill(val, id) {
  const info = petInfo(val);
  if (!info || !info.skills.includes(id) || !isUnlocked('pet', val)) return false;
  const p = petRecord(val), lv = p.sk[id] || 0;
  if (lv >= PET_SKILL_MAX) {
    if (petSkillCap(val) <= lv || treatsLeft() < 1 || lv >= MAX_SKILL_LEVEL) return false;
    p.sk[id] = lv + 1;
    G.s.treats.used++;
    recalc();
    return true;
  }
  if (petPoints(val) < 1) return false;
  p.sk[id] = lv + 1;
  recalc();
  return true;
}
// A pet is at its max level when every skill it has is at PET_SKILL_MAX. Only then can a Treat lift its rarity.
// Returns [skills at the max, skills it has].
export function petMaxed(val) {
  const info = petInfo(val), sk = (G.s.pets[val] && G.s.pets[val].sk) || {};
  if (!info) return [0, 0];
  return [info.skills.filter((k) => (sk[k] || 0) >= PET_SKILL_MAX).length, info.skills.length];
}
export const petIsMaxed = (val) => { const [a, b] = petMaxed(val); return b > 0 && a === b; };
// Upgrade a pet to its next rarity with Treats (2 for Rare, 5 for Legendary, 10 for Mythical). Permanent for that pet.
// The pet must be at its max level first (every skill at level 10): the owner's rule, 2 Jan.
export function upgradePet(val) {
  if (!petInfo(val) || !isUnlocked('pet', val)) return false;
  const next = nextRarity(petInfo(val).rarity);
  if (!next || !petIsMaxed(val) || treatsLeft() < PET_RARITY[next].cost) return false;
  const p = petRecord(val);
  p.rarity = next;
  // the skills it now has start at level 0 (petInfo reads the new list straight away)
  G.s.treats.used += PET_RARITY[next].cost;
  recalc();
  return true;
}
// Name a pet. The first name is free, and so is changing only the capitals; any other change costs one pet skill point. Returns { r, why }.
export function namePet(val, name) {
  if (!petInfo(val) || !isUnlocked('pet', val)) return { r: 'none' };
  const chk = checkName(name);
  if (!chk.ok) return { r: 'bad', why: chk.why };
  const p = petRecord(val);
  if (p.name === chk.name) return { r: 'same' };
  if (p.name && p.name.toLowerCase() === chk.name.toLowerCase()) { p.name = chk.name; return { r: 'ok', name: chk.name }; }   // only the capitals changed: free
  if (p.name) { if (petPoints(val) < 1) return { r: 'points' }; p.renames++; }
  p.name = chk.name;
  return { r: 'ok', name: chk.name };
}
export const petShownName = (val) => peekPet(val).name || (petInfo(val) || {}).name || '';
// Pet games: XP for the worn pet from the first MINI.perDay games of each day, shared by all three games
export const petGamesLeft = () => (G.s.petGames.day === today() ? Math.max(0, MINI.perDay - G.s.petGames.n) : MINI.perDay);
export const xpForResult = (res) => Math.round(MINI.xp * (res === 'fail' ? MINI.fail : res === 'great' ? MINI.great : res === 'perfect' ? MINI.perfect : 1));
// XP for a pet (levels it up as needed). Returns how many levels it gained.
export function addPetXp(val, xp) {
  const p = petRecord(val);
  let levels = 0;
  p.xp += xp;
  while (p.xp >= petXpFor(p.lvl) && p.lvl < 999) { p.xp -= petXpFor(p.lvl); p.lvl++; levels++; }
  recalc();
  return levels;
}
export const petBestOf = (game) => (G.s.petBest && G.s.petBest[game]) || 0;
export function awardPetXp(res, score = 0, game = 'voles') {
  if (!MINI_IDS.includes(game)) game = 'voles';
  if (!G.s.petBest || typeof G.s.petBest !== 'object') G.s.petBest = {};
  G.s.petBest[game] = Math.max(G.s.petBest[game] || 0, Math.floor(score));
  if (hooks.fair) hooks.fair('mini', 1);   // any finished game counts for the Fair's weekly tasks
  const val = wornPet();
  if (!val || petGamesLeft() < 1) return { xp: 0, levels: 0, val };
  if (G.s.petGames.day !== today()) G.s.petGames = { day: today(), n: 0 };
  G.s.petGames.n++;
  const xp = xpForResult(res), levels = addPetXp(val, xp);
  if (hooks.fair) hooks.fair('minipts', 1);   // ...and the 5 a day that give XP also give Ribbons
  return { xp, levels, val, lvl: petRecord(val).lvl };
}
// The name other players see. A typed name goes through the filter; until the player picks one it's made
// from word lists (commune.js publicName).
export const customName = () => (G.s.name && G.s.name !== 'Farmer' && checkName(G.s.name).ok ? G.s.name : '');
export function setName(name) {
  const chk = checkName(name);
  if (!chk.ok) return { r: 'bad', why: chk.why };
  G.s.name = chk.name;
  return { r: 'ok', name: chk.name };
}

// ---------- suggested upgrade ----------
// The one upgrade most worth buying next, with a reason, or null. Used for the Upgrades alert.
export function suggestedUpgrade() {
  const s = G.s, st = G.st;
  const cost = (id) => upgCost(UPGRADES.find((u) => u.id === id), lvl(s.upg, id));
  if (!st.hauler && st.toolRate > 0 && s.total > 200) return { id: 'hauler', cost: cost('hauler'), reason: 'Hauls for you whenever the basket fills up, even while you are away.' };
  if (!st.bottleneck) return null;
  // what raises carrying the most for the money: basket (+30%), boots (-10% trip), chute (-15% trip);
  // past the fastest trip, boots and chute add the same amount as basket size instead
  const opts = [['basket', 1.3]];
  if (lvl(s.upg, 'boots') < 20) opts.push(['boots', 1 / 0.9]);
  if (lvl(s.upg, 'conveyor') < 10) opts.push(['conveyor', 1 / 0.85]);
  const best = opts.map(([id, gain]) => ({ id, cost: cost(id), score: (gain - 1) / cost(id) })).sort((a, b) => b.score - a.score)[0];
  return { id: best.id, cost: best.cost, reason: `Your tools dig ${fmt(st.toolRate)}/s, but only ${fmt(st.haulLimit)}/s reaches the storehouse. This carries more.` };
}

// ---------- Replant (prestige) ----------
// Start again in the Home Garden for Seed Potatoes. Each one makes hand digs, tools and the
// basket SEED_BONUS stronger, forever. Skill Coins, skills, looks, purchases, daily streak and
// lifetime potatoes are kept; cash, upgrades, tools, tune-ups and farms are not.
export const seedsFor = (runTotal) => Math.floor(Math.sqrt(Math.max(0, runTotal) / 1e12));
export const replantReady = () => !onCoFarm() && G.s.unlockedMax >= REPLANT_AT && seedsFor(G.s.runTotal) >= 1;
// Guided first Replant: a player who has never Replanted, on a farm far enough along, for whom a Replant now clearly pays off
export const guideDue = () => G.s.guide.step === 0 && !(G.s.replants > 0) && replantReady() && G.s.unlockedMax >= GUIDE.fromMap && seedsFor(G.s.runTotal) * replantMult() >= GUIDE.minSeeds;
export const replantMult = (now = Date.now()) => (eventNow(now) && eventNow(now).id === 'seeds' ? 2 : 1);
export function replant() {
  if (!replantReady()) return 0;
  const s = G.s, gain = seedsFor(s.runTotal) * replantMult();
  s.bestMap = Math.max(s.bestMap, s.unlockedMax);
  s.seeds += gain;
  s.replants++;
  Object.assign(s, { cash: 0, carried: 0, carriedCash: 0, map: 0, unlockedMax: 0, maps: {}, upg: {}, tools: {}, tune: {}, runTotal: 0 });
  G.haul = null;
  recalc();
  mapState(0);
  emit('replant', { gain, reward: s.replants <= PRESTIGE_MAX ? prestigeItem(s.replants) : null });
  return gain;
}

// ---------- cash boost (rewarded ad) ----------
export function addBoost(now = Date.now(), hours = SHOP.boost.hours) {
  const b = SHOP.boost, s = G.s;
  const from = Math.max(now, s.boostUntil || 0);
  s.boostUntil = Math.min(now + b.maxHours * 3600e3, from + hours * 3600e3);
  recalc();
  return s.boostUntil - now;
}
export const boostLeft = (now = Date.now()) => Math.max(0, ((G.s.boostUntil || 0) - now) / 1000);
export const canBoost = (now = Date.now()) => boostLeft(now) < SHOP.boost.maxHours * 3600 - 60;
// welcome back: an ad doubles the cash earned while away
export function creditOfflineDouble(off) {
  if (!off || !(off.cash > 0) || off.doubled) return 0;
  off.doubled = true; G.s.cash += off.cash; return off.cash;
}

// ---------- income (for gifts and trades) ----------
// cash per second from tools plus about 3 hand digs a second, at least $1
// how much time away counts: 8 hours, plus 1 hour per level of the Long Nap skill
export const awayCap = () => OFFLINE_CAP_SEC + 3600 * lvl(G.s.skills, 'f5');
// time-skip ad: SHOP.skipHours hours of earnings now
export function creditSkip() { const cash = incomePerSec() * 3600 * SHOP.skipHours; G.s.cash += cash; return cash; }
// ---------- coin boosts (bought with Skill Coins, used when the player likes) ----------
export const coinBoost = (id) => SHOP.coinBoosts.find((b) => b.id === id);
export function buyCoinBoost(id) {
  const b = coinBoost(id), s = G.s;
  if (!b || s.coins < b.coins) return false;
  s.coins -= b.coins;
  s.boostInv[id] = (s.boostInv[id] || 0) + 1;
  return true;
}
export const marketLeft = (now = Date.now()) => Math.max(0, ((G.s.marketUntil || 0) - now) / 1000);
export const canUseCoinBoost = (id, now = Date.now()) => (G.s.boostInv[id] || 0) > 0 && (id !== 'market' || marketLeft(now) < coinBoost('market').maxMins * 60 - 60);
export function useCoinBoost(id, now = Date.now()) {
  const s = G.s, b = coinBoost(id);
  if (!b || !canUseCoinBoost(id, now)) return 0;
  s.boostInv[id]--;
  if (id === 'market') {
    s.marketUntil = Math.min(now + b.maxMins * 60e3, Math.max(now, s.marketUntil || 0) + b.mins * 60e3);
    recalc();
    return s.marketUntil - now;
  }
  const got = incomePerSec() * 3600 * b.hours;
  s.cash += got;
  return got;
}
export const incomePerSec = () => Math.max(1, (G.st.toolRate + G.st.handPower * 3) * valuePerPotato());

// ---------- daily gift calendar ----------
// ---------- the phone clock ----------
// The latest time this save has seen. Setting the phone clock back does not move it back, so the
// daily challenges, the gift calendar, the ad limit and time away only ever move forward.
// (A clock that was more than 30 days ahead is taken as a mistake that has been fixed.)
export function seenNow(now = Date.now()) {
  const s = G.s;
  if (G.seenAtAway !== undefined) now = Math.min(now, G.seenAtAway);   // the game clock stands still while the game is in the background (markAway)
  if (!(s.maxNow > now) || s.maxNow - now > 30 * 86400e3) s.maxNow = now;
  return s.maxNow;
}
export const today = () => dayKey(new Date(seenNow()));

export const calReady = () => (G.s.cal || {}).day !== today();
export const calIndex = () => ((G.s.cal && G.s.cal.n) || 0) % CALENDAR.length;
export function claimCal() {
  if (!calReady()) return null;
  const g = CALENDAR[calIndex()], s = G.s, out = { ...g };
  if (g.coins) { s.coins += g.coins; fillJar(g.coins); }
  if (g.cash) { out.cashAmt = incomePerSec() * 60 * g.cash; s.cash += out.cashAmt; }
  if (g.boost) addBoost(Date.now(), g.boost);
  s.cal = { day: today(), n: ((s.cal && s.cal.n) || 0) + 1 };
  if (hooks.fair) hooks.fair('gift', 1);
  return out;
}

// ---------- weather and the travelling merchant ----------
G.weather = null; G.merchantUntil = 0;
export function startWeather(kind, now = Date.now()) { G.weather = { kind, until: now + 120e3 }; recalc(); }
export const weatherNow = (now = Date.now()) => (G.weather && G.weather.until > now ? G.weather.kind : null);
// offer 'boost': pay 10% of cash for tools x3 for 3 minutes; offer 'coins': 5 Skill Coins for an hour of cash
export function merchantDeal(kind, now = Date.now()) {
  const s = G.s, m = MERCHANT;
  if (kind === 'boost') {
    const cost = Math.floor(s.cash * m.cashShare);
    if (cost < 1) return null;
    s.cash -= cost; G.merchantUntil = now + m.boostSec * 1000; recalc();
    return { cost };
  }
  if (s.coins < m.coinPrice) return null;
  s.coins -= m.coinPrice;
  const cash = incomePerSec() * 60 * m.coinCashMin; s.cash += cash;
  return { cash };
}

// ---------- Farm Manager (Legend skill): buys for you ----------
export const managerOn = () => (G.s.skills.L5 || 0) > 0 && G.s.settings.manager !== false;
// Buys the suggested upgrade if it can, otherwise the cheapest useful thing. Returns how many it bought.
export function managerBuy() {
  if (!managerOn()) return 0;
  let n = 0;
  for (let k = 0; k < 40; k++) {
    const sug = suggestedUpgrade();
    if (sug && G.s.cash >= sug.cost) { if (buyUpgrade(sug.id)) { n++; continue; } }
    if (sug) break; // saving up for the suggestion
    const opts = [];
    for (const id of ['grip', 'value', 'lucky']) { const u = UPGRADES.find((x) => x.id === id), l = lvl(G.s.upg, id); if (l < u.max) opts.push({ cost: upgCost(u, l), go: () => buyUpgrade(id) }); }
    for (const t of TOOLS) if (t === TOOLS[0] || (G.s.tools[TOOLS[TOOLS.indexOf(t) - 1].id] || 0) > 0) opts.push({ cost: toolCost(t, lvl(G.s.tools, t.id)), go: () => buyTool(t.id) });
    const best = opts.filter((o) => o.cost <= G.s.cash).sort((a, b) => a.cost - b.cost)[0];
    if (!best || !best.go()) break;
    n++;
  }
  return n;
}

// ---------- small farm bonuses ----------
// patting an animal: a few seconds of income
export function patAnimal() { const c = incomePerSec() * 3; G.s.cash += c; return c; }
// a pet digs up a potato now and then (one hand dig into the basket)
export const petDig = () => (G.haul || isFull() ? 0 : pick(G.st.handPower));

// ---------- Spud Jar ----------
// Fills with every Skill Coin earned in play (digging, challenges, achievements), up to its size.
export const jarCap = () => SHOP.jar.cap + SHOP.jar.capPerLevel * (G.s.jarLevel || 0);
export const jarPayout = () => Math.floor((G.s.jar || 0) * (1 + SHOP.jar.bonusPerLevel * (G.s.jarLevel || 0)));
export const jarReady = () => (G.s.jar || 0) >= SHOP.jar.min;
export function fillJar(n) { G.s.jar = Math.min(jarCap(), (G.s.jar || 0) + n); }

// ---------- achievements ----------
export function achExtra() {
  const allLooks = UNLOCKS.length;
  return { looks: unlockedCount(), allLooks, toolsOwned: TOOLS.every((t) => (achSrc().tools[t.id] || 0) > 0) };   // the player's own farm's tools
}
// achievements look at the home farm, also while the player is on the Commune farm
const achSrc = () => (onCoFarm() ? { ...G.s, ...G.s.co.other } : G.s);
export function achState() {
  const x = achExtra(), s = achSrc();
  return ACHIEVEMENTS.map((a) => ({ a, done: !!a.test(s, G.st, x), claimed: !!(G.s.ach && G.s.ach[a.id]) }));
}
// The achievement closest to done (share of its goal) that isn't done yet, for the "Next goal" bar.
export function nextGoal() {
  const x = achExtra(), s = achSrc();
  let best = null;
  for (const a of ACHIEVEMENTS) {
    if (!a.prog || (G.s.ach && G.s.ach[a.id]) || a.test(s, G.st, x)) continue;
    const [v, goal] = a.prog(s, G.st, x), f = Math.min(1, Math.max(0, v / goal));
    if (a.reward) return { a, v: Math.min(v, goal), goal, f };   // a goal with a reward to preview (the first pet) always comes first
    if (!best || f > best.f) best = { a, v: Math.min(v, goal), goal, f };
  }
  return best;
}
export const achClaimable = () => achState().filter((r) => r.done && !r.claimed).length;
export function claimAch(id) {
  const r = achState().find((x) => x.a.id === id);
  if (!r || !r.done || r.claimed) return 0;
  G.s.ach[id] = true; G.s.coins += r.a.coins; fillJar(r.a.coins);
  return r.a.coins;
}

// ---------- daily challenges ----------
function prevDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}
export function ensureDaily() {
  const s = G.s, key = today();
  if (s.daily.day === key) return false;
  const old = s.daily;
  const streak = old.day === prevDay(key) && old.tasks.some((t) => t.claimed) ? old.streak : 0;
  const r = rng(`daily-${key}-${s.seed}`);
  const pool = DAILY_TEMPLATES.slice();
  const tasks = [];
  while (tasks.length < 3 && pool.length) {
    const t = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const lv = homeUnlocked();   // sized for the player's own farm, even if the day starts on the Commune farm
    const target = t.target(lv);
    tasks.push({ id: t.id, text: t.text(target), target, prog: 0, claimed: false, base: 3 + Math.floor(lv * 0.6) });
  }
  s.daily = { day: key, tasks, streak, streakCounted: false };
  emit('daily');
  return true;
}
export function dailyAdd(id, n) {
  for (const t of G.s.daily.tasks) if (t.id === id && t.prog < t.target) t.prog = Math.min(t.target, t.prog + n);
  if (hooks.fair) hooks.fair(id, n);   // the Fair's weekly tasks count the same things
  if (id === 'pick' && hooks.orders) hooks.orders(n);   // and so do the Greengrocer's orders
}
export const dailyReward = (t) =>
  Math.min(DAILY_MAX_COINS, Math.ceil(t.base * (1 + 0.2 * lvl(G.s.skills, 'f4'))) + Math.min(G.s.daily.streak, 7));
export function claimDaily(i) {
  const t = G.s.daily.tasks[i];
  if (!t || t.claimed || t.prog < t.target) return 0;
  if (!G.s.daily.streakCounted) { G.s.daily.streak++; G.s.daily.streakCounted = true; G.s.bestStreak = Math.max(G.s.bestStreak || 0, G.s.daily.streak); }
  t.claimed = true;
  const r = dailyReward(t);
  G.s.coins += r;
  fillJar(r);
  if (hooks.fair) hooks.fair('daily', 1);
  return r;
}

// ---------- offline progress ----------
// Credits item picking for the time since lastSeen (capped at 8h, at reduced efficiency).
// With a Hired Hauler the potatoes are sold and the field regrows as needed; without one
// the items can only fill the basket.
// How much timed boosts add on average between from and to (ms): boosts is a list of [until, mult].
// Boosts that overlap multiply, exactly as they do while playing.
export function boostShare(from, to, boosts) {
  if (!(to > from)) return 1;
  const cuts = [...new Set([from, to, ...boosts.map((b) => b[0]).filter((u) => u > from && u < to)])].sort((a, b) => a - b);
  let sum = 0;
  for (let k = 0; k + 1 < cuts.length; k++) sum += (cuts[k + 1] - cuts[k]) * boosts.reduce((m, [u, x]) => (u > cuts[k] ? m * x : m), 1);
  return sum / (to - from);
}
// Time away is paid at the farm's normal rates (before the Hired Hauler: half of the Hauler's rate, 2 hours at most; see AWAY in data.js). A Golden Rush, the weather and the merchant's boost
// wait while the game is closed (see pauseTimers), so they don't count; ad, Market Rush and Dig Frenzy
// boosts run on the clock, so they count for the part of the time away they were still on.
// since: when the time away started (the Commune swap passes the other farm's own time).
export function applyOffline(now = Date.now(), since = null) {
  const s = G.s;
  // (the game's start calls ensureDaily and ensureFair first, and those move `maxNow` up to now: the value the save was loaded with is used once, so a
  // cold start pays the time away too. Before build 87 only coming back from the background did.)
  // (the same for coming back from the background: the periodic save and the daily timer keep running while the game is in the background,
  // or fire when the phone wakes it before the resume event, and would move lastSeen and maxNow up to now. markAway freezes them at the time the
  // game went to the background, and that value is used once)
  const seen = since === null && G.seenAtLoad !== undefined ? G.seenAtLoad : since === null && G.seenAtAway !== undefined ? G.seenAtAway : s.maxNow;
  if (since === null) { G.seenAtLoad = undefined; G.seenAtAway = undefined; }
  const last = since !== null ? Number(since) : Math.max(Number(s.lastSeen), seen || 0);
  s.lastSeen = now;
  if (!Number.isFinite(last)) return null;
  // on the Commune farm, time away only counts until farming ends on Saturday night
  const coEnd = onCoFarm() ? farmEnd(s.co.week) : Infinity;
  const elapsed = Math.min(Math.max(0, (Math.min(now, coEnd) - last) / 1000), awayCap());
  if (elapsed < 60) return null;
  const keep = { rush: G.rushUntil, weather: G.weather, merchant: G.merchantUntil, boost: s.boostUntil, market: s.marketUntil, frenzy: s.co ? s.co.frenzyUntil : 0 };
  G.rushUntil = 0; G.weather = null; G.merchantUntil = 0; s.boostUntil = 0; s.marketUntil = 0; if (s.co) s.co.frenzyUntil = 0;
  recalc();
  const to = last + elapsed * 1000;
  const valueShare = boostShare(last, to, [[keep.boost || 0, SHOP.boost.mult], [keep.market || 0, SHOP.coinBoosts[0].mult]]);
  const toolShare = onCoFarm() ? boostShare(last, to, [[keep.frenzy || 0, CO_BOOSTS[0].mult]]) : 1;
  try {
    const r = awayPay(elapsed, G.st.toolRate * toolShare, valueShare);
    if (r && since === null) { s.story.returns++; if (r.amt > 0) s.story.claims++; }   // (the Commune swap passes `since`: not a return)
    return r;
  } finally {
    G.rushUntil = keep.rush; G.weather = keep.weather; G.merchantUntil = keep.merchant; s.boostUntil = keep.boost; s.marketUntil = keep.market; if (s.co) s.co.frenzyUntil = keep.frenzy;
    recalc();
  }
}
function awayPay(full, rate, valueShare) {
  const s = G.s;
  // a long enough absence always gets a Welcome-back popup; when nothing was earned it says why (`none`)
  const nothing = () => (full > AWAY.welcomeSec ? { elapsed: full, amt: 0, cash: 0, hauled: !!G.st.hauler, none: true } : null);
  if (!(rate > 0)) return nothing();
  const eff = (0.5 + 0.15 * lvl(s.skills, 'f3')) * (ownsProduct(SHOP.pro.id) ? SHOP.pro.awayMult : 1) * (1 + hybridBonus('away'));   // Pro Farmer: time away earns double
  // before the Hired Hauler: like a Hauler at half the away rate, for up to 2 hours (the basket is left as it is)
  const half = !G.st.hauler;
  const elapsed = half ? Math.min(full, AWAY.noHaulerHours * 3600) : full;
  const cap = G.st.capacity, trip = G.st.trip;
  const perSec = G.st.dual ? Math.min(rate, cap / (trip / 2)) : cap / (cap / rate + trip);
  let left = perSec * elapsed * eff * (half ? AWAY.noHaulerShare : 1), amt = 0, cash = 0;
  for (let k = 0; k < 200 && left > 1e-9; k++) {
    const def = mapDef(s.map), m = mapState(s.map);
    const bulk = m.clears >= CLEAR_BONUS_MAX;   // the regrow bonus is maxed: all that is left pays the same
    const chunk = bulk ? left : Math.min(left, def.target - m.picked);
    if (!(chunk > 0)) break;
    cash += chunk * valuePerPotato() * valueShare;
    m.picked += chunk; amt += chunk; left -= chunk;
    if (bulk) wholeCrops(m, def);
    checkMap();
  }
  if (!(amt > 0)) return nothing();
  s.cash += cash; s.total += amt; if (onCoFarm()) s.co.pots += amt; else s.runTotal += amt; s.delivered += amt; s.trips += Math.floor(amt / cap);
  dailyAdd('pick', amt); // offline picking counts toward today's challenge
  return { elapsed: full, amt, cash, hauled: true, half };
}

// ---------- save / load ----------
// Returns false only when the write itself failed (storage full or blocked).
export function save() {
  if (!G.ready) return;
  try {
    G.s.lastSeen = G.seenAtAway !== undefined ? G.seenAtAway : Date.now();   // (a save from a timer while the game is in the background must not swallow the time away)
    seenNow(G.s.lastSeen);
    const json = JSON.stringify(G.s);
    try { localStorage.setItem(SAVE_KEY, json); }
    catch (e) {
      // no room: the autosave copies and the backup give way first, because the save itself matters most
      localStorage.removeItem(AUTO_KEY); localStorage.removeItem(SAVE_KEY + '_bak');
      localStorage.setItem(SAVE_KEY, json);
    }
    keepAutosave(json);
    G.saveFails = 0;
    return true;
  } catch (e) {
    // storage full or blocked: after a few misses in a row, tell the player (once until a save works again)
    G.saveFails = (G.saveFails || 0) + 1;
    if (G.saveFails === 3) emit('savefail');
    return false;
  }
}

// ---------- autosaves and save codes ----------
// Besides the save itself, the phone keeps a copy every 10 minutes (the last 3). If the save is
// ever damaged, the game starts from the newest copy that still reads. Settings > Save backup
// can also go back to one of them.
const AUTO_KEY = SAVE_KEY + '_auto', AUTO_EVERY = 10 * 60e3, AUTO_KEEP = 3;
const asSave = (json) => { try { const p = JSON.parse(json); return p && typeof p === 'object' && !Array.isArray(p) && typeof p.look === 'object' ? p : null; } catch (e) { return null; } };
export function autosaves() {
  try {
    const l = JSON.parse(localStorage.getItem(AUTO_KEY) || '[]');
    return Array.isArray(l) ? l.filter((a) => a && typeof a.t === 'number' && typeof a.s === 'string') : [];
  } catch (e) { return []; }
}
function keepAutosave(json, force = false) {
  const list = autosaves(), last = list[list.length - 1];
  if (!force && last && Date.now() - last.t < AUTO_EVERY) return;
  list.push({ t: Date.now(), s: json });
  try { localStorage.setItem(AUTO_KEY, JSON.stringify(list.slice(-AUTO_KEEP))); } catch (e) { /* no room: the save itself matters more */ }
}
// What an autosave or save code holds, for the "are you sure" question
export const saveSummary = (p) => ({ total: Math.max(0, num(p.total)), farm: Math.max(0, Math.floor(num(p.unlockedMax))) + 1, name: typeof p.name === 'string' ? p.name.slice(0, 16) : '' });
// A save code: "SPUD1:" and the save as base64 (UTF-8, so any name survives the trip).
export function exportCode() {
  const json = JSON.stringify({ ...G.s, lastSeen: Date.now() });
  return 'SPUD1:' + btoa(unescape(encodeURIComponent(json)));
}
// Returns the save inside a code, or null if it isn't one.
export function readCode(code) {
  const c = String(code || '').replace(/\s+/g, '');
  if (!c.startsWith('SPUD1:')) return null;
  try { return asSave(decodeURIComponent(escape(atob(c.slice(6))))); } catch (e) { return null; }
}
// Replace this phone's save (from a code or an autosave). The current farm goes into the
// autosaves first, so this can be undone. The page reloads afterwards.
export function replaceSave(p) {
  try {
    keepAutosave(JSON.stringify(G.s), true);
    localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch (e) { return false; }
  G.ready = false; // nothing may overwrite it before the reload
  return true;
}
// Stop writing to storage (used when another tab takes over the game).
export function stopSaving() { G.ready = false; }

const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : d);
const levels = (o) => {
  const out = {};
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { const n = Math.floor(num(v)); if (n > 0) out[k] = n; }
  return out;
};
// Repairs anything in a loaded save that could break the game (bad numbers, out-of-range maps).
// Me > House picks: step numbers, plus '1L'/'1R'-style sides for windows, flower boxes, lanterns
// and shutters. Build 31 saved numbers only: 1 = left window, 3 = left box, 5 = both lanterns,
// 7 = second window with shutters.
const HOUSE_SINGLE = [2, 4, 6, 8, 9, 10, 11, 12];
export function cleanHouse(h) {
  if (!Array.isArray(h)) return null;
  const out = new Set();
  const nums = new Set(h.filter((v) => Number.isInteger(v)));
  for (const v of h) {
    if (typeof v === 'string' && /^[1357][LR]$/.test(v)) out.add(v);
    else if (HOUSE_SINGLE.includes(v)) out.add(v);
    else if (v === 1) out.add('1L');
    else if (v === 3) { out.add('3L'); if (nums.has(7)) out.add('3R'); }
    else if (v === 5) { out.add('5L'); out.add('5R'); }
    else if (v === 7) { out.add('1R'); out.add('7L'); out.add('7R'); }
  }
  return [...out].sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || String(a).localeCompare(String(b)));
}

function validate() {
  const s = G.s, base = newState();
  for (const k of ['cash', 'coins', 'total', 'runTotal', 'delivered', 'trips', 'taps', 'crits', 'coinsFound', 'carried', 'carriedCash', 'lookUnlocks', 'seeds', 'replants', 'bestMap', 'boostUntil', 'marketUntil', 'jar', 'jarLevel', 'rushes', 'bestStreak', 'playTime', 'stuckT', 'maxNow', 'coPicks', 'resetAt'])
    s[k] = Math.max(0, num(s[k]));
  s.coPicks = Math.floor(Math.min(s.coPicks, 60));
  const tc = s.tapCoins;
  s.tapCoins = tc && typeof tc === 'object' && typeof tc.day === 'string' ? { day: tc.day, n: Math.floor(Math.min(1e6, Math.max(0, num(tc.n)))), told: !!tc.told } : null;
  for (const k of ['seed', 'created', 'lastSeen']) s[k] = num(s[k], base[k]);
  s.unlockedMax = Math.max(0, Math.floor(num(s.unlockedMax)));
  s.boostInv = { market: Math.min(999, Math.floor(Math.max(0, num((s.boostInv || {}).market)))), warp: Math.min(999, Math.floor(Math.max(0, num((s.boostInv || {}).warp)))) };
  if (!s.ach || typeof s.ach !== 'object') s.ach = {};
  if (!s.cal || typeof s.cal !== 'object' || typeof s.cal.day !== 'string') s.cal = { day: '', n: 0 };
  s.cal.n = Math.max(0, Math.floor(num(s.cal.n)));
  s.tut = Math.floor(num(s.tut));
  if (s.tut >= TUT_STEPS) s.tut = TUT_DONE;   // builds up to 85 left a finished guided start at 6, which hid the goal bar and What's new
  s.seeds = Math.floor(s.seeds); s.replants = Math.floor(s.replants);
  s.bestMap = Math.max(Math.floor(s.bestMap), s.co && s.co.active ? 0 : s.unlockedMax);
  validateCo();
  s.runTotal = Math.min(s.runTotal, s.total);
  s.map = Math.min(s.unlockedMax, Math.max(0, Math.floor(num(s.map))));
  s.upg = levels(s.upg); s.tools = levels(s.tools); s.tune = levels(s.tune); s.skills = levels(s.skills);
  const maps = {};
  if (s.maps && typeof s.maps === 'object') for (const [k, m] of Object.entries(s.maps)) {
    const i = Math.floor(num(k, -1));
    if (i < 0 || i > s.unlockedMax || !m) continue;
    maps[i] = { picked: Math.max(0, Math.min(num(m.picked), mapDef(i).target)), clears: Math.max(0, Math.floor(num(m.clears))) };
  }
  s.maps = maps;
  if (typeof s.name !== 'string' || !s.name.trim()) s.name = base.name;
  s.name = s.name.slice(0, 16);
  if (s.name !== base.name && !checkName(s.name).ok) s.name = base.name;   // names from before the filter are checked too
  validatePets();
  s.fair = cleanFair(s.fair);
  validateTreats();
  s.heir = cleanHeir(s.heir, HEIRLOOMS.map((h) => h.id));
  s.story = cleanStory(s.story);
  s.paid = Array.isArray(s.paid) ? s.paid.filter((x) => typeof x === 'string').slice(-PAID_KEEP) : [];
  s.orders = cleanOrders(s.orders);
  s.fairIntro = !!s.fairIntro;
  const fs = s.fairSummary;
  s.fairSummary = fs && typeof fs === 'object' && Number.isFinite(+fs.season) ? { season: Math.floor(+fs.season), free: Math.max(0, Math.floor(num(fs.free))), paid: Math.max(0, Math.floor(num(fs.paid))), coins: Math.max(0, Math.floor(num(fs.coins))), treats: Math.max(0, Math.floor(num(fs.treats))), looks: Array.isArray(fs.looks) ? fs.looks.filter((x) => typeof x === 'string').slice(0, 10) : [] } : null;
  const gd = s.guide && typeof s.guide === 'object' ? s.guide : {};
  s.guide = { step: [0, 1, 2, 3, 9].includes(gd.step) ? gd.step : 0, until: Math.max(0, num(gd.until)) };
  const st = s.settings;
  for (const k of ['master', 'music', 'sfx']) st[k] = Math.min(1, Math.max(0, num(st[k], base.settings[k])));
  st.muted = !!st.muted;
  st.numbers = st.numbers === 'sci' ? 'sci' : 'letters';
  st.daynight = st.daynight !== false; st.contrast = !!st.contrast;
  st.haptics = st.haptics !== false;
  st.immersive = st.immersive !== false;
  st.battery = st.battery === true;
  st.textSize = [1, 1.15, 1.3].includes(num(st.textSize, 1)) ? num(st.textSize, 1) : 1;
  st.manager = st.manager !== false;
  if (typeof st.lang !== 'string') st.lang = 'auto';
  s.house = cleanHouse(s.house);
  const d = s.daily;
  if (!Array.isArray(d.tasks)) d.tasks = [];
  d.tasks = d.tasks.filter((t) => t && typeof t.id === 'string' && Number.isFinite(+t.target) && +t.target > 0);
  d.streak = Math.max(0, Math.floor(num(d.streak)));
  if (typeof d.day !== 'string') d.day = '';
}

function validatePets() {
  const s = G.s, src = s.pets && typeof s.pets === 'object' ? s.pets : {};
  s.pets = {};
  for (const val of PET_VALS) {
    const p = src[val];
    if (!p || typeof p !== 'object') continue;
    const base = basePetInfo(val), up = RARITY_ORDER.indexOf(p.rarity) > RARITY_ORDER.indexOf(base.rarity) ? p.rarity : null;   // a saved rarity must be above the one the pet was made with
    const rarity = up || base.rarity, sk = {};
    for (const id of petSkillsAt(val, rarity)) { const n = Math.min(rarity === 'mythical' ? MAX_SKILL_LEVEL : PET_SKILL_MAX, Math.max(0, Math.floor(num((p.sk || {})[id])))); if (n) sk[id] = n; }
    const q = { xp: Math.max(0, num(p.xp)), lvl: Math.min(999, Math.max(1, Math.floor(num(p.lvl, 1)))), sk, name: typeof p.name === 'string' && checkName(p.name).ok ? checkName(p.name).name : '', renames: Math.max(0, Math.floor(num(p.renames))) };
    if (up) q.rarity = up;
    // points can't be spent twice: an odd save loses skill levels rather than gaining them (levels past the cap cost Treats, not points)
    while (pointLevels(q.sk) + q.renames > q.lvl - 1) { const k = Object.keys(q.sk).find((x) => q.sk[x] > 0 && q.sk[x] <= PET_SKILL_MAX) || Object.keys(q.sk).find((x) => q.sk[x] > 0); if (!k) { q.renames = Math.max(0, q.lvl - 1); break; } q.sk[k] = Math.min(q.sk[k], PET_SKILL_MAX) - 1; if (!q.sk[k]) delete q.sk[k]; }
    s.pets[val] = q;
  }
  const g = s.petGames;
  s.petGames = g && typeof g === 'object' && typeof g.day === 'string' ? { day: g.day, n: Math.max(0, Math.floor(num(g.n))) } : { day: '', n: 0 };
  // best score per game; an old save has one number, the Vole Patrol best
  const pb = typeof s.petBest === 'number' ? { voles: s.petBest } : s.petBest && typeof s.petBest === 'object' ? s.petBest : {};
  s.petBest = {};
  for (const id of MINI_IDS) { const n = Math.max(0, Math.floor(num(pb[id]))); if (n) s.petBest[id] = n; }
  s.reported = Array.isArray(s.reported) ? s.reported.filter((x) => typeof x === 'string').slice(-200) : [];
  s.petsKept = Array.isArray(s.petsKept) ? s.petsKept.filter((v) => PET_VALS.includes(v)) : null;
}
// Treats: what was earned comes from the Fair Pass claims. A save that spent more than it earned loses the extra (skill levels
// past the cap first, then rarity upgrades), so editing a save can't make Treats.
function validateTreats() {
  const s = G.s;
  s.treats = cleanTreats(s.treats);
  syncTreats();
  for (let guard = 0; guard < 1e5 && s.treats.used > s.treats.got; guard++) {
    const over = Object.keys(s.pets).flatMap((v) => Object.keys(s.pets[v].sk).filter((id) => s.pets[v].sk[id] > PET_SKILL_MAX).map((id) => [v, id]));
    if (over.length) { const [v, id] = over[over.length - 1]; s.pets[v].sk[id]--; }
    else {
      const v = Object.keys(s.pets).reverse().find((x) => s.pets[x].rarity);
      if (!v) break;
      const p = s.pets[v], i = RARITY_ORDER.indexOf(p.rarity) - 1;
      if (RARITY_ORDER[i] === basePetInfo(v).rarity) delete p.rarity; else p.rarity = RARITY_ORDER[i];
      const keep = new Set(petSkillsAt(v, p.rarity || basePetInfo(v).rarity));
      for (const id of Object.keys(p.sk)) if (!keep.has(id)) delete p.sk[id];
    }
    syncTreats();
  }
}
// (the cloud merge calls this after taking Treat upgrades from another copy of the save)
export function sanitizePets() { validatePets(); validateTreats(); }
// Commune data from a save: anything odd is dropped rather than trusted.
function validateCo() {
  const s = G.s;
  const h = s.hybrid && typeof s.hybrid === 'object' ? s.hybrid : {};
  s.hybrid = {};
  for (const k of HYBRID) if (h[k.id]) s.hybrid[k.id] = Math.min(HYBRID_MAX, Math.max(0, Math.floor(num(h[k.id]))));
  s.coWins = Math.max(0, Math.floor(num(s.coWins)));
  const c = s.co;
  if (!c || typeof c !== 'object' || !c.group || !Array.isArray(c.group.members) || !c.other || typeof c.other !== 'object') { s.co = null; return; }
  const o = c.other, f = freshCoFarm();
  for (const k of ['cash', 'carried', 'carriedCash']) o[k] = Math.max(0, num(o[k]));
  c.active = !!c.active; c.settled = !!c.settled;
  if (!c.result || typeof c.result !== 'object') c.result = null;
  // other is the Commune farm while the player is home, and the home farm while on the Commune farm:
  // only the Commune farm stops at level 100 (home farms have no top)
  o.unlockedMax = Math.max(0, Math.floor(num(o.unlockedMax)));
  if (!c.active) o.unlockedMax = Math.min(CO.maxLevel, o.unlockedMax);
  o.map = Math.min(o.unlockedMax, Math.max(0, Math.floor(num(o.map))));
  for (const k of ['upg', 'tools', 'tune']) o[k] = levels(o[k]);
  if (!o.maps || typeof o.maps !== 'object') o.maps = {};
  for (const k of Object.keys(f)) if (o[k] === undefined) o[k] = f[k];
  if (c.active) { s.unlockedMax = Math.min(s.unlockedMax, CO.maxLevel); s.map = Math.min(s.map, s.unlockedMax); }
  for (const k of ['pots', 'week', 'frenzyUntil', 'otherSeen', 'picks', 'joined', 'playT']) c[k] = Math.max(0, num(c[k]));
  c.picks = Math.floor(Math.min(c.picks, 52));
  c.petBonus = Math.min(1, Math.max(0, num(c.petBonus)));   // the team's pet bonus is rebuilt within seconds (coCheck); a damaged value must not poison it
  if (!Array.isArray(c.inbox)) c.inbox = [];
  if (!Array.isArray(c.voted)) c.voted = [];
  if (!c.gifts || typeof c.gifts !== 'object') c.gifts = { frenzy: 0, sack: 0 };
  if (!c.sent || typeof c.sent !== 'object') c.sent = { day: 0, free: 0, paid: 0 };
}
export function load(build = 0) {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { /* ignore */ }
  const base = newState();
  G.s = base; G.newerSave = undefined;
  // An empty value is a save that was cut off completely, not "no save". A missing value with autosaves still there
  // means the farm's main key went missing: the autosaves are the farm.
  let p = raw === null || raw === '' ? null : asSave(raw);
  if (!p && (raw !== null || autosaves().length)) {
    // keep the unreadable save instead of overwriting it
    if (raw) { try { localStorage.setItem(SAVE_KEY + '_bak', raw); } catch (e) { /* ignore */ } }
    // damaged: start from the newest autosave that still reads (the damaged one is kept as _bak)
    const list = autosaves();
    for (let i = list.length - 1; i >= 0 && !p; i--) { p = asSave(list[i].s); if (p) G.restoredFrom = list[i].t; }
    if (!p) G.saveLost = true;   // nothing readable: a new farm starts, and main.js says so
  }
  if (p) {
    // A save written by a newer build (cloud restore, save code, sideloaded older build): this build may drop fields it doesn't know
    // inside the parts it cleans, so the newer save is copied once, untouched, before this build can write over it.
    if (build > 0 && num(p.seenBuild) > build) {
      G.newerSave = num(p.seenBuild);
      try { if (localStorage.getItem(SAVE_KEY + '_newer') === null) localStorage.setItem(SAVE_KEY + '_newer', G.restoredFrom ? JSON.stringify(p) : raw); } catch (e) { /* ignore */ }
    }
    G.s = { ...base, ...p, look: { ...base.look, ...p.look }, settings: { ...base.settings, ...p.settings }, daily: { ...base.daily, ...p.daily } };
    try { migrate(p); } catch (e) { /* keep going with what loaded */ }
    validate();
    if (p.story === undefined) storyCheck(-1);   // a save from before the log: what it already did has no time
    G.seenAtLoad = G.s.maxNow;
  }
  loadIap();
  reconcileOrders();
  sanitizeLook();
  setNumberStyle(G.s.settings.numbers);
  recalc();
  mapState(G.s.map);
  G.ready = true;
  return raw !== null || !!G.restoredFrom;
}
// ---------- purchases ledger ----------
// Kept apart from the game save so "Reset all progress" keeps bought cosmetics and never lets a
// coin purchase be credited twice. Holds no personal data: product ids and Google order ids only.
export const IAP_KEY = 'spudillion_iap_v1';
G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } };
export function loadIap() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(IAP_KEY) || 'null'); } catch (e) { p = null; }
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(-LEDGER_MAX) : []);
  G.iap = {
    owned: arr(p && p.owned), credited: arr(p && p.credited), firstUsed: arr(p && p.firstUsed), passes: arr(p && p.passes).filter((x) => /^\d+:.+/.test(x)),
    ads: p && p.ads && typeof p.ads.day === 'string' ? { day: p.ads.day, count: Math.max(0, Math.floor(num(p.ads.count))) } : { day: '', count: 0 },
    synced: !!(p && p.synced),
  };
}
export function saveIap() { try { localStorage.setItem(IAP_KEY, JSON.stringify(G.iap)); } catch (e) { /* ignore */ } }
export const ownsProduct = (id) => G.iap.owned.includes(id);
// Mark cosmetics as owned (from a purchase or from the store's records). Returns true if anything was new.
export function grantProducts(ids) {
  let changed = false;
  for (const id of ids) if (!G.iap.owned.includes(id)) { G.iap.owned.push(id); changed = true; }
  if (changed) { saveIap(); recalc(); } // the Starter Pack changes cash per potato
  return changed;
}
// First time the store's purchase history is read on this install: consumables in it (coin packs,
// Spud Jars) were already credited on the phone that bought them, so only remember them.
// Without this, reinstalling the game would hand out every coin pack again.
export function syncLedger(txIds) {
  if (G.iap.synced) return false;
  for (const id of txIds) if (id && !G.iap.credited.includes(id)) G.iap.credited.push(id);
  if (G.iap.credited.length > LEDGER_MAX) G.iap.credited.splice(0, G.iap.credited.length - LEDGER_MAX);
  G.iap.synced = true; saveIap();
  return true;
}
// An order is credited exactly once, even if the phone dies between two writes. The coins and the order id go into the SAVE in one
// write (G.s.paid); only then is the ledger written. So after a death:
//   before the save write: nothing was kept, and the store's history credits the order again at the next start (once);
//   between the two writes: the save has coins and id, the ledger lacks the id; reconcileOrders() copies it into the ledger at the next start.
// (Before build 89 the ledger was written first: a death in between marked the order credited with no coins in the save.)
const isCredited = (id) => G.iap.credited.includes(id) || (Array.isArray(G.s.paid) && G.s.paid.includes(id));
function rememberOrder(id) {
  G.s.paid = [...(Array.isArray(G.s.paid) ? G.s.paid : []), id].slice(-PAID_KEEP);
  const saved = save();
  if (!G.iap.credited.includes(id)) G.iap.credited.push(id);
  if (G.iap.credited.length > LEDGER_MAX) G.iap.credited.splice(0, G.iap.credited.length - LEDGER_MAX);
  if (saved !== false) saveIap();   // if the save could not be written, the ledger is not either: the store's history pays the order at the next start
}
export function reconcileOrders() {
  let changed = false;
  for (const id of Array.isArray(G.s.paid) ? G.s.paid : []) if (!G.iap.credited.includes(id)) { G.iap.credited.push(id); changed = true; }
  if (G.iap.credited.length > LEDGER_MAX) G.iap.credited.splice(0, G.iap.credited.length - LEDGER_MAX);
  if (changed) saveIap();
  return changed;
}
// Spud Jar bought: pay out what's in it (with its level bonus), once per Google transaction.
export function creditJar(transactionId) {
  if (!transactionId || isCredited(transactionId)) return 0;
  const coins = jarPayout();
  G.s.coins += coins; G.s.jar = 0; G.s.jarLevel = (G.s.jarLevel || 0) + 1;
  rememberOrder(transactionId);
  return coins;
}
// Coin pack bought: credit it once per Google transaction. Returns the coins added (0 if already credited).
export function creditCoinPurchase(productId, transactionId) {
  const pack = SHOP.coinPacks.find((p) => p.id === productId || firstId(p.id) === productId);
  if (!pack || !transactionId || isCredited(transactionId)) return 0;
  if (productId === firstId(pack.id) && !G.iap.firstUsed.includes(pack.id)) G.iap.firstUsed.push(pack.id);
  G.s.coins += pack.coins;
  rememberOrder(transactionId);
  return pack.coins;
}
// Fair Pass bought (or found again in the store's history): it applies to one season, and is credited once per Google order.
// passes holds 'season:order id', so a restore or a cloud merge can never give a season's pass twice or to another season.
const passList = () => (G.iap.passes = Array.isArray(G.iap.passes) ? G.iap.passes : []);   // (older ledgers and the tests' own have none)
export const passOwned = (season) => passList().some((x) => x.startsWith(`${season}:`));
export function creditPass(season, orderId) {
  if (!orderId || !(season >= 1) || G.iap.credited.includes(orderId) || passList().some((x) => x.endsWith(`:${orderId}`))) return false;
  G.iap.credited.push(orderId);
  if (G.iap.credited.length > LEDGER_MAX) G.iap.credited.splice(0, G.iap.credited.length - LEDGER_MAX);
  if (!passOwned(season)) passList().push(`${season}:${orderId}`);   // a second pass for the same season is an extra order: nothing more to give
  saveIap();
  return true;
}
// The 10%-off first purchase is offered once per pack.
export const firstDiscountAvailable = (packId) => !G.iap.firstUsed.includes(packId);
export function markFirstUsed(packId) { if (!G.iap.firstUsed.includes(packId)) { G.iap.firstUsed.push(packId); saveIap(); } }
// Rewarded ads: SHOP.adsPerDay per local day, SHOP.adCoins each.
export function adsLeftToday() {
  const day = today();
  return G.iap.ads.day === day ? Math.max(0, SHOP.adsPerDay - G.iap.ads.count) : SHOP.adsPerDay;
}
// Uses one of today's ads (every kind of rewarded ad shares the daily cap). False if none are left.
export function useAd() {
  if (adsLeftToday() <= 0) return false;
  const day = today();
  if (G.iap.ads.day !== day) G.iap.ads = { day, count: 0 };
  G.iap.ads.count++;
  saveIap();
  return true;
}
export function creditAdReward() {
  if (!useAd()) return 0;
  G.s.coins += SHOP.adCoins;
  saveIap(); save();
  return SHOP.adCoins;
}

// Older saves: secret locations were replaced by hidden coins, and sound on/off by volume settings.
function migrate(p) {
  const s = G.s;
  if (p.settings && p.settings.sound === false && p.settings.muted === undefined) s.settings.muted = true;
  delete s.settings.sound;
  if (s.maps && typeof s.maps === 'object') for (const k of Object.keys(s.maps)) if (s.maps[k]) delete s.maps[k].secrets;
  for (const t of Array.isArray(s.daily.tasks) ? s.daily.tasks : []) if (t && t.id === 'secret') { t.id = 'coin'; t.text = 'Find 1 hidden Skill Coin while digging'; }
  // coins were renamed Skill Coins: refresh the stored challenge text
  for (const t of Array.isArray(s.daily.tasks) ? s.daily.tasks : []) if (t && t.id === 'coin') t.text = `Find ${t.target} hidden Skill Coin${t.target === 1 ? '' : 's'} while digging`;
  if (p.lookUnlocks === undefined) s.lookUnlocks = unlockedCount();
  if (p.runTotal === undefined) s.runTotal = num(p.total); // saves from before Replant: this is their first run
  if (p.tut === undefined && num(p.taps) > 0) s.tut = 99; // existing players skip the guided start
}
// Reset all progress (Settings). Starts the farm over but keeps what isn't farm progress: the name,
// settings, achievements already claimed and Replant tier rewards. Shop purchases live in their own
// ledger, so bought outfits, items and themes stay too. Looks unlocked by picking potatoes go back
// to locked (sanitizeLook takes off anything no longer unlocked).
export const RESET_KEEPS = ['petsKept', 'pets', 'treats', 'petGames', 'petBest', 'reported', 'co', 'hybrid', 'coWins', 'coPicks', 'maxNow', 'daily', 'cal', 'tapCoins', 'name', 'settings', 'look', 'replants', 'ach', 'seen', 'tut', 'seenIntro', 'reviewAsked', 'created', 'playTime', 'seenBuild', 'holdTip', 'fair', 'fairSummary', 'fairIntro', 'guide', 'story'];
export function resetSave() {
  if (onCoFarm()) { const c = G.s.co; for (const k of CO_FIELDS) { const v = G.s[k]; G.s[k] = c.other[k]; c.other[k] = v; } c.active = false; }
  const old = G.s;
  try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(AUTO_KEY); } catch (e) { /* ignore */ }
  G.s = newState();
  for (const k of RESET_KEEPS) if (old && old[k] !== undefined) G.s[k] = old[k];
  G.haul = null; sanitizeLook(); recalc(); mapState(0); G.ready = true;
}
