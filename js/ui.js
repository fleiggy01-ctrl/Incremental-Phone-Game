// DOM side: HUD, tabs, panels, character creator, modals.
import {
  GAME, TOOLS, UPGRADES, SKILLS, BRANCHES, LOOK_OPTS as O, TUNE_MAX, COIN_CHANCE, MILESTONES,
  mapDef, basketBonus, upgCost, toolCost, tuneCost, unlockAt, unlockName, EXTRA_PETS, coinValue, UNLOCKS, PREMIUM, lookKey, SHOP, PRESTIGE_ITEMS, PRESTIGE_MAX, prestigeItem, COSMETIC_PRODUCTS,
  seasonWindow, productAvailable, eventNow, CALENDAR, ROTATING_THEMES, DATED_THEMES, DAILY_ITEMS, dailyEnds, isDaily, FAIR, FAIR_PAID_COINS, FAIR_LOOK_BY_KEY, fairOpen, STORY,
} from './data.js?v=89';
import { fairInfo } from './fair.js?v=89';
import {
  G, BUY_MODES, bulkCost, buyUpgrade, buyTool, tuneTool, buySkill, skillState, setMap, mapState, mapProgress,
  claimDaily, dailyReward, resetSave, save, valuePerPotato, isUnlocked, setBody, nextUnlock, unlockedCount, ownsProduct, adsLeftToday,
  replant, replantReady, seedsFor, SEED_BONUS, REPLANT_AT, prestigeTier, suggestedUpgrade, homeUnlocked,
  buyCoinBoost, useCoinBoost, canUseCoinBoost, marketLeft,
  boostLeft, canBoost, jarCap, jarPayout, jarReady, achState, achClaimable, nextGoal, claimAch, replantMult,
  calReady, calIndex, claimCal, incomePerSec, managerOn, recalc, autosaves, exportCode, readCode, replaceSave, saveSummary,
} from './state.js?v=89';
import { fmt, fmtTime, fmtCountdown, NUMBER_NAMES, NUMBER_SUFFIXES, tenTo, setNumberStyle } from './util.js?v=89';
import { signCanvas } from './pixelfont.js?v=89';
import { drawThemeSample } from './themes.js?v=89';
import { ME_GROUPS, hasAlert, anyAlert, markSeen } from './alerts.js?v=89';
import { LANGS, t, currentLang } from './i18n.js?v=89';
import { notifyAvailable, askPermission, cancelReminders } from './notify.js?v=89';
import { coinDisplay, setCoinRefresh, setCoinLanding, celebrate, countUp, setTrophyGate } from './fx.js?v=89';
import { drawPlayer, drawIcon, drawPet, drawHouse, HOUSE_STEPS, HOUSE_PAIRS, autoHouse, houseTier, houseFor } from './sprites.js?v=89';
import { loadBoard } from './leaderboard.js?v=89';
import { px, portraitURL } from './icons.js?v=89';
import { isNative, isIOS, buzz, applySystemBars } from './native.js?v=89';
import { shop, buy, restorePurchases, watchAd, watchBoostAd, watchSkipAd, priceOf, coinPackProduct, onShopChange, adPrivacyOptions, supportId, shopNow, adsAvailable } from './shop.js?v=89';
import { sfx, applyVolumes, unlockAudio } from './audio.js?v=89';
import { cloud, signInCloud, uploadNow, onCloudChange } from './cloud.js?v=89';

import { deleteAccount, frenzyLeft } from './commune.js?v=89';
import { onCoFarm } from './state.js?v=89';
import { CO, CO_OUTFITS, treatsPerSeason } from './data.js?v=89';
import { setName, legendEarned, petLevel } from './state.js?v=89';
import { NAME_MAX, NAME_WHY, checkName } from './namecheck.js?v=89';
const $ = (id) => document.getElementById(id);
const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

let buyMode = 1;
let current = null;   // { tab, panel }
// Panels remember their sub-tab and how far down they were scrolled (until the game closes).
const lastSub = {};     // area ('shop', 'daily', 'me') -> sub-tab id
const scrollMemo = {};  // 'tab:sub' -> scrollTop
const memoKey = (tab) => `${tab}:${lastSub[tab] || ''}`;
function rememberScroll() { if (current) scrollMemo[memoKey(current.tab)] = $('sheetbody').scrollTop; }
let tickHandle = 0;

// ---------- toasts / modal ----------
// Messages at the top of the farm. Every one can be closed with its X (or a tap).
// Each stays up just long enough to read: 1.5 s plus 45 ms per character, between 2 and 5.5 s.
export const readTime = (msg) => Math.min(5500, Math.max(2000, 1500 + 45 * String(msg).length));
// A message that is already on screen is never shown twice (repeated taps don't stack copies).
const shownToasts = new Set();
// While a panel is open, messages the player didn't just cause (weather, the merchant, tips) wait
// until it closes, so they never cover the panel or its close button. Answers to a tap (a
// purchase, "Not enough cash") still show at once. Waiting messages older than a minute are dropped.
let lastInput = 0;
document.addEventListener('pointerdown', () => { lastInput = performance.now(); }, true);
document.addEventListener('keydown', () => { lastInput = performance.now(); }, true);
const heldToasts = [];
function releaseToasts() {
  const now = Date.now(), list = heldToasts.splice(0).filter((h) => now - h.at < 60e3);
  list.forEach((h, i) => setTimeout(() => toast(h.msg, h.icon, h.opts), 300 + i * 200));
}
// The pet games (petui.js) hold every message and popup until the game ends
const inMiniGame = () => document.body.classList.contains('minigame');
export function holdForMiniGame(on) { modalsHeld = on; if (!on) { releaseToasts(); showNextModal(); } }
export function toast(msg, icon, opts = {}) {
  if (inMiniGame() || (current && performance.now() - lastInput > 800)) {
    if (!heldToasts.some((h) => h.msg === msg)) heldToasts.push({ msg, icon, opts, at: Date.now() });
    if (heldToasts.length > 3) heldToasts.shift();
    return;
  }
  if (shownToasts.has(msg)) return;
  shownToasts.add(msg);
  const t = el('div', 'toast' + (opts.tip ? ' tip' : ''));
  if (icon) t.innerHTML = px(icon);
  t.appendChild(el('span', 'msg')).textContent = msg;
  const x = el('button', 'tclose', px('close'));
  x.type = 'button';
  x.setAttribute('aria-label', 'Close tip');
  t.appendChild(x);
  const close = () => { shownToasts.delete(msg); t.classList.add('gone'); setTimeout(() => t.remove(), 150); };
  t.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); close(); });
  $('toasts').appendChild(t);
  while ($('toasts').children.length > 3) { const old = $('toasts').firstChild; if (old._msg) shownToasts.delete(old._msg); old.remove(); }
  t._msg = msg;
  const life = readTime(msg);
  t.style.animationDuration = life + 'ms';
  setTimeout(close, life);
}
// also waits while the team menu is open or a member's farm is being visited
setTrophyGate(() => !current && !modalOpen && !inMiniGame() && !$('toasts').children.length && !document.querySelector('#copanel.open, #petpanel.open') && !$('app').classList.contains('visiting'));
// Writes only when the content changes. Panels refresh 4x a second; rewriting a button's
// contents while a finger is on it makes phones drop the tap.
const setHTML = (e, html) => { if (e._html !== html) { e._html = html; e.innerHTML = html; } };
const setText = (e, txt) => { if (e._txt !== txt) { e._txt = txt; e.textContent = txt; } };

// Modals are queued: one shows at a time, and none show before the player presses Play.
const modalQueue = [];
let modalOpen = false, modalsHeld = true, modalOpenedAt = 0;
// A popup can open on the finger-down of a field tap; the click that follows the
// finger-up must not land on the popup's button and close it straight away.
document.addEventListener('click', (e) => {
  if (modalOpen && performance.now() - modalOpenedAt < 400 && e.target.closest && e.target.closest('#modal')) {
    e.stopPropagation(); e.preventDefault();
  }
}, true);
let modalBack = null; // what the Android back button does for the open popup
let modalX = null;    // what the popup's top-right X does
// The popup frame (border and X) stays put; only the inside scrolls.
function modalFrame() {
  const frame = $('modalcard');
  let inner = $('modalinner');
  if (!inner) {
    frame.innerHTML = '';
    const x = el('button', 'modalx', px('close'));
    x.id = 'modalx'; x.type = 'button'; x.setAttribute('aria-label', 'Close');
    x.onclick = () => { if (modalOpen && performance.now() - modalOpenedAt > 300) (modalX || closeModal)(); };
    const head = el('div', '');
    head.id = 'modalhead';
    head.appendChild(x);
    inner = el('div', '');
    inner.id = 'modalinner';
    frame.append(head, inner);
  }
  return inner;
}
// the popup's title (its first heading) moves into the fixed header next to the X
function liftTitle(inner) {
  const head = $('modalhead');
  head.querySelectorAll('h3').forEach((h) => h.remove());
  const h = inner.firstElementChild;
  if (h && h.tagName === 'H3') head.insertBefore(h, head.firstChild);
}
function showNextModal() {
  if (modalOpen || modalsHeld || !modalQueue.length) return;
  modalOpen = true;
  modalOpenedAt = performance.now();
  const card = modalFrame();
  card.innerHTML = '';
  card.scrollTop = 0;
  modalBack = null; modalX = null;
  $('modalx').hidden = false;
  // a popup that fails to build must not block every popup after it
  try { modalQueue.shift()(card, closeModal); } catch (e) { console.error(e); modalOpen = false; card.innerHTML = ''; setTimeout(showNextModal, 0); return; }
  liftTitle(card);
  // default back action: press the popup's main button
  if (!modalBack) modalBack = () => { const bs = card.querySelectorAll('.big'); if (bs.length) bs[bs.length - 1].click(); else closeModal(); };
  // default X: a popup with one button presses it (OK, Collect, Close); otherwise it just closes
  if (!modalX) modalX = () => { const bs = card.querySelectorAll('.big'); if (bs.length === 1) bs[0].click(); else closeModal(); };
  $('modal').hidden = false;
}
function closeModal() {
  $('modal').hidden = true;
  modalOpen = false;
  modalBack = null;
  showNextModal();
}
// Android back button: close the top-most popup or panel. Returns true if something closed.
export function backPressed() {
  if (modalOpen) { if (performance.now() - modalOpenedAt > 300 && modalBack) modalBack(); return true; }
  if (current) { closeSheet(); return true; }
  return false;
}
export function releaseModals() { modalsHeld = false; showNextModal(); }
export function modal(html, buttonText = 'OK', onClose) {
  modalQueue.push((card, close) => {
    card.innerHTML = typeof html === 'function' ? html() : html;   // (a function is read when the popup opens)
    const b = el('button', 'big', buttonText);
    b.onclick = () => { close(); if (onClose) onClose(); };
    card.appendChild(b);
  });
  showNextModal();
}

// A popup with several answers. The back button does nothing here: the player has to pick.
// buttons: [{ text, onClick, alt, danger, cancel }] (alt = secondary styling; cancel = what the X does.
// Without a cancel button the X only closes the popup, and nothing is chosen.)
// opts.noX: no X at all, the answer buttons are the only way out (the travelling merchant).
// A popup built by code: build(card, close) fills it in.
export function customModal(build) { modalQueue.push(build); showNextModal(); }
// The Commune menu (coui.js) loads after this file and fills these in
export const coHooks = { close: () => {}, isOpen: () => false };
// ...and so does the pets screen (petui.js)
export const petHooks = { open: () => {}, close: () => {}, isOpen: () => false };
// ...and the Harvest Fair pane of the Daily tab (fairui.js)
export const fairHooks = { pane: null, heir: null, orders: null };
// A popup to type a name (the farmer's or a pet's). save(name) returns { r: 'ok' } or { r: 'bad', why }
// (why is a key of NAME_WHY), or { r: 'points' } when renaming costs a pet skill point the pet doesn't have.
export function nameDialog({ title, value = '', note = '', save: onSave, extra = null }) {
  customModal((card, close) => {
    card.appendChild(el('h3', '', title));
    if (note) card.appendChild(el('p', 'note', note));
    const inp = el('input');
    inp.type = 'text'; inp.maxLength = NAME_MAX; inp.value = value; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.setAttribute('data-noi18n', '');
    card.appendChild(inp);
    const err = card.appendChild(el('p', 'note bad', ''));
    err.hidden = true;
    if (extra) card.appendChild(extra(inp));
    const ok = el('button', 'big wide', 'Save');
    ok.onclick = () => {
      const r = onSave(inp.value);
      if (r && r.r === 'ok') { close(); return; }
      err.hidden = false;
      err.textContent = r && r.r === 'bad' ? NAME_WHY[r.why] : r && r.r === 'points' ? 'Changing a name costs 1 pet skill point. Level your pet up in the pet games to get one.' : 'That name did not change.';
      sfx.denied(); buzz('light');
    };
    const no = el('button', 'big wide alt', 'Cancel');
    no.onclick = close;
    card.append(ok, no);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); });
    setTimeout(() => inp.focus(), 50);
  });
}
export function choice(html, buttons, opts = {}) {
  modalQueue[opts.first ? 'unshift' : 'push']((card, close) => {
    card.innerHTML = typeof html === 'function' ? html() : html;   // (a function is read when the popup opens, and so can a button's text)
    if (opts.noX) $('modalx').hidden = true;
    for (const bt of buttons) {
      const b = el('button', `big wide${bt.alt ? ' alt' : ''}${bt.danger ? ' danger' : ''}`, typeof bt.text === 'function' ? bt.text() : bt.text);
      // bt.hold: keep waiting popups held while this answer starts a game or opens a panel (its handler releases them)
      b.onclick = () => { if (bt.hold) holdForMiniGame(true); close(); bt.onClick(); };
      card.appendChild(b);
      if (bt.cancel) modalX = () => b.click();
    }
    if (!modalX) modalX = close;
    modalBack = () => {};
  });
  showNextModal();
}

// ---------- HUD ----------
// Late-game numbers like "10.00Qa" don't fit the top bar at full size: shrink them a little.
function statText(e, txt) {
  if (e._txt === txt) return;
  setText(e, txt);
  e.classList.toggle('long', txt.length === 5 || txt.length === 6);
  e.classList.toggle('xlong', txt.length >= 7);
}
setCoinRefresh(() => statText($('coins'), fmt(coinDisplay(G.s.coins))));
let goalAt = -1e9;
export function updateHud() {
  const s = G.s, st = G.st;
  const def = mapDef(s.map), pct = Math.min(100, mapProgress(s.map) * 100);
  statText($('cash'), fmt(s.cash));
  statText($('coins'), fmt(coinDisplay(s.coins)));
  statText($('total'), fmt(Math.floor(s.total)));
  $('app').classList.toggle('cofarm', onCoFarm());
  setText($('mapname'), onCoFarm() ? `Commune farm (${s.map + 1}/${CO.maxLevel + 1})` : def.name);
  const pctTxt = pct.toFixed(1);
  if ($('mapfill')._w !== pctTxt) { $('mapfill')._w = pctTxt; $('mapfill').style.width = pctTxt + '%'; }
  const clears = mapState(s.map).clears;
  setText($('mappct'), `${pctTxt}%${clears ? ` · cleared ${clears}x` : ''}`);
  // "Next goal": the nearest achievement, refreshed every 2 seconds (after the guided start)
  const now = performance.now();
  if (now - goalAt > 2000) {
    goalAt = now;
    const g = s.tut >= 99 ? nextGoal() : null, gb = $('goalbar');
    gb.hidden = !g;
    if (g) {
      // separate pieces, so the achievement's own (already translated) text is reused
      const gt = $('goaltext'), k = `${g.a.id}|${Math.floor(g.v)}`;
      if (gt._k !== k) { gt._k = k; gt.innerHTML = `Next goal: <span>${g.a.desc}</span> (${fmt(Math.floor(g.v))}/${fmt(g.goal)})`; }
      $('goalfill').style.width = (g.f * 100).toFixed(1) + '%';
      const gr = $('goalreward');   // a goal with a reward to preview (the first pet)
      gr.hidden = !g.a.reward;
      if (g.a.reward) setText(gr, g.a.reward);
    }
  }
  const h = $('haul'), carried = Math.floor(s.carried);
  h.classList.toggle('busy', !!G.haul);
  h.classList.toggle('ready', !G.haul && s.carried >= st.capacity - 1e-6);
  let fill;
  if (G.haul) {
    fill = (G.haul.t / G.haul.dur) * 100;
    setHaulIcon('walk');
    setText($('haultext'), G.haul.t < G.haul.dur / 2 ? 'Walking to the storehouse…' : 'Heading back…');
  } else {
    fill = Math.min(100, (s.carried / st.capacity) * 100);
    setHaulIcon('basket');
    setText($('haultext'), s.carried <= 0 ? `Basket empty (0/${fmt(st.capacity)})`
      : `Haul ${fmt(carried)}/${fmt(st.capacity)} (+$${fmt(s.carriedCash)})`);
  }
  const fw = fill.toFixed(0);
  if ($('haulfill')._w !== fw) { $('haulfill')._w = fw; $('haulfill').style.width = fw + '%'; }
}

