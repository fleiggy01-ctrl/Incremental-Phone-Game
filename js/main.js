// Boot, game loop, canvas rendering and input.
import { W, H, GRID, DOOR, HOME, TOOLS, GAME, GOLDEN, ADJ, NOUN, SHOP, basketBonus, farmLook, eventNow, WEATHER, WEATHER_TIMING, MERCHANT, mapDef, UNLOCKS, unlockName, WHATS_NEW, UPGRADES, TUNE_MAX, upgCost, toolCost, tuneCost, TAP_COINS_PER_DAY, TAP_COIN_CASH_MIN, petName } from './data.js?v=91';
import {
  G, on, load, save, tick, tap, startHaul, ensureDaily, applyOffline, isFull, unlockedCount, stopSaving, CLEAR_BONUS_MAX,
  startRush, rushLeft, rushMult, goldenUnlocked, goldenTiming, boostLeft, extendRush, marketLeft,
  keepPets, startWeather, weatherNow, merchantDeal, managerOn, managerBuy, patAnimal, petDig, calReady, today, onCoFarm, replantReady, seedsFor, replantMult, achState, pauseTimers, resumeTimers, markAway, awayCap,
} from './state.js?v=91';
import { renderMapBg, renderSurround, drawPlayer, drawPlot, drawPotato, drawIcon, drawCoin, drawPet, drawTrail, HOUSE_STEPS, houseTier, houseFor, houseLights } from './sprites.js?v=91';
import { dayPhase, drawDayNight } from './daynight.js?v=91';
import { setupAnimals, updateAnimals, drawAnimals, updateBirds, drawBirds, setAnimalTheme, patAt } from './life.js?v=91';
import { startTitle, stopTitle } from './title.js?v=91';
import { logoCanvas, signCanvas, buttonCanvas, creditCanvas, drawPixelText } from './pixelfont.js?v=91';
import { initTabs, updateHud, toast, modal, buildCreator, openSettings, toggleMute, updateMuteButton, updateMeIcon, releaseModals, backPressed, openShop, choice, updateAlerts, openTabName, openTab, applyTextSize } from './ui.js?v=91';
import { initAlerts } from './alerts.js?v=91';
import { celebrate, countUp, setCoinLanding, trophy, soilPuff, stepDigFx, drawDigFx, shakeOffset } from './fx.js?v=91';
setCoinLanding(() => sfx.land());
import { t, pickLang, setNames, setMapWords, startTranslating, collectKeys, currentLang } from './i18n.js?v=91';
import { gameNames } from './names.js?v=91';
import { tickTutorial, onTutorialDone, tutorialActive } from './tutorial.js?v=91';
import { px, hydrateIcons } from './icons.js?v=91';
import { sfx, unlockAudio, suspendAudio, resumeAudio, setMusicMood, ambient, setRain } from './audio.js?v=91';
import { isNative, isIOS, initNative, buzz, askForReview } from './native.js?v=91';
import { initShop, initAds, setShopToast, adsAvailable, watchRushAd, watchOfflineAd } from './shop.js?v=91';
import { initCloud, uploadNow } from './cloud.js?v=91';
import { scheduleReminders, cancelReminders } from './notify.js?v=91';
import { setupTheme, drawThemeBack, drawThemeFront, themeAnimals } from './themes.js?v=91';
import { submitScore } from './leaderboard.js?v=91';
import { numberInWords, fmt, fmtTime, clamp, dayKey } from './util.js?v=91';
import { initCommune, coTick, endVisit, coPanelOpen, toggle as toggleCo } from './coui.js?v=91';
import { frenzyLeft, myName } from './commune.js?v=91';
import { initFair, fairTick } from './fairui.js?v=91';
import { initOrders, ordersTick } from './ordersui.js?v=91';
import { initHeirlooms } from './heirui.js?v=91';
import { guideTick } from './guide.js?v=91';
import { ensureFair } from './fair.js?v=91';
import { initPets, miniActive, backMini, stepMini, tapMini, moveMini, releaseMini, drawMini, petPanelOpen, togglePets } from './petui.js?v=91';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ---------- canvas layout ----------
// The farm is 192x300 game pixels. The canvas grows to fill its box at the same pixel
// scale, and the extra space is grass (with a pasture below the field when there is room).
const view = { cw: W, ch: H, ox: 0, oy: 0 };
let surround = null, surroundKey = '';
function layout() {
  const r = $('canvaswrap').getBoundingClientRect();
  if (r.width < 10 || r.height < 10) return;
  const scale = Math.min(r.width / W, r.height / H);
  const cw = Math.max(W, Math.round(r.width / scale)), ch = Math.max(H, Math.round(r.height / scale));
  if (cw === view.cw && ch === view.ch && canvas.width === cw) return;
  view.cw = cw; view.ch = ch; view.ox = Math.floor((cw - W) / 2); view.oy = 0;
  canvas.width = cw; canvas.height = ch;
  ctx.imageSmoothingEnabled = false;
}
new ResizeObserver(layout).observe($('canvaswrap'));
window.addEventListener('orientationchange', () => setTimeout(layout, 200));

// Where animals may roam, in game coordinates (y is where their feet are).
// pastures() and scenery() are asked for every frame: build them once per screen size / farm.
let pastureKey = '', pastureVal = null;
function pastures() {
  const k = `${view.cw}|${view.ch}|${view.ox}`;
  if (k !== pastureKey) { pastureKey = k; pastureVal = buildPastures(); }
  return pastureVal;
}
function buildPastures() {
  const { cw, ch, ox } = view, below = ch - H;
  const hens = { x0: 14, x1: 80, y0: 50, y1: 58 };
  let big;
  if (below >= 16) big = { x0: -ox + 12, x1: cw - ox - 12, y0: H + 13, y1: H + below - 2, big: true };
  else if (ox >= 16) big = { x0: -ox + 8, x1: -8, y0: 90, y1: H - 16, big: true, narrow: true };
  else big = { x0: 12, x1: 74, y0: 30, y1: 50, big: true };
  return [big, hens];
}
// Boxes animals keep out of: decor, the farmer's spot and path, the house, the field.
const sceneryCache = new Map();
function scenery(def) {
  let out = sceneryCache.get(def.i);
  if (!out) { out = buildScenery(def); sceneryCache.clear(); sceneryCache.set(def.i, out); }
  return out;
}
function buildScenery(def) {
  const out = def.decor.map((d) => ({ x0: d.x - 1, y0: d.y - 1, x1: d.x + d.w + 1, y1: d.y + d.h + 1 }));
  out.push({ x0: 84, y0: 24, x1: 112, y1: 62 }, { x0: 128, y0: 0, x1: 192, y1: 62 }, { x0: 0, y0: 61, x1: W, y1: H - 1 });
  return out;
}
const inField = (p) => p.x >= GRID.x - 4 && p.x <= GRID.x + GRID.cols * GRID.tile + 4 && p.y >= GRID.y - 4 && p.y <= GRID.y + GRID.rows * GRID.tile + 4;

// ---------- visual state (not saved) ----------
const N = GRID.cols * GRID.rows;
const plots = Array.from({ length: N }, () => ({ g: 1 }));
const floaters = [];
const pops = [];
const actors = {};            // one hopping icon per owned item type
let bg = null, bgMap = -1;
let time = 0, digT = 0, visAcc = 0, lastHint = 0, lastClearToast = -99;
// Golden potato (farm 15 on): sprouts on a plot now and then; tap it for a Golden Rush.
const rushTxt = () => String(+rushMult().toFixed(2));   // x5, or e.g. x6.08 with Legendary Rush
let golden = null, goldenNext = GOLDEN.every[0] / 2, goldenTipped = false;
// Weather, the travelling merchant and pets (all decorative plus a small bonus).
const between = ([a, b]) => a + Math.random() * (b - a);
const stuck = { farm: -1, t: 0, told: false, idle: 0, check: 0 }; // for the Replant nudge
let hauledHint = null; // the haul the "your farmer is hauling" tip was shown for
let weatherNext = between(WEATHER_TIMING.every), merchant = null, merchantNext = between(MERCHANT.every), petNext = 30, managerT = 0;
const rain = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), v: 0.8 + Math.random() * 0.5 }));
const goldenWait = () => { const e = goldenTiming().every; return e[0] + Math.random() * (e[1] - e[0]); };

