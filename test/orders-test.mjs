// Build 88, P3-1: the Greengrocer's orders (optional deliveries in the Daily tab): when they open, how they are sized, how they fill, what they pay and the daily caps,
// running out, the Commune farm, Replant and Reset, sanitizing and the cloud merge.
// Usage: node test/orders-test.mjs   (prints "orders OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate('2027-01-13T10:00:00+10:00').getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const HOUR = 3600e3;

const V = '?v=90';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const F = await import('../js/fair.js' + V);
const O = await import('../js/orders.js' + V);
const OS = await import('../js/orderssave.js' + V);
const { G } = S;
const { ORDERS } = D;
const fresh = () => { G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } }; G.haul = null; G.rushUntil = 0; G.weather = null; G.merchantUntil = 0; G.ready = false; G.listeners.length = 0; S.recalc(); };
// a farm at the given level, with a Pitchfork count and the Hired Hauler (so the whole rate counts)
const farm = (n, tools = 20, hauler = true) => { fresh(); G.s.unlockedMax = n - 1; G.s.map = n - 1; G.s.tools = { pitchfork: tools }; G.s.upg = hauler ? { hauler: 1 } : {}; G.s.total = 5000; S.recalc(); };
const skip = (ms) => { now += ms; S.seenNow(now); };
// fills every waiting order at once
const fill = () => { for (const x of O.liveOrders()) x.got = x.want; };
const events = []; const track = () => { events.length = 0; G.listeners.push((type, d) => events.push([type, d])); };

