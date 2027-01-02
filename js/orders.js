// The Greengrocer's orders: optional deliveries in the Daily tab (a grocer, a chip shop or a school canteen wants N potatoes).
// Rules only, no DOM, so it can be tested in Node. The potatoes picked reach this file through hooks.orders(n), called from state.js dailyAdd('pick').
// Numbers are in data.js (ORDERS). Nothing here leaves the phone, and nothing pushes an ad or a purchase: an order nobody fills just runs out.
import { ORDERS, ORDER_WHO } from './data.js?v=90';
import { G, hooks, today, homeUnlocked, incomePerSec, addBoost, fillJar, emitEvent, save } from './state.js?v=90';
import { fairNow } from './fair.js?v=90';
import { rng } from './util.js?v=90';

const HOUR = 3600e3;
export const ordersOpen = () => homeUnlocked() >= ORDERS.fromFarm;   // from farm 2 of the home farm (long after the guided start)
export const liveOrders = () => G.s.orders.list.filter((x) => !x.gone);
export const orderReady = (x) => !x.gone && x.got >= x.want;
export const ordersReady = () => liveOrders().filter(orderReady).length;

// potatoes a minute of normal picking brings in on this farm: the tools plus about 3 digs a second; before the Hired Hauler the basket's trips slow it down
function flowPerSec() {
  const st = G.st, rate = Math.max(0.1, st.toolRate + st.handPower * ORDERS.digsPerSec);
  return st.hauler ? rate : st.capacity / (st.capacity / rate + st.trip);
}
// 2 significant digits, so the asked-for number reads well ("1.2K", not "1,234")
const nice = (n) => { if (!(n >= 100)) return Math.max(ORDERS.minWant, Math.round(n)); const p = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };

function makeOrder(now) {
  const o = G.s.orders, r = rng(`order-${o.seq}-${G.s.seed}`);
  const total = ORDERS.sizes.reduce((s, z) => s + z.weight, 0);
  let pick = r() * total, size = ORDERS.sizes[0];
  for (const z of ORDERS.sizes) { if (pick < z.weight) { size = z; break; } pick -= z.weight; }
  const rew = size.rew[Math.floor(r() * size.rew.length)];
  const x = { id: o.seq, who: ORDERS.who[o.seq % ORDERS.who.length], want: nice(flowPerSec() * 60 * size.mins), got: 0, at: now, exp: now + ORDERS.lifeH * HOUR, rew: { k: rew.k, n: rew.n }, gone: 0 };
  o.seq++;
  o.list.push(x);
  return x;
}

// Brings the board up to date: orders that ran out are greyed, old ones cleared, and a new order is made when one is due.
// Returns the orders made (for the message); call it often (it does nothing most of the time).
export function ensureOrders(now = fairNow()) {
  const o = G.s.orders, made = [];
  if (!ordersOpen()) return made;
  let changed = false;
  for (const x of o.list) if (!x.gone && x.got < x.want && now >= x.exp) { x.gone = now; changed = true; }
  const keep = o.list.filter((x) => !x.gone || now - x.gone < ORDERS.goneH * HOUR);
  if (keep.length !== o.list.length) { o.list = keep; changed = true; }
  let live = liveOrders().length;
  if (live >= ORDERS.max) o.next = now + ORDERS.everyH * HOUR;   // the timer waits while the board is full
  else {
    if (!o.next) o.next = now;   // the first order comes straight away
    while (live < ORDERS.max && o.next <= now) { made.push(makeOrder(now)); o.next += ORDERS.everyH * HOUR; live++; changed = true; }
    if (o.next <= now) o.next = now + ORDERS.everyH * HOUR;   // a long time away makes at most a full board, not a backlog
  }
  if (changed) o.t = now;
  if (made.length) emitEvent('orderNew', { n: made.length, first: made[0] });
  return made;
}

// Potatoes picked: every shown order counts them from the moment it appears.
hooks.orders = (n) => {
  const o = G.s.orders, now = fairNow();
  for (const x of o.list) {
    if (x.gone || x.got >= x.want || now >= x.exp) continue;
    x.got = Math.min(x.want, x.got + n);
    if (x.got >= x.want) emitEvent('orderDone', { id: x.id, who: x.who });
  }
};

// The reward text is built from the order (and the game's words) in ordersui.js. Returns { ok, coins, cash, boost, ribbons } or { ok: false }.
export function claimOrder(id, now = fairNow()) {
  const o = G.s.orders, i = o.list.findIndex((x) => x.id === id);
  const x = o.list[i];
  if (!x || !orderReady(x)) return { ok: false };
  o.list.splice(i, 1);
  const day = today();
  if (o.day !== day) { o.day = day; o.pts = 0; o.coins = 0; }
  const s = G.s, out = { ok: true, who: x.who, rew: x.rew, coins: 0, cash: 0, boost: 0, ribbons: 0 };
  if (x.rew.k === 'coins') {
    const give = Math.min(x.rew.n, Math.max(0, ORDERS.coinsPerDay - o.coins));
    o.coins += give; s.coins += give; fillJar(give); out.coins = give;
    const extra = x.rew.n - give;
    if (extra > 0) { out.cash = incomePerSec() * 60 * ORDERS.coinCashMin * extra; s.cash += out.cash; }
  } else if (x.rew.k === 'cash') { out.cash = incomePerSec() * 60 * x.rew.n; s.cash += out.cash; }
  else if (x.rew.k === 'boost') { addBoost(Date.now(), x.rew.n / 60); out.boost = x.rew.n; }
  if (o.pts < ORDERS.ribbonClaims) { o.pts++; out.ribbons = ORDERS.ribbons; if (hooks.fair) hooks.fair('order', 1); }
  o.t = now;
  save();
  return out;
}
// A lapsed order can be cleared from the board (it also goes by itself after a day).
export function clearOrder(id, now = fairNow()) {
  const o = G.s.orders, i = o.list.findIndex((x) => x.id === id && x.gone);
  if (i < 0) return false;
  o.list.splice(i, 1); o.t = now;
  return true;
}
export const orderTitle = (x) => `${ORDER_WHO[x.who]}`;
// a fingerprint of the board, for the alert dot: a new order, or one that is ready
export const ordersSig = () => liveOrders().map((x) => x.id + (orderReady(x) ? 'r' : '')).join(',');