const HOP = 0.16; // a hand-dug plot hops for this long (seconds)
const plotCenter = (i) => ({ x: GRID.x + (i % GRID.cols) * GRID.tile + GRID.tile / 2, y: GRID.y + Math.floor(i / GRID.cols) * GRID.tile + 8 });

// numbers on the farm use the language's punctuation too (t() turns 3.20K into 3,20K in German)
// vis: belongs to the member's farm being visited (animal pats). Each farm only shows its own floating text,
// so your own farm's "+$" stays off the farm you are visiting.
function floater(x, y, text, color = '#fff', life = 0.9, coin = false, vis = false) { floaters.push({ x, y, text: /\d/.test(text) ? t(text) : text, color, life, max: life, coin, vis }); }
function popPotatoes(x, y, n) {
  for (let i = 0; i < n; i++) pops.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: -40 - Math.random() * 40, life: 0.6 });
}
function pickGrown(near) {
  const grown = [];
  for (let i = 0; i < N; i++) if (plots[i].g >= 1) grown.push(i);
  if (!grown.length) return -1;
  if (!near) return grown[Math.floor(Math.random() * grown.length)];
  let best = grown[0], bd = Infinity;
  for (const i of grown) { const p = plotCenter(i), d = (p.x - near.x) ** 2 + (p.y - near.y) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
function digPlot(i, hand = false) {
  if (i < 0) return;
  plots[i].g = 0;
  if (hand) plots[i].hop = HOP;
  const p = plotCenter(i);
  popPotatoes(p.x, p.y, 3);
  return p;
}

// ---------- events from the rules layer ----------
on((type, d) => {
  if (type === 'savefail') { toast("The game could not save. Your phone's storage may be full: free up some space so your farm is kept."); return; }
  if (type === 'deliver') {
    if (G.visit) return;   // visiting: your own farmer hauls quietly back home
    // starts at the roof line and rises over the roof, so the front of the farmhouse stays visible
    floater(DOOR.x, 20, `+$${fmt(d.cash)}`, '#8fe070', 1.4);
    sfx.deliver();
  } else if (type === 'mapunlock') {
    sfx.unlock(); save();
    const co = onCoFarm();   // the weekly Commune farm: no review request and no farmhouse news (that farmhouse is not yours)
    if (d.map === 9 && !co) setTimeout(askForReview, 4000); // reaching farm 10 is a happy moment
    const tier = houseTier(d.map), grew = !co && tier > houseTier(d.map - 1);
    // confetti and a banner first, then the details
    celebrate('big', 'New farm unlocked!');
    setTimeout(() => modal(`<h3>${px('maps')} New farm unlocked!</h3><p><b>${mapDef(d.map).name}</b> is open. Potatoes there pay more.</p>` +
      (basketBonus(d.map) > 0 ? `<p>${px('basket')} Your basket holds <b>${Math.round(basketBonus(d.map) * 100)}% more</b> there.</p>` : '') +
      (grew && Array.isArray(G.s.house) ? `<p>${px('house')} New farmhouse upgrade: <b>${HOUSE_STEPS[tier]}</b>. Switch it on in Me > House.</p>`
        : grew ? `<p>${px('house')} Your farmhouse there has a new upgrade: <b>${HOUSE_STEPS[tier]}</b>.</p>` : '') +
      `<p>Open the <b>Maps</b> tab to head over.</p>`, 'Nice!'), 1300);
  } else if (type === 'mapclear') {
    if (time - lastClearToast > 5) {
      lastClearToast = time;
      toast(d.clears <= CLEAR_BONUS_MAX ? 'Map fully harvested. Beauty! It regrows with +10% cash per potato.' : 'Map fully harvested. Beauty! It regrows.');
    }
  } else if (type === 'replant') {
    if (G.s.replants === 1) setTimeout(askForReview, 6000);
  } else if (type === 'daily') {
    if (!tutorialActive() && G.s.total > 0) toast('Fresh daily challenges are ready. Have a go!'); // not during the first-run tutorial
  }
});

// Toast when total potatoes picked crosses a look-unlock threshold.
function checkLookUnlocks() {
  const n = unlockedCount();
  if (n <= G.s.lookUnlocks) return;
  const got = UNLOCKS.slice(G.s.lookUnlocks, n), pets = got.filter((u) => u.key.startsWith('pet:')), looks = got.filter((u) => !u.key.startsWith('pet:'));
  G.s.lookUnlocks = n;
  if (looks.length) toast(`New look unlocked: ${looks.map((u) => unlockName(u.key)).join(', ')}. Try it in the Me tab.`, 'star', { tip: true });
  void pets;   // new pets are announced by keepPets below, however they were unlocked
  sfx.unlock();
  save();
}

// ---------- rendering ----------
// Visiting a Commune member: their farm is drawn instead (read-only), then the player's own comes back.
function render() {
  if (!G.visit) { renderFarm(); return; }
  const s0 = G.s, st0 = G.st;
  G.s = G.visit.s; G.st = G.visit.st;
  try { renderFarm(); } finally { G.s = s0; G.st = st0; }
}
function renderFarm() {
  const s = G.s, def = mapDef(s.map);
  // redrawn when the farm or the farmhouse choice (Me > House) changes
  const house = houseFor(s, s.map), bgKey = `${s.map}|${house[0]}|${house[1] ? house[1].join(',') : 'auto'}`;
  if (bgMap !== bgKey) { bg = renderMapBg(def, house); bgMap = bgKey; setMusicMood(farmLook(s.map)); }
  const key = `${s.map}|${view.cw}|${view.ch}`;
  if (surroundKey !== key) { surroundKey = key; surround = renderSurround(def, view.cw, view.ch, view.ox, view.oy); }
  ctx.drawImage(surround, 0, 0);
  ctx.save();
  const sh = shakeOffset();
  ctx.translate(view.ox + sh, view.oy + (sh ? shakeOffset() : 0));
  ctx.drawImage(bg, 0, 0);
  const theme = s.look.theme;
  const bounds = { x0: -view.ox, x1: view.cw - view.ox, y0: -view.oy, y1: view.ch - view.oy };
  if (theme && theme !== 'none') { setupTheme(theme, def.seed, bounds, scenery(def)); drawThemeBack(ctx, theme, time); }
  setAnimalTheme(themeAnimals(theme));
  drawAnimals(ctx);
  drawWanderingPet();

  // plots
  for (let i = 0; i < N; i++) {
    const p = plotCenter(i), h = plots[i].hop > 0 ? Math.round(Math.sin((1 - plots[i].hop / HOP) * Math.PI) * 2) : 0;
    drawPlot(ctx, p.x, p.y - h, plots[i].g, def.pal, time);
  }
  // Pet games: only the field, the game and the pet show (no tools, boosts or effects)
  const mini = miniActive() && !G.visit;
  if (golden && !G.visit && !mini) drawGolden(plotCenter(golden.i), golden.life);

  // item actors
  if (!mini) TOOLS.forEach((t, idx) => {
    if (!(s.tools[t.id] > 0)) { delete actors[t.id]; return; }
    let a = actors[t.id];
    if (!a) { const p = plotCenter(Math.floor(Math.random() * N)); a = actors[t.id] = { x: p.x, y: p.y, tx: p.x, ty: p.y }; }
    const k = Math.min(1, 10 * dtLast);
    a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k;
    drawIcon(ctx, t.id, Math.round(a.x - 5), Math.round(a.y - 12 + Math.sin(time * 6 + idx) * 1.5), 1);
  });

  // farmer, then birds overhead
  drawFarmer();
  drawBirds(ctx);
  if (theme && theme !== 'none') drawThemeFront(ctx, theme, time, dtLast, bounds);

  // weather
  const wk = weatherNow();
  if (wk === 'rain') {
    ctx.fillStyle = 'rgba(40,60,110,0.18)'; ctx.fillRect(-view.ox, -view.oy, view.cw, view.ch);
    ctx.fillStyle = 'rgba(200,225,255,0.75)';
    for (const d of rain) { const x = -view.ox + ((d.x * view.cw + time * 10) % view.cw), y = -view.oy + ((d.y * view.ch + time * 140 * d.v) % view.ch); ctx.fillRect(Math.round(x), Math.round(y), 1, 3); }
  } else if (wk === 'sun') {
    ctx.fillStyle = `rgba(255,220,120,${(0.08 + 0.03 * Math.sin(time * 2)).toFixed(3)})`; ctx.fillRect(-view.ox, -view.oy, view.cw, view.ch);
  }
  if (merchant && !G.visit && !mini) drawMerchant();
  // time of day (Settings > Day and night)
  if (s.settings.daynight !== false) {
    const ph = dayPhase();
    if (lightsKey !== bgKey) { lightsKey = bgKey; lights = houseLights(house[0], house[1]); }
    drawDayNight(ctx, time, ph, lights, bounds, (c) => drawFarmer(c));
  }

  // effects
  if (!G.visit && !mini) drawDigFx(ctx);
  for (const p of pops) if (!G.visit && !mini) p.coin ? drawCoin(ctx, p.x, p.y) : drawPotato(ctx, Math.round(p.x), Math.round(p.y));
  for (const f of floaters) {
    if (!!f.vis !== !!G.visit || mini) continue;
    ctx.globalAlpha = clamp(f.life / (f.max * 0.5), 0, 1);
    const w = drawPixelText(ctx, f.text, f.x, f.y, f.color);
    if (f.coin) drawCoin(ctx, f.x + w / 2 + 4, f.y - 4);
  }
  ctx.globalAlpha = 1;
  // cash boosts (ad boost x2, Market Rush x3): the total multiplier and the time until the first one ends
  const bl = boostLeft(), ml = marketLeft();
  if ((bl > 0 || ml > 0) && rushLeft() <= 0 && !G.visit && !mini) {
    const left = Math.min(...[bl, ml].filter((x) => x > 0)), mult = (bl > 0 ? SHOP.boost.mult : 1) * (ml > 0 ? SHOP.coinBoosts[0].mult : 1);
    const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), sec = Math.floor(left % 60);
    drawPixelText(ctx, `${t('CASH')} X${mult}  ${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(sec).padStart(2, '0')}`, W / 2, GRID.y - 3, '#9aff7a', '#103a10');
  }
  // Dig Frenzy (sent by a Commune member): tools x2
  const fl = G.visit || mini ? 0 : frenzyLeft();
  if (fl > 0) {
    const m = Math.floor(fl / 60), sec = Math.floor(fl % 60);
    drawPixelText(ctx, `${t('TOOLS')} X2  ${m}:${String(sec).padStart(2, '0')}`, W / 2, GRID.y - ((bl > 0 || ml > 0) ? 11 : 3), '#ffd84a', '#3a2000');
  }
  const rl = G.visit || mini ? 0 : rushLeft();
  if (rl > 0) {
    drawPixelText(ctx, `${t('GOLDEN RUSH')} X${rushTxt()}  ${Math.ceil(rl)}S`, W / 2, GRID.y - 3, Math.floor(time * 4) % 2 ? '#ffe060' : '#ffffff', '#3a2000');
  }
  if (!G.visit) drawMini(ctx, time);   // the pet game, over the field
  ctx.restore();
  // a new farm (Maps, Replant) fades in from dark
  if (s.map !== fadeMap) { if (fadeMap >= 0) fadeT = FADE; fadeMap = s.map; }
  if (fadeT > 0) {
    fadeT = Math.max(0, fadeT - dtLast);
    ctx.fillStyle = `rgba(24,16,10,${(fadeT / FADE).toFixed(3)})`;
    ctx.fillRect(0, 0, view.cw, view.ch);
  }
}
let fadeMap = -1, fadeT = 0, lightsKey = '', lights = [], ambientT = 5;
const FADE = 0.45;

// Travelling merchant beside the field, with a little cart. Blinks just before leaving.
const MERCH_X = 118, MERCH_Y = 58;
function drawMerchant() {
  if (merchant.life < 5 && Math.floor(time * 8) % 2) return;
  const R = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(MERCH_X + x, MERCH_Y + y, w, h); };
  R('rgba(0,0,0,.2)', -2, 0, 22, 2);
  // cart
  R('#8a5a30', 8, -9, 12, 7); R('#a87444', 8, -9, 12, 2); R('#c0392b', 7, -13, 14, 4); R('#ffd84a', 9, -12, 2, 2); R('#3a8ae0', 13, -12, 2, 2); R('#5ac05a', 17, -12, 2, 2);
  R('#2a1a10', 9, -2, 3, 3); R('#2a1a10', 16, -2, 3, 3);
  // merchant
  R('#6a3aa8', 0, -10, 6, 8); R('#f0b98d', 1, -15, 4, 5); R('#2a1a10', 2, -13, 1, 1); R('#2a1a10', 4, -13, 1, 1);
  R('#3a2a6a', -1, -17, 8, 2); R('#3a2a6a', 1, -20, 4, 3); R('#ffd84a', 2, -18, 2, 1);
  R('#4a2e1a', 1, -2, 2, 2); R('#4a2e1a', 4, -2, 2, 2);
  // speech bubble
  const bob = Math.round(Math.sin(time * 3) * 1);
  R('#ffffff', 1, -29 + bob, 10, 7); R('#ffffff', 3, -22 + bob, 2, 1); R('#2a1a10', 5, -27 + bob, 2, 1); R('#2a1a10', 3, -27 + bob, 1, 3); R('#2a1a10', 8, -27 + bob, 1, 3);
}
// Test hook, only when the game is opened as a local file (never in the app or online).
if (location.protocol === 'file:') window.__spud = { merchant: (kind = 'boost') => { merchant = { life: MERCHANT.stays, kind }; }, weather: (k) => startWeather(k), hour: undefined, toast: (m) => toast(m), G };
function tapMerchant() {
  const m = MERCHANT, k = merchant.kind;
  const html = k === 'boost'
    ? `<h3>${px('cart')} Travelling merchant</h3><p>"Give us <b>${Math.round(m.cashShare * 100)}%</b> of your cash and I'll tune up your tools: <b>x${m.boostMult} for ${m.boostSec / 60} minutes</b>. Fair deal, mate!"</p><p class="note">That's $${fmt(Math.floor(G.s.cash * m.cashShare))} right now.</p>`
    : `<h3>${px('cart')} Travelling merchant</h3><p>"Fair swap, mate: <b>${m.coinPrice} Skill Coins</b> for <b>an hour of earnings</b>. Can't say fairer than that!"</p>`;
  merchant.life = Math.max(merchant.life, 10);
  choice(html, [
    { text: k === 'boost' ? 'Deal!' : `Trade ${m.coinPrice} Skill Coins`, onClick: () => {
      const r = merchantDeal(k);
      if (!r) { toast(k === 'boost' ? 'Need a bit of cash first, mate.' : `Need ${m.coinPrice} Skill Coins for that one, mate.`, 'close'); return; }
      merchant = null; merchantNext = between(m.every); sfx.coin(); buzz('medium');
      toast(k === 'boost' ? `Tools x${m.boostMult} for ${m.boostSec / 60} minutes. Too easy!` : `+$${fmt(r.cash)} from the merchant. Good on ya!`, 'star');
    } },
    { text: 'No worries, thanks', alt: true, cancel: true, onClick: () => {} },
  ], { noX: true }); // the merchant keeps its own "No thanks" instead of an X
}
function drawGolden(p, life) {
  const x = Math.round(p.x), y = Math.round(p.y) - 2 - Math.round(Math.abs(Math.sin(time * 4)) * 2);
  const R = (c, xx, yy, w, h) => { ctx.fillStyle = c; ctx.fillRect(xx, yy, w, h); };
  if (life < 4 && Math.floor(time * 8) % 2) return; // blinks just before it sinks
  const glow = (0.25 + 0.25 * Math.abs(Math.sin(time * 3))).toFixed(2);
  R(`rgba(255,220,80,${glow})`, x - 9, y - 8, 18, 16); R(`rgba(255,240,150,${glow})`, x - 6, y - 6, 12, 12);
  R('#7a5a10', x - 4, y - 3, 9, 6); R('#7a5a10', x - 3, y - 4, 7, 8);
  R('#ffd84a', x - 3, y - 3, 7, 5); R('#fff3a0', x - 2, y - 3, 3, 2); R('#c8a020', x + 1, y, 1, 1);
  const k = Math.floor(time * 6) % 4;
  for (const [dx, dy] of [[-7, -5], [6, -6], [7, 3], [-6, 4]].filter((_, i) => i !== k)) R('#ffffff', x + dx, y + dy, 1, 1);
}