let haulIcon = 'basket';
function setHaulIcon(name) {
  if (haulIcon === name) return;
  haulIcon = name;
  $('haulicon').innerHTML = px(name);
}
// Feedback when a purchase can't happen, so a tap never looks ignored.
let lastDenied = 0;
function denied(btn, msg = 'Not enough cash yet') {
  btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope');
  sfx.denied(); buzz('denied');
  if (msg && Date.now() - lastDenied > 1200) { lastDenied = Date.now(); toast(msg); }
}
const cashTag = (n) => `${px('cash')}${fmt(n)}`;
const coinTag = (n) => `${px('coin')}${fmt(n)}`;

// A Buy button the player can't afford yet fills up as the money comes in, and gives a little
// pop when it turns green. blocked: maxed or locked (greyed, no fill).
function afford(btn, have, cost, blocked = false) {
  const no = blocked || !(have >= cost);
  btn.classList.toggle('no', no);
  const fill = no && !blocked && cost > 0 ? (Math.floor(Math.min(1, Math.max(0, have / cost)) * 40) / 40).toFixed(3) : '';
  if (btn._fill !== fill) { btn._fill = fill; btn.classList.toggle('filling', !!fill); btn.style.setProperty('--fill', fill || '0'); }
  if (btn._wasShort && !no) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
  btn._wasShort = no && !blocked;
}
document.addEventListener('animationend', (e) => { if (e.animationName === 'pop') e.target.classList.remove('pop'); });

// Hold a Buy, Learn or Tune-up button to keep buying, faster the longer it's held.
// act(repeat) buys once and returns true. On a repeat a failed buy just stops (no message).
let lastBuyFx = 0;
function bought() {
  const now = performance.now();
  if (now - lastBuyFx < 90) return; // fast repeats: not every purchase needs a sound
  lastBuyFx = now; sfx.buy(); buzz('medium');
}
function holdToBuy(btn, act) {
  let timer = 0, n = 0, x0 = 0, y0 = 0;
  const stop = () => { clearTimeout(timer); timer = 0; };
  const step = () => {
    if (!btn.isConnected || !act(true)) { stop(); return; }
    n++;
    timer = setTimeout(step, Math.max(45, 220 * Math.pow(0.85, n)));
  };
  btn.addEventListener('pointerdown', (e) => {
    n = 0; x0 = e.clientX; y0 = e.clientY; stop();
    try { btn.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ }
    timer = setTimeout(step, 420);
  });
  btn.addEventListener('pointermove', (e) => { if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, stop);
  // the click that ends a hold doesn't buy one more
  btn.onclick = () => { if (n > 0) { n = 0; return; } act(false); };
}

// Hold an upgrade, tool or skill (not its button) to see exactly what the next purchase changes.
function longPress(target, fn) {
  let timer = 0, x0 = 0, y0 = 0;
  const stop = () => { clearTimeout(timer); timer = 0; };
  target.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    x0 = e.clientX; y0 = e.clientY; stop();
    timer = setTimeout(() => { timer = 0; buzz('tick'); fn(); }, 450);
  });
  target.addEventListener('pointermove', (e) => { if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) stop(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) target.addEventListener(ev, stop);
  target.addEventListener('contextmenu', (e) => e.preventDefault());
}
const STAT_LINES = [
  ['handPower', 'Potatoes per dig', (v) => fmt(v)],
  ['critChance', 'Lucky dig chance', (v) => `${Math.round(v * 100)}%`],
  ['critMult', 'Lucky digs pay', (v) => `x${fmt(v)}`],
  ['valueMult', 'Cash per potato', (v) => `x${v.toFixed(2)}`],
  ['capacity', 'Basket holds', (v) => fmt(v)],
  ['trip', 'Round trip (seconds)', (v) => v.toFixed(2)],
  ['toolRate', 'Tools dig per second', (v) => fmt(v)],
  ['haulLimit', 'Most hauled per second', (v) => fmt(v)],
];
const BOOL_LINES = [['hauler', 'Hired Hauler'], ['dual', 'Dual Baskets']];
// What changing the save (change() returns an undo) does to the numbers, as "before → after" rows.
function whatIf(change) {
  const snap = () => ({ ...G.st });
  const before = snap();
  const undo = change();
  recalc();
  const after = snap();
  undo();
  recalc();
  const rows = [];
  for (const [k, label, f] of STAT_LINES) {
    const a = f(before[k]), b = f(after[k]);
    if (a !== b) rows.push(`<div class="whatif"><span>${label}</span><b>${a}<i aria-label="to"></i>${b}</b></div>`);
  }
  for (const [k, label] of BOOL_LINES) if (!before[k] && after[k]) rows.push(`<div class="whatif"><span>${label}</span><b><span>Off</span><i aria-label="to"></i><span>On</span></b></div>`);
  return rows.join('');
}
// change one level map (G.s.upg, tools, tune, skills) by n for a what-if, and put it back after
const plusLevels = (obj, id, n) => () => { const old = obj[id]; obj[id] = (old || 0) + n; return () => { if (old === undefined) delete obj[id]; else obj[id] = old; }; };
function details(title, desc, rowsHtml, costLine) {
  modal(`<h3>${title}</h3><p class="note">${desc}</p>${rowsHtml ? `<div class="whatifs"><small>Next purchase</small>${rowsHtml}</div>` : ''}${costLine ? `<p class="note">${costLine}</p>` : ''}`, 'Close');
}
// How holding works: a note at the top of Upgrades and Tools, the first 3 times they open
// (inside the panel, so it never covers anything). Not during the guided start: it has its own tips.
function holdTip(root) {
  const n = G.s.holdTip === true ? 3 : Number(G.s.holdTip) || 0;
  if (n >= 3 || G.s.tut < 99) return;
  G.s.holdTip = n + 1; save();
  root.appendChild(el('div', 'note tipnote', `${px('hand')} Tip: hold a Buy button to keep buying. Hold a name to see what the next one changes.`));
}

// The Me tab shows the player's own farmer.
export function updateMeIcon() {
  const e = $('meicon');
  if (e) e.innerHTML = `<img class="px i" src="${portraitURL(G.s.look)}" alt="">`;
}

// ---------- panels ----------
const TITLES = { book: 'Collection Book', shop: 'Shop', upgrades: 'Upgrades', items: 'Tools', maps: 'Maps', skills: 'Skill Tree', daily: 'Daily Challenges', ranks: 'Top 100 Pickers', me: 'My Farmer' };

export function initTabs() {
  $('goalbar').onclick = () => openTab('daily', { tab: 'ach' });
  document.querySelectorAll('#tabs button').forEach((b) => { b.onclick = () => openTab(b.dataset.tab); });
  $('sheetclose').onclick = closeSheet;
}
export function closeSheet() {
  rememberScroll();
  if (!$('sheet').hidden) sfx.close();
  $('sheet').hidden = true;
  $('sheet').classList.remove('tall'); $('sheet').style.top = '';
  current = null;
  clearInterval(tickHandle);
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.remove('on'));
  releaseToasts();
}
// What a farm adds besides cash: a farmhouse upgrade (farms 2-13), then a bigger basket there
const farmPerk = (i) => (basketBonus(i) > 0 ? `${px('basket')} Basket +${Math.round(basketBonus(i) * 100)}%` : `${px('house')} ${HOUSE_STEPS[houseTier(i)]}`);
// Every panel is the same size, with the same strip of farm showing above and below it.
const landscape = () => window.matchMedia('(orientation: landscape) and (max-height: 560px)').matches;
function sizeSheet() {
  const sh = $('sheet');
  if (sh.hidden) { sh.style.top = ''; return; }
  sh.style.top = '';
  if (landscape()) return; // phone on its side: the panel sits beside the farm (CSS)
  // measured from the layout, not the slide-in animation: the sheet's bottom is its CSS 'bottom'
  const box = sh.offsetParent.getBoundingClientRect(), z = parseFloat(getComputedStyle(sh).zoom) || 1;
  const sheetBottom = box.bottom - parseFloat(getComputedStyle(sh).bottom) * z;
  // the same strip of farm shows above the panel as below it (the field ends a little above the haul bar)
  const field = $('game').getBoundingClientRect();
  const gap = Math.max(4, field.bottom - sheetBottom);
  sh.style.top = `${(Math.max(field.top, $('mapbar').getBoundingClientRect().bottom) - box.top + gap) / z}px`;
}
window.addEventListener('resize', () => requestAnimationFrame(sizeSheet));
export const openTabName = () => (current ? current.tab : null);
export function openTab(tab, opts = {}) {
  if (inMiniGame()) return;   // a pet game is running: no sheets over the game
  coHooks.close(); petHooks.close();
  if (current && current.tab === tab && !opts.focus && !opts.tab && !opts.group) { closeSheet(); return; }
  sfx.open(); buzz('tick');
  rememberScroll();
  const builders = { book: panelBook, shop: panelShop, upgrades: panelUpgrades, items: panelItems, maps: panelMaps, skills: panelSkills, daily: panelDaily, ranks: panelRanks, me: panelMe };
  const panel = builders[tab](opts);
  current = { tab, panel };
  $('sheettitle').textContent = TITLES[tab];
  const body = $('sheetbody');
  body.innerHTML = '';
  body.appendChild(panel.el);
  body.scrollTop = 0;
  $('sheet').hidden = false;
  $('sheet').classList.add('tall');
  sizeSheet();
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  clearInterval(tickHandle);
  if (panel.update) { panel.update(); tickHandle = setInterval(panel.update, 250); }
  // back where the player left it, unless this was opened to show something in particular
  if (!opts.focus && !opts.tab && !opts.group) body.scrollTop = scrollMemo[memoKey(tab)] || 0;
  if (panel.focus) requestAnimationFrame(panel.focus);
  updateAlerts();
}
export const openShop = (focus, tab) => openTab('shop', { focus, tab });

