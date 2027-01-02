// Headless economy check: a simple bot plays and we print when each map unlocks.
import assert from 'node:assert/strict';
import * as D from '../js/data.js?v=89';
import { decide, mergeIap, parseCloud, cloudPayload } from '../js/cloud.js?v=89';
import { initAlerts, hasAlert, markSeen } from '../js/alerts.js?v=89';
import { calReady, claimCal, startWeather, merchantDeal, managerBuy, patAnimal, syncLedger, creditJar, fillJar, addBoost, boostLeft, achState, claimAch, replant, replantReady, seedsFor, REPLANT_AT, startRush, rushLeft, suggestedUpgrade, buySkill, skillState, creditCoinPurchase, grantProducts, ownsProduct, firstDiscountAvailable, adsLeftToday, creditAdReward, isUnlocked, loadIap, setMap, G, newState, recalc, tick, tap, startHaul, buyTool, buyUpgrade, tuneTool, isFull, mapState, pick, applyOffline, load, save, valuePerPotato, TRIP_MIN, cleanHouse, resetSave, buyCoinBoost, useCoinBoost, marketLeft } from '../js/state.js?v=89';

// data sanity
for (let i = 0; i < 300; i++) {
  const m = D.mapDef(i);
  assert.ok(m.name && m.pal.g1, `map ${i} palette`);
}
assert.notEqual(D.mapDef(40).name, D.mapDef(41).name);

// every look option is either free or in the unlock list exactly once
const keys = new Set();
for (const slot of Object.keys(D.SLOT_KEY)) D.LOOK_OPTS[slot].forEach((o, i) => keys.add(D.lookKey(slot, typeof D.DEFAULT_LOOK[slot] === 'number' ? i : o)));
for (const k of keys) assert.equal([D.FREE_KEYS.has(k), D.UNLOCKS.some((u) => u.key === k), D.PREMIUM.has(k), !!D.prestigeFor(...k.split(':')), D.CO_OUTFITS.some((o) => k === 'outfit:' + o.id), D.FARM_PETS.some((p) => k === 'pet:' + p.val), D.FAIR_LOOK_BY_KEY.has(k)].filter(Boolean).length, 1, `exactly one way to get ${k}`);
assert.equal(D.PRESTIGE_ITEMS.length, 100); assert.equal(new Set(D.PRESTIGE_ITEMS.map((i) => i.slot + i.val)).size, 100, '100 different prestige rewards');
for (const k of D.PREMIUM.keys()) assert.equal(D.unlockAt(...k.split(':')), Infinity, `${k} is shop-only`);
assert.equal(new Set(D.UNLOCKS.map((u) => u.key)).size, D.UNLOCKS.length, 'no duplicate unlocks');
for (const u of D.UNLOCKS) assert.ok(D.unlockName(u.key), `name for ${u.key}`);
console.log('look unlocks:', D.UNLOCKS.length, 'first at', D.UNLOCKS[0].at, 'last at', D.UNLOCKS.at(-1).at);