// ---------- the pet ----------
// It wanders the open grass (the same pastures as the farm animals, clear of the scenery), stops to sniff
// around, and hops when patted. While a pet game runs, petui.js draws it on the field instead.
const PETW = { w: 14, h: 14 };
const petState = { x: null, y: 0, tx: 0, ty: 0, face: 1, wait: 1, walk: false, hop: 0, key: '' };
function petSpot(reg, blocked, near) {
  for (let k = 0; k < 14; k++) {
    const x = near ? Math.min(reg.x1 - 7, Math.max(reg.x0 + 7, near.x + (Math.random() - 0.5) * 80)) : reg.x0 + 7 + Math.random() * Math.max(1, reg.x1 - reg.x0 - 14);
    const y = near ? Math.min(reg.y1, Math.max(reg.y0 + 4, near.y + (Math.random() - 0.5) * 30)) : reg.y0 + 4 + Math.random() * Math.max(1, reg.y1 - reg.y0 - 4);
    if (blocked.every((b) => x + PETW.w / 2 < b.x0 || x - PETW.w / 2 > b.x1 || y < b.y0 || y - PETW.h > b.y1)) return { x, y };
  }
  return null;
}
function updatePet(dt) {
  const ps = petState, def = mapDef(G.s.map), regs = pastures(), reg = regs[0];
  const key = `${def.i}|${reg.x0}|${reg.y0}|${reg.x1}|${reg.y1}`;
  if (ps.key !== key || ps.x === null) {   // a new farm or screen size: start somewhere clear
    ps.key = key;
    const at = petSpot(reg, scenery(def)) || { x: (reg.x0 + reg.x1) / 2, y: reg.y1 };
    ps.x = ps.tx = at.x; ps.y = ps.ty = at.y; ps.walk = false; ps.wait = 1 + Math.random() * 2;
  }
  ps.hop = Math.max(0, ps.hop - dt);
  if (!ps.walk) {
    ps.wait -= dt;
    if (ps.wait <= 0) {
      const to = petSpot(reg, scenery(def), ps);
      if (to) { ps.tx = to.x; ps.ty = to.y; ps.walk = true; } else ps.wait = 1.5;
    }
    return;
  }
  const dx = ps.tx - ps.x, dy = ps.ty - ps.y, d = Math.hypot(dx, dy), step = 16 * dt;
  if (d <= step) { ps.x = ps.tx; ps.y = ps.ty; ps.walk = false; ps.wait = 1.5 + Math.random() * 4; }
  else { ps.x += (dx / d) * step; ps.y += (dy / d) * step; if (Math.abs(dx) > 0.5) ps.face = dx > 0 ? 1 : -1; }
}
function drawWanderingPet() {
  const ps = petState;
  if (ps.x === null || !G.s.look.pet || G.s.look.pet === 'none' || (miniActive() && !G.visit)) return;
  const patHop = ps.hop > 0 ? Math.round(Math.sin((0.5 - ps.hop) * Math.PI * 2) * 3) : 0;
  drawPet(ctx, G.s.look.pet, ps.x, ps.y - Math.max(0, patHop), time * 1.6, ps.face, !ps.walk);
}
// tapping the pet: a little hop and a heart
function patPet(p) {
  const ps = petState;
  if (ps.x === null || !G.s.look.pet || G.s.look.pet === 'none') return false;
  if (Math.abs(p.x - ps.x) > 9 || p.y > ps.y + 3 || p.y < ps.y - 17) return false;
  ps.hop = 0.5;
  return true;
}

