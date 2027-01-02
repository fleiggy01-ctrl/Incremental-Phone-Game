// Writes test/browser/midgame-save.json: a farm 15 save built with the game's own state code (for the browser checks).
//   node test/browser/make-midgame.mjs
import { writeFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { G, newState, recalc, save } = await import('../../js/state.js?v=89');
G.s = newState(); const s = G.s;
s.name = 'Bench'; s.seenIntro = true; s.tut = 99; s.unlockedMax = 14; s.bestMap = 14; s.map = 14; s.total = 2e9; s.runTotal = 2e9; s.cash = 5e6; s.coins = 300;
s.upg = { basket: 10, grip: 10, hauler: 1, cart: 3 }; s.tools = { pitchfork: 10, vacuum: 5, tractor: 2 }; s.skills = { f3: 3 }; s.playTime = 7200; s.created = Date.now() - 86400e3 * 3;
G.ready = true; recalc(); save();
writeFileSync(new URL('./midgame-save.json', import.meta.url), JSON.stringify({ save: store.get('spudillion_save_v1') }));
console.log('wrote test/browser/midgame-save.json');