// cloud saves: decision rules, purchase merge and payload round trip
{
  G.s = newState(); G.iap = { owned: ['item_eyepatch'], credited: ['GPA.1'], firstUsed: [], ads: { day: '2027-01-01', count: 3 } };
  G.s.total = 500; G.s.seenIntro = true;
  const round = parseCloud(cloudPayload());
  assert.equal(round.total, 500); assert.deepEqual(round.iap.owned, ['item_eyepatch']);
  assert.equal(parseCloud('not json'), null); assert.equal(parseCloud('{"save":5}'), null);
  assert.equal(decide(null, true), 'keep');
  const cs = (save) => ({ total: save.total, save });
  G.s.runTotal = 500;
  assert.equal(decide(cs({ total: 900, runTotal: 900 }), true), 'ask', 'cloud further along: ask');
  assert.equal(decide(cs({ total: 100, runTotal: 100 }), true), 'keep', 'phone further along: keep');
  // further along = Replants, then the best farm; Commune potatoes in total don't count, and big numbers still compare
  assert.equal(decide(cs({ total: 1e30, runTotal: 100, co: { active: false, other: { unlockedMax: 99 }, pots: 1e30 } }), true), 'keep', 'a Commune week is not progress');
  assert.equal(decide(cs({ total: 1, replants: 1, runTotal: 1 }), true), 'ask', 'a Replant beats potatoes');
  { const p0 = G.s.pets, w0 = G.s.coWins; G.s.pets = {}; G.s.coWins = 0;
    assert.equal(decide(cs({ total: 500, runTotal: 500 }), true), 'keep', 'identical saves: keep');
    assert.equal(decide(cs({ total: 500, runTotal: 500, coWins: 2 }), true), 'ask', 'equal farms, cloud has more Commune wins: ask');
    assert.equal(decide(cs({ total: 500, runTotal: 500, pets: { pet10: { xp: 5, lvl: 4 } } }), true), 'ask', 'equal farms, cloud has more pet levels: ask');
    G.s.pets = { pet10: { xp: 5, lvl: 9 } }; G.s.coWins = 3;
    assert.equal(decide(cs({ total: 500, runTotal: 500, coWins: 2, pets: { pet10: { xp: 5, lvl: 4 } } }), true), 'keep', 'this phone has more wins and pets: keep');
    G.s.pets = p0; G.s.coWins = w0; }
  const Cl0 = await import('../js/cloud.js?v=89');
  assert.ok(Cl0.progressOf({ replants: 3, bestMap: 40, runTotal: 1e40 }) > Cl0.progressOf({ replants: 3, bestMap: 40, runTotal: 1e39 }), 'huge totals still compare');
  assert.ok(Cl0.progressOf({ replants: 1e6, bestMap: 999, runTotal: 1e300 }) < 2 ** 53, 'fits in Play Games progress');
  assert.equal(decide({ total: 900 }, false), 'restore', 'new phone: restore');
  assert.equal(decide({ total: 0 }, false), 'keep', 'empty cloud save is ignored');
  const m = mergeIap(G.iap, { owned: ['season_easter'], credited: ['GPA.2', 'GPA.1'], firstUsed: ['coins_120'], ads: { day: '2027-01-01', count: 5 } });
  assert.deepEqual(m.owned.sort(), ['item_eyepatch', 'season_easter']);
  assert.deepEqual(m.credited.sort(), ['GPA.1', 'GPA.2'], 'credited orders combine so nothing is credited twice');
  assert.deepEqual(m.firstUsed, ['coins_120']); assert.equal(m.ads.count, 5);
  assert.equal(mergeIap({ synced: true }, {}).synced, true, 'a restore keeps "store history already read"');
  assert.deepEqual(mergeIap(G.iap, null).owned, ['item_eyepatch']);
  loadIap();
  console.log('cloud save rules: ok');
}

// Replant: locked before the unlock farm, keeps the right things, seeds boost hands, tools and basket
{
  G.s = newState(); G.haul = null; recalc();
  G.s.runTotal = G.s.total = 1e20; G.s.unlockedMax = REPLANT_AT - 1;
  assert.equal(replantReady(), false, 'locked before the unlock farm');
  G.s.unlockedMax = REPLANT_AT + 2; G.s.map = REPLANT_AT; G.s.cash = 1e9; G.s.coins = 77; G.s.skills = { h1: 2 };
  G.s.tools = { pitchfork: 10 }; G.s.upg = { basket: 5, hauler: 1 }; G.s.look.hat = 'cap'; recalc();
  const hand0 = G.st.handPower, cap0 = G.st.capacity;
  const gain = replant();
  assert.equal(gain, seedsFor(1e20)); assert.equal(G.s.seeds, gain); assert.equal(G.s.replants, 1);
  assert.deepEqual([G.s.cash, G.s.map, G.s.unlockedMax, G.s.runTotal], [0, 0, 0, 0]);
  assert.deepEqual([G.s.tools, G.s.upg], [{}, {}]);
  assert.equal(G.s.coins, 77); assert.deepEqual(G.s.skills, { h1: 2 }); assert.equal(G.s.total, 1e20); assert.equal(G.s.look.hat, 'cap');
  assert.equal(G.s.bestMap, REPLANT_AT + 2);
  assert.ok(G.st.handPower > hand0 && G.st.seedMult === 1 + 0.1 * gain, 'seeds boost hand digs');
  assert.ok(G.st.capacity > 20, 'seeds boost the basket');
  assert.equal(replant(), 0, 'cannot replant again straight away');
  assert.equal(isUnlocked('back', 'cape0'), true, 'tier 1 reward unlocked'); assert.equal(isUnlocked('pet', 'pet0'), false, 'tier 2 reward still locked');
  console.log('replant rules: ok,', gain, 'seeds for 1e20 potatoes');
}