// c: where to draw (the farm, or the night-light layer, which uses the shape to keep windows behind the farmer)
function drawFarmer(c = ctx) {
  const s = G.s;
  if (G.visit) {
    const fx = HOME.x - 8, fy = 36, tx = DOOR.x - 8, ty = 28, TRIP = 5, REST = 3, cyc = time % (TRIP + REST);
    if (cyc < TRIP) {
      const p = cyc / TRIP, out = p < 0.5, k = out ? p * 2 : (p - 0.5) * 2, facing = out ? 1 : -1;
      const x = out ? fx + (tx - fx) * k : tx + (fx - tx) * k, y = out ? fy + (ty - fy) * k : ty + (fy - ty) * k;
      drawPlayer(c, s.look, x, y, { frame: Math.floor(time * 8) % 4, carry: out ? 0.6 : 0, facing });
    } else {
      drawPlayer(c, s.look, fx, fy, { frame: 0, carry: (cyc - TRIP) / REST * 0.6, facing: 1 });
    }
    return;
  }
  const carry = s.carried > 0 ? s.carried / G.st.capacity : 0;
  const fx = HOME.x - 8, fy = 36, tx = DOOR.x - 8, ty = 28;
  if (G.haul) {
    const p = G.haul.t / G.haul.dur;
    const out = p < 0.5, k = out ? p * 2 : (p - 0.5) * 2;
    const x = out ? fx + (tx - fx) * k : tx + (fx - tx) * k, y = out ? fy + (ty - fy) * k : ty + (fy - ty) * k;
    const facing = out ? 1 : -1;
    drawTrail(c, s.look.trail, x + 8, y + 23, time);
    drawPlayer(c, s.look, x, y, { frame: Math.floor(time * 8) % 4, carry: out ? Math.max(0.01, carry || 0.3) : 0, facing });
  } else {
    drawTrail(c, s.look.trail, fx + 8, fy + 23, time);
    drawPlayer(c, s.look, fx, fy, { frame: 0, carry, facing: 1, dig: digT });
  }
}

// Is any upgrade, tool or tune-up affordable right now? (for the Replant nudge)
function canBuyAnything() {
  const s = G.s, c = s.cash;
  for (const u of UPGRADES) { const l = s.upg[u.id] || 0; if (l < u.max && upgCost(u, l) <= c) return true; }
  for (const tl of TOOLS) {
    if (toolCost(tl, s.tools[tl.id] || 0) <= c) return true;
    if ((s.tools[tl.id] || 0) > 0 && (s.tune[tl.id] || 0) < TUNE_MAX && tuneCost(tl, s.tune[tl.id] || 0) <= c) return true;
  }
  return false;
}