// ---------- alert badges ----------
// A blinking red "!" on a button. Its parent needs position: relative (the CSS gives it .has-alert).
function badge(btn, on) {
  if (!btn) return;
  let b = btn.querySelector(':scope > .alert');
  if (on && !b) { b = el('span', 'alert', '!'); b.setAttribute('aria-label', 'New'); btn.appendChild(b); btn.classList.add('has-alert'); }
  else if (!on && b) { b.remove(); btn.classList.remove('has-alert'); }
}
// Tab buttons outside the panels: Me, Daily and the shop's "+" on the Skill Coins counter.
let sugTipped = null, savingTold = false;
export function updateAlerts() {
  badge(document.querySelector('#tabs [data-tab="me"]'), anyAlert('me:'));
  badge(document.querySelector('#tabs [data-tab="daily"]'), hasAlert('daily:today') || hasAlert('daily:ach') || hasAlert('daily:fair') || hasAlert('daily:orders') || (calReady() && hasAlert('daily:gift')));
  // Starter Pack: say so once, when it first appears in the shop
  if (G.ready && !G.s.starterShown && G.s.unlockedMax >= SHOP.starter.fromMap && !ownsProduct(SHOP.starter.id) && isNative && document.getElementById('title').classList.contains('hide')) {
    G.s.starterShown = true; save();
    choice(`<h3>${px('star')} Starter Pack</h3><p>${SHOP.starter.desc}</p><p class="note">A one-time offer for new farmers. It stays in the Shop's Coins tab.</p>`,
      [{ text: `Have a look (${priceOf(SHOP.starter.id, SHOP.starter.price)})`, onClick: () => openShop(SHOP.starter.id, 'coins') }, { text: 'Maybe later', alt: true, cancel: true, onClick: () => {} }]);
  }
  // a suggested upgrade the player can afford: blink on Upgrades, and say so once
  const sug = suggestedUpgrade(), ready = !!sug && G.s.cash >= sug.cost;
  const upTab = document.querySelector('#tabs [data-tab="upgrades"]');
  badge(upTab, ready && !(current && current.tab === 'upgrades'));
  if (ready && sugTipped !== sug.id && G.ready && document.getElementById('title').classList.contains('hide')) {
    sugTipped = sug.id;
    toast(`Suggested upgrade: ${UPGRADES.find((u) => u.id === sug.id).name}. Open Upgrades to see why.`, 'upgrades', { tip: true });
  }
  // the Hired Hauler is the next thing to save up for: say so once each time the game opens (its progress is at the top of Upgrades)
  if (sug && sug.id === 'hauler' && !ready && !savingTold && G.ready && G.s.tut >= 99 && document.getElementById('title').classList.contains('hide')) {
    savingTold = true;
    toast('Saving up for the Hired Hauler? Its progress is at the top of the Upgrades tab.', 'upgrades', { tip: true });
  }
  if (!sug) sugTipped = null;
  const coin = $('coins') && $('coins').closest('.stat');
  badge(coin, anyAlert('shop:'));
}
// A row of sub-tabs. defs: [[id, label]]. onPick(id) shows that pane.
function subTabs(defs, active, onPick, area) {
  const bar = el('div', 'subtabs');
  const btns = defs.map(([id, label]) => {
    const b = el('button', id === active ? 'on' : '', label);
    b.type = 'button';
    b.onclick = () => {
      if (!b.classList.contains('on')) { sfx.tab(); buzz('tick'); }
      rememberScroll();
      btns.forEach((x) => x.classList.toggle('on', x === b)); onPick(id); markSeen(`${area}:${id}`); refresh(); updateAlerts();
      lastSub[area] = id;
      $('sheetbody').scrollTop = scrollMemo[memoKey(area)] || 0;
      // the new pane fades in
      if (!reducedMotion()) $('sheetbody').querySelectorAll('.pane:not([hidden])').forEach((pn) => pn.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' }));
    };
    bar.appendChild(b);
    return b;
  });
  const refresh = () => defs.forEach(([id], i) => badge(btns[i], hasAlert(`${area}:${id}`)));
  refresh();
  lastSub[area] = active;
  return { el: bar, refresh };
}

// Farm Manager (Legend skill): a switch, shown once it's learned
function managerSwitch() {
  const b = el('button', 'chip manager', '');
  const draw = () => { b.hidden = !(G.s.skills.L5 > 0); b.innerHTML = `${px('cart')} Farm Manager: ${managerOn() ? 'on, buying for you' : 'off'}`; b.classList.toggle('on', managerOn()); };
  b.onclick = () => { G.s.settings.manager = !managerOn(); save(); draw(); };
  draw();
  return b;
}
function buyModeBar(onChange) {
  const bar = el('div', 'seg');
  const btns = BUY_MODES.map((m) => {
    const b = el('button', m === buyMode ? 'on' : '', m === 'max' ? 'Max' : 'x' + m);
    b.onclick = () => { if (buyMode !== m) buzz('tick'); buyMode = m; btns.forEach((x, i) => x.classList.toggle('on', BUY_MODES[i] === m)); onChange(); };
    bar.appendChild(b);
    return b;
  });
  return bar;
}

function panelUpgrades() {
  const root = el('div');
  const rows = [];
  const effect = (id) => {
    const st = G.st, s = G.s;
    switch (id) {
      case 'grip': return `${fmt(st.handPower)} ${st.handPower === 1 ? 'potato' : 'potatoes'} per dig`;
      case 'lucky': return `${Math.round(st.critChance * 100)}% lucky dig chance, pays x${st.critMult}`;
      case 'value': return `x${st.valueMult.toFixed(2)} cash per potato`;
      case 'basket': return `Basket holds ${fmt(st.capacity)}`;
      case 'boots': case 'conveyor': return st.tripBonus > 1 ? `Fastest trip (${st.trip.toFixed(2)}s) · basket x${st.tripBonus.toFixed(2)} from extra speed` : `Round trip ${st.trip.toFixed(2)}s`;
      case 'hauler': return s.upg.hauler ? 'Active' : 'Not hired';
      default: return '';
    }
  };
  const mk = (u) => {
    const row = el('div', 'row');
    row.dataset.upg = u.id;
    const icons = { grip: 'hand', lucky: 'clover', value: 'chart', basket: 'basket', boots: 'boots', conveyor: 'chute', hauler: 'cart' };
    row.innerHTML = `<div class="ic">${px(icons[u.id], 'lg')}</div><div class="info"><b>${u.name}<span class="lvl"></span></b><small>${u.desc}</small><small class="eff"></small></div>`;
    const btn = el('button', 'buy', '');
    row.appendChild(btn);
    holdToBuy(btn, (repeat) => {
      if (buyUpgrade(u.id, buyMode)) { bought(); update(); return true; }
      if (!repeat && (G.s.upg[u.id] || 0) < u.max) denied(btn);
      return false;
    });
    longPress(row, () => {
      const owned = G.s.upg[u.id] || 0;
      if (owned >= u.max) { details(u.name, u.desc, '', 'Fully upgraded.'); return; }
      const b = bulkCost((l) => upgCost(u, l), owned, u.max, G.s.cash, buyMode);
      details(u.name, u.desc, whatIf(plusLevels(G.s.upg, u.id, b.n)), `Buy${b.n > 1 ? ' x' + b.n : ''}: $${fmt(b.total)}. You have $${fmt(G.s.cash)}.`);
    });
    rows.push(() => {
      const owned = G.s.upg[u.id] || 0;
      const maxed = owned >= u.max;
      const sug = suggestedUpgrade();
      const isSug = sug && sug.id === u.id && !maxed;
      row.classList.toggle('suggested', !!isSug);
      setHTML(row.querySelector('.lvl'), (u.max === 1 ? '' : ` Lv ${owned}`) + (isSug ? ` <span class="sug">${px('star')} Suggested</span>` : ''));
      setText(row.querySelector('.eff'), isSug ? sug.reason : effect(u.id));
      const b = bulkCost((l) => upgCost(u, l), owned, u.max, G.s.cash, buyMode);
      setHTML(btn, maxed ? 'MAX' : `Buy${b.n > 1 ? ' x' + b.n : ''}<small>${cashTag(b.total)}</small>`);
      afford(btn, G.s.cash, b.total, maxed);
    });
    return row;
  };
  root.appendChild(buyModeBar(() => update()));
  root.appendChild(managerSwitch());
  holdTip(root);
  // Saving for the Hired Hauler: from the first tool until the cash is there (then its row says Suggested, and the Upgrades tab blinks)
  const haulU = UPGRADES.find((u) => u.id === 'hauler'), sv = el('div', 'row savehaul', `<div class="ic">${px('cart', 'lg')}</div><div class="info"><b class="svt"></b><small>It hauls for you, even while you are away.</small><div class="bar"><i></i></div></div>`);
  sv.hidden = true;
  root.appendChild(sv);
  rows.push(() => {
    const cost = upgCost(haulU, 0), show = G.st.toolRate > 0 && !G.st.hauler && G.s.cash < cost;
    sv.hidden = !show;
    if (!show) return;
    setText(sv.querySelector('.svt'), `Saving for the ${haulU.name}: $${fmt(Math.floor(G.s.cash))} / $${fmt(cost)}`);
    sv.querySelector('i').style.width = `${Math.max(0, Math.min(100, (G.s.cash / cost) * 100)).toFixed(1)}%`;
  });
  root.appendChild(el('div', 'branch', 'Hands'));
  UPGRADES.filter((u) => u.kind === 'hand').forEach((u) => root.appendChild(mk(u)));
  root.appendChild(el('div', 'branch', 'Hauling'));
  UPGRADES.filter((u) => u.kind === 'haul').forEach((u) => root.appendChild(mk(u)));
  const update = () => rows.forEach((f) => f());
  return { el: root, update };
}

function panelItems() {
  const root = el('div');
  const rows = [];
  root.appendChild(buyModeBar(() => update()));
  holdTip(root);
  root.appendChild(el('div', 'note', 'Tools dig on their own. Every 10, 25, 50, 100… owned doubles that tool. Tune-ups double it too.'));
  // Show every tool up to one past the best one owned, so later tiers are a surprise.
  const shown = (idx) => idx <= Math.max(1, ...TOOLS.map((x, i) => ((G.s.tools[x.id] || 0) > 0 ? i + 1 : 0)));
  const more = el('div', 'note');
  TOOLS.forEach((t, idx) => {
    const row = el('div', 'row');
    row.dataset.tool = t.id;
    const ic = el('canvas', 'ic');
    ic.width = 30; ic.height = 30;
    const c = ic.getContext('2d');
    c.imageSmoothingEnabled = false;
    drawIcon(c, t.id, 0, 0, 3);
    row.appendChild(ic);
    const info = el('div', 'info', `<b>${t.name}<span class="lvl"></span></b><small>${t.desc}</small><small class="eff"></small>`);
    row.appendChild(info);
    const col = el('div', 'col');
    const btn = el('button', 'buy', '');
    const tune = el('button', 'buy alt', '');
    col.append(btn, tune);
    row.appendChild(col);
    holdToBuy(btn, (repeat) => {
      const first = !(G.s.tools[t.id] > 0);
      if (buyTool(t.id, buyMode)) { bought(); update(); if (first) { celebrate('small', 'New tool!'); sfx.sparkle(); } return true; }
      if (!repeat) denied(btn);
      return false;
    });
    holdToBuy(tune, (repeat) => {
      if (tuneTool(t.id)) { bought(); update(); return true; }
      if (!repeat && (G.s.tune[t.id] || 0) < TUNE_MAX) denied(tune, (G.s.tools[t.id] || 0) ? null : `Buy a ${t.name} first`);
      return false;
    });
    longPress(row, () => {
      const n = G.s.tools[t.id] || 0, tl = G.s.tune[t.id] || 0;
      const b = bulkCost((l) => toolCost(t, l), n, Infinity, G.s.cash, buyMode);
      const next = MILESTONES.find((m) => m > n);
      let html = whatIf(plusLevels(G.s.tools, t.id, b.n));
      if (n && tl < TUNE_MAX) html += `<small>Next tune-up (${fmt(tuneCost(t, tl))})</small>` + whatIf(plusLevels(G.s.tune, t.id, 1));
      details(t.name, next ? `${t.desc}</p><p class="note">Owning ${next} doubles it.` : t.desc, html, `Buy${b.n > 1 ? ' x' + b.n : ''}: $${fmt(b.total)}. You have $${fmt(G.s.cash)}.`);
    });
    rows.push(() => {
      row.hidden = !shown(idx);
      if (row.hidden) return;
      const n = G.s.tools[t.id] || 0, tl = G.s.tune[t.id] || 0;
      setText(row.querySelector('.lvl'), ` x${n}`);
      const next = MILESTONES.find((m) => m > n);
      setText(row.querySelector('.eff'), `${fmt(G.st.toolRates[t.id])}/s total${next ? ` · x2 at ${next}` : ''}`);
      const b = bulkCost((l) => toolCost(t, l), n, Infinity, G.s.cash, buyMode);
      setHTML(btn, `Buy${b.n > 1 ? ' x' + b.n : ''}<small>${cashTag(b.total)}</small>`);
      afford(btn, G.s.cash, b.total);
      const tc = tuneCost(t, tl);
      setHTML(tune, tl >= TUNE_MAX ? 'Tuned MAX' : `Tune-up ${tl}/${TUNE_MAX} ${cashTag(tc)}`);
      afford(tune, G.s.cash, tc, tl >= TUNE_MAX || !n);
    });
    root.appendChild(row);
  });
  root.appendChild(more);
  const update = () => {
    rows.forEach((f) => f());
    const hidden = TOOLS.filter((_, i) => !shown(i)).length;
    setText(more, hidden ? `${hidden} more tool${hidden === 1 ? '' : 's'} to discover. Buy the newest one to reveal the next.` : '');
    more.hidden = !hidden;
  };
  return { el: root, update };
}

// Replant (prestige): start again for Seed Potatoes.
const seedX = (n) => fmt(1 + n * SEED_BONUS);
function replantCard() {
  const box = el('div', 'row replant');
  box.innerHTML = `<div class="ic">${px('potato', 'lg')}</div><div class="info"><b>Replant<span class="lvl"></span></b><small class="what"></small><small class="have"></small></div>`;
  const btn = el('button', 'buy gold', '');
  box.appendChild(btn);
  btn.onclick = () => {
    if (!replantReady()) { denied(btn, onCoFarm() ? 'Go back to your own farm to Replant.' : G.s.unlockedMax < REPLANT_AT ? `Reach farm ${REPLANT_AT + 1} first` : 'Pick a few more potatoes first'); return; }
    const gain = seedsFor(G.s.runTotal) * replantMult(), after = G.s.seeds + gain;   // what replant() really pays (x2 in the Seed Potato weekend)
    unlockAudio();
    choice(`<h3>${px('potato')} Replant?</h3>`
      + `<p>Start again in the Home Garden with <b>${fmt(gain)} Seed Potato${gain === 1 ? '' : 'es'}</b>. You'll have ${fmt(after)} in all: hand digs, tools and your basket become <b>x${seedX(after)}</b> as strong, forever.</p>`
      + `<p><b>You keep:</b> Skill Coins, skills, looks, purchases, daily challenges and total potatoes picked.<br><b>You lose:</b> cash, upgrades, tools, tune-ups and farms.</p>`,
      [{ text: 'Replant now', onClick: () => {
        const got = replant();
        if (got) {
          closeSheet(); sfx.replant(); buzz('heavy'); save();
          toast(`Replanted! +${fmt(got)} Seed Potatoes. Hands, tools and basket are now x${seedX(G.s.seeds)} as strong.`, 'potato');
          const reward = G.s.replants <= PRESTIGE_MAX ? prestigeItem(G.s.replants) : null;
          if (reward) { celebrate('small', 'Replant reward!'); sfx.sparkle(); }
          if (reward) modal(`<h3>${px('star')} Replant tier ${reward.tier}</h3><p>You earned the <b>${reward.name}</b>. ${reward.slot === 'pet' ? 'Wear it from the Pets menu (the paw button by the farm name).' : 'Wear it from the Me tab.'}</p>`, 'Great!');
        }
      } }, { text: 'Not yet', onClick: () => {}, alt: true, cancel: true }]);
  };
  const update = () => {
    const s = G.s, gain = seedsFor(s.runTotal) * replantMult(), ready = replantReady();
    setText(box.querySelector('.lvl'), s.replants ? ` · tier ${prestigeTier()}` : '');
    // on the Commune farm the card talks about the player's own farm (Replant only works there)
    setText(box.querySelector('.what'), onCoFarm() ? 'Go back to your own farm to Replant.' : homeUnlocked() < REPLANT_AT
      ? `Reach farm ${REPLANT_AT + 1} to start again with Seed Potatoes. Each makes hand digs, tools and your basket +${SEED_BONUS * 100}% stronger, forever.`
      : `Start again in the Home Garden for ${fmt(gain)} Seed Potato${gain === 1 ? '' : 'es'}. Going further first earns more.`);
    const nx = prestigeItem(prestigeTier() + 1);
    setText(box.querySelector('.have'), (s.seeds ? `You have ${fmt(s.seeds)} Seed Potatoes: hands, tools and basket x${seedX(s.seeds)}. ` : '') + (nx ? `Next reward: ${nx.name}.` : 'Every Replant reward earned!'));
    setHTML(btn, ready ? `Replant<small>+${fmt(gain)} seeds</small>` : `${px('lock')}<small>Farm ${REPLANT_AT + 1}</small>`);
    btn.classList.toggle('no', !ready);
  };
  return { el: box, update };
}

function panelMaps() {
  const root = el('div');
  const rp = replantCard();
  root.appendChild(rp.el);
  rp.el.hidden = G.s.unlockedMax < 5 && !G.s.replants; // nothing to plan for on the first few farms
  const hc = fairHooks.heir ? fairHooks.heir() : null;   // Heirloom Potatoes (heirui.js)
  if (hc) { hc.el.hidden = rp.el.hidden; root.appendChild(hc.el); }
  root.appendChild(el('div', 'note', 'Maps never run out. Each one pays more per potato. Your farmhouse gets nicer on each new farm up to farm 13, and from farm 14 your basket holds 10% more on every new farm.'));
  const list = el('div');
  root.appendChild(list);
  let builtKey = '', progress = [];
  const build = () => {
    const s = G.s;
    list.innerHTML = '';
    progress = [];
    const mkRow = (i) => {
      const def = mapDef(i), locked = i > s.unlockedMax;
      const row = el('div', 'row' + (locked ? ' locked' : ''));
      row.innerHTML = `<div class="ic">${px(locked ? 'lock' : 'maps', 'lg')}</div><div class="info"><b>${def.name}<span class="lvl"> #${i + 1}</span></b>` +
        (locked ? `<small>Pick 98% of the previous map to unlock</small><small>${fmt(def.target)} potatoes · cash x${fmt(def.value)}</small>`
          : `<small class="prog"></small><small>Cash x${fmt(def.value)} · ${farmPerk(i)}</small>`) + '</div>';
      if (!locked) {
        progress.push([i, row.querySelector('.prog')]);
        const b = el('button', 'buy', i === s.map ? 'Here' : 'Go');
        b.classList.toggle('no', i === s.map);
        b.onclick = () => {
          if (i === s.map) return;
          if (setMap(i)) { toast(`Now picking at ${def.name}`); closeSheet(); } else denied(b, null);
        };
        row.appendChild(b);
      }
      return row;
    };
    list.appendChild(mkRow(s.unlockedMax + 1));
    for (let i = s.unlockedMax, n = 0; i >= 0 && n < 40; i--, n++) list.appendChild(mkRow(i));
  };
  const update = () => {
    rp.update();
    if (hc) hc.update();
    const key = `${G.s.unlockedMax}|${G.s.map}`;
    if (key !== builtKey) { builtKey = key; build(); }
    for (const [i, e] of progress) {
      const m = mapState(i);
      setText(e, `${Math.min(100, mapProgress(i) * 100).toFixed(1)}% picked of ${fmt(mapDef(i).target)}${m.clears ? ` · cleared ${m.clears}x` : ''}`);
    }
  };
  return { el: root, update };
}

function panelSkills() {
  const root = el('div');
  const rows = [];
  const toShop = el('button', 'chip', `${px('coin')} Get more Skill Coins in the Shop`);
  toShop.onclick = () => openShop(null, 'coins');
  root.appendChild(toShop);
  root.appendChild(el('div', 'note', `Spend Skill Coins here. Every hand dig has a ${COIN_CHANCE * 100}% chance to turn up a hidden Skill Coin. Daily challenges pay Skill Coins too.`));
  BRANCHES.forEach((br) => {
    root.appendChild(el('div', 'branch', `${px(br.icon)} ${br.name}`));
    if (br.id === 'legend') root.appendChild(el('div', 'note', 'Legend skills open after your first Replant, have no level cap and are kept when you Replant.'));
    SKILLS.filter((s) => s.b === br.id).forEach((sk) => {
      const row = el('div', 'row');
      const indent = sk.req ? '<i class="subskill" aria-hidden="true"></i>' : ''; // needs the skill above it
      row.innerHTML = `<div class="info"><b>${indent}${sk.name}<span class="lvl"></span></b><small>${sk.desc}</small><small class="req"></small></div>`;
      const btn = el('button', 'buy coin', '');
      row.appendChild(btn);
      holdToBuy(btn, (repeat) => {
        if (buySkill(sk.id)) { bought(); update(); return true; }
        if (repeat) return false;
        const st = skillState(sk.id);
        denied(btn, !st.unlocked ? (sk.replant > 1 ? `Opens after ${sk.replant} Replants` : sk.replant && !G.s.replants ? 'Replant once (Maps tab) to open Legend skills' : `Learn ${SKILLS.find((x) => x.id === sk.req).name} first`) : st.maxed ? null : 'Not enough Skill Coins. Find hidden Skill Coins while digging by hand.');
        return false;
      });
      longPress(row, () => {
        const st = skillState(sk.id);
        details(sk.name, sk.desc, st.maxed ? '' : whatIf(plusLevels(G.s.skills, sk.id, 1)),
          st.maxed ? 'Fully learned.' : `Learn: ${fmt(st.cost)} Skill Coins. You have ${fmt(G.s.coins)}.`);
      });
      rows.push(() => {
        const st = skillState(sk.id);
        row.classList.toggle('locked', !st.unlocked);
        // Swift Feet past the fastest trip: says where the extra speed goes
        const overflow = sk.id === 'c2' && st.unlocked && G.st.tripCapped && !st.maxed;
        setText(row.querySelector('.lvl'), sk.max === Infinity ? ` Lv ${st.l}` : ` ${st.l}/${sk.max}`);
        setText(row.querySelector('.req'), overflow ? 'Fastest trip reached: extra speed adds basket size' : st.unlocked ? '' : sk.replant > 1 ? `Opens after ${sk.replant} Replants` : sk.replant && !G.s.replants ? 'Opens after your first Replant' : `Needs ${SKILLS.find((x) => x.id === sk.req).name}`);
        setHTML(btn, st.maxed ? 'MAX' : `Learn<small>${coinTag(st.cost)}</small>`);
        afford(btn, G.s.coins, st.cost, st.maxed || !st.unlocked);
      });
      root.appendChild(row);
    });
  });
  const update = () => rows.forEach((f) => f());
  return { el: root, update };
}

const giftText = (g) => (g.coins ? `${g.coins} Skill Coins` : g.cash ? (g.cashAmt ? `$${fmt(g.cashAmt)}` : `${g.cash} minutes of earnings`) : `cash x2 for ${g.boost} hours`);
function panelDaily({ tab } = {}) {
  const outer = el('div');
  const panes = { gift: el('div', 'pane'), today: el('div', 'pane'), fair: el('div', 'pane'), orders: el('div', 'pane'), ach: el('div', 'pane') };
  const fairPane = fairHooks.pane ? fairHooks.pane() : null;
  if (fairPane) panes.fair.appendChild(fairPane.el);
  const ordersPane = fairHooks.orders ? fairHooks.orders() : null;   // the Greengrocer's orders (ordersui.js)
  if (ordersPane) panes.orders.appendChild(ordersPane.el);
  const taskReady = G.s.daily.tasks.some((t) => !t.claimed && t.prog >= t.target);
  let active = panes[tab] && (tab !== 'orders' || ordersPane) ? tab : calReady() ? 'gift' : taskReady ? 'today' : achClaimable() ? 'ach' : panes[lastSub.daily] && (lastSub.daily !== 'orders' || ordersPane) ? lastSub.daily : 'today';
  const show = (id) => { active = id; for (const [k, pn] of Object.entries(panes)) pn.hidden = k !== id; };
  const tabs = subTabs([['gift', 'Gift'], ['today', 'Challenges'], ...(fairPane ? [['fair', 'Fair']] : []), ...(ordersPane ? [['orders', 'Orders']] : []), ['ach', 'Achievements']], active, show, 'daily');
  outer.appendChild(tabs.el);
  outer.append(panes.gift, panes.today, panes.fair, panes.orders, panes.ach);
  show(active);
  // daily gift calendar
  const giftHead = panes.gift.appendChild(el('div', 'note'));
  const cal = panes.gift.appendChild(el('div', 'cal'));
  const giftBtn = panes.gift.appendChild(el('button', 'big wide', ''));
  giftBtn.onclick = () => { const g = claimCal(); if (g) { sfx.coin(); buzz('medium'); toast(`Gift: ${giftText(g)}!`, 'star'); save(); update(); } };
  const giftRows = () => {
    const at = calIndex(), ready = calReady();
    setText(giftHead, ready ? 'A gift is waiting! Come back every day you play for the next one. Missing a day never resets your calendar.' : 'Come back tomorrow for your next gift. Missing a day never resets your calendar.');
    setHTML(cal, CALENDAR.map((g, i) => `<div class="calday${i < at || (i === at && !ready) ? ' got' : ''}${i === at && ready ? ' now' : ''}"><small>Day ${i + 1}</small>${px(g.coins ? 'coin' : g.cash ? 'cash' : 'star')}<b>${g.coins ? g.coins : g.cash ? g.cash + ' min' : 'x2'}</b></div>`).join(''));
    setHTML(giftBtn, ready ? `Open today's gift: ${giftText(CALENDAR[at])}` : `${px('check')} Collected today`);
    giftBtn.classList.toggle('no', !ready);
  };
  const root = panes.today;
  const ev = el('div', 'note event');
  root.appendChild(ev);
  const head = el('div', 'note');
  root.appendChild(head);
  const rows = G.s.daily.tasks.map((t, i) => {
    const row = el('div', 'row task');
    row.innerHTML = `<div class="ic">${px('daily', 'lg')}</div><div class="info"><b></b><div class="bar"><i></i><em></em></div></div>`;
    const btn = el('button', 'buy coin', '');
    row.appendChild(btn);
    btn.onclick = () => { const r = claimDaily(i); if (r) { sfx.coin(); buzz('medium'); toast(`+${r} Skill Coins`); save(); update(); } };
    root.appendChild(row);
    return () => {
      const tk = G.s.daily.tasks[i];
      setText(row.querySelector('b'), tk.text);
      row.querySelector('i').style.width = (tk.prog / tk.target) * 100 + '%';
      setText(row.querySelector('em'), `${fmt(Math.floor(tk.prog))} / ${fmt(tk.target)}`);
      const done = tk.prog >= tk.target;
      setHTML(btn, tk.claimed ? `Done ${px('check')}` : `Claim<small>${coinTag(dailyReward(tk))}</small>`);
      btn.classList.toggle('no', tk.claimed || !done);
    };
  });
  const update = () => {
    const now = new Date(), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setText(head, `New challenges in ${fmtTime((end - now) / 1000)}. Streak: ${G.s.daily.streak} day${G.s.daily.streak === 1 ? '' : 's'} (bonus Skill Coins on every claim).`);
    rows.forEach((f) => f());
    const e = eventNow();
    ev.hidden = !e;
    if (e) setHTML(ev, `${px('star')} <b>${e.name}</b>: ${e.desc} Ends in ${fmtCountdown(e.ends - Date.now())}.`);
    achRows.forEach((f) => f());
    giftRows();
    if (fairPane && active === 'fair') fairPane.update();
    if (ordersPane && active === 'orders') ordersPane.update();
    setText(achHead, `${achState().filter((r) => r.claimed).length} of ${achState().length} achievements claimed.`);
    markSeen(`daily:${active}`); tabs.refresh(); updateAlerts();
  };
  // achievements
  const achHead = panes.ach.appendChild(el('div', 'note'));
  const achRows = achState().map(({ a }) => {
    const row = el('div', 'row task');
    row.innerHTML = `<div class="ic">${px('ranks', 'lg')}</div><div class="info"><b>${a.name}</b><small>${a.desc}</small></div>`;
    const btn = el('button', 'buy coin', '');
    btn.onclick = () => { const c = claimAch(a.id); if (c) { sfx.coin(); buzz('medium'); toast(`${a.name}: +${c} Skill Coins`, 'coin'); save(); update(); } };
    row.appendChild(btn);
    panes.ach.appendChild(row);
    return () => {
      const r = achState().find((x) => x.a.id === a.id);
      row.classList.toggle('locked', !r.done);
      setHTML(btn, r.claimed ? `Done ${px('check')}` : `Claim<small>${coinTag(a.coins)}</small>`);
      btn.classList.toggle('no', r.claimed || !r.done);
    };
  });
  return { el: outer, update };
}

function panelRanks() {
  const root = el('div', '', '<div class="note">Loading…</div>');
  loadBoard(G.s, Date.now()).then((b) => {
    root.innerHTML = '';
    const n = Math.floor(G.s.total);
    // until there is an online board, every rival is a computer farmer run by the game on this phone: say so first
    if (b.simulated) { const pr = root.appendChild(el('div', 'note event', '<b>Practice rivals: computer farmers on your phone</b>')); pr.appendChild(el('div', '', 'They keep picking every day. Real players arrive with online boards.')); }
    root.appendChild(el('div', 'note', `You're #${b.rank} with ${fmt(n)} ${n === 1 ? 'potato' : 'potatoes'} picked.`));
    const mkRow = (r) => el('div', 'rank' + (r.me ? ' me' : ''), `<span class="n">#${r.rank}</span><span class="nm" data-noi18n></span><b>${fmt(r.total)}</b>`);
    b.top.forEach((r) => { const row = mkRow(r); row.querySelector('.nm').textContent = r.name; root.appendChild(row); });
    if (b.rank > 100) { const row = mkRow({ ...b.me, rank: b.rank }); row.querySelector('.nm').textContent = b.me.name; root.appendChild(row); }
  });
  return { el: root };
}

// ---------- character creator ----------
const OLD_CHIPS = new Set(['straw', 'cap', 'beanie', 'bandana', 'cowboy', 'sunhat', 'tophat', 'crown', 'pirate', 'chef', 'wizard', 'scarf', 'glasses', 'freckles', 'shades', 'christmas', 'easter', 'halloween', 'summer', 'astronaut', 'knight', 'beekeeper', 'santa', 'bunny', 'witch']);
const DYED_HATS = new Set(['straw', 'cap', 'beanie', 'bandana', 'cowboy', 'sunhat', 'tophat']);
// first: only body (male/female), skin tone and name. Otherwise every option is shown, with locked ones greyed out.
export function buildCreator({ onDone, doneText, first = false, startGroup = null } = {}) {
  const root = el('div', 'creator');
  const prev = el('canvas', 'preview');
  prev.width = 180; prev.height = 180;
  const pc = prev.getContext('2d');
  const redraw = () => {
    pc.imageSmoothingEnabled = false;
    if (activeGroup === 'house') { drawHousePreview(pc, prev.width, prev.height); return; }
    pc.fillStyle = '#5fa341'; pc.fillRect(0, 0, prev.width, prev.height);
    pc.save(); pc.scale(5, 5);
    // 36x36 units: the 16-wide body sits at x 10..26 so it's centred; wings and halos still fit
    // on the Farmer tab the player can look at their hair without the hat
    drawPlayer(pc, hatHidden && activeGroup === 'farmer' ? { ...G.s.look, noHat: true } : G.s.look, 10, 8, { frame: 0 });
    pc.restore();
  };
  // preview (and the sub-tabs) stay in view while the options scroll underneath
  const head = el('div', 'mehead');
  head.appendChild(prev);
  root.appendChild(head);

  // sub-tabs: Farmer, Clothes, Extras, Costumes, Themes (the first-run creator shows only the basics)
  const GROUP_OF = {};
  for (const [g, slots] of Object.entries(ME_GROUPS)) for (const sl of slots) GROUP_OF[sl] = g;
  const panes = {};
  let activeGroup = 'farmer';
  for (const g of [...Object.keys(ME_GROUPS), 'house']) panes[g] = el('div', 'pane');
  let tabs = null;
  if (!first) {
    activeGroup = startGroup && panes[startGroup] ? startGroup : [...Object.keys(ME_GROUPS), 'house'].find((g) => hasAlert(`me:${g}`)) || (panes[lastSub.me] ? lastSub.me : 'farmer');
    tabs = subTabs([['farmer', 'Farmer'], ['clothes', 'Clothes'], ['extras', 'Extras'], ['costumes', 'Costumes'], ['themes', 'Themes'], ['house', 'House']], activeGroup,
      (g) => { activeGroup = g; for (const [k, pn] of Object.entries(panes)) pn.hidden = k !== g; legend.hidden = g === 'house'; redraw(); }, 'me');
    head.appendChild(tabs.el);
    const legend = head.appendChild(el('div', 'note legend', `<span>${px('lock')} ${px('potato')} Unlocks by picking potatoes</span><span class="excl">${px('star')} Shop Exclusive</span>`));
    legend.hidden = activeGroup === 'house';
    for (const [k, pn] of Object.entries(panes)) { pn.hidden = k !== activeGroup; root.appendChild(pn); }
    markSeen(`me:${activeGroup}`);
  }
  const paneFor = (slot) => (first ? root : panes[GROUP_OF[slot]] || root);
  let hatHidden = false;

  const nameLbl = el('label', '', 'Name');
  const name = el('input');
  name.type = 'text'; name.maxLength = NAME_MAX; name.value = G.s.name; name.setAttribute('data-noi18n', '');
  // other players can see it (Commune, Top 100), so it goes through the name filter when typing stops
  const nameErr = el('div', 'note bad', '');
  nameErr.hidden = true;
  const keepName = () => {
    const v = name.value.trim();
    if (!v) { G.s.name = 'Farmer'; nameErr.hidden = true; save(); return; }
    const r = setName(v);
    nameErr.hidden = r.r === 'ok';
    if (r.r === 'ok') { if (name.value !== r.name) name.value = r.name; save(); } else nameErr.textContent = NAME_WHY[r.why];
  };
  name.oninput = () => { const c = checkName(name.value); if (c.ok || !name.value.trim()) nameErr.hidden = true; };
  name.onchange = keepName; name.onblur = keepName;
  paneFor('body').append(nameLbl, name, nameErr);

  const groups = [
    ['Farmer', 'body', O.body, 'chip'], ['Skin tone', 'skin', O.skin, 'sw'], ['Hair style', 'hair', O.hair, 'chip'],
    ['Hair colour', 'hairColor', O.hairColor, 'sw'], ['Hat', 'hat', O.hat, 'chip'], ['Accent colour: hat band, scarf & braid ties', 'hatColor', O.hatColor, 'sw'],
    ['Shirt', 'shirt', O.shirt, 'sw'], ['Shirt pattern', 'pattern', O.pattern, 'chip'], ['Overalls', 'overalls', O.overalls, 'sw'],
    ['Overalls length', 'length', O.length, 'chip'], ['Extras', 'extra', O.extra, 'chip'], ['In your hand', 'held', O.held, 'chip'],
    ['Full outfit (replaces hat, shirt and overalls)', 'outfit', O.outfit, 'chip'], ['Farm theme', 'theme', O.theme, 'chip'],
  ];
  // daily-shop options use their shop name ("Dino hood"), older ones keep their short labels
  const chipLabel = (key, o) => {
    const short = chipText(o);
    if (FAIR_LOOK_BY_KEY.has(lookKey(key, o))) return unlockName(lookKey(key, o));   // a Harvest Fair look keeps its capitals (the season's name)
    if (short !== o || !['hat', 'extra', 'theme', 'held', 'pet'].includes(key) || o === 'none') return short;
    const nm = unlockName(lookKey(key, o));
    return nm && nm !== lookKey(key, o) && !OLD_CHIPS.has(o) ? nm.replace(/ Farm$/, '').toLowerCase() : short;
  };
  const chipText = (o) => ({ champion: 'champion', legend: 'legend', flowercrown: 'flower crown', tophat: 'top hat', none: 'none', eyepatch: 'eye patch', beach: 'beach', space: 'space farm', castle: 'castle farm', bees: 'bee farm' }[o] || o);
  const refreshers = [];
  for (const [label, key, opts, kind] of groups) {
    if (first && key !== 'body' && key !== 'skin') continue;
    const pane = paneFor(key);
    if (key === 'hair' && !first) {
      const hatBtn = el('button', 'chip hattoggle', '');
      hatBtn.type = 'button';
      const lbl = () => { hatBtn.innerHTML = `${px('check')} Preview: ${hatHidden ? 'without hat' : 'with hat'}`; hatBtn.classList.toggle('on', hatHidden); };
      hatBtn.onclick = () => { hatHidden = !hatHidden; lbl(); redraw(); };
      lbl();
      pane.appendChild(hatBtn);
    }
    pane.appendChild(el('label', '', label));
    // the accent colour only shows on some hats and extras: say so when nothing worn uses it
    const hint = key === 'hatColor' ? pane.appendChild(el('div', 'note hint')) : null;
    const wrap = el('div', 'opts');
    const btns = opts.map((o, i) => {
      const val = kind === 'sw' ? i : o;
      const b = el('button', kind, '');
      b.type = 'button';
      if (kind === 'sw') { b.style.background = o; b.setAttribute('aria-label', label); } // colour swatches have no text
      b.onclick = () => {
        if (!isUnlocked(key, val)) {
          const product = PREMIUM.get(lookKey(key, val));
          if (product) { openShop(product); return; } // shop-only look: show it in the shop
          const coO = CO_OUTFITS.find((x) => x.id === val);
          if (coO) { toast(`Win ${coO.wins} weeks with your Commune to unlock the ${coO.name}.`, 'lock'); return; }
          toast(`Unlocks at ${fmt(unlockAt(key, val))} potatoes picked`, 'lock'); return;
        }
        if (key === 'body') setBody(val); else G.s.look[key] = val;
        refreshers.forEach((f) => f()); redraw(); updateMeIcon(); save();
      };
      wrap.appendChild(b);
      return { b, val, o };
    });
    const refresh = () => {
      if (hint) {
        const lk = G.s.look;
        const used = lk.outfit === 'none' && (DYED_HATS.has(lk.hat) || lk.extra === 'scarf' || lk.hair === 'braids');
        setText(hint, used ? '' : 'Nothing you are wearing uses this colour. Try a cap, beanie, bandana, scarf or braids.');
        hint.hidden = used;
      }
      btns.forEach(({ b, val, o }) => {
      const locked = !isUnlocked(key, val);
      b.classList.toggle('on', G.s.look[key] === val);
      b.setAttribute('aria-pressed', G.s.look[key] === val ? 'true' : 'false');
      b.classList.toggle('locked', locked);
      const premium = PREMIUM.has(lookKey(key, val));
      b.classList.toggle('premium', premium);
      b.hidden = (locked && premium && !productAvailable(PREMIUM.get(lookKey(key, val)), shopNow(), ownsProduct)) || (locked && FAIR_LOOK_BY_KEY.has(lookKey(key, val)));   // a Harvest Fair look shows once it is earned
      // shop items: purple with a gold star and "Shop Exclusive"; picking unlocks: lock and potato count
      if (kind === 'chip') b.innerHTML = premium
        ? `${px('star')}${chipLabel(key, o)}${locked ? '<small>Shop Exclusive</small>' : ''}`
        : CO_OUTFITS.some((x) => x.id === val) ? `${locked ? px('lock') : ''}${chipLabel(key, o)}${locked ? `<small>${CO_OUTFITS.find((x) => x.id === val).wins} Commune wins</small>` : ''}`
        : `${locked ? px('lock') : ''}${chipLabel(key, o)}${locked ? `<small>${px('potato')}${fmt(unlockAt(key, val))}</small>` : ''}`;
      else if (premium && !b.querySelector('.star')) b.appendChild(el('span', 'star', px('star')));
      });
    };
    refreshers.push(refresh);
    refresh();
    pane.appendChild(wrap);
  }
  // Prestige rewards: the ones earned so far, plus only the next one (locked).
  if (!first) {
    const xp = panes.extras;
    xp.appendChild(el('label', '', `Replant rewards (tier ${prestigeTier()} of ${PRESTIGE_MAX})`));
    const wrap = el('div', 'opts');
    const tier = prestigeTier();
    // (Replant pets are picked in the Pets menu, with the other pets)
    const list = PRESTIGE_ITEMS.filter((it) => it.tier <= tier && it.slot !== 'pet');
    let next = prestigeItem(tier + 1);
    if (next && next.slot === 'pet') next = prestigeItem(tier + 2);
    const btns = list.map((it) => {
      const b = el('button', 'chip prestige', '');
      b.onclick = () => {
        G.s.look[it.slot] = G.s.look[it.slot] === it.val ? 'none' : it.val; // tap again to take it off
        refreshers.forEach((f) => f()); redraw(); updateMeIcon(); save();
      };
      wrap.appendChild(b);
      return [b, it];
    });
    if (next) {
      const b = el('button', 'chip locked prestige', `${px('lock')}${next.name}<small>Tier ${next.tier}: Replant</small>`);
      b.onclick = () => toast(`Unlocks at Replant tier ${next.tier}. Replant from the Maps tab to reach it.`, 'lock');
      wrap.appendChild(b);
    }
    if (!list.length && !next) wrap.remove();
    refreshers.push(() => btns.forEach(([b, it]) => { b.classList.toggle('on', G.s.look[it.slot] === it.val); b.textContent = it.name; }));
    refreshers.at(-1)();
    xp.appendChild(wrap);
    if (list.length) xp.appendChild(el('div', 'note', 'Tap a reward to wear it, and tap it again to take it off. Capes and wings share a spot on your back.'));
    panes.costumes.appendChild(el('div', 'note', 'More costumes are in the Shop.'));
    panes.themes.appendChild(el('div', 'note', 'Farm themes change the decorations and the animals on your farm. New ones arrive in the Shop every day.'));
    refreshers.push(housePane(panes.house, () => { refreshers.forEach((f) => f()); redraw(); }));
  }
  if (first) root.appendChild(el('div', 'note', 'More hair styles, hats, colours and clothes unlock as you pick more potatoes.'));
  else {
    const note = el('div', 'note');
    const setNote = () => {
      const nx = nextUnlock();
      setText(note, `Look unlocks: ${unlockedCount()} of ${UNLOCKS.length}.` +
        (nx ? ` Next: ${unlockName(nx.key)} at ${fmt(nx.at)} potatoes picked.` : ' You have unlocked everything!'));
    };
    setNote();
    refreshers.push(setNote);
    root.appendChild(note);
  }
  if (onDone) {
    const d = el('button', 'big', doneText || 'Done');
    d.style.marginTop = '12px';
    d.onclick = () => { save(); onDone(); };
    root.appendChild(d);
  }
  redraw();
  root.refresh = () => { refreshers.forEach((f) => f()); redraw(); };
  // keep the open sub-tab marked as seen, and the other sub-tabs' alerts current
  root.tick = () => { if (tabs) { markSeen(`me:${activeGroup}`); tabs.refresh(); } };
  return root;
}

// ---------- Me > House: pick the farmhouse upgrades ----------
// Automatic: each farm's house has one more upgrade than the last (as before). Picking upgrades
// here uses the same house on every farm; any upgrade reached on any farm can be switched on or off.
function drawHousePreview(c, w, h) {
  const def = mapDef(G.s.map), p = def.pal, [tier, pick] = houseFor(G.s, G.s.map);
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 60;
  const g = cv.getContext('2d');
  g.fillStyle = p.g1; g.fillRect(0, 0, 64, 60);
  g.translate(-128, 4); drawHouse(g, p, tier, pick);
  c.fillStyle = p.g1; c.fillRect(0, 0, w, h);
  const sc = Math.floor(Math.min(w / 64, h / 60));
  c.drawImage(cv, Math.floor((w - 64 * sc) / 2), Math.floor((h - 60 * sc) / 2), 64 * sc, 60 * sc);
}
function housePane(pane, changed) {
  const s = G.s;
  pane.appendChild(el('label', '', 'Farmhouse'));
  const auto = el('button', 'chip', '');
  auto.type = 'button';
  auto.onclick = () => { s.house = null; changed(); save(); };
  // tap a token ('1L', 4…) to switch it; the first change starts from this farm's house
  const toggle = (n, tok) => {
    if (n > houseTier(s.unlockedMax)) { toast(`Reach farm ${n + 1} to unlock this farmhouse upgrade`, 'lock'); return; }
    const [tier, pick] = houseFor(s, s.map);
    const cur = pick ? [...pick] : autoHouse(tier);
    s.house = cur.includes(tok) ? cur.filter((x) => x !== tok) : [...cur, tok];
    changed(); save();
  };
  const isOn = (tok) => { const [tier, pick] = houseFor(s, s.map); return (pick || autoHouse(tier)).includes(tok); };
  const refreshers = [];
  const lockText = (n) => `${px('lock')}<small>Farm ${n + 1}</small>`;
  // things with a left and a right: one row each
  const PAIR_NAMES = { 1: 'Glass window', 3: 'Flower box', 5: 'Door lantern', 7: 'Shutters' };
  const pairs = el('div', 'housepairs');
  pairs.appendChild(auto);
  for (const n of HOUSE_PAIRS) {
    const row = el('div', 'pairrow');
    const name = el('span', 'pairname', PAIR_NAMES[n]);
    row.appendChild(name);
    const btns = [['L', 'Left'], ['R', 'Right']].map(([sd, label]) => {
      const b = el('button', 'chip', '');
      b.type = 'button';
      b.onclick = () => toggle(n, `${n}${sd}`);
      row.appendChild(b);
      return [b, sd, label];
    });
    refreshers.push(() => {
      const locked = n > houseTier(s.unlockedMax);
      for (const [b, sd, label] of btns) {
        b.classList.toggle('locked', locked);
        b.classList.toggle('on', !locked && isOn(`${n}${sd}`));
        b.innerHTML = locked ? `${label}${lockText(n)}` : label;
      }
    });
    pairs.appendChild(row);
  }
  pane.appendChild(pairs);
  // everything else: one chip each
  const wrap = el('div', 'opts');
  const singles = HOUSE_STEPS.map((nm, n) => {
    if (n === 0 || HOUSE_PAIRS.includes(n)) return null;
    const b = el('button', 'chip', '');
    b.type = 'button';
    b.onclick = () => toggle(n, n);
    wrap.appendChild(b);
    return b;
  });
  pane.appendChild(wrap);
  refreshers.push(() => singles.forEach((b, n) => {
    if (!b) return;
    const locked = n > houseTier(s.unlockedMax);
    b.classList.toggle('locked', locked);
    b.classList.toggle('on', !locked && isOn(n));
    b.innerHTML = locked ? `${px('lock')}${HOUSE_STEPS[n]}<small>Farm ${n + 1}</small>` : HOUSE_STEPS[n];
  }));
  const note = pane.appendChild(el('div', 'note'));
  const refresh = () => {
    const pick = houseFor(s, s.map)[1];
    auto.innerHTML = `${px('check')} Automatic`;
    auto.classList.toggle('on', !pick);
    refreshers.forEach((f) => f());
    setText(note, pick
      ? 'Your farmhouse looks like this on every farm. Tap Left or Right to put windows, flower boxes, lanterns and shutters on either side or both, or tap Automatic to go back.'
      : 'Automatic: your farmhouse gets one more upgrade on each new farm. Tap an upgrade to switch it on or off and use your own farmhouse on every farm.');
  };
  refresh();
  return refresh;
}

// ---------- settings ----------
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
export const fullscreenSupported = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
export function toggleFullscreen() {
  const d = document, e = d.documentElement;
  if (!fullscreenSupported()) {
    toast('This browser has no fullscreen mode. On iPhone, use Share → Add to Home Screen for fullscreen play.', null, { tip: true });
    return;
  }
  try {
    const r = fsEl() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: 'hide' });
    if (r && r.catch) r.catch(() => toast('Fullscreen was blocked by the browser.'));
  } catch (err) { toast('Fullscreen was blocked by the browser.'); }
}
export function updateMuteButton() {
  const b = $('mute');
  if (!b) return;
  b.innerHTML = px(G.s.settings.muted ? 'muted' : 'sound');
  b.setAttribute('aria-label', G.s.settings.muted ? 'Unmute' : 'Mute');
}
export function toggleMute() {
  unlockAudio();
  G.s.settings.muted = !G.s.settings.muted;
  applyVolumes(); updateMuteButton(); save();
}
let settingsQueued = false;
export function applyTextSize() {
  document.documentElement.style.setProperty('--text', String(G.s.settings.textSize || 1));
  document.documentElement.classList.toggle('hc', !!G.s.settings.contrast); // high contrast
}
export function openSettings() {
  if (settingsQueued) return;
  settingsQueued = true;
  modalQueue.push((card, close) => buildSettings(card, () => { settingsQueued = false; save(); close(); }));
  showNextModal();
}
let fsButton = null;
const fsLabel = () => `${px('fullscreen')} ${fsEl() ? 'Exit fullscreen' : 'Fullscreen mode'}`;
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { if (fsButton) fsButton.innerHTML = fsLabel(); });
function buildSettings(card, done) {
  card.innerHTML = `<h3>${px('gear')} Settings</h3>`;
  const st = G.s.settings;
  // grouped under small headings: Sound, Display, Game, Your data
  const head = (label) => card.appendChild(el('div', 'setgroup', label));
  head('Sound');
  const slider = (label, key) => {
    const row = el('div', 'setting', `<span>${label}</span>`);
    const inp = el('input');
    inp.type = 'range'; inp.min = 0; inp.max = 100; inp.value = Math.round(st[key] * 100);
    const out = el('output', '', inp.value + '%');
    inp.oninput = () => { unlockAudio(); st[key] = inp.value / 100; out.textContent = inp.value + '%'; applyVolumes(); };
    inp.onchange = save;
    row.append(inp, out);
    card.appendChild(row);
  };
  slider('Master', 'master'); slider('Music', 'music'); slider('Effects', 'sfx');
  const mute = el('button', 'chip', '');
  const label = () => { mute.innerHTML = st.muted ? `${px('muted')} Sound is muted (tap to unmute)` : `${px('sound')} Mute all sound`; };
  mute.onclick = () => { toggleMute(); label(); };
  label();
  const vib = el('button', 'chip', '');
  const vibLabel = () => { vib.innerHTML = `${px('hand')} Vibration: ${st.haptics ? 'on' : 'off'}`; };
  vib.onclick = () => { st.haptics = !st.haptics; vibLabel(); buzz('medium'); save(); };
  vibLabel();
  let fs;
  if (isNative) {
    // in the app, "fullscreen" hides Android's status and navigation bars
    fs = el('button', 'chip', '');
    const lbl = () => { fs.innerHTML = `${px('fullscreen')} Fullscreen: ${st.immersive ? 'on' : 'off'}`; };
    fs.onclick = () => { st.immersive = !st.immersive; applySystemBars(); lbl(); save(); };
    lbl();
  } else {
    fs = el('button', 'chip', fsLabel());
    fsButton = fs;
    fs.onclick = () => toggleFullscreen();
  }
  const ts = el('button', 'chip', '');
  const tsLabel = () => { ts.innerHTML = `${px('fullscreen')} Text size: ${{ 1: 'normal', 1.15: 'large', 1.3: 'larger' }[st.textSize]}`; };
  ts.onclick = () => { st.textSize = st.textSize === 1 ? 1.15 : st.textSize === 1.15 ? 1.3 : 1; applyTextSize(); tsLabel(); save(); };
  tsLabel();
  const nums = el('button', 'chip', '');
  const numsLabel = () => { nums.innerHTML = `${px('chart')} Numbers: ${st.numbers === 'sci' ? 'scientific' : 'letters'} <small>${st.numbers === 'sci' ? '3.20e15' : '3.20Qa'}</small>`; };
  nums.onclick = () => { st.numbers = st.numbers === 'sci' ? 'letters' : 'sci'; setNumberStyle(st.numbers); numsLabel(); buzz('tick'); save(); updateHud(); };
  numsLabel();
  const dn = el('button', 'chip', '');
  const dnLabel = () => { dn.innerHTML = `${px('star')} Day and night: ${st.daynight !== false ? 'on' : 'off'}`; };
  dn.onclick = () => { st.daynight = st.daynight === false; dnLabel(); buzz('tick'); save(); };
  dnLabel();
  const hc = el('button', 'chip', '');
  const hcLabel = () => { hc.innerHTML = `${px('check')} High contrast: ${st.contrast ? 'on' : 'off'}`; };
  hc.onclick = () => { st.contrast = !st.contrast; applyTextSize(); hcLabel(); buzz('tick'); save(); };
  hcLabel();
  const bat = el('button', 'chip', '');
  const batLabel = () => { bat.innerHTML = `${px('star')} Battery saver: ${st.battery ? 'on (30 fps)' : 'off'}`; };
  bat.onclick = () => { st.battery = !st.battery; batLabel(); save(); };
  batLabel();
  // language: Automatic follows the phone; changing it restarts the game in that language
  const lrow = el('div', 'setting langrow', '<span>Language</span>');
  const sel = el('select', 'langsel');
  sel.setAttribute('data-noi18n', '');
  for (const [code, name] of [['auto', t('Automatic')], ...LANGS]) { const o = el('option', '', name); o.value = code; sel.appendChild(o); }
  sel.value = st.lang || 'auto';
  sel.onchange = () => { st.lang = sel.value; save(); location.reload(); };
  lrow.appendChild(sel);
  // number guide and credits open their own popups, then come back to Settings
  const guide = el('button', 'chip', `${px('chart')} Number guide`);
  guide.onclick = () => { done(); numberGuide(); };
  const about = el('button', 'chip', `${px('star')} About & credits`);
  about.onclick = () => { done(); aboutCredits(); };
  const backup = el('button', 'chip', `${px('check')} Save backup`);
  backup.onclick = () => { done(); saveBackup(); };
  card.append(mute, vib);
  // reminders (Android app): off until the player turns them on
  if (notifyAvailable()) {
    const nt = el('button', 'chip', '');
    const ntLabel = () => { nt.innerHTML = `${px('daily')} ${st.notify ? 'Reminders: on' : 'Reminders: off'}`; };
    nt.onclick = async () => {
      if (st.notify) { st.notify = false; cancelReminders(); }
      else if (await askPermission()) { st.notify = true; toast('Reminders on: when your basket is full, and for your daily gift. Never at night.', 'check'); }
      else toast(isIOS() ? 'Notifications are not allowed. You can allow them in your iPhone\'s settings.' : 'Android did not allow notifications. You can allow them in your phone\'s settings.');
      ntLabel(); buzz('tick'); save();
    };
    ntLabel();
    card.appendChild(nt);
  }
  head('Display');
  card.append(fs, ts, hc, dn, nums, bat);
  if (!isNative && !fullscreenSupported()) card.appendChild(el('div', 'note', 'On iPhone, fullscreen works by adding the game to your home screen (Share → Add to Home Screen).'));
  head('Game');
  card.append(lrow, guide);
  head('Your data');
  card.appendChild(backup);
  if (isNative && cloud.available) card.appendChild(cloudSection());
  // Help & questions: the studio website's answers page (opens in the browser)
  const help = el('a', 'chip', `${px('star')} Help & questions`);
  help.href = GAME.helpUrl; help.target = '_blank'; help.rel = 'noopener';
  card.append(help, feedbackLink(), about);
  if (isNative) {
    const sid = el('div', 'note about');
    card.appendChild(sid);
    supportId().then((id) => { if (id) sid.textContent = `Purchase support ID (include it if you email us): ${id}`; });
  }
  card.appendChild(el('div', 'note about', `${GAME.name} v${GAME.version} · &copy; ${GAME.year} ${GAME.studio}<br><a href="${GAME.privacyUrl}" target="_blank" rel="noopener">Privacy policy</a>`));
  // reset: only here in Settings (not in Me), so it can't be tapped by accident
  const danger = el('div', 'danger');
  const rb = el('button', 'chip', 'Reset all progress');
  rb.onclick = () => {
    done();
    choice(`<h3>${px('close')} Reset all progress?</h3><p>This starts your farm over. It can't be undone.</p>`
      + `<p><b>You keep:</b> outfits, items and themes bought in the Shop, Replant rewards, claimed achievements, your pets with their levels, names and rarities, your Mysterious Pet Treats, your farmer's name, your Commune, Commune wins and Hybridisations, and your Harvest Fair (this season's Ribbons and claims, the season looks you earned and the Fair Pass).<br><b>You lose:</b> cash, Skill Coins, upgrades, tools, skills, farms, Seed Potatoes, Heirloom Potatoes and looks unlocked by picking potatoes. Your cloud save is replaced too.</p>`,
      [{ text: 'Keep my farm', cancel: true, onClick: () => {} }, { text: 'Delete and start over', danger: true, onClick: () => {
        // the fresh farm also replaces the cloud save, so the old farm does not come back at the next start
        resetSave(); G.s.resetAt = Date.now(); save();
        Promise.race([uploadNow(true), new Promise((r) => setTimeout(r, 4000))]).finally(() => location.reload());
      } }]);
  };
  // Commune account: leaves the group and deletes what is stored online about this player
  const da = el('button', 'chip', 'Delete Commune account');
  da.id = 'deleteaccount';
  da.onclick = () => {
    done();
    choice('<h3>Delete your Commune account?</h3><p>This removes you from your Commune and forgets your potatoes this week. Nothing is stored online yet. It can\'t be undone.</p>'
      + '<p><b>You keep:</b> your farms, Hybridisations, Commune wins and outfits on this phone. You can join a new Commune later with a new account.</p>',
    [{ text: 'Keep my account', cancel: true, onClick: () => {} }, { text: 'Delete my account', danger: true, onClick: () => { deleteAccount(); save(); updateHud(); toast('You left your Commune.'); } }]);
  };
  danger.append(el('div', 'note', 'Danger zone'), rb, da);
  card.appendChild(danger);
  const close = el('button', 'big', 'Close');
  close.onclick = done;
  card.appendChild(close);
}

