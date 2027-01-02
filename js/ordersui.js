// The Orders screen: a section of the Daily tab (next to Gift, Challenges, Fair and Achievements), and the messages about orders.
// Rules are in orders.js; this file only shows them and handles taps.
import { ORDERS, ORDER_WHO, FAIR } from './data.js?v=90';
import { G, save, on } from './state.js?v=90';
import { ordersOpen, ensureOrders, liveOrders, orderReady, claimOrder, clearOrder } from './orders.js?v=90';
import { fairNow } from './fair.js?v=90';
import { toast, fairHooks, updateAlerts } from './ui.js?v=90';
import { px } from './icons.js?v=90';
import { buzz } from './native.js?v=90';
import { sfx } from './audio.js?v=90';
import { fmt, fmtTime } from './util.js?v=90';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const setHTML = (e, html) => { if (e._html !== html) { e._html = html; e.innerHTML = html; } };
const setText = (e, txt) => { if (e._txt !== txt) { e._txt = txt; e.textContent = txt; } };
const WHO_ICON = { grocer: 'basket', chips: 'potato', canteen: 'house' };
const REW_ICON = { coins: 'coin', cash: 'cash', boost: 'cash' };

// "2 Skill Coins", "3 minutes of earnings", "Cash x2 for 15 minutes" (the words the Fair uses for the same rewards)
export const orderRewardText = (r) => (r.k === 'coins' ? `${r.n} Skill Coins` : r.k === 'cash' ? `${r.n} minutes of earnings` : `Cash x2 for ${r.n} minutes`);
const timeLeft = (ms) => fmtTime(Math.max(0, ms) / 1000);

export function buildOrdersPane() {
  const root = el('div', 'orderspane');
  const title = root.appendChild(el('div', 'branch', 'Orders from the village shops'));
  const head = root.appendChild(el('div', 'note'));
  const list = root.appendChild(el('div', 'orderlist'));
  const empty = root.appendChild(el('div', 'note'));
  const foot = root.appendChild(el('div', 'note'));
  const rows = new Map();   // order id -> { row, ... }
  const build = (x) => {
    const row = el('div', 'row task order');
    row.innerHTML = `<div class="ic"></div><div class="info"><b></b><div class="bar"><i></i><em></em></div><small class="rew"></small><small class="left"></small></div>`;
    const btn = el('button', 'buy coin', '');
    row.appendChild(btn);
    btn.onclick = () => {
      const o = G.s.orders.list.find((q) => q.id === x.id);
      if (!o) return;
      if (o.gone) { clearOrder(x.id); save(); update(); return; }
      const r = claimOrder(x.id);
      if (!r.ok) return;
      sfx.coin(); buzz('medium');
      toast(r.rew.k === 'boost' ? `Order filled: ${orderRewardText(r.rew).toLowerCase()}` : r.coins ? `Order filled: +${r.coins} Skill Coins` : `Order filled: +$${fmt(r.cash)} cash`, REW_ICON[r.rew.k]);
      save(); update(); updateAlerts();
    };
    list.appendChild(row);
    return { row, btn };
  };
  function update() {
    const o = G.s.orders, now = fairNow();
    if (ordersOpen()) ensureOrders(now);
    setText(head, `Everything you pick counts towards every order, and skipping one costs nothing. A new order comes every ${ORDERS.everyH} hours, up to ${ORDERS.max} at a time, and each one runs out after ${ORDERS.lifeH} hours.`);
    const ids = new Set(o.list.map((x) => x.id));
    for (const [id, r] of rows) if (!ids.has(id)) { r.row.remove(); rows.delete(id); }
    for (const x of o.list) {
      const r = rows.get(x.id) || (rows.set(x.id, build(x)), rows.get(x.id));
      const ready = orderReady(x);
      setHTML(r.row.querySelector('.ic'), px(WHO_ICON[x.who], 'lg'));
      setText(r.row.querySelector('b'), `${ORDER_WHO[x.who]} wants ${fmt(x.want)} potatoes`);
      r.row.querySelector('.bar i').style.width = `${Math.min(100, (x.got / x.want) * 100)}%`;
      setText(r.row.querySelector('.bar em'), `${fmt(Math.floor(x.got))} / ${fmt(x.want)}`);
      setHTML(r.row.querySelector('.rew'), `${px(REW_ICON[x.rew.k])} ${orderRewardText(x.rew)}`);
      setText(r.row.querySelector('.left'), x.gone ? 'Ran out of time. No penalty, new orders keep coming.' : ready ? '' : `Ends in ${timeLeft(x.exp - now)}`);
      r.row.querySelector('.bar').hidden = !!x.gone;
      setHTML(r.btn, x.gone ? 'Clear' : 'Claim');
      r.btn.classList.toggle('no', !x.gone && !ready);
      r.btn.classList.toggle('alt', !!x.gone);
      r.btn.classList.toggle('coin', !x.gone);
      r.row.classList.toggle('locked', !!x.gone);
      r.row.classList.toggle('ready', ready);
    }
    // new orders first, the ones that ran out last
    [...o.list].sort((a, b) => (a.gone ? 1 : 0) - (b.gone ? 1 : 0) || a.id - b.id).forEach((x) => list.appendChild(rows.get(x.id).row));
    if (!ordersOpen()) setText(empty, `Orders open when you reach farm ${ORDERS.fromFarm + 1}.`);
    else if (!liveOrders().length) setText(empty, o.next > now ? `No orders right now. The next one comes in ${timeLeft(o.next - now)}.` : 'No orders right now. The next one is on its way.');
    else setText(empty, liveOrders().length < ORDERS.max && o.next > now ? `The next order comes in ${timeLeft(o.next - now)}.` : '');
    empty.hidden = !empty._txt;
    setHTML(foot, `${px('ribbon')} The first ${ORDERS.ribbonClaims} orders you claim each day also give ${ORDERS.ribbons} Ribbons for the ${FAIR.name}. Orders give up to ${ORDERS.coinsPerDay} Skill Coins a day, and any extra pays cash instead. Everything stays on your phone.`);
  }
  return { el: root, update };
}

// ---------- messages (called from the game loop) ----------
export function ordersTick() {
  if (ordersOpen()) ensureOrders();
}
export function initOrders() {
  fairHooks.orders = buildOrdersPane;
  on((type, d) => {
    if (type === 'orderNew') {
      // only the very first order is news; after that the Daily tab's dot says it
      if (d.first && d.first.id === 0) toast('The village shops have an order for you! Find it in the Daily tab, under Orders.', 'basket', { tip: true });
    } else if (type === 'orderDone') toast(`${ORDER_WHO[d.who]}'s order is ready! Claim it in the Daily tab.`, 'basket', { tip: true });
  });
}
