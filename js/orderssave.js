// What the Greengrocer's orders keep in a save, and how two copies of it are cleaned and merged (no DOM, no game state).
// Shape: { list: [order], next, seq, day, pts, coins, t }
//   order: { id, who, want, got, at, exp, rew: { k, n }, gone }   (gone: 0, or when it ran out)
//   next: when the next order is due; seq: orders made so far; day, pts, coins: the local day and what orders already gave today (the daily caps);
//   t: when the board last changed (an order came, was claimed, ran out or was cleared), so the newer copy wins in a cloud merge.
import { ORDERS } from './data.js?v=88';

const WHO = new Set(ORDERS.who);
const REW = new Set(['coins', 'cash', 'boost']);
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : d);

export const newOrders = () => ({ list: [], next: 0, seq: 0, day: '', pts: 0, coins: 0, t: 0 });

// Anything odd in a saved board is dropped rather than trusted.
export function cleanOrders(raw) {
  const o = newOrders();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return o;
  const ids = new Set();
  for (const x of Array.isArray(raw.list) ? raw.list : []) {
    if (!x || typeof x !== 'object' || !WHO.has(x.who) || !x.rew || !REW.has(x.rew.k)) continue;
    const want = num(x.want), id = Math.floor(num(x.id, -1));
    if (!(want > 0) || id < 0 || ids.has(id)) continue;
    ids.add(id);
    o.list.push({
      id, who: x.who, want: Math.min(1e300, want), got: Math.min(want, Math.max(0, num(x.got))),
      at: Math.max(0, num(x.at)), exp: Math.max(0, num(x.exp)), rew: { k: x.rew.k, n: Math.min(60, Math.max(1, Math.floor(num(x.rew.n, 1)))) },
      gone: Math.max(0, num(x.gone)),
    });
  }
  const live = o.list.filter((x) => !x.gone), gone = o.list.filter((x) => x.gone);
  o.list = [...live.slice(0, ORDERS.max), ...gone.slice(0, ORDERS.max)];
  o.next = Math.max(0, num(raw.next));
  o.seq = Math.min(1e9, Math.max(0, Math.floor(num(raw.seq)), ...o.list.map((x) => x.id + 1)));
  o.day = typeof raw.day === 'string' ? raw.day.slice(0, 12) : '';
  o.pts = Math.min(ORDERS.ribbonClaims, Math.max(0, Math.floor(num(raw.pts))));
  o.coins = Math.min(ORDERS.coinsPerDay, Math.max(0, Math.floor(num(raw.coins))));
  o.t = Math.max(0, num(raw.t));
  return o;
}

// Two copies of one player's board (this phone and the cloud): the one that changed later wins (on a tie, the one further along).
// The day's caps are never loosened by a merge: on the same day the higher of each is kept, and a later day wins.
export function mergeOrders(a, b) {
  const x = cleanOrders(a), y = cleanOrders(b);
  const prog = (o) => o.list.reduce((s, q) => s + q.got / q.want, 0);
  const w = x.t !== y.t ? (x.t > y.t ? x : y) : prog(x) >= prog(y) ? x : y;
  const out = { ...w, seq: Math.max(x.seq, y.seq) };
  if (x.day === y.day) { out.pts = Math.max(x.pts, y.pts); out.coins = Math.max(x.coins, y.coins); }
  else { const d = x.day > y.day ? x : y; out.day = d.day; out.pts = d.pts; out.coins = d.coins; }
  return out;
}