// Settings > Send feedback: an email to the studio with the version, phone and language filled in.
// Nothing is sent unless the player presses Send in their email app.
function phoneModel() {
  const ua = navigator.userAgent || '';
  const ios = isIOS() && ua.match(/(iPhone|iPad|iPod).*? OS ([\d_]+)/);
  if (ios) return `iOS ${ios[2].replace(/_/g, '.')}, ${ios[1]}`;   // iOS hides the exact model from web pages
  const m = ua.match(/Android ([\d.]+);\s*([^;)]+)/);
  return m ? `Android ${m[1]}, ${m[2].replace(/ Build\/.*$/, '').trim()}` : ua.slice(0, 80);
}
// One compact line for the feedback email: the minutes of play at each first, returns and collected rewards. (Only sent if the player presses Send.)
function storyLine() {
  const st = G.s.story, min = (v) => (v === undefined ? '-' : v < 0 ? 'early' : Math.round(v / 6) / 10);
  return `${t('Your farming story')} (min): ${STORY.map(([id, , code]) => `${code} ${min(st.t[id])}`).join(', ')}; returns ${st.returns}, collected ${st.claims}`;
}
function feedbackLink() {
  const a = el('a', 'chip feedback', `${px('hand')} Send feedback`);
  const refresh = () => {
    const body = [t('Write your message here:'), '', '', '', '---', `${GAME.name} v${GAME.version} (build ${window.SPUD_BUILD || '?'})`, `${t('Phone')}: ${phoneModel()}`, `${t('Language')}: ${currentLang()}`, storyLine()].join('\n');
    a.href = `mailto:${SUPPORT}?subject=${encodeURIComponent(`${GAME.name} feedback`)}&body=${encodeURIComponent(body)}`;
  };
  refresh();
  a.addEventListener('pointerdown', refresh);
  a.target = '_blank'; a.rel = 'noopener';
  return a;
}

