// Little moments of feedback: Skill Coins flying to the top bar, confetti for milestones, numbers
// that count up. Pure DOM and canvas over the game; nothing here changes the game state.
import { px } from './icons.js?v=88';
import { t } from './i18n.js?v=88';
import { buzz } from './native.js?v=88';

const $ = (id) => document.getElementById(id);
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Where the player last touched the screen (a dug-up coin, a Claim button), to fly coins from.
let lastPointer = { x: 0, y: 0, t: 0 };
document.addEventListener('pointerdown', (e) => { lastPointer = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
const sourcePoint = () => {
  if (performance.now() - lastPointer.t < 1500) return lastPointer;
  const r = $('app').getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

// ---------- Skill Coins fly to the coin counter ----------
// The counter waits for the coins to land, then rolls up to the new total.
let shown = null, holdUntil = 0, rollFrom = 0, rollStart = 0, rollTo = 0, onLand = null, refresh = null, ticking = false;
const FLY_MS = 650, ROLL_MS = 600;
export function setCoinLanding(fn) { onLand = fn; }
// fn() redraws the coin counter; it is called every frame while coins are flying or rolling
export function setCoinRefresh(fn) { refresh = fn; }
function tick() {
  if (!refresh) return;
  refresh();
  if (performance.now() < rollStart + ROLL_MS) requestAnimationFrame(tick); else ticking = false;
}
// The number the HUD should show for Skill Coins right now (called with the real total).
export function coinDisplay(actual) {
  const now = performance.now();
  if (shown === null) { shown = actual; rollTo = actual; return actual; }
  if (actual < rollTo || actual < shown) { shown = actual; rollTo = actual; holdUntil = 0; return actual; } // spent: show at once
  if (actual > rollTo) {
    // new coins: fly them in, hold the old number until they land, then roll up
    flyCoins(sourcePoint(), actual - rollTo);
    rollFrom = shown; rollTo = actual; holdUntil = now + FLY_MS; rollStart = holdUntil;
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  }
  if (now < holdUntil) return Math.round(shown);
  const k = Math.min(1, (now - rollStart) / ROLL_MS);
  shown = rollFrom + (rollTo - rollFrom) * (1 - Math.pow(1 - k, 3));
  if (k >= 1) shown = rollTo;
  return Math.round(shown);
}
function flyCoins(from, n) {
  const target = document.querySelector('#hud .stat:nth-child(2) .px') || $('coins');
  if (!target || reduced()) { if (onLand) onLand(); return; }
  const app = $('app').getBoundingClientRect(), to = target.getBoundingClientRect();
  const count = Math.max(1, Math.min(8, Math.ceil(Math.log2(n + 1)) + 1));
  for (let i = 0; i < count; i++) {
    const c = document.createElement('span');
    c.className = 'flycoin';
    c.innerHTML = px('coin');
    const sx = from.x - app.left + (Math.random() - 0.5) * 30, sy = from.y - app.top + (Math.random() - 0.5) * 20;
    c.style.left = `${sx}px`; c.style.top = `${sy}px`;
    $('app').appendChild(c);
    const dx = to.left + to.width / 2 - app.left - sx, dy = to.top + to.height / 2 - app.top - sy;
    const delay = i * 45;
    c.animate([
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * 0.35}px), calc(-50% + ${dy * 0.35 - 30}px)) scale(1.15)`, opacity: 1, offset: 0.4 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`, opacity: 0.9 },
    ], { duration: FLY_MS - 120, delay, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => {
      c.remove();
      if (i === count - 1) { bump(target.closest('.stat')); if (onLand) onLand(); }
    };
  }
}
function bump(el) {
  if (!el) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}

// ---------- confetti and a banner for milestones ----------
// kind: 'big' (new farm), 'small' (new tool, Replant reward). title: banner text (English; translated here).
export function celebrate(kind = 'small', title = '') {
  buzz('milestone');
  if (reduced()) return;
  const app = $('app'), r = app.getBoundingClientRect();
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  const W = Math.round(r.width / 3), H = Math.round(r.height / 3); // chunky pixels
  cv.width = W; cv.height = H;
  app.appendChild(cv);
  const c = cv.getContext('2d');
  const colors = ['#ffd84a', '#ff7aa0', '#6ab8f0', '#8fe070', '#ffffff', '#f0b828', '#c88aff'];
  const n = kind === 'big' ? 90 : 36;
  const bits = Array.from({ length: n }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * (kind === 'big' ? 0.9 : 0.4), y: kind === 'big' ? -Math.random() * H * 0.4 : H * 0.42,
    vx: (Math.random() - 0.5) * (kind === 'big' ? 30 : 70), vy: kind === 'big' ? 20 + Math.random() * 30 : -40 - Math.random() * 50,
    s: 1 + Math.floor(Math.random() * 2), col: colors[Math.floor(Math.random() * colors.length)], spin: Math.random() * 6,
  }));
  let last = performance.now(), age = 0;
  const life = kind === 'big' ? 2.2 : 1.3;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; age += dt;
    c.clearRect(0, 0, W, H);
    c.globalAlpha = Math.max(0, Math.min(1, (life - age) / 0.5));
    for (const b of bits) {
      b.vy += 60 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.spin += dt * 8;
      c.fillStyle = b.col;
      c.fillRect(Math.round(b.x), Math.round(b.y), b.s + (Math.sin(b.spin) > 0 ? 1 : 0), b.s);
    }
    if (age < life) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
  if (title) {
    const ban = document.createElement('div');
    ban.className = `milestone ${kind}`;
    ban.innerHTML = `${px('star')}<span></span>${px('star')}`;
    ban.querySelector('span').textContent = t(title);
    app.appendChild(ban);
    setTimeout(() => ban.remove(), kind === 'big' ? 1900 : 1300);
  }
}