// Coin boosts, Pro Farmer and the master skills (25 Replants)
{
  G.s = newState(); G.iap = { owned: [], credited: [], firstUsed: [], ads: { day: '', count: 0 } }; G.s.tools = { pitchfork: 20 }; recalc();
  G.s.coins = 100;
  const v0 = G.st.valueMult;
  assert.ok(buyCoinBoost('market') && buyCoinBoost('warp'));
  assert.equal(G.s.coins, 60);
  assert.ok(useCoinBoost('market') > 0);
  assert.ok(Math.abs(G.st.valueMult - v0 * 3) < 1e-9, 'Market Rush: cash x3');
  assert.equal(useCoinBoost('market'), 0, 'none left');
  G.s.boostInv.market = 9; for (let i = 0; i < 9; i++) useCoinBoost('market');
  assert.ok(marketLeft() <= 120 * 60 + 1, 'Market Rush stacks to 2 hours at most');
  const c0 = G.s.cash; assert.ok(useCoinBoost('warp') > 0 && G.s.cash > c0, 'Time Warp pays out');
  // Pro Farmer doubles what tools dig while away
  G.s = newState(); G.iap = { owned: [], credited: [], firstUsed: [], ads: { day: '', count: 0 } }; G.s.tools = { pitchfork: 20 }; G.s.upg = { hauler: 1 }; recalc();
  G.s.lastSeen = Date.now() - 3600e3; const a = applyOffline().amt;
  G.s = newState(); G.iap = { owned: ['pro_farmer'], credited: [], firstUsed: [], ads: { day: '', count: 0 } }; G.s.tools = { pitchfork: 20 }; G.s.upg = { hauler: 1 }; recalc();
  G.s.lastSeen = Date.now() - 3600e3; const b = applyOffline().amt;
  assert.ok(Math.abs(b - 2 * a) / a < 1e-6, 'Pro Farmer doubles away digging');
  assert.ok(D.COSMETIC_PRODUCTS.some((p) => p.id === 'pro_farmer'), 'Pro Farmer is a product');
  // master skills open after 25 Replants
  G.s.replants = 1; assert.equal(skillState('L1').unlocked, true); assert.equal(skillState('M1').unlocked, false);
  G.s.replants = 25; assert.equal(skillState('M1').unlocked, true);
}
// daily shop: rotates at 00:00 AEST, every offer appears once per cycle, only on its day
{
  const day0 = Date.UTC(2027, 0, 5, 14, 0, 0); // 00:00 AEST on 6 Jan 2027
  const before = day0 - 1000, after = day0 + 1000;
  assert.notEqual(D.dailyTheme(before).id, D.dailyTheme(after).id, 'new theme at midnight AEST');
  assert.equal(D.dailyItems(after).length, D.DAILY_ITEM_SLOTS, 'three farmer items a day');
  assert.ok(!D.dailyItems(before).some((p) => D.dailyItems(after).some((q) => q.id === p.id)), 'new items at midnight AEST');
  assert.equal(D.dailyEnds(before), day0);
  const seenT = new Set(), seenI = new Set();
  for (let d = 0; d < 28; d++) { const t = after + d * 86400e3; seenT.add(D.dailyTheme(t).id); D.dailyItems(t).forEach((p) => seenI.add(p.id)); }
  assert.equal(seenT.size, 12, 'the 12 undated themes rotate'); assert.equal(seenI.size, 28);
  assert.ok(![...seenT].includes('dtheme_lunar') && ![...seenT].includes('dtheme_solstice'), 'dated themes are not in the rotation');
  // Lunar New Year 2027 is 6 Feb: on sale 23 Jan 00:00 AEST to the end of 7 Feb
  const aestMid = (y, m, d) => Date.UTC(y, m - 1, d) - 10 * 3600e3;
  assert.equal(D.productAvailable('dtheme_lunar', aestMid(2027, 1, 23) - 1), false);
  assert.equal(D.productAvailable('dtheme_lunar', aestMid(2027, 1, 23)), true);
  assert.equal(D.productAvailable('dtheme_lunar', aestMid(2027, 2, 8) - 1), true, 'still on sale the day after');
  assert.equal(D.productAvailable('dtheme_lunar', aestMid(2027, 2, 8)), false);
  // Winter Solstice 21 June: 7 June to the end of 22 June
  assert.equal(D.productAvailable('dtheme_solstice', aestMid(2027, 6, 7)), true);
  assert.equal(D.productAvailable('dtheme_solstice', aestMid(2027, 6, 23)), false);
  assert.equal(D.productAvailable('dtheme_solstice', aestMid(2027, 6, 6)), false);
  const today = D.dailyItems(after)[0].id;
  assert.equal(D.productAvailable(today, after), true); assert.equal(D.productAvailable(today, after + 86400e3), false, 'gone the next day');
  // owned offers are skipped: the next ones in the rotation take their place, and an owned one is never on sale
  {
    const owned = new Set(D.dailyItems(after).slice(0, 2).map((p) => p.id)), owns = (id) => owned.has(id);
    const list = D.dailyItems(after, owns);
    assert.equal(list.length, D.DAILY_ITEM_SLOTS); assert.ok(list.every((p) => !owned.has(p.id)), 'owned items are not offered');
    assert.equal(list[0].id, D.dailyItems(after)[2].id, 'the next item moves up');
    assert.equal(D.productAvailable(today, after, owns), false);
    const all = (id) => id !== D.DAILY_ITEMS[5].id;
    assert.deepEqual(D.dailyItems(after, all).map((p) => p.id), [D.DAILY_ITEMS[5].id], 'only unowned items, even if fewer than three');
    assert.deepEqual(D.dailyItems(after, () => true), [], 'nothing left to offer');
    const ot = D.dailyTheme(after).id;
    assert.notEqual(D.dailyTheme(after, (id) => id === ot).id, ot, 'an owned theme is skipped');
    assert.equal(D.dailyTheme(after, () => true), null);
  }
  for (const p of [...D.DAILY_THEMES, ...D.DAILY_ITEMS]) for (const g of p.grants) {
    const [slot, v] = g.split(':'); const val = /^\d+$/.test(v) ? +v : v;
    assert.ok(typeof D.DEFAULT_LOOK[slot] === 'number' ? val < D.LOOK_OPTS[slot].length : D.LOOK_OPTS[slot].includes(val), `${g} is a real look option`);
    assert.equal(D.PREMIUM.get(D.lookKey(slot, val)), p.id, `${g} only from ${p.id}`);
  }
  // seasonal windows (AEST)
  assert.equal(D.productAvailable('season_christmas', Date.UTC(2026, 11, 10, 13, 59)), false);
  assert.equal(D.productAvailable('season_christmas', Date.UTC(2026, 11, 10, 14, 0)), true);
  assert.equal(D.productAvailable('season_christmas', Date.UTC(2026, 11, 25, 14, 0)), false);
  console.log('daily shop and seasonal windows: ok');
}