// ---------- achievement trophies ----------
// Achievements already earned before this check existed are marked shown quietly, so an update
// never shows a pile of old trophies at once.
let achT = 0;
function checkTrophies() {
  const s = G.s, quiet = !s.achShown || typeof s.achShown !== 'object';
  if (quiet) s.achShown = {};
  for (const r of achState()) {
    if (!r.done || r.claimed || s.achShown[r.a.id]) continue;
    s.achShown[r.a.id] = 1;
    if (!quiet) { sfx.sparkle(); trophy(r.a.name, `+${r.a.coins} Skill Coins. Tap to claim.`, () => openTab('daily', { tab: 'ach' })); }
  }
}

// ---------- update ----------
let dtLast = 0.016;
function update(dt) {
  dtLast = dt;
  time += dt;
  digT = Math.max(0, digT - dt);
  tick(dt);
  stepMini(dt);

  // farm life
  const def = mapDef(G.s.map);
  setupAnimals(def, pastures(), scenery(def));
  updateAnimals(dt);
  updatePet(dt);
  const tree = def.decor.find((d) => d.type === 'tree');
  updateBirds(dt, tree && { x: tree.x + 10, y: tree.y + 5 }, { x0: -view.ox, x1: view.cw - view.ox, y0: -view.oy });

  // regrow plots
  for (const p of plots) { if (p.g < 1) p.g = Math.min(1, p.g + dt / 1.4); if (p.hop > 0) p.hop -= dt; }
  stepDigFx(dt);

  // weather and the travelling merchant (only while playing, not behind the title screen)
  const playing = $('title').classList.contains('hide');
  if (playing && !weatherNow()) {
    weatherNext -= dt;
    if (weatherNext <= 0) {
      weatherNext = between(WEATHER_TIMING.every);
      const kind = Math.random() < 0.5 ? 'rain' : 'sun';
      startWeather(kind);
      toast(`${WEATHER[kind].name}! ${WEATHER[kind].desc}`, kind === 'rain' ? 'clover' : 'star');
    }
  }
  if (merchant) { merchant.life -= dt; if (merchant.life <= 0) { merchant = null; merchantNext = between(MERCHANT.every); } }
  else if (playing && G.s.unlockedMax >= 1 && !miniActive()) { merchantNext -= dt; if (merchantNext <= 0) { merchant = { life: MERCHANT.stays, kind: Math.random() < 0.5 ? 'boost' : 'coins' }; toast("G'day! A travelling merchant has rolled in. Tap them for a deal.", 'cart', { tip: true }); } }
  // pets dig up a potato now and then
  if (playing && G.s.look.pet && G.s.look.pet !== 'none') {
    petNext -= dt;
    if (petNext <= 0) { petNext = 25 + Math.random() * 15; const got = petDig(); if (got > 0 && petState.x !== null) floater(petState.x, petState.y - 18, `+${fmt(got)}`, '#ffe07a'); }
  }
  // stuck on a farm for 20 minutes of play with a worthwhile Replant ready: say so, once per farm
  if (playing) {
    if (stuck.farm !== G.s.unlockedMax) { stuck.farm = G.s.unlockedMax; stuck.t = 0; stuck.told = false; stuck.idle = 0; }
    stuck.t += dt;
    // play time on the best farm, kept between sessions (short sessions add up)
    if (G.s.stuckFarm !== G.s.unlockedMax) { G.s.stuckFarm = G.s.unlockedMax; G.s.stuckT = 0; }
    G.s.stuckT = (G.s.stuckT || 0) + dt;
    // ...or sooner, after 8 minutes with nothing at all to buy (playtests found waits near 20 minutes)
    stuck.check -= dt;
    if (stuck.check <= 0) { stuck.check = 1; stuck.idle = canBuyAnything() ? 0 : stuck.idle + 1; }
    if (!stuck.told && (stuck.t > 1200 || stuck.idle > 480) && replantReady()) {
      const gain = seedsFor(G.s.runTotal) * replantMult();
      if (gain >= Math.max(1, (G.s.seeds || 0) / 2)) { stuck.told = true; toast(`Stuck on this farm? Replant in the Maps tab for +${fmt(gain)} Seed Potatoes and come back stronger.`, 'potato', { tip: true }); }
    }
    // an hour on one farm in all (playtests: players who never Replant spend 2-4 hours on farms 22-24):
    // ask once per farm, with what a Replant would give
    if (G.s.stuckT > 3600 && G.s.replantAsked !== G.s.unlockedMax && replantReady() && !tutorialActive() && document.getElementById('modal').hidden) {
      const gain = seedsFor(G.s.runTotal) * replantMult();
      if (gain >= Math.max(1, (G.s.seeds || 0) / 2)) {
        G.s.replantAsked = G.s.unlockedMax; save();
        choice(`<h3>${px('potato')} Time to Replant?</h3><p>You've spent over an hour on this farm. A Replant now gives <b>+${fmt(gain)} Seed Potatoes</b>.</p>`
          + '<p>Seed Potatoes make every dig, tool and basket stronger forever, so you will be back here quickly and go further. You keep Skill Coins, skills, looks and achievements.</p>',
        [{ text: 'Show me', onClick: () => openTab('maps') }, { text: 'Not now', alt: true, cancel: true, onClick: () => {} }]);
      }
    }
  }
  if (playing && !document.hidden) G.s.playTime = (G.s.playTime || 0) + dt;
  // background life: birds by day, crickets at night, rain while it rains
  setRain(playing && weatherNow() === 'rain');
  ambientT -= dt;
  if (playing && ambientT <= 0) {
    const night = G.s.settings.daynight !== false && dayPhase().night > 0.5;
    ambientT = night ? 2.5 + Math.random() * 4 : 7 + Math.random() * 10;
    if (night) ambient.cricket(); else if (weatherNow() !== 'rain') ambient.bird();
  }
  // a newly earned achievement slides in from the top
  if (playing) { achT += dt; if (achT >= 1) { achT = 0; checkTrophies(); } }
  // Farm Manager buys every couple of seconds
  managerT += dt;
  if (managerT >= 2) { managerT = 0; if (managerOn() && managerBuy()) updateHud(); }

  // golden rush: optional ad for one more minute
  const ra = $('rushad'), showRa = rushLeft() > 0 && !G.rushExtended && adsAvailable();
  if (ra.hidden === showRa) ra.hidden = !showRa;

  // golden potato
  if (golden) { golden.life -= dt; if (golden.life <= 0) { golden = null; goldenNext = goldenWait(); } }
  else if (goldenUnlocked() && rushLeft() <= 0 && !miniActive() && $('title').classList.contains('hide')) {
    goldenNext -= dt;
    if (goldenNext <= 0) {
      golden = { i: Math.floor(Math.random() * N), life: GOLDEN.lasts };
      if (!goldenTipped) { goldenTipped = true; toast('Crikey, a golden potato! Tap it before it sinks back down.', 'potato', { tip: true }); }
    }
  }

  // visual digging by items
  const rate = G.st.toolRate;
  const working = rate > 0 && (!G.haul || G.st.dual) && !isFull();
  if (working) {
    visAcc += Math.min(10, 1.2 + Math.log10(1 + rate) * 1.6) * dt;
    while (visAcc >= 1) {
      visAcc -= 1;
      const p = digPlot(pickGrown());
      const owned = TOOLS.filter((t) => G.s.tools[t.id] > 0);
      if (p && owned.length) { const a = actors[owned[Math.floor(Math.random() * owned.length)].id]; if (a) { a.tx = p.x; a.ty = p.y; } }
    }
  }
  for (const f of floaters) { f.life -= dt; f.y -= 14 * dt; }
  for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].life <= 0) floaters.splice(i, 1);
  for (const p of pops) { p.life -= dt; p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  for (let i = pops.length - 1; i >= 0; i--) if (pops[i].life <= 0) pops.splice(i, 1);
}

