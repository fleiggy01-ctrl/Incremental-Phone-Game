// Boot, game loop, canvas rendering and input.
import { W, H, GRID, DOOR, HOME, TOOLS, mapDef } from './data.js';
import {
  G, on, load, save, tick, tap, tapSecret, startHaul, ensureDaily, applyOffline, mapState, isFull,
} from './state.js';
import { renderMapBg, drawPlayer, drawPlot, drawPotato, drawIcon, drawDecor, drawOpenedSecret, drawSparkle } from './sprites.js';
import { initTabs, updateHud, toast, modal, buildCreator } from './ui.js';
import { sfx, unlockAudio } from './audio.js';
import { submitScore } from './leaderboard.js';
import { fmt, fmtTime, clamp } from './util.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ---------- visual state (not saved) ----------
const N = GRID.cols * GRID.rows;
const plots = Array.from({ length: N }, () => ({ g: 1 }));
const floaters = [];
const pops = [];
const actors = {};            // one hopping icon per owned item type
let bg = null, bgMap = -1;
let time = 0, digT = 0, visAcc = 0, lastHint = 0;

const plotCenter = (i) => ({ x: GRID.x + (i % GRID.cols) * GRID.tile + GRID.tile / 2, y: GRID.y + Math.floor(i / GRID.cols) * GRID.tile + 8 });

function floater(x, y, text, color = '#fff', life = 0.9) { floaters.push({ x, y, text, color, life, max: life }); }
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
function digPlot(i) {
  if (i < 0) return;
  plots[i].g = 0;
  const p = plotCenter(i);
  popPotatoes(p.x, p.y, 3);
  return p;
}

// ---------- events from the rules layer ----------
on((type, d) => {
  if (type === 'deliver') {
    floater(DOOR.x, DOOR.y - 14, `+$${fmt(d.cash)}`, '#8fe070', 1.4);
    sfx.deliver();
  } else if (type === 'secret') {
    floater(d.x, d.y - 4, `+${d.coins} 🪙`, '#ffd84a', 1.8);
    toast(`Secret found! +${d.coins} coins for the skill tree`);
    sfx.secret(); save();
  } else if (type === 'mapunlock') {
    sfx.unlock(); save();
    modal(`<h3>🗺️ New map unlocked!</h3><p><b>${mapDef(d.map).name}</b> is open. Potatoes there pay more.</p><p>Open the <b>Maps</b> tab to head over.</p>`, 'Nice!');
  } else if (type === 'mapclear') {
    toast(`Map fully harvested! It regrows with a +10% cash bonus.`);
  } else if (type === 'daily') {
    toast('New daily challenges are ready!');
  } else if (type === 'mapchange') {
    announceSecrets();
  }
});

function announceSecrets() {
  const m = mapState(G.s.map);
  const left = m.secrets.filter((f) => !f).length;
  if (left) setTimeout(() => toast(`✨ ${left} secret${left > 1 ? 's' : ''} hidden in this yard. Watch for glints.`), 600);
}