// tab alerts: nothing alerts on first run; new unlocks and new daily challenges alert until seen
{
  G.s = newState(); recalc(); G.s.total = 0; delete G.s.seen;
  initAlerts();
  assert.equal(hasAlert('me:clothes'), false); assert.equal(hasAlert('daily:today'), false);
  G.s.total = 1e6; // unlocks caps, dyes and more
  assert.equal(hasAlert('me:clothes'), true, 'new clothes unlocked');
  markSeen('me:clothes'); assert.equal(hasAlert('me:clothes'), false, 'cleared once seen');
  G.s.daily = { day: 'other', tasks: [], streak: 0, streakCounted: false };
  assert.equal(hasAlert('daily:today'), true, 'new daily challenges');
  console.log('tab alerts: ok');
}

// late game: Legend skills open after a Replant with no cap; Golden Rush x5 tools and basket for 60 s
{
  G.s = newState(); G.haul = null; recalc();
  G.s.coins = 1e6;
  assert.equal(buySkill('L2'), false, 'Legend locked before the first Replant');
  G.s.replants = 1; recalc();
  for (let i = 0; i < 40; i++) assert.ok(buySkill('L2'), 'Legend has no cap');
  assert.equal(skillState('L2').l, 40);
  G.s.tools = { pitchfork: 10 }; recalc();
  const rate = G.st.toolRate, cap = G.st.capacity;
  startRush(); assert.ok(Math.abs(G.st.toolRate / rate - 5) < 1e-9 && G.st.capacity >= cap * 5 - 5, 'rush x5');
  assert.ok(rushLeft() > 59);
  G.rushUntil = Date.now() - 1; tick(0.01); assert.ok(Math.abs(G.st.toolRate - rate) < 1e-6, 'rush ends');
  // suggestions: Hired Hauler first, then whatever carries most when tools outrun the basket
  G.s = newState(); G.haul = null; G.s.total = 1000; G.s.tools = { pitchfork: 5 }; recalc();
  assert.equal(suggestedUpgrade().id, 'hauler');
  G.s.upg = { hauler: 1 }; G.s.tools = { pitchfork: 400, vacuum: 200 }; recalc();
  assert.ok(G.st.bottleneck && ['basket', 'boots', 'conveyor'].includes(suggestedUpgrade().id));
  console.log('late game and suggestions: ok');
}

// daily gift, weather, merchant, Farm Manager
{
  G.s = newState(); G.haul = null; recalc();
  assert.ok(calReady()); const g = claimCal(); assert.equal(g.coins, 10); assert.equal(G.s.coins, 10);
  assert.equal(calReady(), false, 'one gift a day'); assert.equal(claimCal(), null);
  G.s.cal.day = 'old'; const g2 = claimCal(); assert.ok(g2.cash > 0 && G.s.cash > 0, 'day 2 gives cash');
  const hp = G.st.handPower; startWeather('rain'); assert.equal(G.st.handPower, hp * 2); G.weather.until = 0; tick(0.01); assert.equal(G.st.handPower, hp);
  G.s.tools = { pitchfork: 10 }; recalc(); const tr = G.st.toolRate; G.s.cash = 1000;
  assert.ok(merchantDeal('boost')); assert.equal(G.s.cash, 900); assert.equal(G.st.toolRate, tr * 3);
  G.s.coins = 4; assert.equal(merchantDeal('coins'), null, 'needs 5 coins');
  G.s.coins = 0; G.s.cash = 1e6; G.s.replants = 1; assert.equal(managerBuy(), 0, 'off until learned');
  G.s.skills.L5 = 1; assert.ok(managerBuy() > 0 && G.s.cash < 1e6, 'Farm Manager buys');
  G.s.settings.manager = false; const c = G.s.cash; managerBuy(); assert.equal(G.s.cash, c, 'switched off');
  assert.ok(patAnimal() > 0);
  console.log('gift, weather, merchant, Farm Manager: ok');
}