// Settings > Number guide: what K, M, B… Dc mean.
function numberGuide() {
  const rows = NUMBER_SUFFIXES.slice(1).map((sfx, i) => `<div class="numrow"><b>${sfx}</b><span>${NUMBER_NAMES[i + 1]}</span><small>${tenTo((i + 1) * 3)}</small></div>`).join('');
  modal(`<h3>${px('chart')} Number guide</h3><p class="note">Big numbers are shortened. Tap the cash or potato counter at the top to see a number in words.</p><div class="numgrid">${rows}</div>`, 'Close', openSettings);
}
// Me > My stats
function myStats() {
  const s = G.s, best = Math.max(s.bestMap || 0, s.unlockedMax);
  const days = Math.max(1, Math.ceil((Date.now() - (s.created || Date.now())) / 864e5));
  const claimed = achState().filter((r) => r.claimed).length;
  const rows = [
    ['walk', 'Time played', fmtTime(s.playTime || 0), true],
    ['daily', 'Days farming', fmt(days)],
    ['potato', 'Potatoes picked', fmt(Math.floor(s.total))],
    ['potato', 'Since your last Replant', fmt(Math.floor(s.runTotal))],
    ['maps', 'Best farm', `#${best + 1} <span>${mapDef(best).name}</span>`, true],
    ['potato', 'Replants', fmt(s.replants || 0)],
    ['hand', 'Digs by hand', fmt(s.taps)],
    ['clover', 'Lucky digs', fmt(s.crits)],
    ['star', 'Golden Rushes', fmt(s.rushes || 0)],
    ['basket', 'Trips to the storehouse', fmt(s.trips)],
    ['coin', 'Hidden Skill Coins found', fmt(s.coinsFound)],
    ['daily', 'Best daily streak', fmt(Math.max(s.bestStreak || 0, s.daily.streak || 0))],
    ['ranks', 'Achievements claimed', `${claimed}/${achState().length}`],
    ['star', 'Looks unlocked', `${unlockedCount()}/${UNLOCKS.length}`],
    ['cash', 'Cash per potato here', fmt(valuePerPotato())],
  ];
  // Your farming story: when each first happened, in play time (only on this phone)
  const icons = { tut: 'star', upg: 'chart', tool: 'hand', hauler: 'cart', pet: 'paw', farm2: 'maps', farm5: 'maps', replant: 'potato', mini: 'paw', season: 'ribbon' };
  const story = STORY.map(([id, label]) => { const v = s.story.t[id]; return [icons[id], label, v === undefined ? 'Not yet' : v < 0 ? 'Earlier' : fmtTime(v)]; });
  story.push(['daily', 'Returns after time away', fmt(s.story.returns)], ['cash', 'Time away rewards collected', fmt(s.story.claims)]);
  const grid = (list) => `<div class="statgrid">${list.map(([ic, label, v]) => `<div class="statrow">${px(ic)}<span>${label}</span><b>${v}</b></div>`).join('')}</div>`;
  modal(`<h3>${px('chart')} My stats</h3>${grid(rows)}<div class="branch">Your farming story</div>${grid(story)}`, 'Close');
}

