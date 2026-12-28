// Headless economy check: a simple bot plays and we print when each map unlocks.
import assert from 'node:assert/strict';
import * as D from '../js/data.js';
import { setMap, G, newState, recalc, tick, tap, startHaul, buyTool, buyUpgrade, tuneTool, isFull, mapState } from '../js/state.js';

// data sanity
for (let i = 0; i < 300; i++) {
  const m = D.mapDef(i);
  assert.equal(m.secrets.length, D.SECRETS_PER_MAP, `map ${i} secrets`);
  assert.ok(m.name && m.pal.g1, `map ${i} palette`);
}
assert.notEqual(D.mapDef(40).name, D.mapDef(41).name);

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