// hidden coins: ~1% per hand dig, independent of potatoes per dig
{
  G.s = newState(); recalc(); G.s.upg.grip = 50; recalc();
  let digs = 0;
  while (digs < 20000) { const r = tap(); if (r.r === 'full') { G.s.carried = 0; G.s.carriedCash = 0; continue; } digs++; }
  const rate = G.s.coinsFound / digs;
  assert.ok(rate > 0.007 && rate < 0.013, `coin rate ${rate}`);
  console.log('hidden coin rate per dig:', rate.toFixed(4));
}

// --- rule checks ---
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
{
  // nothing is saved before a save has been loaded
  G.ready = false; G.s = newState(); G.s.cash = 5; save();
  assert.equal(store.size, 0, 'save before load must be a no-op');
  // corrupt values are repaired, unreadable saves are backed up
  store.set('spudillion_save_v1', JSON.stringify({ map: 9999, unlockedMax: 2, cash: 'abc', look: { skin: 2.5, hat: 'crown' }, settings: { master: 7 } }));
  load();
  assert.equal(G.s.map, 2); assert.equal(G.s.cash, 0); assert.equal(G.s.look.skin, 1); assert.equal(G.s.look.hat, 'straw'); assert.equal(G.s.settings.master, 1);
  store.set('spudillion_save_v1', '{broken'); load();
  assert.equal(store.get('spudillion_save_v1_bak'), '{broken', 'unreadable save is backed up');
  store.clear();
}
{
  // picking past a full field carries on into the regrown crop; regrow bonus is capped
  G.s = newState(); G.s.upg.basket = 60; recalc();
  const target = D.mapDef(0).target;
  const got = pick(target * 2.5);
  assert.ok(Math.abs(got - target * 2.5) < 1e-6, 'carry-over pick');
  assert.equal(mapState(0).clears, 2);
  mapState(0).clears = 500;
  assert.ok(Math.abs(valuePerPotato() / G.st.valueMult - 2) < 1e-9, 'clear bonus capped at +100%');
}
{
  // offline with a hauler is not limited to what is left on the current map
  G.s = newState(); G.s.tools.vacuum = 100; G.s.upg.hauler = 1; G.s.upg.basket = 30; recalc();
  G.s.lastSeen = Date.now() - 8 * 3600 * 1000;
  const off = applyOffline(Date.now());
  assert.ok(off.amt > D.mapDef(0).target * 2, `offline amount ${off.amt}`);
  assert.ok(applyOffline(Date.now()) === null, 'offline is not credited twice');
  G.s.lastSeen = undefined;
  assert.equal(applyOffline(Date.now()), null, 'missing lastSeen is safe');
}
{
  // farms after the Gilded roof (farm 13): the basket holds 10% more per farm from farm 14
  G.s = newState(); G.s.unlockedMax = 20; G.s.map = 12; recalc(); const cap13 = G.st.capacity;
  G.s.map = 13; recalc(); assert.ok(Math.abs(G.st.capacity / cap13 - 1.1) < 0.01, 'farm 14: basket +10%');
  G.s.map = 19; recalc(); assert.ok(Math.abs(G.st.capacity / cap13 - 1.7) < 0.01, 'farm 20: basket +70%');
  // Me > House: build-31 picks (numbers) become sides; junk is dropped
  assert.deepEqual(cleanHouse([1, 3, 5, 7, 9, 'x', 99, '3R']), ['1L', '1R', '3L', '3R', '5L', '5R', '7L', '7R', 9]);
  assert.equal(cleanHouse('no'), null);
  // reset keeps name, settings, Replant tiers and claimed achievements; farm progress starts over
  G.s = newState(); G.s.name = 'Pat'; G.s.replants = 3; G.s.ach = { replant1: true }; G.s.cash = 1e9; G.s.total = 1e9; G.s.coins = 50; G.s.seeds = 9; G.s.settings.lang = 'de'; G.s.house = [2];
  resetSave();
  assert.equal(G.s.name, 'Pat'); assert.equal(G.s.replants, 3); assert.ok(G.s.ach.replant1); assert.equal(G.s.settings.lang, 'de');
  assert.equal(G.s.cash, 0); assert.equal(G.s.total, 0); assert.equal(G.s.coins, 0); assert.equal(G.s.seeds, 0); assert.equal(G.s.house, null);
  // past the fastest trip, trip upgrades keep paying: the extra speed becomes basket size
  G.s = newState(); G.s.cash = 1e30; G.s.upg.boots = 20; G.s.upg.conveyor = 6; recalc();
  assert.equal(G.st.trip, TRIP_MIN); assert.ok(G.st.tripCapped);
  const cap0 = G.st.capacity, lim0 = G.st.haulLimit;
  assert.ok(buyUpgrade('conveyor'), 'trip upgrades can still be bought past the cap');
  assert.equal(G.st.trip, TRIP_MIN);
  assert.ok(Math.abs(G.st.capacity / cap0 - 1 / 0.85) < 0.01, 'a chute level past the cap adds +17.6% basket');
  assert.ok(Math.abs(G.st.haulLimit / lim0 - 1 / 0.85) < 0.01, 'carrying grows as if the trip got faster');
  // Swift Feet can be learned past the cap, so Dual Baskets opens
  G.s.coins = 1e6; G.s.skills.c1 = 1; recalc();
  assert.ok(buySkill('c2'), 'Swift Feet learnable at the fastest trip');
  assert.ok(skillState('c3').unlocked, 'Dual Baskets opens after Swift Feet');
  // no bonus before the cap
  G.s = newState(); recalc(); assert.equal(G.st.tripBonus, 1);
}
{
  // shop ledger: coin packs credit once per Google order, first-purchase discount once per pack,
  // cosmetics owned forever (and survive Reset progress), ads capped per day
  store.clear(); G.ready = true; G.s = newState(); recalc(); loadIap();
  assert.equal(D.SHOP.coinPacks.map((p) => p.coins).join(','), '55,120,350,760,1650,4500');
  assert.equal(creditCoinPurchase('coins_350_first', 'GPA.1'), 350);
  assert.equal(creditCoinPurchase('coins_350_first', 'GPA.1'), 0, 'same order never credited twice');
  assert.equal(G.s.coins, 350);
  assert.equal(firstDiscountAvailable('coins_350'), false); assert.equal(firstDiscountAvailable('coins_120'), true);
  assert.equal(creditCoinPurchase('item_hat_pirate', 'GPA.2'), 0, 'cosmetics are not coins');
  assert.equal(isUnlocked('hat', 'pirate'), false);
  grantProducts(['item_hat_pirate', 'season_christmas']);
  assert.ok(isUnlocked('hat', 'pirate') && isUnlocked('outfit', 'santa') && isUnlocked('theme', 'christmas'));
  assert.equal(isUnlocked('outfit', 'astronaut'), false, 'other outfits stay locked');
  G.s.total = 1e15; assert.equal(isUnlocked('outfit', 'knight'), false, 'potatoes never unlock shop items');
  // a fresh save keeps the ledger
  G.s = newState(); recalc(); loadIap();
  assert.ok(ownsProduct('season_christmas')); assert.equal(creditCoinPurchase('coins_350_first', 'GPA.1'), 0);
  for (let i = 0; i < D.SHOP.adsPerDay; i++) assert.equal(creditAdReward(), D.SHOP.adCoins);
  assert.equal(adsLeftToday(), 0); assert.equal(creditAdReward(), 0, 'daily ad cap');
  assert.equal(G.s.coins, D.SHOP.adsPerDay * D.SHOP.adCoins);
  // reinstall: the first sync remembers old consumable orders instead of crediting them again
  store.clear(); loadIap(); G.s = newState(); recalc();
  syncLedger(['GPA.old1', 'GPA.old2']);
  assert.equal(creditCoinPurchase('coins_120', 'GPA.old1'), 0, 'no free coins after a reinstall');
  assert.equal(creditCoinPurchase('coins_120', 'GPA.new'), 120, 'new purchases still credit');
  assert.equal(syncLedger(['GPA.new2']), false, 'only the first sync');
  // starter pack doubles cash per potato; Spud Jar fills from play and pays out once
  const v0 = G.st.valueMult; grantProducts(['starter_pack']); assert.equal(G.st.valueMult, v0 * 2); assert.ok(isUnlocked('hat', 'goldstraw'));
  G.s.jar = 0; fillJar(1000); assert.equal(G.s.jar, D.SHOP.jar.cap, 'jar has a size');
  const c0 = G.s.coins; assert.equal(creditJar('GPA.jar1'), D.SHOP.jar.cap); assert.equal(G.s.coins - c0, D.SHOP.jar.cap);
  assert.equal(G.s.jar, 0); assert.equal(G.s.jarLevel, 1); assert.equal(creditJar('GPA.jar1'), 0);
  // cash boost from ads: x2, stacks up to 8 hours
  const v1 = G.st.valueMult; addBoost(); assert.equal(G.st.valueMult, v1 * 2);
  for (let i = 0; i < 6; i++) addBoost(); assert.ok(boostLeft() <= 8 * 3600 + 1);
  store.clear();
}
// weekend events alternate on AEST Saturdays and Sundays
{
  const sat = Date.UTC(2027, 0, 8, 14, 0, 0); // 00:00 AEST Sat 9 Jan 2027
  assert.equal(D.eventNow(sat - 1000), null, 'Friday: no event');
  const e1 = D.eventNow(sat + 1000), e2 = D.eventNow(sat + 7 * 86400e3 + 1000);
  assert.ok(e1 && e2 && e1.id !== e2.id, 'alternates each weekend');
  assert.equal(D.eventNow(sat + 2 * 86400e3 + 1000), null, 'Monday: over');
  assert.equal(e1.ends, sat + 2 * 86400e3);
  // achievements claim once
  G.s = newState(); recalc(); G.s.total = 5000;
  const a = achState().find((r) => r.a.id === 'pick0'); assert.ok(a.done && !a.claimed);
  assert.equal(claimAch('pick0'), 5); assert.equal(claimAch('pick0'), 0);
  console.log('economy (packs, jar, starter, boost, events, achievements): ok');
}
console.log('rule checks passed');

