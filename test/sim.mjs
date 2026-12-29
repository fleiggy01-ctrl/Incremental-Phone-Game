// Headless economy check: a simple bot plays and we print when each map unlocks.
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import { setMap, G, newState, recalc, tick, tap, startHaul, buyTool, buyUpgrade, tuneTool, isFull, mapState } from '../js/state.js';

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