// ---------- numbers that count up (welcome back) ----------
// el's text is replaced by fmt(value) while counting from 0 to `to`.
export function countUp(el, to, fmt, prefix = '', ms = 900) {
  if (!el || !(to > 0) || reduced()) return;
  const start = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - start) / ms);
    el.textContent = prefix + fmt(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1 && el.isConnected) requestAnimationFrame(step); else if (el.isConnected) el.textContent = prefix + fmt(to);
  };
  requestAnimationFrame(step);
}

// ---------- achievement trophy ----------
// A gold card slides down from the top when an achievement is earned. One at a time; tap it to
// go and claim the reward. name and sub are English (translated here).
// It waits while a panel or popup is open or a message is showing, so it never covers them.
const trophies = [];
let trophyUp = false, trophyWait = 0, trophyGate = () => true;
export function setTrophyGate(fn) { trophyGate = fn; }
export function trophy(name, sub, onTap) { trophies.push({ name, sub, onTap }); nextTrophy(); }
function nextTrophy() {
  if (trophyUp || !trophies.length) return;
  if (!trophyGate()) { if (!trophyWait) trophyWait = setTimeout(() => { trophyWait = 0; nextTrophy(); }, 700); return; }
  const { name, sub, onTap } = trophies.shift();
  trophyUp = true;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'trophy';
  b.innerHTML = `<span class="cup">${px('ranks')}</span><span class="tx"><small></small><b></b><em></em></span>`;
  b.querySelector('small').textContent = t('Achievement unlocked!');
  b.querySelector('b').textContent = t(name);
  b.querySelector('em').textContent = t(sub);
  $('app').appendChild(b);
  buzz('milestone');
  let gone = false;
  const done = () => {
    if (gone) return;
    gone = true;
    b.classList.add('out');
    setTimeout(() => { b.remove(); trophyUp = false; nextTrophy(); }, 260);
  };
  b.onclick = () => { done(); if (onTap) onTap(); };
  setTimeout(done, 3600);
}

// ---------- dig feel ----------
// Every hand dig kicks up a little puff of soil; a lucky dig adds sparkles and a short screen shake.
// Drawn by main.js on the farm canvas (game units, so the pixels stay chunky).
export const digFx = { bits: [], shake: 0 };
export function soilPuff(x, y, col, lucky) {
  const n = lucky ? 9 : 7;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.1 + 0.8 * (i / (n - 1))) + (Math.random() - 0.5) * 0.3;
    const v = 16 + Math.random() * 14;
    digFx.bits.push({ x, y: y + 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, life: 0.35 + Math.random() * 0.15, s: 1 + (Math.random() < 0.4 ? 1 : 0), col: i % 2 ? col : '#e2cc9e' }); // soil and light dust
  }
  if (lucky) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 9;
      digFx.bits.push({ x: x + Math.cos(a) * r, y: y - 4 + Math.sin(a) * r * 0.7, vx: 0, vy: -8, life: 0.4 + Math.random() * 0.35, spark: true, col: Math.random() < 0.5 ? '#ffe46a' : '#ffffff' });
    }
    if (!reduced()) digFx.shake = 0.22;
  }
  if (digFx.bits.length > 120) digFx.bits.splice(0, digFx.bits.length - 120);
}
export function stepDigFx(dt) {
  digFx.shake = Math.max(0, digFx.shake - dt);
  for (const b of digFx.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.spark) { b.vy += 50 * dt; b.vx *= 0.9; } }
  for (let i = digFx.bits.length - 1; i >= 0; i--) if (digFx.bits[i].life <= 0) digFx.bits.splice(i, 1);
}
// how far to nudge the farm this frame (whole pixels)
export const shakeOffset = () => (digFx.shake > 0 ? Math.round((Math.random() - 0.5) * 4 * Math.min(1, digFx.shake / 0.1)) : 0);
export function drawDigFx(c) {
  for (const b of digFx.bits) {
    c.globalAlpha = Math.min(1, b.life / 0.2);
    c.fillStyle = b.col;
    if (b.spark) {
      // a 4-point twinkle
      const x = Math.round(b.x), y = Math.round(b.y), big = Math.floor(b.life * 12) % 2;
      c.fillRect(x, y, 1, 1);
      if (big) { c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); }
    } else c.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s);
  }
  c.globalAlpha = 1;
}