// ---------- when they open, and the timer ----------
{
  farm(1); assert.equal(O.ordersOpen(), false); assert.deepEqual(O.ensureOrders(), [], 'nothing on farm 1'); assert.equal(G.s.orders.list.length, 0);
  farm(2); track(); assert.equal(O.ordersOpen(), true, 'from farm 2');
  assert.equal(O.ensureOrders().length, 1, 'the first order comes straight away'); assert.equal(events.filter(([t]) => t === 'orderNew').length, 1);
  assert.equal(O.ensureOrders().length, 0, 'and not twice'); assert.equal(events.filter(([t]) => t === 'orderNew').length, 1, 'one message');
  assert.equal(G.s.orders.list[0].exp - G.s.orders.list[0].at, ORDERS.lifeH * HOUR);
  skip(ORDERS.everyH * HOUR - 1000); assert.equal(O.ensureOrders().length, 0, 'not before 2 hours');
  skip(2000); assert.equal(O.ensureOrders().length, 1, 'a new order every 2 hours'); assert.equal(O.liveOrders().length, 2);
  skip(ORDERS.everyH * HOUR); O.ensureOrders(); assert.equal(O.liveOrders().length, ORDERS.max, 'up to 3 waiting');
  skip(10 * HOUR); assert.equal(O.ensureOrders().length, 0, 'never more than 3');
  // the timer waits while the board is full: freeing a place does not bring an order at once
  const id = O.liveOrders()[0].id; G.s.orders.list.find((x) => x.id === id).got = G.s.orders.list.find((x) => x.id === id).want; assert.ok(O.claimOrder(id).ok);
  assert.equal(O.ensureOrders().length, 0, 'no order the moment a place is free'); skip(ORDERS.everyH * HOUR + 1000); assert.equal(O.ensureOrders().length, 1, 'one 2 hours later');
  // the three shops take turns
  assert.deepEqual([...new Set(G.s.orders.list.map((x) => x.who))].sort(), ORDERS.who.slice().sort());
  // a long time away makes a full board, not a backlog
  farm(2); O.ensureOrders(); skip(5 * 24 * HOUR); const made = O.ensureOrders(); assert.equal(made.length, ORDERS.max); assert.ok(O.liveOrders().every((x) => x.exp > now));
}
// ---------- size: about 10 to 30 minutes of the farm's normal picking, growing with the farm ----------
{
  const wants = [];
  for (const [lv, tools] of [[2, 5], [5, 40], [10, 120], [20, 400]]) {
    farm(lv, tools); const st = G.st, rate = st.toolRate + st.handPower * ORDERS.digsPerSec;
    for (let i = 0; i < 12; i++) { const x = (G.s.orders.seq = i, O.ensureOrders(now + i), G.s.orders.list.at(-1)); wants.push(x.want / (rate * 60)); G.s.orders = OS.newOrders(); }
    const last = O.ensureOrders(now + 99); // (a fresh board made above)
  }
  if (process.env.DBG) console.log(wants.map((w) => w.toFixed(1)).join(" "));
  assert.ok(wants.every((m) => m > 9 && m < 31.5), `every order asks for 10 to 30 minutes of picking (${Math.min(...wants).toFixed(1)} to ${Math.max(...wants).toFixed(1)})`);
  farm(2, 5); O.ensureOrders(); const small = G.s.orders.list[0].want; farm(20, 400); O.ensureOrders(); assert.ok(G.s.orders.list[0].want > small * 50, 'bigger farm, bigger order');
  // before the Hired Hauler the basket's trips slow picking down, so the order is smaller than for the same tools with the Hauler
  farm(3, 20, false); O.ensureOrders(); const slow = G.s.orders.list[0].want; farm(3, 20, true); O.ensureOrders(); const fast = G.s.orders.list[0].want; assert.ok(slow < fast, 'no Hauler: smaller');
  farm(1, 0, false); G.s.unlockedMax = 1; S.recalc(); O.ensureOrders(); assert.ok(G.s.orders.list[0].want >= ORDERS.minWant, 'never tiny');
}
// ---------- filling: every shown order counts what is picked, from the moment it appears ----------
{
  farm(3); O.ensureOrders(); skip(ORDERS.everyH * HOUR); O.ensureOrders();
  const [a, b] = O.liveOrders(); assert.equal(a.got, 0);
  S.pick(200); assert.ok(a.got > 0 && a.got === b.got, 'both orders count the same potatoes'); const g = a.got;
  S.pick(50, true); assert.ok(a.got > g, 'direct (hand) digs count too');
  // what was picked before an order appeared does not count
  skip(ORDERS.everyH * HOUR); const c = O.ensureOrders()[0]; assert.equal(c.got, 0); S.pick(10, true); assert.ok(c.got > 0);
  // time away counts (the away pay is picking)
  farm(3); O.ensureOrders(); G.s.lastSeen = now - 2 * HOUR; const off = S.applyOffline(now); assert.ok(off.amt > 0); assert.ok(Math.abs(G.s.orders.list[0].got - Math.min(G.s.orders.list[0].want, off.amt)) < 1e-6, 'time away fills orders');
  // a full order waits: no more progress, no expiry
  farm(3); O.ensureOrders(); const x = G.s.orders.list[0]; fill(); assert.equal(O.ordersReady(), 1); S.pick(1000); assert.equal(x.got, x.want);
  skip(ORDERS.lifeH * HOUR * 3); O.ensureOrders(); assert.ok(G.s.orders.list.some((q) => q.id === x.id && !q.gone), 'a filled order never runs out');
  // the message comes once
  farm(3); O.ensureOrders(); track(); S.pick(1e9, true); S.pick(1e9, true); assert.equal(events.filter(([t]) => t === 'orderDone').length, 1, 'one message when it is filled');
}
// ---------- claiming: rewards, the daily caps, Ribbons ----------
{
  const reward = (k, n) => { farm(3); O.ensureOrders(); const x = G.s.orders.list[0]; x.rew = { k, n }; x.got = x.want; return x; };
  // coins
  let x = reward('coins', 3); const c0 = G.s.coins, jar0 = G.s.jar; let r = O.claimOrder(x.id); assert.ok(r.ok); assert.equal(G.s.coins, c0 + 3); assert.equal(G.s.jar, jar0 + 3, 'into the jar too'); assert.equal(G.s.orders.list.length, 0, 'claimed orders leave the board');
  assert.equal(O.claimOrder(x.id).ok, false, 'twice: no');
  // cash
  x = reward('cash', 5); const cash0 = G.s.cash; r = O.claimOrder(x.id); assert.ok(Math.abs(G.s.cash - cash0 - S.incomePerSec() * 300) < 1e-6, '5 minutes of earnings');
  // boost: x2 cash for n minutes
  x = reward('boost', 15); r = O.claimOrder(x.id); assert.ok(G.s.boostUntil > now + 14 * 60e3 && G.s.boostUntil <= now + 15 * 60e3 + 10, 'x2 cash for 15 minutes'); assert.equal(G.st.boost, 2);
  // not ready: no
  farm(3); O.ensureOrders(); assert.equal(O.claimOrder(G.s.orders.list[0].id).ok, false);
  // the coin cap: 6 Skill Coins a day from orders, the rest pays cash
  farm(3); G.s.orders.seq = 0; O.ensureOrders(); G.s.orders.list.length = 0; let coins = 0, cashOver = 0;
  for (let i = 0; i < 5; i++) { const q = { id: 100 + i, who: 'grocer', want: 50, got: 50, at: now, exp: now + HOUR, rew: { k: 'coins', n: 5 }, gone: 0 }; G.s.orders.list.push(q); const before = G.s.coins, cb = G.s.cash; const res = O.claimOrder(q.id); coins += G.s.coins - before; cashOver += G.s.cash - cb; if (i === 2) assert.equal(res.coins, 0, 'third order: cap reached'); }
  assert.equal(coins, ORDERS.coinsPerDay, 'at most 6 Skill Coins a day from orders'); assert.ok(cashOver > 0, 'coins over the cap pay cash instead');
  // a new day starts the caps again
  skip(24 * HOUR); { const q = { id: 200, who: 'chips', want: 50, got: 50, at: now, exp: now + HOUR, rew: { k: 'coins', n: 5 }, gone: 0 }; G.s.orders.list.push(q); const before = G.s.coins; O.claimOrder(q.id); assert.equal(G.s.coins - before, 5, 'next day: coins again'); }
  // Harvest Fair Ribbons: 6 for each of the first 3 claims of the day
  farm(3); F.ensureFair(now); assert.ok(G.s.fair.season >= 1); G.s.orders.list.length = 0; const pts0 = G.s.fair.points; let got = [];
  for (let i = 0; i < 5; i++) { const q = { id: 300 + i, who: 'canteen', want: 50, got: 50, at: now, exp: now + HOUR, rew: { k: 'cash', n: 3 }, gone: 0 }; G.s.orders.list.push(q); const p = G.s.fair.points; const res = O.claimOrder(q.id); got.push(G.s.fair.points - p); assert.equal(res.ribbons, i < 3 ? ORDERS.ribbons : 0); }
  assert.deepEqual(got, [6, 6, 6, 0, 0], 'Ribbons for the first 3 claims only'); assert.equal(G.s.fair.points - pts0, ORDERS.ribbons * ORDERS.ribbonClaims);
  assert.ok(ORDERS.ribbons * ORDERS.ribbonClaims < D.FAIR.tierPts / 4, 'a small share of a tier');
  skip(24 * HOUR); { const q = { id: 400, who: 'grocer', want: 50, got: 50, at: now, exp: now + HOUR, rew: { k: 'cash', n: 3 }, gone: 0 }; G.s.orders.list.push(q); const p = G.s.fair.points; O.claimOrder(q.id); assert.equal(G.s.fair.points - p, 6, 'the next day: Ribbons again'); }
}
// ---------- running out ----------
{
  farm(3); O.ensureOrders(); skip(ORDERS.everyH * HOUR); O.ensureOrders();
  const [a, b] = O.liveOrders(); b.got = b.want; const A = a.id, B = b.id;
  skip(ORDERS.lifeH * HOUR - ORDERS.everyH * HOUR + 1000); O.ensureOrders();
  const la = G.s.orders.list.find((q) => q.id === A); assert.ok(la && la.gone, 'an unfilled order runs out after 24 hours and stays on the board, greyed out'); assert.ok(!O.liveOrders().some((q) => q.id === A));
  assert.ok(O.liveOrders().some((q) => q.id === B), 'a filled one stays'); assert.equal(O.claimOrder(A).ok, false, 'a lapsed order cannot be claimed'); const p = la.got; S.pick(100); assert.equal(la.got, p, 'and does not count');
  assert.equal(O.clearOrder(B), false, 'only a lapsed order can be cleared'); assert.ok(O.clearOrder(A)); assert.ok(!G.s.orders.list.some((q) => q.id === A));
  // nobody loses anything: no coins or cash were taken, nothing else changed
  farm(3); O.ensureOrders(); const c = G.s.coins, cash = G.s.cash; skip(ORDERS.lifeH * HOUR + 1000); O.ensureOrders(); assert.equal(G.s.coins, c); assert.equal(G.s.cash, cash, 'no penalty');
  // a lapsed order goes by itself after a day, and the board never holds more than 3 of them
  skip(ORDERS.goneH * HOUR + 1000); O.ensureOrders(); assert.ok(G.s.orders.list.every((q) => !q.gone || now - q.gone < ORDERS.goneH * HOUR));
  // a phone clock set back does not bring orders back or stretch them
  farm(3); O.ensureOrders(); const e = G.s.orders.list[0].exp; const real = now; skip(10 * HOUR); now = real; S.seenNow(now); O.ensureOrders(); assert.ok(O.liveOrders().length >= 1); assert.equal(G.s.orders.list[0].exp, e);
}
// ---------- the Commune farm, Replant, Reset ----------
{
  // potatoes on the Commune farm count too (as the daily challenges do); the order keeps the size it was made with
  farm(5); O.ensureOrders(); const x = G.s.orders.list[0]; G.s.co = { active: true, other: S.freshCoFarm(), group: { members: [] }, pots: 0, week: 0 }; G.s.co.other = { ...S.freshCoFarm(), unlockedMax: 4, map: 4 };
  Object.assign(G.s, S.freshCoFarm()); S.recalc(); G.s.tools = { pitchfork: 3 }; S.recalc(); G.s.co.week = S.coWeek ? S.coWeek() : 0; S.pick(5, true); assert.ok(x.got > 0, 'Commune potatoes count'); assert.ok(G.s.orders.list.includes(x), 'the board is not swapped with the farm'); G.s.co = null;
  // Replant keeps the board (it is not farm progress); Reset all progress clears it
  farm(12); O.ensureOrders(); assert.ok(G.s.orders.list.length === 1); G.s.runTotal = 1e13; G.s.total = 1e13; G.s.unlockedMax = 12; const seq = G.s.orders.seq; assert.ok(S.replant() > 0); assert.equal(G.s.orders.seq, seq, 'Replant keeps the orders'); assert.equal(G.s.orders.list.length, 1);
  assert.ok(!S.RESET_KEEPS.includes('orders')); S.resetSave(); assert.deepEqual(G.s.orders, OS.newOrders(), 'Reset all progress clears them');
  // and they are in the save
  farm(3); O.ensureOrders(); S.save(); G.ready = true; S.save(); const saved = JSON.parse(store[S.SAVE_KEY]); assert.equal(saved.orders.list.length, 1); const keep = G.s.orders.list[0].want; S.load(); assert.equal(G.s.orders.list[0].want, keep, 'orders survive a reload');
}
// ---------- sanitizing ----------
{
  const clean = OS.cleanOrders;
  assert.deepEqual(clean(null), OS.newOrders()); assert.deepEqual(clean('x'), OS.newOrders()); assert.deepEqual(clean([]), OS.newOrders());
  const ok = { id: 3, who: 'chips', want: 500, got: 20, at: 1, exp: 2, rew: { k: 'coins', n: 3 }, gone: 0 };
  const bad = [{ ...ok, id: 4, who: 'pirate' }, { ...ok, id: 5, want: -1 }, { ...ok, id: 6, want: 'NaN' }, { ...ok, id: 7, rew: { k: 'gems', n: 9 } }, { ...ok, id: 3 }, null, 5, { ...ok, id: 8, got: 1e9, rew: { k: 'cash', n: 1e9 } }, { ...ok, id: -2 }];
  const c = clean({ list: [ok, ...bad], next: 'x', seq: 1, day: 5, pts: 99, coins: 999, t: -4 });
  assert.deepEqual(c.list.map((q) => q.id), [3, 8], 'odd orders are dropped (and a duplicate id)'); assert.equal(c.list[1].got, c.list[1].want, 'progress is capped at the goal'); assert.equal(c.list[1].rew.n, 60, 'reward capped');
  assert.equal(c.next, 0); assert.equal(c.day, ''); assert.equal(c.pts, ORDERS.ribbonClaims); assert.equal(c.coins, ORDERS.coinsPerDay); assert.equal(c.t, 0); assert.ok(c.seq >= 9, 'new ids never repeat');
  const many = clean({ list: Array.from({ length: 20 }, (_, i) => ({ ...ok, id: i })) }); assert.equal(many.list.length, ORDERS.max, 'no more than 3 waiting');
  // a damaged save loads as an empty board
  fresh(); G.s.orders = { list: 'no', seq: {} }; G.ready = true; S.save(); S.load(); assert.deepEqual(G.s.orders.list, []);
  // an old save with no orders at all
  fresh(); const o = S.newState(); delete o.orders; store[S.SAVE_KEY] = JSON.stringify(o); S.load(); assert.deepEqual(G.s.orders, OS.newOrders());
}
// ---------- cloud merge: the board that changed later wins; the day's caps never loosen ----------
{
  const mk = (t, ids, extra = {}) => ({ ...OS.newOrders(), t, list: ids.map((id) => ({ id, who: 'grocer', want: 100, got: 10, at: 1, exp: 9e12, rew: { k: 'cash', n: 3 }, gone: 0 })), seq: Math.max(0, ...ids) + 1, ...extra });
  const a = mk(10, [1, 2]), b = mk(20, [5]);
  assert.deepEqual(OS.mergeOrders(a, b).list.map((q) => q.id), [5], 'the newer board wins'); assert.deepEqual(OS.mergeOrders(b, a).list.map((q) => q.id), [5], 'either way round');
  assert.equal(OS.mergeOrders(a, b).seq, 6, 'ids never repeat');
  const t1 = mk(10, [1]); const t2 = mk(10, [1]); t2.list[0].got = 90; assert.equal(OS.mergeOrders(t1, t2).list[0].got, 90, 'a tie: the one further along');
  const c1 = mk(10, [1], { day: '2027-01-13', pts: 3, coins: 2 }), c2 = mk(20, [2], { day: '2027-01-13', pts: 1, coins: 10 });
  const m = OS.mergeOrders(c1, c2); assert.equal(m.pts, 3); assert.equal(m.coins, ORDERS.coinsPerDay, 'the higher cap use on the same day, so swapping saves gains nothing');
  const d1 = mk(10, [1], { day: '2027-01-14', pts: 1, coins: 1 }), d2 = mk(20, [2], { day: '2027-01-13', pts: 3, coins: 10 }); const m2 = OS.mergeOrders(d1, d2); assert.equal(m2.day, '2027-01-14'); assert.equal(m2.coins, 1, 'a later day starts fresh');
  assert.deepEqual(OS.mergeOrders(undefined, b).list.map((q) => q.id), [5], 'an older cloud save with no orders'); assert.deepEqual(OS.mergeOrders(a, null).list.map((q) => q.id), [1, 2]);
}
// ---------- alert fingerprint ----------
{ farm(3); O.ensureOrders(); const s1 = O.ordersSig(); fill(); assert.notEqual(O.ordersSig(), s1, 'a filled order changes the dot'); }

console.log('orders OK');