// Settings > Save backup: a save code to copy somewhere safe, loading one, and the autosaves.
function saveBackup() {
  modalQueue.push((card, close) => {
    const back = () => { close(); openSettings(); };
    card.innerHTML = `<h3>${px('check')} Save backup</h3><p class="note">Copy this code and keep it somewhere safe, like a note or an email to yourself. Paste it here later to get this farm back, on this phone or another one.</p>`;
    const out = el('textarea', 'savecode');
    out.readOnly = true; out.rows = 3; out.value = exportCode(); out.setAttribute('data-noi18n', ''); out.setAttribute('aria-label', t('Your save code'));
    out.onfocus = () => out.select();
    const copy = el('button', 'big wide', `${px('check')} Copy code`);
    copy.onclick = async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(out.value); ok = true; } catch (e) { out.select(); try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } }
      toast(ok ? 'Save code copied.' : 'Select the code and copy it.', ok ? 'check' : null);
    };
    card.append(out, copy);
    card.appendChild(el('label', '', 'Load a save code'));
    const inp = el('textarea', 'savecode');
    inp.rows = 3; inp.placeholder = t('Paste a save code here'); inp.setAttribute('aria-label', t('Paste a save code here'));
    const load = el('button', 'big wide alt', 'Load this code');
    load.onclick = () => {
      const p = readCode(inp.value);
      if (!p) { denied(load, 'That is not a Spudillion save code. Check it was copied in full.'); return; }
      close(); confirmReplace(p);
    };
    card.append(inp, load);
    const list = autosaves();
    if (list.length) {
      card.appendChild(el('label', '', 'Autosaves on this phone'));
      card.appendChild(el('div', 'note', 'The game keeps a copy of your farm every 10 minutes. Go back to one if something went wrong.'));
      for (const a of list.slice().reverse()) {
        let p = null;
        try { p = JSON.parse(a.s); } catch (e) { p = null; }
        if (!p) continue;
        const sum = saveSummary(p);
        const b = el('button', 'chip autosave', `${px('check')}<span>Autosave</span><small data-noi18n>${new Date(a.t).toLocaleString(currentLang(), { weekday: 'short', hour: '2-digit', minute: '2-digit' })} · ${px('potato')}${fmt(sum.total)} · #${sum.farm}</small>`);
        b.onclick = () => { close(); confirmReplace(p); };
        card.appendChild(b);
      }
    }
    const cl = el('button', 'big', 'Close');
    cl.onclick = back;
    card.appendChild(cl);
    modalX = back;
    modalBack = back;
  });
  showNextModal();
}
function confirmReplace(p) {
  const sum = saveSummary(p);
  choice(`<h3>${px('check')} Load this farm?</h3><p>It replaces the farm on this phone. The farm you have now is kept as an autosave, so you can come back to it.</p>`
    + `<div class="statgrid"><div class="statrow">${px('potato')}<span>Potatoes picked</span><b data-noi18n>${fmt(sum.total)}</b></div><div class="statrow">${px('maps')}<span>Farms reached</span><b data-noi18n>${sum.farm}</b></div></div>`,
  [{ text: 'Load it', onClick: () => { if (replaceSave(p)) location.reload(); else toast('Could not load that save. The phone may be out of storage.', 'close'); } },
    { text: 'Keep my farm', alt: true, cancel: true, onClick: () => saveBackup() }]);
}

