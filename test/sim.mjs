// Headless economy check: a simple bot plays and we print when each map unlocks.
import assert from 'node:assert/strict';
import * as D from '../js/data.js?v=7';
import { setMap, G, newState, recalc, tick, tap, startHaul, buyTool, buyUpgrade, buySkill, tuneTool, isFull, mapState, pick, applyOffline, load, save, valuePerPotato, TRIP_MIN } from '../js/state.js?v=7';

// data sanity
for (let i = 0; i < 300; i++) {
  const m = D.mapDef(i);
  assert.ok(m.name && m.pal.g1, `map ${i} palette`);
}
assert.notEqual(D.mapDef(40).name, D.mapDef(41).name);

// every look option is either free or in the unlock list exactly once
const keys = new Set();
for (const slot of Object.keys(D.SLOT_KEY)) D.LOOK_OPTS[slot].forEach((o, i) => keys.add(D.lookKey(slot, typeof D.DEFAULT_LOOK[slot] === 'number' ? i : o)));
for (const k of keys) assert.ok(D.FREE_KEYS.has(k) !== D.UNLOCKS.some((u) => u.key === k), `unlock entry for ${k}`);
assert.equal(new Set(D.UNLOCKS.map((u) => u.key)).size, D.UNLOCKS.length, 'no duplicate unlocks');
for (const u of D.UNLOCKS) assert.ok(D.unlockName(u.key), `name for ${u.key}`);
console.log('look unlocks:', D.UNLOCKS.length, 'first at', D.UNLOCKS[0].at, 'last at', D.UNLOCKS.at(-1).at);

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
  G.s = newState(); G.s.tools.vacuum = 100; G.s.skills.c0 = 1; G.s.upg.basket = 30; recalc();
  G.s.lastSeen = Date.now() - 8 * 3600 * 1000;
  const off = applyOffline(Date.now());
  assert.ok(off.amt > D.mapDef(0).target * 2, `offline amount ${off.amt}`);
  assert.ok(applyOffline(Date.now()) === null, 'offline is not credited twice');
  G.s.lastSeen = undefined;
  assert.equal(applyOffline(Date.now()), null, 'missing lastSeen is safe');
}
{
  // trip upgrades stop once the fastest trip is reached
  G.s = newState(); G.s.cash = 1e30; G.s.upg.boots = 20; G.s.upg.conveyor = 6; recalc();
  assert.equal(G.st.trip, TRIP_MIN); assert.ok(G.st.tripCapped);
  assert.equal(buyUpgrade('conveyor'), false, 'no buying past the trip cap');
}
{
  // Homing Instinct costs 20 coins and old Hired Hauler saves keep auto-haul
  G.s = newState(); recalc();
  const sk = D.SKILLS.find((x) => x.id === 'c0');
  assert.equal(D.skillCost(sk, 0), 20);
  G.s.coins = 19; assert.equal(buySkill('c0'), false);
  G.s.coins = 20; assert.equal(buySkill('c0'), true); assert.ok(G.st.hauler); assert.equal(G.s.coins, 0);
  store.set('spudillion_save_v1', JSON.stringify({ upg: { hauler: 1, grip: 3 }, skills: {} }));
  load(); assert.equal(G.s.skills.c0, 1); assert.equal(G.s.upg.hauler, undefined); assert.ok(G.st.hauler);
  store.clear();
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
      buySkill('c0');
      for (const u of ['basket', 'grip', 'boots', 'value', 'lucky', 'conveyor']) bought = buyUpgrade(u) || bought;
      for (const tl of D.TOOLS) { bought = buyTool(tl.id) || bought; bought = tuneTool(tl.id) || bought; }
      if (!bought) break;
    }
  }
}
console.log('simulated minutes:', maxMin);
console.log('unlocks [minute, map]:', JSON.stringify(unlocked));
console.log('map', G.s.map, 'unlockedMax', G.s.unlockedMax, 'total', Math.round(G.s.total), 'rate/s', G.st.toolRate.toFixed(1));