// ---------- input ----------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const sc = r.width / view.cw;
  return { x: (e.clientX - r.left) / sc - view.ox, y: (e.clientY - r.top) / sc - view.oy };
}
// pet games that steer by swiping (Tractor Dash) also follow the finger once it is down
window.addEventListener('pointermove', (e) => { if (miniActive()) moveMini(toGame(e)); });
window.addEventListener('pointerup', (e) => { if (miniActive()) releaseMini(toGame(e)); });
window.addEventListener('pointercancel', () => { if (miniActive()) releaseMini(null); });
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  unlockAudio();
  const p = toGame(e);
  if (miniActive()) { tapMini(p); return; }   // a pet game is running: taps go to the game
  if (G.visit) {   // someone else's farm: pat the animals, nothing else
    if (!inField(p) && patPet(p)) { floater(petState.x, petState.y - 18, '♥', '#ff6a9a', 1.1, false, true); sfx.buy(); buzz('light'); return; }
    const a = !inField(p) && patAt(p.x, p.y);
    if (a) { floater(a.x, a.y - 14, '♥', '#ff6a9a', 1.1, false, true); sfx.buy(); buzz('light'); }
    return;
  }
  if (merchant && p.x >= MERCH_X - 4 && p.x <= MERCH_X + 22 && p.y >= MERCH_Y - 30 && p.y <= MERCH_Y + 3) { tapMerchant(); return; }
  if (!inField(p)) {
    if (patPet(p)) { floater(petState.x, petState.y - 18, '♥', '#ff6a9a', 1.1); sfx.buy(); buzz('light'); return; }
    const a = patAt(p.x, p.y);
    if (a) { const c = patAnimal(); floater(a.x, a.y - 14, '♥', '#ff6a9a', 1.1); floater(a.x, a.y - 22, `+$${fmt(c)}`, '#8fe070'); sfx.buy(); buzz('light'); }
    return; // only the potato field digs
  }
  if (golden) {
    const g = plotCenter(golden.i);
    if (Math.abs(p.x - g.x) <= 12 && Math.abs(p.y - g.y) <= 12) {
      golden = null; goldenNext = goldenWait();
      startRush();
      floater(g.x, g.y - 10, t('GOLDEN RUSH!'), '#ffd84a', 1.6);
      sfx.crit(); buzz('heavy');
      toast(`Golden Rush! Tools and basket x${rushTxt()} for ${GOLDEN.rush} seconds.`, 'star');
      return;
    }
  }
  const res = tap();
  if (res.r === 'ok') {
    digT = 0.12;
    const i = pickGrown(p);
    const pc = digPlot(i, true);
    const at = pc || p;
    soilPuff(at.x, at.y, mapDef(G.s.map).pal.soil, res.crit);
    floater(at.x, at.y - 6, res.crit ? `+${fmt(res.got)}!` : `+${fmt(res.got)}`, res.crit ? '#ffd84a' : '#fff');
    if (res.sold > 0) floater(at.x, at.y - 14, `+$${fmt(res.sold)}`, '#8fe070', 0.9);   // dug while the farmer hauls: sold at once
    res.crit ? sfx.crit() : sfx.dig();
    buzz(res.crit ? 'medium' : 'light');
    if (res.coin) {
      pops.push({ x: at.x, y: at.y - 4, vx: 0, vy: -55, life: 0.9, coin: true });
      floater(at.x, at.y - 18, `+${res.coin}`, '#ffd84a', 1.6, true);
      toast(`Found a hidden Skill Coin! +${res.coin} for the Skill Tree. Lucky you!`, 'coin');
      sfx.coin(); buzz('heavy'); save();
    } else if (res.coinCash) {
      // today's hidden Skill Coins are all found: the find pays cash instead (said once a day)
      floater(at.x, at.y - 22, `+$${fmt(res.coinCash)}`, '#ffd84a', 1.6);
      if (!G.s.tapCoins.told) { G.s.tapCoins.told = true; toast(`You found today's ${TAP_COINS_PER_DAY} hidden Skill Coins! Until tomorrow, a lucky find pays ${TAP_COIN_CASH_MIN} minutes of earnings instead.`, 'coin'); }
      sfx.coin(); buzz('medium'); save();
    }
  } else if (res.r === 'full') {
    sfx.full();
    const h = $('haul'); h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake');
    if (time - lastHint > 2) { lastHint = time; toast('Basket full, mate! Haul it to the storehouse.', 'basket', { tip: true }); }
  } else if (res.r === 'hauling') {
    // once per trip: tapping again during the same haul stays quiet
    if (hauledHint !== G.haul) { hauledHint = G.haul; toast('Your farmer is off hauling. Have another dig when they are back.', 'walk', { tip: true }); }
  }
});
$('haul').addEventListener('animationend', (e) => { if (e.animationName === 'shake') $('haul').classList.remove('shake'); });
// tapping Haul while the farmer is already on the way does nothing (no message, less clutter)
$('haul').addEventListener('click', () => { unlockAudio(); if (!startHaul() && !G.haul) toast('Nothing to haul yet, mate'); });

// ---------- boot ----------
let last = 0, lastHud = 0;
const titleEl = $('title');
function frame(ts) {
  requestAnimationFrame(frame);
  // Battery saver: draw at most 30 times a second (animations are time-based, so they keep their speed)
  if (G.s.settings.battery && last && ts - last < 1000 / 30 - 3) return;
  const dt = Math.min(0.25, (ts - last) / 1000 || 0);
  last = ts;
  update(dt);
  if (!titleEl.classList.contains('hide') && !titleEl.classList.contains('fadeout')) return; // the title screen covers the farm: no need to draw it
  render();
  // the HUD is text and bars: 15 updates a second is plenty and saves style/layout work
  if (ts - lastHud > 66) { lastHud = ts; updateHud(); }
}

const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function startGame() {
  const tt = $('title');
  // the title screen fades away over the farm (the farm starts drawing underneath straight away)
  if (!tt.classList.contains('hide') && !reducedMotion()) {
    tt.classList.add('fadeout');
    setTimeout(() => { tt.classList.add('hide'); tt.classList.remove('fadeout'); stopTitle(); }, 380);
  } else { tt.classList.add('hide'); stopTitle(); }
  releaseModals();
  if (G.restoredFrom) modal(`<h3>${px('check')} Farm restored</h3><p>Your save could not be read, so the game loaded your newest autosave, from:</p><p class="note" data-noi18n>${new Date(G.restoredFrom).toLocaleString(currentLang())}</p>`, 'OK');
  if (G.saveLost) modal(`<h3>New farm started</h3><p>Your save could not be read and there was no backup to go back to, so a new farm has started.${isIOS() ? '' : ' If you use cloud saves, sign in to Google Play Games in Settings to get your farm back.'}</p>`, 'OK');
  whatsNew();
  // daily gift: offer it once a day, but not during the guided start
  if (calReady() && !tutorialActive() && G.s.giftOffered !== today()) {
    G.s.giftOffered = today(); save();
    choice(`<h3>${px('star')} Your daily gift is ready!</h3><p>Open it in the Daily tab. A new gift every day you play.</p>`,
      [{ text: 'Open it', onClick: () => openTab('daily') }, { text: 'Later', alt: true, cancel: true, onClick: () => {} }]);
  }

}

// After an update: a short list of what's new (once). New players don't see it.
let hadSave = false;
const num0 = (v) => (Number.isFinite(+v) ? +v : 0);
function whatsNew() {
  const s = G.s, now = Number(BUILD);
  if (!hadSave || s.tut < 99) { if (!s.seenBuild) { s.seenBuild = now; save(); } return; }
  const fresh = WHATS_NEW.filter((w) => w.build > (s.seenBuild || 0) && w.build <= now);
  s.seenBuild = Math.max(now, num0(s.seenBuild)); save();   // (an older build never lowers the number a newer build wrote)
  if (!fresh.length) return;
  const items = fresh.flatMap((w) => w.items).map(([icon, text]) => `<div class="newrow">${px(icon)}<span>${text}</span></div>`).join('');
  modal(`<h3>${px('star')} What's new</h3><div class="newlist">${items}</div>`, 'Got it');
}

