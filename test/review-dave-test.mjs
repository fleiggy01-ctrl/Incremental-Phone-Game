// Two bugs found by an outside review: (1) the guided start finished at G.s.tut = 6, not 99, so the goal bar and
// What's new stayed hidden; (2) pick() and time away stopped after 50 / 200 harvests of a small farm, so a big rate
// on an early farm threw most of the potatoes away. Usage: node test/review-dave-test.mjs   (prints "review-dave OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate('2027-01-13T10:00:00+10:00').getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.location = { reload() {} }; const ss = {}; globalThis.sessionStorage = { getItem: (k) => ss[k] ?? null, setItem: (k, v) => { ss[k] = String(v); }, removeItem: (k) => { delete ss[k]; } };

globalThis.document = { getElementById: () => ({ classList: { contains: () => true }, hidden: false }) };   // the title screen is "up": the tutorial just waits
const V = '?v=87';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const T = await import('../js/tutorial.js' + V);
const { G } = S;
const fresh = () => { G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } }; G.haul = null; G.rushUntil = 0; S.recalc(); S.mapState(0); G.ready = false; };

// ---- 1. the guided start ----
assert.equal(T.tutorialSteps, S.TUT_STEPS, 'state.js knows how many steps the guided start has');
fresh();
assert.equal(T.tutorialActive(), true);
// a normal run: dig, haul, buy Strong Grip, open Tools, buy a Pitchfork (each step's own "done" test)
T.tickTutorial(null);
assert.equal(G.s.tut, 0);
G.s.taps = 5; T.tickTutorial(null); assert.equal(G.s.tut, 1);
G.s.trips = 1; T.tickTutorial(null); assert.equal(G.s.tut, 2);
T.tickTutorial('upgrades'); assert.equal(G.s.tut, 3);
G.s.upg.grip = 1; T.tickTutorial(null); assert.equal(G.s.tut, 4);
G.s.tools.pitchfork = 1; let told = 0; T.onTutorialDone(() => told++); T.tickTutorial(null);
assert.equal(told, 1, 'the "real farmer" message shows once');
assert.equal(G.s.tut, S.TUT_DONE, 'finished the normal way = 99, the same as Skip (the goal bar and What\'s new need 99)');
assert.equal(T.tutorialActive(), false);
// a save written by builds up to 85 (finished at 6) is repaired on load; a half-way save is not touched
for (const [was, want] of [[6, 99], [7, 99], [99, 99], [3, 3], [0, 0]]) {
  store[S.SAVE_KEY] = JSON.stringify({ ...S.newState(), taps: 50, total: 500, tut: was });
  S.load(); assert.equal(G.s.tut, want, `saved tut ${was} loads as ${want}`);
}

// ---- 2. a big rate on a small farm: nothing is thrown away ----
// Hired Hauler, a huge basket and lots of pitchforks, standing on farm 1 (8000 potatoes a crop) with the regrow bonus maxed
const big = () => { fresh(); G.s.upg = { hauler: 1, basket: 40 }; G.s.tools = { pitchfork: 400 }; G.s.tune = {}; S.recalc(); S.mapState(0).clears = S.CLEAR_BONUS_MAX; return G.st; };
{
  const st = big();
  assert.ok(st.hauler && st.toolRate > 0);
  assert.ok(st.toolRate * 8 * 3600 / D.mapDef(0).target > 1000, 'the test rate is far past 200 crops in 8 hours');
  const perSec = st.dual ? Math.min(st.toolRate, st.capacity / (st.trip / 2)) : st.capacity / (st.capacity / st.toolRate + st.trip);
  const eff = 0.5 + 0.15 * (G.s.skills.f3 || 0);
  G.s.lastSeen = now - 8 * 3600e3;
  const total0 = G.s.total, cash0 = G.s.cash;
  const off = S.applyOffline(now);
  const want = perSec * 8 * 3600 * eff;
  assert.ok(Math.abs(off.amt / want - 1) < 1e-9, `8 h away pays the full ${want.toExponential(3)} potatoes, not ${off.amt.toExponential(3)} (200 crops = ${(200 * D.mapDef(0).target).toExponential(3)})`);
  assert.ok(Math.abs(G.s.total - total0 - off.amt) < off.amt * 1e-9);
  const price = D.mapDef(0).value * G.st.valueMult * (1 + 0.1 * S.CLEAR_BONUS_MAX);
  assert.ok(Math.abs(off.cash / (off.amt * price) - 1) < 1e-9, 'every potato is paid at the maxed regrow price');
  const m = S.mapState(0); assert.ok(m.picked >= 0 && m.picked < D.mapDef(0).target, 'the crop in the ground stays inside one crop');
  assert.ok(m.clears > 1000, 'the crops cleared are counted');
}
{ // the same farm while playing: one big pick takes what the basket holds, not 50 crops
  const st = big();
  G.s.carried = 0;
  const n = 1e7;   // what a few seconds of a late-game post-Replant rate picks in one call
  const want = Math.min(n, st.capacity);
  const got = S.pick(n);
  assert.ok(want > 50 * D.mapDef(0).target, 'the test pick is more than 50 crops');
  assert.ok(Math.abs(got / want - 1) < 1e-9, `a pick of ${n} gets ${want.toExponential(3)}, got ${got.toExponential(3)}`);
  assert.ok(S.mapState(0).picked < D.mapDef(0).target);
}
{ // small rates are unchanged: under the regrow bonus cap each crop is paid on its own, and a crop that is not full stays put
  fresh(); G.s.upg = { hauler: 1 }; G.s.tools = { pitchfork: 3 }; S.recalc();
  const m = S.mapState(0); m.picked = 100;
  const got = S.pick(500); assert.equal(got, Math.min(500, G.st.capacity)); assert.equal(m.picked, 100 + got); assert.equal(m.clears, 0);
}
console.log('review-dave OK');