G.s = newState(); recalc();
let t = 0;
const unlocked = [];
G.listeners.push((type, d) => { if (type === 'mapunlock') unlocked.push([Math.round(t / 60), d.map]); });
const dt = 0.1;
const maxMin = Number(process.argv[2] || 600);
while (t < maxMin * 60) {
  // human-ish: ~3 taps/sec when the basket has room; haul when full; spend cash greedily
  if (!G.haul && !isFull() && Math.floor(t * 10) % 3 === 0) tap();
  if (!G.haul && isFull()) startHaul();
  tick(dt);
  t += dt;
  if (G.s.map < G.s.unlockedMax) setMap(G.s.unlockedMax);
  if (Math.floor(t * 10) % 20 === 0) {
    const s = G.s;
    // try cheapest-first purchases
    for (let k = 0; k < 6; k++) {
      let bought = false;
      for (const u of ['hauler', 'basket', 'grip', 'boots', 'value', 'lucky', 'conveyor']) bought = buyUpgrade(u) || bought;
      for (const tl of D.TOOLS) { bought = buyTool(tl.id) || bought; bought = tuneTool(tl.id) || bought; }
      if (!bought) break;
    }
  }
}
console.log('simulated minutes:', maxMin);
console.log('unlocks [minute, map]:', JSON.stringify(unlocked));
console.log('map', G.s.map, 'unlockedMax', G.s.unlockedMax, 'total', Math.round(G.s.total), 'rate/s', G.st.toolRate.toFixed(1));