function boot() {
  const had = load(Number(BUILD));
  hadSave = had;
  pickLang(G.s.settings.lang);
  setNames(gameNames());
  setMapWords(ADJ, NOUN);
  // building translation tables: '#collect' on a local file records every English phrase shown
  if (location.protocol === 'file:' && location.hash === '#collect') window.__keys = collectKeys();
  startTranslating();
  ensureDaily();
  ensureFair();   // a new season or week: unclaimed rewards are given first, before time away is paid out
  initAlerts();
  applyTextSize();
  const off = had ? applyOffline() : null;
  layout();
  hydrateIcons();
  updateMeIcon();
  initTabs();
  initCommune();
  initPets();
  initFair();
  initOrders();
  initHeirlooms();
  coTick();
  setInterval(() => { if ($('title').classList.contains('hide')) coTick(); }, 5000);
  save();
  requestAnimationFrame(frame);

  // title screen
  startTitle($('titlescene'));
  drawTitleArt();
  window.addEventListener('resize', sizeTitleArt);
  $('mute').onclick = toggleMute;
  // the coin counter opens the shop
  const coinStat = $('coins').closest('.stat');
  coinStat.classList.add('tappable');
  coinStat.setAttribute('role', 'button');
  coinStat.setAttribute('aria-label', 'Skill Coins: open the Shop');
  coinStat.onclick = () => { unlockAudio(); openShop(); };
  // cash and potato counters: tap to see the number in words ("3.20Qa = 3.20 quadrillion")
  for (const [id, get] of [['cash', () => G.s.cash], ['total', () => G.s.total]]) {
    const st = $(id).closest('.stat');
    st.style.cursor = 'pointer';
    st.onclick = () => { const w = numberInWords(get()); toast(w || 'Big numbers get short names. See Settings > Number guide.', id === 'cash' ? 'cash' : 'potato'); };
  }
  $('settings').onclick = () => { unlockAudio(); openSettings(); };
  updateMuteButton();
  $('play').onclick = () => {
    unlockAudio();
    if (!G.s.seenIntro) {
      // the creator sits in a card over the animated farm from the title screen
      const scr = document.createElement('div');
      scr.className = 'fullscreen overscene';
      const card = document.createElement('div');
      card.className = 'creatorcard';
      const h = document.createElement('h2');
      h.textContent = 'Create your farmer';
      card.append(h, buildCreator({ first: true, doneText: 'Start picking!', onDone: () => { G.s.seenIntro = true; save(); scr.remove(); $('title').classList.remove('creating'); $('title').classList.add('hide'); stopTitle(); startGame(); } }));
      scr.appendChild(card);
      $('app').appendChild(scr);
      $('title').classList.add('creating');
    } else {
      startGame();
      if (off) welcomeBack(off);
    }
  };

  // ---------- persistence (registered only after the save is loaded) ----------
  setInterval(save, 10000);
  setInterval(() => submitScore(String(G.s.seed), myName(), G.s.total), 60000);   // a picked name has passed the name filter
  setInterval(ensureDaily, 30000);
  setInterval(() => { if ($('title').classList.contains('hide')) { fairTick(); ordersTick(); guideTick(); } }, 1500);   // Harvest Fair messages and the guided first Replant wait for Play
  setInterval(updateAlerts, 1000);
  setInterval(() => tickTutorial(openTabName()), 200);
  onTutorialDone(() => toast("You're a proper farmer now, mate! Keep upgrading, and hire the Hired Hauler to do the hauling for you.", 'star', { tip: true }));
  updateAlerts();
  setInterval(checkLookUnlocks, 1000);
  // pets stay unlocked for good once unlocked; a new one is announced (the Pets menu, at the right of the farm bar)
  setInterval(() => { for (const v of keepPets()) { toast(`New pet: ${petName(v)}! Tap the paw button to meet it.`, 'paw', { tip: true }); sfx.unlock(); save(); } }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { save(); markAway(); pauseTimers(); return; }
    // Back from the background without a reload: pay out the time away.
    resumeTimers();
    const back = applyOffline();
    if (back) welcomeBack(back);
  });
  window.addEventListener('pagehide', save);

  // Android app: purchases and opt-in rewarded ads (nothing happens in a browser)
  setShopToast((m) => toast(m, 'coin'));
  $('rushad').onclick = async () => {
    unlockAudio();
    const r = await watchRushAd();
    if (r.ok && r.message) { toast(r.message, 'star'); sfx.crit(); } else if (r.message) toast(r.message, 'close');
  };
  // weekend event: say so once per weekend, after Play
  setInterval(() => {
    const ev = eventNow();
    if (!ev || !$('title').classList.contains('hide') || G.s.eventSeen === ev.ends) return;
    G.s.eventSeen = ev.ends; save();
    toast(`${ev.name}! ${ev.desc}`, 'star', { tip: true });
  }, 3000);
  if (isNative) { initShop(); initAds(); }

  cancelReminders();
  // Android app: cloud save through Google Play Games (does nothing until it is set up)
  initCloud(had, {
    notify: (m) => modal(`<h3>${px('check')} Cloud save loaded</h3><p>${m}</p>`, 'Great!'),
    ask: (info, useCloud, keepDevice) => choice(
      `<h3>Which farm do you want?</h3><p>Google Play Games has a save that is further along than this phone.</p>`
      + `<p><b>Cloud save:</b> ${fmt(info.cloudTotal)} potatoes picked${info.cloudAt ? `, saved ${new Date(info.cloudAt).toLocaleDateString()}` : ''}<br>`
      + `<b>This phone:</b> ${fmt(info.deviceTotal)} potatoes picked</p>`
      + `<p class="note">The one you don't pick is replaced, with its pets and Commune wins. Bought outfits, items and themes are kept either way.</p>`,
      [{ text: 'Use cloud save', onClick: useCloud }, { text: 'Keep this phone\'s save', onClick: keepDevice, alt: true }]),
  });

  // Android app: back button closes popups and panels; save and go quiet in the background.
  initNative({
    onBack: () => {
      if (document.querySelector('.fullscreen')) return true; // first-run creator: stay put
      if (backMini()) return true;   // a pet game: Back presses Stop
      if (!$('modal').hidden) return backPressed();
      if (endVisit()) return true;
      if (coPanelOpen()) { toggleCo(false); return true; }
      if (petPanelOpen()) { togglePets(false); return true; }
      return backPressed();
    },
    onPause: () => { save(); markAway(); uploadNow(); suspendAudio(); pauseTimers(); remind(); },
    onResume: () => {
      cancelReminders();
      resumeAudio();
      resumeTimers();
      const back = applyOffline();
      if (back) welcomeBack(back);
    },
  });

  // Only one tab may own the save. A newer tab takes over; older ones stop saving.
  if ('BroadcastChannel' in window) {
    const bc = new BroadcastChannel('spudillion');
    const me = Math.random().toString(36).slice(2);
    bc.onmessage = (e) => {
      if (e.data && e.data.hello && e.data.from !== me) {
        save();
        stopSaving();
        bc.close();
        modal('<h3>Playing in another tab</h3><p>Spudillion was opened in another tab or window. This one has stopped so your progress is not overwritten.</p>', 'Reload here', () => location.reload());
        releaseModals();
      }
    };
    bc.postMessage({ hello: true, from: me });
  }
}