// Settings > About & credits
const SUPPORT = 'support@bustedpluggerstudios.com';
function aboutCredits() {
  const sign = signCanvas(['Busted Plugger', 'Studios']).toDataURL();
  modal(`<h3>${px('star')} About & credits</h3>`
    + `<img class="pxart credsign" src="${sign}" alt="Busted Plugger Studios">`
    + `<p class="ver"><b>${GAME.name}</b> <span>v${GAME.version} (${window.SPUD_BUILD || ''})</span></p><p class="note">${GAME.tagline}</p>`
    + `<div class="creds"><div><small>Made by</small><b>${GAME.studio}</b></div>`
    + `<div><small>Art and animation</small><b>Drawn in code, pixel by pixel</b></div>`
    + `<div><small>Music and sound</small><b>Made by the game as you play</b></div>`
    + `<div><small>Pixel font</small><b>Jersey 10</b><small>The Soft Type Project · SIL Open Font License</small></div></div>`
    + `<p class="note">Thanks for playing!</p><p class="note">Questions or ideas? Email us.</p>`
    + `<p class="note"><a href="mailto:${SUPPORT}">${SUPPORT}</a> · <a href="${GAME.helpUrl}" target="_blank" rel="noopener">Help</a> · <a href="${GAME.privacyUrl}" target="_blank" rel="noopener">Privacy policy</a></p>`
    + `<p class="note">&copy; ${GAME.year} ${GAME.studio}</p>`,
  'Close', openSettings);
}

// Cloud save status and buttons (Android app with Play Games set up).
function cloudSection() {
  const box = el('div', 'cloudbox');
  const note = el('div', 'note');
  const btn = el('button', 'chip', '');
  box.append(note, btn);
  // one unit only ("5m ago", "2h ago"), so the sentence has one number to translate around
  const ago = (at) => { const s = Math.round((Date.now() - at) / 1000); return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)}m ago` : `${Math.floor(s / 3600)}h ago`; };
  const draw = () => {
    if (!box.isConnected && box._drawn) return;
    box._drawn = true;
    if (!cloud.signedIn) {
      note.textContent = 'Cloud save: off. Sign in to Google Play Games to keep your farm safe and carry it to a new phone.';
      btn.innerHTML = `${px('check')} Sign in to Google Play Games`;
      btn.onclick = async () => { btn.disabled = true; const ok = await signInCloud(); btn.disabled = false; if (!ok) toast('Google Play Games sign-in did not finish.', 'close'); draw(); };
    } else {
      note.textContent = cloud.pending ? 'Cloud save: waiting for you to pick which save to keep.'
        : cloud.busy ? 'Cloud save: saving...'
        : cloud.error ? `Cloud save: ${cloud.error}`
        : cloud.lastUpload ? `Cloud save: on. Last saved ${ago(cloud.lastUpload)}.`
        : 'Cloud save: on. Saves every few minutes and when you leave the game.';
      btn.innerHTML = `${px('check')} Save to cloud now`;
      btn.disabled = cloud.busy || cloud.pending;
      btn.onclick = async () => { btn.disabled = true; const ok = await uploadNow(true); toast(ok ? 'Saved to Google Play Games.' : 'Could not save to the cloud. Try again later.', ok ? 'check' : 'close'); draw(); };
    }
  };
  draw();
  onCloudChange(draw);
  return box;
}

// ---------- shop ----------
function shopPreview(grants) {
  if (grants.length === 1 && grants[0].startsWith('pet:')) {
    const pc = el('canvas', 'ic shopic');
    pc.width = 22; pc.height = 33;
    const c = pc.getContext('2d');
    c.imageSmoothingEnabled = false;
    drawPet(c, grants[0].slice(4), 11, 24, 0, 1, true);
    return pc;
  }
  if (grants.length === 1 && grants[0].startsWith('theme:')) {
    const tc = el('canvas', 'ic shopic');
    tc.width = 22; tc.height = 33;
    drawThemeSample(tc.getContext('2d'), grants[0].slice(6), 22, 33);
    return tc;
  }
  const cv = el('canvas', 'ic shopic');
  cv.width = 22; cv.height = 33;
  const c = cv.getContext('2d');
  const look = { ...G.s.look };
  for (const g of grants) { const [slot, v] = g.split(':'); look[slot] = /^\d+$/.test(v) ? +v : v; }
  if (grants.some((g) => g.startsWith('hat:') || g.startsWith('hairColor:') || g.startsWith('extra:'))) look.outfit = 'none';
  if (grants.some((g) => g.startsWith('hairColor:'))) look.noHat = true; // show the whole hair colour
  drawPlayer(c, look, 3, 6, {});
  return cv;
}
// Which shop tab and Me sub-tab an item belongs to.
const productTab = (item) => {
  if (SHOP.coinPacks.some((pk) => pk.id === item.id)) return 'coins';
  const slots = item.grants.map((g) => g.split(':')[0]);
  if (slots.includes('theme')) return 'themes';
  if (slots.includes('outfit')) return 'costumes';
  return 'items';
};
// A pet counts as owned when it is unlocked any way (own product, seasonal pack, earned, kept after Reset)
const petOfItem = (item) => { const g = item.grants.length === 1 && item.grants[0]; return g && g.startsWith('pet:') ? g.slice(4) : null; };
const hasItem = (item) => ownsProduct(item.id) || (!!petOfItem(item) && isUnlocked('pet', petOfItem(item)));
const meGroupFor = (item) => {
  const slot = item.grants[0].split(':')[0];
  return Object.keys(ME_GROUPS).find((g) => ME_GROUPS[g].includes(slot)) || 'farmer';
};

function panelShop({ focus, tab } = {}) {
  const root = el('div', 'shop');
  const rows = [];
  if (!isNative) root.appendChild(el('div', 'note shopnote', 'The Shop opens in the Android app. Everything here can only be bought there.'));
  const status = el('div', 'note');
  root.appendChild(status);

  // tabs: Coins, Items, Costumes, Themes. Opens on Coins, or on the tab asked for / holding the focused item.
  const TABS = [['coins', 'Coins'], ['items', 'Extras'], ['costumes', 'Costumes'], ['themes', 'Themes']];
  const panes = Object.fromEntries(TABS.map(([id]) => [id, el('div', 'pane')]));
  const focusItem = focus && COSMETIC_PRODUCTS.find((p) => p.id === focus);
  // always opens on Coins; tabs with news keep their ! until the player opens them
  let active = tab || (focusItem && productTab(focusItem)) || (panes[lastSub.shop] ? lastSub.shop : 'coins');
  const tabs = subTabs(TABS, active, (id) => { active = id; for (const [k, pn] of Object.entries(panes)) pn.hidden = k !== id; }, 'shop');
  root.appendChild(tabs.el);
  for (const [k, pn] of Object.entries(panes)) { pn.hidden = k !== active; root.appendChild(pn); }
  markSeen(`shop:${active}`);

  const act = async (fn, btn, thanks) => {
    unlockAudio();
    const res = await fn();
    if (res.ok) {
      sfx.coin(); buzz('heavy');
      if (res.coins) toast(`+${fmt(res.coins)} Skill Coins!`, 'coin');
      else if (res.owned) toast('You already own this.', 'check');
      else if (res.message) toast(res.message, 'check');
      else if (res.cash) toast(`+$${fmt(res.cash)}!`, 'cash');
      else toast(thanks || 'Thank you! It is yours to wear in the Me tab.', 'star');
      updateMeIcon();
    } else if (res.message) denied(btn, res.message);
    update();
  };

  // Timed items (daily, seasonal, holiday) only show while on sale (or once owned), with a countdown.
  const section = (pane, title, icon, list, kindLabel, emptyNote, afterHead) => {
    pane.appendChild(el('div', 'branch', `${px(icon)} ${title}`));
    if (afterHead) pane.appendChild(afterHead);
    const empty = emptyNote ? pane.appendChild(el('div', 'note', emptyNote)) : null;
    const shown = [];
    for (const item of list) {
      const row = el('div', 'row');
      row.dataset.product = item.id;
      row.appendChild(shopPreview(item.grants));
      const timed = !!seasonWindow(item.id) || isDaily(item.id);
      const info = el('div', 'info', `<b>${item.name}${timed ? ' <span class="lvl ltd">Limited time</span>' : ''}</b><small>${item.desc || kindLabel}</small><small class="when excl">Shop Exclusive</small>`);
      row.appendChild(info);
      shown.push(row);
      const btn = el('button', 'buy', '');
      row.appendChild(btn);
      pane.appendChild(row);
      btn.onclick = () => {
        if (petOfItem(item) && hasItem(item)) { closeSheet(); petHooks.open(); return; }   // pets live in the Pets menu
        if (hasItem(item)) { closeSheet(); openTab('me', { group: meGroupFor(item) }); return; }
        act(() => buy(item.id), btn, petOfItem(item) ? 'Thank you! Your new pet is in the Pets menu (the paw button by the farm name).' : undefined);
      };
      rows.push(() => {
        const owned = hasItem(item), now = shopNow(), onSale = productAvailable(item.id, now, ownsProduct);
        // daily offers only show on their day (owned ones live in the Me tab)
        row.hidden = isDaily(item.id) ? !onSale : !owned && !onSale;
        const ends = isDaily(item.id) ? dailyEnds(now) : timed && seasonWindow(item.id, now) && seasonWindow(item.id, now).end;
        if (timed && !owned && onSale) setText(info.querySelector('.when'), `Leaves the Shop in ${fmtCountdown(ends - now)}`);
        else if (timed && owned) setText(info.querySelector('.when'), 'Shop Exclusive · yours to keep');
        setHTML(btn, owned ? `Owned ${px('check')}<small>Wear it</small>` : shop.busy ? '…' : `Buy<small>${priceOf(item.id, item.price)}</small>`);
        btn.classList.toggle('no', !owned && (!isNative || shop.busy));
        btn.classList.toggle('coin', owned);
      });
    }
    if (empty) rows.push(() => { empty.hidden = shown.some((r) => !r.hidden); });
  };
  const dailyTimer = (what, many = false) => {
    const t = el('div', 'note daily-timer');
    rows.push(() => setText(t, many ? `New farmer items arrive in ${fmtCountdown(dailyEnds(shopNow()) - shopNow())} (midnight AEST). Items you own are never offered again.` : `A new ${what} arrives in ${fmtCountdown(dailyEnds(shopNow()) - shopNow())} (midnight AEST).`));
    return t;
  };

  // ---- Themes ----
  section(panes.themes, "Today's theme", 'star', ROTATING_THEMES, 'Farm theme', 'You own every daily theme. Well done!', dailyTimer('farm theme'));
  section(panes.themes, 'Seasonal packs and holiday themes', 'star', [...SHOP.seasons, ...DATED_THEMES], 'Farm theme, outfit and mythical pet', 'These come to the Shop two weeks before their day: Lunar New Year, Easter, the Winter Solstice (21 June), Halloween, Summer (from 17 November) and Christmas.');
  section(panes.themes, 'Farm themes', 'star', SHOP.themes, 'Farm theme');
  // ---- Costumes ----
  section(panes.costumes, 'Full outfits', 'star', SHOP.outfits, 'Full outfit');
  panes.costumes.appendChild(el('div', 'note', 'Seasonal packs (in Themes) come with a costume too.'));
  // ---- Coins ----
  // the Fair Pass: this season's extra row in the Harvest Fair (a consumable, credited by Google order)
  {
    panes.coins.appendChild(el('div', 'branch', `${px('ribbon')} ${FAIR.passName}`));
    const row = el('div', 'row starter fairpass');
    row.innerHTML = `<div class="ic">${px('ribbon', 'lg')}</div><div class="info"><b></b><small class="d"></small><small class="when"></small></div>`;
    const btn = el('button', 'buy', '');
    row.appendChild(btn);
    panes.coins.appendChild(row);
    btn.onclick = () => act(() => buy(FAIR.passId), btn, 'Fair Pass unlocked! Your extra rewards are waiting in the Fair (Daily tab).');
    rows.push(() => {
      const info = fairInfo(), open = fairOpen(shopNow());
      setText(row.querySelector('b'), `${FAIR.passName}: ${info.set.name}`);
      setText(row.querySelector('.d'), `${FAIR_PAID_COINS} extra Skill Coins on every tier of this Harvest Fair season, a hat, a scarf and a farm theme only the pass has, and ${treatsPerSeason()} Mysterious Pet Treats a season. Unlocks every tier you have reached.`);
      setText(row.querySelector('.when'), !open ? 'The first season starts on Monday 4 January.' : info.pass ? 'You have it for this season.' : `This season ends in ${fmtCountdown(info.seasonLeft * 1000)}.`);
      setHTML(btn, info.pass ? `Owned ${px('check')}<small>Open the Fair</small>` : shop.busy ? '…' : `Buy<small>${priceOf(FAIR.passId, FAIR.price)}</small>`);
      btn.classList.toggle('no', !info.pass && (!isNative || shop.busy || !open));
      btn.classList.toggle('coin', info.pass);
    });
    // owned: the button takes the player to the Fair
    const buyIt = btn.onclick;
    btn.onclick = () => { if (fairInfo().pass) { closeSheet(); openTab('daily', { tab: 'fair' }); return; } buyIt(); };
  }
  // ad rewards: every reward reads "Watch an ad: …"; the heading counts the ads left today
  const adHead = panes.coins.appendChild(el('div', 'branch', ''));
  rows.push(() => setHTML(adHead, `${px('star')} Ad rewards: ${adsLeftToday()} of ${SHOP.adsPerDay} left today`));
  {
    const row = el('div', 'row');
    row.innerHTML = `<div class="ic">${px('coin', 'lg')}</div><div class="info"><b>Watch an ad: +${SHOP.adCoins} Skill Coins</b><small class="ads">Only plays when you tap.</small></div>`;
    const btn = el('button', 'buy coin', '');
    btn.onclick = () => act(watchAd, btn);
    row.appendChild(btn);
    panes.coins.appendChild(row);
    rows.push(() => {
      const left = adsLeftToday();
      setHTML(btn, shop.adBusy ? '…' : `${ownsProduct(SHOP.pro.id) ? 'Get' : 'Watch'}<small>+${SHOP.adCoins} ${px('coin')}</small>`);
      btn.classList.toggle('no', !adsAvailable() || left <= 0 || shop.adBusy);
    });
  }
  // cash boost for an ad
  {
    const row = el('div', 'row');
    row.innerHTML = `<div class="ic">${px('cash', 'lg')}</div><div class="info"><b>Watch an ad: cash x${SHOP.boost.mult} for ${SHOP.boost.hours} hours</b><small class="bst"></small></div>`;
    const btn = el('button', 'buy coin', '');
    btn.onclick = () => act(watchBoostAd, btn);
    row.appendChild(btn);
    panes.coins.appendChild(row);
    rows.push(() => {
      const left = boostLeft();
      setText(row.querySelector('.bst'), left > 0 ? `Boost running: ${fmtTime(left)} left. Stacks up to ${SHOP.boost.maxHours} hours.` : `Stacks up to ${SHOP.boost.maxHours} hours.`);
      setHTML(btn, shop.adBusy ? '…' : `${ownsProduct(SHOP.pro.id) ? 'Get' : 'Watch'}<small>x${SHOP.boost.mult} ${px('cash')}</small>`);
      btn.classList.toggle('no', !adsAvailable() || !canBoost() || shop.adBusy);
    });
  }
  // time skip for an ad: hours of earnings straight away
  {
    const row = el('div', 'row');
    row.innerHTML = `<div class="ic">${px('daily', 'lg')}</div><div class="info"><b>Watch an ad: ${SHOP.skipHours} hours of earnings now</b><small class="skp"></small></div>`;
    const btn = el('button', 'buy coin', '');
    btn.onclick = () => act(watchSkipAd, btn);
    row.appendChild(btn);
    panes.coins.appendChild(row);
    rows.push(() => {
      setText(row.querySelector('.skp'), `About $${fmt(incomePerSec() * 3600 * SHOP.skipHours)} at your farm's pace.`);
      setHTML(btn, shop.adBusy ? '…' : `${ownsProduct(SHOP.pro.id) ? 'Get' : 'Watch'}<small>${SHOP.skipHours}h ${px('cash')}</small>`);
      btn.classList.toggle('no', !adsAvailable() || shop.adBusy);
    });
  }
  // boosts bought with Skill Coins, kept until you use them
  panes.coins.appendChild(el('div', 'branch', `${px('star')} Boosts`));
  for (const b of SHOP.coinBoosts) {
    const row = el('div', 'row');
    const title = b.id === 'market' ? `Market Rush: cash per potato x${b.mult} for ${b.mins} minutes` : `Time Warp: ${b.hours} hours of earnings now`;
    row.innerHTML = `<div class="ic">${px(b.id === 'market' ? 'cash' : 'daily', 'lg')}</div><div class="info"><b>${title}</b><small class="bnote"></small></div>`;
    const btns = el('div', 'btns'), use = el('button', 'buy', ''), buyB = el('button', 'buy coin', '');
    btns.append(use, buyB); row.appendChild(btns);
    buyB.onclick = () => { if (!buyCoinBoost(b.id)) { denied(buyB, `You need ${b.coins} Skill Coins`); return; } sfx.unlock(); save(); update(); };
    use.onclick = () => {
      if (!canUseCoinBoost(b.id)) { denied(use, (G.s.boostInv[b.id] || 0) > 0 ? `Market Rush already has ${b.maxMins / 60} hours on it` : null); return; }
      const got = useCoinBoost(b.id);
      if (!got) return;
      sfx.coin(); toast(b.id === 'market' ? `Cash per potato x${b.mult} for ${fmtTime(marketLeft())}!` : `+$${fmt(got)} cash!`, 'cash'); save(); update();
    };
    panes.coins.appendChild(row);
    rows.push(() => {
      const have = G.s.boostInv[b.id] || 0, on = b.id === 'market' ? marketLeft() : 0;
      setText(row.querySelector('.bnote'), b.id === 'market'
        ? (on > 0 ? `On now: ${fmtTime(on)} left. Works on top of the ad boost. You have ${have}.` : `Keep it for when you like. Works on top of the ad boost. You have ${have}.`)
        : `About $${fmt(incomePerSec() * 3600 * b.hours)} at your farm's pace. You have ${have}.`);
      setHTML(buyB, `Buy<small>${b.coins} ${px('coin')}</small>`);
      buyB.classList.toggle('no', G.s.coins < b.coins);
      setHTML(use, `Use<small>x${have}</small>`);
      use.classList.toggle('no', !canUseCoinBoost(b.id));
    });
  }
  // starter pack: from farm 2 until bought
  {
    const sp = SHOP.starter;
    // one heading for the one-off offers below it (Starter Pack, Spud Jar)
    panes.coins.appendChild(el('div', 'branch', `${px('star')} Special offers`));
    const head = { hidden: false };
    const row = el('div', 'row starter');
    row.dataset.product = sp.id;
    row.appendChild(shopPreview(sp.grants));
    row.appendChild(el('div', 'info', `<b>${sp.name} <span class="lvl ltd">Best value</span></b><small>${sp.desc}</small><small class="excl">One-time purchase · Shop Exclusive</small>`));
    const btn = el('button', 'buy', '');
    btn.onclick = () => act(() => buy(sp.id), btn);
    row.appendChild(btn);
    panes.coins.appendChild(row);
    rows.push(() => {
      const show = G.s.unlockedMax >= sp.fromMap && !ownsProduct(sp.id);
      row.hidden = head.hidden = !show;
      setHTML(btn, shop.busy ? '…' : `Buy<small>${priceOf(sp.id, sp.price)}</small>`);
      btn.classList.toggle('no', !isNative || shop.busy);
    });
  }
  // Pro Farmer: one purchase, ad rewards without the ads and double earnings while away
  {
    const pr = SHOP.pro;
    const row = el('div', 'row');
    row.dataset.product = pr.id;
    row.innerHTML = `<div class="ic">${px('ranks', 'lg')}</div><div class="info"><b>${pr.name}</b><small>Ad rewards straight away, without watching the ad (still ${SHOP.adsPerDay} a day), and time away earns double.</small><small class="excl">One-time purchase</small></div>`;
    const btn = el('button', 'buy', '');
    btn.onclick = () => { if (!ownsProduct(pr.id)) act(() => buy(pr.id), btn); };
    row.appendChild(btn);
    panes.coins.appendChild(row);
    rows.push(() => {
      const own = ownsProduct(pr.id);
      setHTML(btn, own ? `Owned ${px('check')}` : shop.busy ? '…' : `Buy<small>${priceOf(pr.id, pr.price)}</small>`);
      btn.classList.toggle('no', !own && (!isNative || shop.busy));
      btn.classList.toggle('coin', own);
    });
  }
  // Spud Jar
  {
    const j = SHOP.jar;
    const row = el('div', 'row jar');
    row.innerHTML = `<div class="ic">${px('coin', 'lg')}</div><div class="info"><b>Spud Jar <span class="lvl jl"></span></b><small>Fills with a Skill Coin for every Skill Coin you earn while playing. Open it to keep them all.</small><div class="bar"><i></i><em></em></div><small class="jn"></small></div>`;
    const btn = el('button', 'buy', '');
    btn.onclick = () => act(() => buy(j.id), btn);
    row.appendChild(btn);
    panes.coins.appendChild(row);
    rows.push(() => {
      const cap = jarCap(), n = G.s.jar || 0;
      row.querySelector('i').style.width = Math.min(100, (n / cap) * 100) + '%';
      setText(row.querySelector('em'), `${fmt(n)} / ${fmt(cap)}`);
      setText(row.querySelector('.jl'), G.s.jarLevel ? `Lv ${G.s.jarLevel}` : '');
      setText(row.querySelector('.jn'), jarReady() ? `Open for ${fmt(jarPayout())} Skill Coins${G.s.jarLevel ? ` (+${Math.round(j.bonusPerLevel * 100 * G.s.jarLevel)}% jar bonus)` : ''}. A bigger jar each time.` : `Opens at ${j.min} Skill Coins.`);
      setHTML(btn, shop.busy ? '…' : `Open<small>${priceOf(j.id, j.price)}</small>`);
      btn.classList.toggle('no', !isNative || shop.busy || !jarReady());
    });
  }
  panes.coins.appendChild(el('div', 'branch', `${px('coin')} Skill Coin packs`));
  for (const pack of SHOP.coinPacks) {
    const row = el('div', 'row');
    row.innerHTML = `<div class="ic">${px('coin', 'lg')}</div><div class="info"><b>${pack.coins} Skill Coins${pack.bonus ? ` <span class="lvl">+${pack.bonus}% bonus</span>` : ''}</b><small class="deal"></small></div>`;
    const btn = el('button', 'buy', '');
    row.appendChild(btn);
    panes.coins.appendChild(row);
    btn.onclick = () => act(() => buy(coinPackProduct(pack).id), btn);
    rows.push(() => {
      const p = coinPackProduct(pack);
      const price = priceOf(p.id, p.discounted ? pack.firstPrice : pack.price);
      setText(row.querySelector('.deal'), p.discounted ? `First purchase 10% off (normally ${priceOf(pack.id, pack.price)})` : 'For skills in the Skill Tree');
      setHTML(btn, shop.busy ? '…' : `Buy<small>${price}</small>`);
      btn.classList.toggle('no', !isNative || shop.busy);
    });
  }
  // ---- Farmer items ----
  section(panes.items, "Today's items", 'star', DAILY_ITEMS, 'Farmer item', 'You own every daily item. Well done!', dailyTimer('farmer items', true));
  section(panes.items, 'Farmer items', 'star', SHOP.items, 'Wear it with any outfit');
  section(panes.items, 'Mythical pets', 'paw', SHOP.pets, 'Mythical pet: 4 pet skills');

  // restore + small print (every tab)
  const restore = el('button', 'chip', `${px('check')} Restore purchases`);
  restore.onclick = () => act(restorePurchases, restore);
  root.appendChild(restore);
  if (isNative) {
    const privacy = el('button', 'chip', `${px('gear')} Ad privacy choices`);
    privacy.onclick = async () => { if (!(await adPrivacyOptions())) toast('No ad privacy choices are needed where you are.'); };
    root.appendChild(privacy);
  }
  root.appendChild(el('div', 'note', isIOS() ? 'Payments are handled by the App Store. Skill Coins and items are tied to this game and can\'t be exchanged for money. Outfits and themes come back with Restore purchases on a new phone; Skill Coins are saved with your game.' : 'Payments are handled by Google Play. Skill Coins and items are tied to this game and can\'t be exchanged for money. Outfits and themes come back with Restore purchases on a new phone; Skill Coins are saved with your game.'));

  const update = () => {
    setText(status, isNative ? (shop.available ? `You have ${fmt(G.s.coins)} Skill Coins.` : (isIOS() ? 'Connecting to the App Store… If this stays, check your internet connection.' : 'Connecting to Google Play… If this stays, check your internet connection.')) : '');
    rows.forEach((f) => f());
    markSeen(`shop:${active}`);
    tabs.refresh();
  };
  onShopChange(() => { if (current && current.tab === 'shop') update(); });
  const focusFn = focus ? () => { const r = root.querySelector(`[data-product="${focus}"]`); if (r) { r.scrollIntoView({ block: 'center' }); r.classList.add('flash'); } } : null;
  return { el: root, update, focus: focusFn };
}