// ---------- rendering ----------
function render() {
  const s = G.s, def = mapDef(s.map);
  if (bgMap !== s.map) { bg = renderMapBg(def); bgMap = s.map; }
  ctx.drawImage(bg, 0, 0);

  // plots
  for (let i = 0; i < N; i++) { const p = plotCenter(i); drawPlot(ctx, p.x, p.y, plots[i].g, def.pal, time); }

  // secrets
  const m = mapState(s.map);
  def.secrets.forEach((o, i) => {
    if (m.secrets[i]) { drawOpenedSecret(ctx, o, def.pal); return; }
    drawDecor(ctx, o.type, o.x, o.y, def.pal);
    const t = (time + i * 4.5) % 9;
    if (t < 0.7) drawSparkle(ctx, o.x + o.w / 2 + 2, o.y + o.h / 2 - 2, t / 0.7);
  });

  // item actors
  TOOLS.forEach((t, idx) => {
    if (!(s.tools[t.id] > 0)) { delete actors[t.id]; return; }
    let a = actors[t.id];
    if (!a) { const p = plotCenter(Math.floor(Math.random() * N)); a = actors[t.id] = { x: p.x, y: p.y, tx: p.x, ty: p.y }; }
    const k = Math.min(1, 10 * dtLast);
    a.x += (a.tx - a.x) * k; a.y += (a.ty - a.y) * k;
    drawIcon(ctx, t.id, Math.round(a.x - 5), Math.round(a.y - 12 + Math.sin(time * 6 + idx) * 1.5), 1);
  });

  // farmer
  drawFarmer();

  // effects
  for (const p of pops) drawPotato(ctx, Math.round(p.x), Math.round(p.y));
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = clamp(f.life / (f.max * 0.5), 0, 1);
    ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawFarmer() {
  const s = G.s;
  const carry = s.carried > 0 ? s.carried / G.st.capacity : 0;
  const fx = HOME.x - 6, fy = 40, tx = DOOR.x - 6, ty = 36;
  if (G.haul) {
    const p = G.haul.t / G.haul.dur;
    const out = p < 0.5, k = out ? p * 2 : (p - 0.5) * 2;
    const x = out ? fx + (tx - fx) * k : tx + (fx - tx) * k, y = out ? fy + (ty - fy) * k : ty + (fy - ty) * k;
    drawPlayer(ctx, s.look, x, y, { frame: Math.floor(time * 8) % 4, carry: out ? Math.max(0.01, carry || 0.3) : 0, facing: out ? 1 : -1 });
  } else {
    drawPlayer(ctx, s.look, fx, fy, { frame: 0, carry, facing: 1, dig: digT });
  }
}

// ---------- update ----------
let dtLast = 0.016;
function update(dt) {
  dtLast = dt;
  time += dt;
  digT = Math.max(0, digT - dt);
  tick(dt);

  // regrow plots
  for (const p of plots) if (p.g < 1) p.g = Math.min(1, p.g + dt / 1.4);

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
  const sc = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * sc) / 2, oy = (r.height - H * sc) / 2;
  return { x: (e.clientX - r.left - ox) / sc, y: (e.clientY - r.top - oy) / sc };
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  unlockAudio();
  const p = toGame(e);
  if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) return;
  if (p.y < GRID.y - 6) { tapSecret(p.x, p.y); return; }
  const res = tap();
  if (res.r === 'ok') {
    digT = 0.12;
    const i = pickGrown(p);
    const pc = digPlot(i);
    const at = pc || p;
    floater(at.x, at.y - 6, res.crit ? `x${fmt(res.got)}!` : `+${fmt(res.got)}`, res.crit ? '#ffd84a' : '#fff');
    res.crit ? sfx.crit() : sfx.dig();
  } else if (res.r === 'full') {
    sfx.full();
    const h = $('haul'); h.classList.remove('shake'); void h.offsetWidth; h.classList.add('shake');
    if (time - lastHint > 2) { lastHint = time; toast('Basket full! Haul it to the storehouse.'); }
  }
});
$('haul').addEventListener('click', () => { unlockAudio(); if (!startHaul()) toast(G.haul ? 'Already on the way' : 'Nothing to haul yet'); });

// ---------- boot ----------
let last = 0;
function frame(ts) {
  const dt = Math.min(0.25, (ts - last) / 1000 || 0);
  last = ts;
  update(dt);
  render();
  updateHud();
  requestAnimationFrame(frame);
}

function startGame() {
  $('title').classList.add('hide');
  announceSecrets();
  if (G.s.taps === 0) setTimeout(() => toast('Tap the field to dig potatoes. Fill your basket, then haul!'), 400);
}

function boot() {
  const had = load();
  const off = had ? applyOffline() : null;
  ensureDaily();
  initTabs();
  save();
  requestAnimationFrame(frame);

  // title screen
  const tf = $('titlefarmer').getContext('2d');
  tf.imageSmoothingEnabled = false;
  tf.scale(8, 8);
  drawPlayer(tf, G.s.look, 0, 2, {});
  $('play').onclick = () => {
    unlockAudio();
    if (!G.s.seenIntro) {
      const scr = document.createElement('div');
      scr.className = 'fullscreen';
      const h = document.createElement('h2');
      h.textContent = 'Create your farmer';
      scr.append(h, buildCreator({ doneText: 'Start picking!', onDone: () => { G.s.seenIntro = true; save(); scr.remove(); startGame(); } }));
      $('app').appendChild(scr);
      $('title').classList.add('hide');
    } else {
      startGame();
      if (off) {
        modal(`<h3>Welcome back!</h3><p>You were away ${fmtTime(off.elapsed)}.</p><p>Your items picked <b>${fmt(Math.floor(off.amt))}</b> potatoes${off.hauled ? ` and earned <b>💵 ${fmt(off.cash)}</b>` : ' (they are waiting in your basket)'}.</p>`, 'Great');
      }
    }
  };
}

// ---------- persistence ----------
setInterval(save, 10000);
setInterval(() => submitScore(String(G.s.seed), G.s.name, G.s.total), 60000);
setInterval(ensureDaily, 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.addEventListener('pagehide', save);

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline cache is optional */ });
}

boot();