// Long Nap (away time), the time-skip ad and the "Next goal" bar
{
  const S = await import('../js/state.js?v=89');
  G.s = newState(); recalc();
  assert.equal(S.awayCap(), 8 * 3600);
  G.s.skills.f5 = 16; assert.equal(S.awayCap(), 24 * 3600, 'Long Nap reaches 24 hours');
  const c0 = G.s.cash, got = S.creditSkip(); assert.ok(got > 0 && G.s.cash === c0 + got);
  G.s = newState(); recalc(); G.s.total = 600; G.s.tut = 99;
  const g = S.nextGoal(); assert.ok(g && g.a.id === 'pick0' && g.v === 600 && g.goal === 1e3, 'nearest goal is the first harvest');

  // ---- audit fixes (31 Dec) ----
  // a Golden Rush waits while the game is closed, so it does not multiply the time away
  const t0 = Date.now();
  const away = (setup) => { G.s = newState(); G.s.upg = { hauler: 1, basket: 10 }; G.s.tools = { pitchfork: 20 }; G.rushUntil = 0; recalc(); G.s.lastSeen = t0 - 8 * 3600e3; setup(); return applyOffline(t0).cash; };
  const plain = away(() => {});
  const rushed = away(() => startRush());
  assert.ok(Math.abs(rushed / plain - 1) < 1e-9, `a rush does not multiply time away (x${rushed / plain})`);
  assert.ok(G.st.rush > 1, 'the rush is still there afterwards');
  G.rushUntil = 0; recalc();
  // an ad boost counts only for the part of the time away it was still on
  const half = away(() => { G.s.boostUntil = t0 - 4 * 3600e3; recalc(); });
  assert.ok(Math.abs(half / plain - 1.5) < 1e-6, `x2 for half the time away pays x1.5 (x${half / plain})`);
  assert.equal(applyOffline(t0), null, 'time away is paid once');
  // a clock set back brings back neither the gift nor the challenges nor the ads
  { G.s = newState(); recalc(); const real = Date.now; let fake = real(); Date.now = () => fake;
    try {
      S.seenNow(); assert.ok(calReady()); claimCal(); assert.ok(!calReady());
      S.ensureDaily(); const day = G.s.daily.day, ads = adsLeftToday();
      fake -= 3 * 86400e3;
      assert.ok(!calReady(), 'clock back: no new gift'); S.ensureDaily(); assert.equal(G.s.daily.day, day, 'clock back: same challenges'); assert.equal(adsLeftToday(), ads);
      fake += 4 * 86400e3; assert.ok(calReady(), 'the next real day brings the next gift');
    } finally { Date.now = real; } }
  // taps: with the Hired Hauler a dig never waits for the basket, and brings up some of the tools' work
  G.s = newState(); G.s.upg = { hauler: 1 }; G.s.tools = { pitchfork: 50 }; recalc();
  G.s.carried = G.st.capacity; G.haul = { t: 0, dur: 1, delivered: false };
  const cash1 = G.s.cash, tr = tap();
  assert.equal(tr.r, 'ok', 'a dig while the farmer hauls still digs'); assert.ok(tr.sold > 0 && G.s.cash > cash1, 'and is sold at once');
  assert.ok(tr.got >= G.st.toolRate * D.TAP_TOOL_SEC, 'a dig brings up some of the tools');
  G.haul = null; G.s = newState(); recalc(); G.s.carried = G.st.capacity; assert.equal(tap().r, 'full', 'before the Hired Hauler, a full basket still has to be hauled');
  // after Reset all progress, an older cloud save is not brought back
  { const Cl = await import('../js/cloud.js?v=89'); G.s = newState(); G.s.resetAt = Date.now(); G.s.seenIntro = true;
    assert.equal(Cl.decide({ at: G.s.resetAt - 1000, total: 1e9 }, true), 'keep'); assert.equal(Cl.decide({ at: G.s.resetAt + 1000, total: 1e9, save: { replants: 2 } }, true), 'ask'); }
  // reloading on the Commune farm keeps a home farm past 100
  { const Co = await import('../js/commune.js?v=89'); G.s = newState(); G.s.unlockedMax = 120; G.s.map = 120; G.s.bestMap = 120; G.s.tut = 99; recalc();
    Co.joinCommune(); Co.coSwap(); save(); load(); Co.coSwap(); assert.equal(G.s.unlockedMax, 120, 'home farm 120 survives a reload on the Commune farm'); }

  // ---- coin balance (1 Jan) ----
  G.s = newState(); G.s.upg = { hauler: 1 }; G.s.tools = { pitchfork: 10 }; recalc(); G.haul = { t: 0, dur: 1e9, delivered: false };
  { let coins = 0, cash = 0; for (let k = 0; k < 8000; k++) { const r = tap(); coins += r.coin || 0; cash += r.coinCash || 0; }
    assert.equal(coins, D.TAP_COINS_PER_DAY, 'hidden coins pay at most the daily Skill Coins'); assert.ok(cash > 0, 'after that they pay cash'); }
  G.haul = null;
  assert.equal(S.dailyReward({ base: 99 }), D.DAILY_MAX_COINS, 'a daily challenge pays at most the cap');
  // coin packs: the bonus badge matches the coins per dollar against the A$2.99 pack, and bigger packs never give less
  { const c = (t) => Math.round(parseFloat(t.replace('A$', '')) * 100), base = D.SHOP.coinPacks.find((p) => p.price === 'A$2.99'); let last = 0;
    for (const p of D.SHOP.coinPacks) { const rate = p.coins / c(p.price), b = (rate / (base.coins / c(base.price)) - 1) * 100;
      assert.ok(p.bonus === 0 ? b < 1 : Math.abs(b - p.bonus) < 1, `${p.id} bonus ${p.bonus}% (really ${b.toFixed(1)}%)`);
      if (c(p.price) >= 299) { assert.ok(rate >= last, `${p.id} gives at least as much per dollar`); last = rate; }
      assert.equal(c(p.firstPrice), Math.floor(c(p.price) * 0.9), `${p.id} first purchase is 10% off`); } }
  // daily challenges are sized for the player's own farm, even when the day starts on the Commune farm
  { const Co = await import('../js/commune.js?v=89'); G.s = newState(); G.s.unlockedMax = 40; G.s.map = 40; G.s.bestMap = 40; G.s.tut = 99; recalc();
    Co.joinCommune(); Co.coSwap(); G.s.daily.day = ''; S.ensureDaily(); assert.equal(G.s.daily.tasks[0].base, 3 + Math.floor(40 * 0.6), 'home farm level'); Co.coSwap(); }
  console.log('extras OK');
}