// ---------- title graphics ----------
const titleArt = {};
function drawTitleArt() {
  const set = (id, cv) => { const img = $(id); img.src = cv.toDataURL(); titleArt[id] = cv; };
  set('logo-img', logoCanvas('Spudillion'));
  set('tag-img', signCanvas([t('From humble spud'), t('to potato empire')]));
  set('play-img', buttonCanvas(t('Play')));
  set('legal-img', creditCanvas([`© ${GAME.year} Busted Plugger Studios`, t('All rights reserved')]));
  const press = buttonCanvas(t('Play'), true).toDataURL(), rest = $('play-img').src;
  $('play').addEventListener('pointerdown', () => { $('play-img').src = press; });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('play').addEventListener(ev, () => { $('play-img').src = rest; });
  sizeTitleArt();
}
// One shared pixel size for all title art: the logo fills ~88% of the width (up to 4x).
function sizeTitleArt() {
  const logo = titleArt['logo-img'];
  if (!logo) return;
  // phones on their side: sized by the height as well, so the logo, Play and the legal line all fit
  const k = Math.min(4, (Math.min(window.innerWidth, 520) * 0.9) / logo.width, window.innerHeight < 560 && window.innerWidth > window.innerHeight ? (window.innerHeight * 0.16) / logo.height : 9);
  for (const [id, cv] of Object.entries(titleArt)) {
    const kk = id === 'legal-img' ? Math.min(k * 0.75, (Math.min(window.innerWidth, 520) * 0.9) / cv.width) : k;
    const img = $(id);
    img.style.width = Math.round(cv.width * kk) + 'px';
    img.style.height = Math.round(cv.height * kk) + 'px';
  }
}

// Reminders while the game is in the background (only if the player turned them on in Settings):
// when the basket is full (or the farm has earned for 8 hours with the Hired Hauler), and tomorrow's daily gift.
function remind() {
  const s = G.s, st = G.st, now = Date.now();
  if (!s.settings.notify) return;
  const list = [];
  const cap = awayCap();
  if (st.hauler) list.push({ at: now + cap * 1000, title: 'Your farm has been busy!', body: `Your tools have been digging for ${Math.round(cap / 3600)} hours. Come back and spend it.` });
  else if (st.toolRate > 0) {
    const eff = 0.5 + 0.15 * ((s.skills && s.skills.f3) || 0), left = Math.max(0, st.capacity - s.carried);
    list.push({ at: now + Math.min(left / (st.toolRate * eff), cap) * 1000, title: 'Your basket is full', body: 'Your tools have stopped digging. Come back and haul it to the storehouse.' });
  }
  const d = new Date(); d.setHours(10, 0, 0, 0);
  if (!calReady() || d.getTime() < now) d.setDate(d.getDate() + 1);
  list.push({ at: d.getTime(), title: 'Your daily gift is ready', body: 'A new gift is waiting in the Daily tab.' });
  list.sort((a, b) => a.at - b.at);
  scheduleReminders(list);
}

// The Welcome-back popup. It shows after any real absence (AWAY.welcomeSec), also when nothing was earned: then it says why and what to do next.
// It is built when it opens, so a second return before that (the app and the page both wake up) adds to the same popup instead of making another.
let wbPending = null;
function welcomeBack(off) {
  if (wbPending) { const w = wbPending; w.elapsed += off.elapsed; w.amt += off.amt; w.cash += off.cash; w.none = w.none && off.none; w.half = w.half || off.half; w.hauled = off.hauled; return; }
  const w = wbPending = { ...off };
  let shown = null, tries = 0;
  const html = () => {
    const o = shown = wbPending || w; wbPending = null;
    let body;
    if (o.none) {
      body = `<p class="wbhi">You were away for <b>${fmtTime(o.elapsed)}</b>.</p><p class="note">No tools were digging while you were away. Buy a Pitchfork in the Tools tab and it digs for you, even when the game is closed.</p>`;
    } else {
      body = `<p class="wbhi">Your farm kept busy while you were away for <b>${fmtTime(o.elapsed)}</b>!</p>`
        + `<div class="wb"><div class="pot">${px('potato')}<b>${fmt(Math.floor(o.amt))}</b><small>potatoes picked</small></div>`
        + `<div class="cash">${px('cash')}<b>$${fmt(o.cash)}</b><small>earned</small></div></div>`
        + (o.half ? `<p class="note">Hire the Hired Hauler: time away then pays double, for up to ${Math.round(awayCap() / 3600)} hours.</p>` : '');
    }
    // the two numbers count up once the popup is on screen
    const animate = () => {
      const pot = document.querySelector('#modalinner .wb .pot b'), cash = document.querySelector('#modalinner .wb .cash b');
      if (!pot) { if (!o.none && tries++ < 600) setTimeout(animate, 100); return; }
      countUp(pot, Math.floor(o.amt), (v) => fmt(Math.floor(v)));
      if (cash) countUp(cash, o.cash, (v) => fmt(v), '$');
    };
    setTimeout(animate, 50);
    return `<h3>${px('house')} Welcome back!</h3>` + body;
  };
  if (!(off.cash > 0) || !adsAvailable()) { modal(html, 'Collect'); return; }
  choice(html, [
    { text: () => `Watch an ad: collect x2 ($${fmt(shown.cash * 2)})`, onClick: async () => {
      const r = await watchOfflineAd(shown);
      if (r.ok && r.cash) { toast(`+$${fmt(r.cash)} for watching. Thanks!`, 'cash'); sfx.coin(); }
      else if (r.message) toast(r.message, 'close');
    } },
    { text: 'Collect', alt: true, cancel: true, onClick: () => {} },
  ]);
}

// The Android app ships its files on the device, so it needs no offline cache.
if (!isNative && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline cache is optional */ });
}

// ---------- safety net ----------
// If something in the code goes wrong, the farm is saved straight away. Only if the game can't
// carry on (an error while starting, or errors over and over) does it show a calm message with
// a Restart button. Errors from other scripts (browser extensions) are ignored.
let booted = false, crashShown = false;
const recentErrors = [];
function onError(err, file) {
  if (file && !/spudillion|\/js\/|^file:|capacitor|localhost/i.test(file)) return;
  try { save(); } catch (e) { /* keep going */ }
  const now = Date.now();
  recentErrors.push(now);
  while (recentErrors.length && now - recentErrors[0] > 10e3) recentErrors.shift();
  if (crashShown || (booted && recentErrors.length < 5)) return;
  crashShown = true;
  const tr = (x) => { try { return t(x); } catch (e) { return x; } };
  const box = document.createElement('div');
  box.id = 'crash';
  box.innerHTML = '<div class="card"><h3></h3><p></p><button class="big" type="button"></button></div>';
  box.querySelector('h3').textContent = tr('Something went wrong');
  box.querySelector('p').textContent = tr('Your farm is saved. Restart the game to carry on. If this keeps happening, please email us from Settings > Send feedback.');
  const b = box.querySelector('button');
  b.textContent = tr('Restart');
  b.onclick = () => location.reload();
  (document.getElementById('app') || document.body).appendChild(box);
  console.error(err);
}
window.addEventListener('error', (e) => onError(e.error || e.message, e.filename));
window.addEventListener('unhandledrejection', (e) => {
  // a refused promise in a plugin (ads, store, cloud) is not a reason to stop the game
  const r = e.reason;
  if (r && /ads|admob|purchase|billing|revenuecat|games|cloud|network|fetch/i.test(String(r.message || r))) return;
  onError(r, '');
});

// Build guard: if the browser handed us an old page with new code (or the reverse),
// reload once so every file comes from the same version.
const BUILD = '91';
let stale = false;
if (window.SPUD_BUILD !== BUILD) {
  try { stale = !sessionStorage.getItem('spud_reload_' + BUILD); sessionStorage.setItem('spud_reload_' + BUILD, '1'); } catch (e) { stale = false; }
}
if (stale) location.reload();
else { boot(); booted = true; }