// Collection book: everything there is to wear, with silhouettes for what's still to find.
// Replant rewards and daily shop items not yet owned stay mystery silhouettes.
function bookPreview(look, have) {
  const cv = el('canvas', 'bookpic');
  cv.width = 28; cv.height = 36;
  const c = cv.getContext('2d');
  drawPlayer(c, look, 6, 10, {});
  if (!have) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#5a4030'; c.fillRect(0, 0, 28, 36); }
  return cv;
}
function panelBook() {
  const root = el('div', 'book');
  const base = { ...G.s.look, outfit: 'none', theme: 'none', back: 'none', aura: 'none', halo: 'none', pet: 'none', boots: 'none', trail: 'none', badge: 'none', gloves: 'none', belt: 'none' };
  const sections = [];
  // picking unlocks
  const pick = UNLOCKS.map((u) => {
    const [slot, v] = u.key.split(':'), val = /^\d+$/.test(v) ? +v : v, key = slot === 'dye' ? 'shirt' : slot;
    return { name: unlockName(u.key), have: G.s.total >= u.at, look: { ...base, [key]: val, ...(slot === 'dye' ? { pattern: 'plain' } : {}) }, hint: `${fmt(u.at)} potatoes` };
  });
  sections.push(['Unlocked by picking', pick]);
  // shop items
  const shopItems = COSMETIC_PRODUCTS.filter((p) => !p.grants.every((g) => g.startsWith('theme:'))).map((p) => {
    const look = { ...base }; for (const g of p.grants) { const [sl, v] = g.split(':'); if (sl !== 'theme') look[sl] = /^\d+$/.test(v) ? +v : v; }
    const have = ownsProduct(p.id), secret = !have && isDaily(p.id);
    return { name: secret ? '???' : p.name, have, look, hint: have ? 'Owned' : secret ? 'Daily shop' : 'Shop Exclusive' };
  });
  sections.push(['Shop Exclusive looks', shopItems]);
  // replant rewards: only earned ones are named
  const tier = prestigeTier();
  sections.push(['Replant rewards', PRESTIGE_ITEMS.map((it) => ({ name: it.tier <= tier ? it.name : '???', have: it.tier <= tier, look: { ...base, [it.slot]: it.val }, hint: `Tier ${it.tier}` }))]);
  // themes
  const themes = COSMETIC_PRODUCTS.filter((p) => p.grants.some((g) => g.startsWith('theme:')));
  const themeRows = themes.map((p) => ({ name: ownsProduct(p.id) || !isDaily(p.id) ? unlockName(p.grants.find((g) => g.startsWith('theme:'))) : '???', have: ownsProduct(p.id), theme: p.grants.find((g) => g.startsWith('theme:')).slice(6) }));
  const total = sections.reduce((a, [, l]) => a + l.length, 0) + themeRows.length;
  const got = sections.reduce((a, [, l]) => a + l.filter((x) => x.have).length, 0) + themeRows.filter((x) => x.have).length;
  root.appendChild(el('div', 'note', `You've collected <b>${got}</b> of <b>${total}</b>. Dark ones are still to find.`));
  for (const [title, list] of sections) {
    root.appendChild(el('div', 'branch', `${px('star')} ${title} <span class="lvl">${list.filter((x) => x.have).length}/${list.length}</span>`));
    const grid = root.appendChild(el('div', 'bookgrid'));
    for (const it of list) { const cell = el('div', 'bookcell' + (it.have ? '' : ' missing')); cell.appendChild(bookPreview(it.look, it.have)); cell.appendChild(el('small', '', it.have ? it.name : it.hint)); grid.appendChild(cell); }
  }
  root.appendChild(el('div', 'branch', `${px('star')} Farm themes <span class="lvl">${themeRows.filter((x) => x.have).length}/${themeRows.length}</span>`));
  const tg = root.appendChild(el('div', 'bookgrid'));
  for (const it of themeRows) {
    const cell = el('div', 'bookcell' + (it.have ? '' : ' missing'));
    const cv = el('canvas', 'bookpic'); cv.width = 28; cv.height = 36; drawThemeSample(cv.getContext('2d'), it.theme, 28, 36);
    if (!it.have) { const c = cv.getContext('2d'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(70,50,35,0.85)'; c.fillRect(0, 0, 28, 36); }
    cell.appendChild(cv); cell.appendChild(el('small', '', it.name)); tg.appendChild(cell);
  }
  return { el: root };
}

function panelMe({ group } = {}) {
  const root = el('div');
  const creator = buildCreator({ startGroup: group });
  root.appendChild(creator);
  let seen = unlockedCount();
  const update = () => { const n = unlockedCount(); if (n !== seen) { seen = n; creator.refresh(); } creator.tick(); };
  const stats = el('button', 'chip', `${px('chart')} My stats`);
  stats.onclick = myStats;
  root.appendChild(stats);
  const book = el('button', 'chip', `${px('star')} Collection Book`);
  book.onclick = () => openTab('book');
  root.appendChild(book);
  const set = el('button', 'chip', `${px('gear')} Settings: sound, vibration, fullscreen`);
  set.onclick = openSettings;
  root.appendChild(set);
  root.appendChild(el('div', 'note', `${GAME.name} v${GAME.version}: ${GAME.tagline}.<br>&copy; ${GAME.year} ${GAME.studio}. All rights reserved. <a href="${GAME.privacyUrl}" target="_blank" rel="noopener">Privacy policy</a>`));
  return { el: root, update };
}

