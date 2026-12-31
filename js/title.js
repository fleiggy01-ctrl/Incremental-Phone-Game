// Animated title screen: sky, sun, drifting clouds, hills, the farmhouse, the farmer and a
// small herd (one or two each of sheep, chickens and cows) wandering the meadow.
// Drawn at a chunky pixel scale (120 game pixels across) behind the logo and Play button.
import { mapDef } from './data.js?v=61';
import { drawHouse, drawPlayer, houseTier, houseFor } from './sprites.js?v=61';
import { animalSprite, ANIMAL_SPEED } from './life.js?v=61';
import { G } from './state.js?v=61';
import { rng } from './util.js?v=61';

let SW = 120; // 120 game pixels across; wider when the phone is on its side
let canvas = null, ctx = null, SH = 260, running = false, last = 0, time = 0;
let herd = [], clouds = [], birds = [], nextBird = 3, grass = null, layoutKey = '';

const rect = (col, x, y, w, h) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const horizon = () => Math.round(SH * 0.4);
const band = () => ({ x0: 8, x1: SW - 8, y0: horizon() + 52, y1: Math.round(SH * 0.78) });

function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  if (r.width < 10) return;
  // portrait: 120 across and as tall as the screen; on its side: 180 tall and as wide as the screen
  const wide = r.width > r.height * 1.2;
  const sw = wide ? Math.round((180 * r.width) / r.height) : 120;
  const sh = wide ? 180 : Math.max(180, Math.round((120 * r.height) / r.width));
  if (sh === SH && sw === SW && canvas.width === SW) return;
  SW = sw; SH = sh;
  canvas.width = SW; canvas.height = SH;
  ctx.imageSmoothingEnabled = false;
  grass = null;
  placeHerd();
}

function placeHerd() {
  const r = rng('title-herd-' + Date.now());
  const b = band();
  herd = [];
  const add = (kind, n) => { for (let i = 0; i < n; i++) herd.push({ kind, x: b.x0 + r() * (b.x1 - b.x0), y: b.y0 + r() * (b.y1 - b.y0), tx: 0, ty: 0, mode: 'idle', t: r() * 3, anim: r() * 2, face: r() < 0.5 ? 1 : -1 }); };
  add('sheep', 1 + Math.floor(r() * 2));
  add(r() < 0.5 ? 'hen' : 'brownhen', 1);
  if (r() < 0.6) add('hen', 1);
  add('cow', 1 + Math.floor(r() * 2));
  clouds = [0, 1, 2].map((i) => ({ x: r() * SW, y: 8 + i * 14 + r() * 8, w: 16 + Math.floor(r() * 14), v: 1.5 + r() * 2 }));
}

function renderGrass(pal) {
  const cv = document.createElement('canvas');
  cv.width = SW; cv.height = SH;
  const c = cv.getContext('2d');
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const hz = horizon(), r = rng('title-grass');
  c.globalAlpha = 0.6; // far hills fade into the sky
  for (let x = 0; x < SW; x++) { const far = hz - 10 - Math.round(5 * Math.sin(x / 17 + 1) + 3 * Math.sin(x / 6.5)); R(pal.canopy, x, far, 1, hz - far + 1); }
  c.globalAlpha = 1;
  // far hills, then near hills, then the meadow
  for (let x = 0; x < SW; x++) {
    const near = hz - 3 - Math.round(3 * Math.sin(x / 11 + 3));
    R(pal.g2, x, near, 1, hz - near + 1);
  }
  R(pal.g1, 0, hz, SW, SH - hz);
  for (let i = 0; i < (SW * (SH - hz)) / 40; i++) R(pal.g2, Math.floor(r() * SW), hz + Math.floor(r() * (SH - hz)), 2, 1);
  for (let i = 0; i < 14; i++) { const x = Math.floor(r() * SW), y = hz + 6 + Math.floor(r() * (SH - hz - 6)); R(pal.flower, x, y, 2, 2); R(pal.leaf, x, y + 2, 1, 2); }
  // a fence along the back of the meadow
  const fy = hz + 18;
  for (let x = 2; x < SW; x += 8) R(pal.fence, x, fy - 5, 2, 8);
  R(pal.fence, 0, fy - 3, SW, 1); R(pal.fence, 0, fy, SW, 1);
  return cv;
}

function drawSky() {
  const hz = horizon();
  const bands = ['#7ec8f0', '#8ccff2', '#9cd6f3', '#acdcf4', '#bfe6f5'];
  for (let i = 0; i < bands.length; i++) rect(bands[i], 0, Math.floor((hz * i) / bands.length), SW, Math.ceil(hz / bands.length) + 1);
  // sun
  const sx = 22, sy = 20, sr = 8;
  for (let dy = -sr; dy <= sr; dy++) { const w = Math.round(Math.sqrt(sr * sr - dy * dy)); rect('#ffe680', sx - w, sy + dy, w * 2, 1); }
  for (let dy = -sr + 2; dy <= sr - 2; dy++) { const w = Math.round(Math.sqrt((sr - 2) ** 2 - dy * dy)); rect('#fff3b0', sx - w, sy + dy, w * 2, 1); }
  for (const cl of clouds) {
    const x = Math.round(cl.x), y = Math.round(cl.y), w = cl.w;
    rect('#ffffff', x, y + 3, w, 4); rect('#ffffff', x + 3, y, Math.round(w * 0.45), 4); rect('#ffffff', x + Math.round(w * 0.45), y + 1, Math.round(w * 0.35), 3);
    rect('#dfeef8', x, y + 6, w, 1);
  }
}

function update(dt) {
  time += dt;
  for (const cl of clouds) { cl.x += cl.v * dt; if (cl.x > SW + 4) cl.x = -cl.w - 4; }
  const b = band();
  for (const a of herd) {
    a.t -= dt; a.anim += dt;
    if (a.mode === 'walk') {
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), step = ANIMAL_SPEED[a.kind] * dt;
      if (d <= step) { a.x = a.tx; a.y = a.ty; a.mode = Math.random() < 0.6 ? 'graze' : 'idle'; a.t = 2 + Math.random() * 4; }
      else { a.x += (dx / d) * step; a.y += (dy / d) * step; a.face = dx >= 0 ? 1 : -1; }
    } else if (a.t <= 0) {
      if (Math.random() < 0.55) {
        a.tx = Math.min(b.x1, Math.max(b.x0, a.x + (Math.random() - 0.5) * 50));
        a.ty = Math.min(b.y1, Math.max(b.y0, a.y + (Math.random() - 0.5) * 14));
        a.mode = 'walk';
      } else { a.mode = Math.random() < 0.5 ? 'graze' : 'idle'; a.t = 2 + Math.random() * 3; }
    }
  }
  nextBird -= dt;
  if (nextBird <= 0) {
    nextBird = 7 + Math.random() * 10;
    const ltr = Math.random() < 0.5, y = 10 + Math.random() * (horizon() * 0.5);
    const n = Math.random() < 0.5 ? 2 : 1;
    for (let i = 0; i < n; i++) birds.push({ x: ltr ? -8 - i * 7 : SW + 8 + i * 7, y: y + i * 3, v: (ltr ? 1 : -1) * (22 + Math.random() * 6), f: Math.random() });
  }
  for (const bd of birds) bd.x += bd.v * dt;
  birds = birds.filter((bd) => bd.x > -30 && bd.x < SW + 30);
}

function draw() {
  const def = mapDef(G.s.map), pal = def.pal, hz = horizon();
  if (!grass || layoutKey !== `${G.s.map}|${SH}`) { layoutKey = `${G.s.map}|${SH}`; grass = renderGrass(pal); }
  drawSky();
  ctx.drawImage(grass, 0, 0);
  // birds
  ctx.fillStyle = '#3a3e52';
  for (const bd of birds) {
    const up = Math.floor((time + bd.f) * 7) % 2 === 0, x = Math.round(bd.x), y = Math.round(bd.y);
    if (up) { ctx.fillRect(x - 3, y - 1, 1, 1); ctx.fillRect(x + 3, y - 1, 1, 1); ctx.fillRect(x - 2, y, 1, 1); ctx.fillRect(x + 2, y, 1, 1); ctx.fillRect(x - 1, y + 1, 3, 1); }
    else { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x - 2, y + 1, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); ctx.fillRect(x - 3, y + 2, 1, 1); ctx.fillRect(x + 3, y + 2, 1, 1); }
  }
  // farmhouse on the right: at least a tidy cottage, nicer as the player unlocks farms
  const base = hz + 40;
  ctx.save();
  ctx.translate(SW - 64 - 130, base - 52);
  const [ht, hp] = houseFor(G.s, G.s.unlockedMax);
  drawHouse(ctx, pal, hp ? ht : Math.max(3, ht), hp);
  ctx.restore();
  // path from the door
  rect('rgba(210,180,130,.55)', SW - 42, base, 16, 4);
  // the farmer by the fence, then the herd sorted back to front
  drawPlayer(ctx, G.s.look, 20, base - 22, { frame: 0 });
  for (const a of herd.slice().sort((p, q) => p.y - q.y)) {
    const cv = animalSprite(a.kind, a.mode, a.anim, a.face);
    const x = Math.round(a.x - cv.width / 2), y = Math.round(a.y - cv.height);
    rect('rgba(0,0,0,.18)', x + 2, y + cv.height - 2, cv.width - 4, 2);
    ctx.drawImage(cv, x, y);
  }
}

function frame(ts) {
  if (!running) return;
  const dt = Math.min(0.1, (ts - last) / 1000 || 0);
  last = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

export function startTitle(el) {
  canvas = el;
  ctx = canvas.getContext('2d');
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  if (!herd.length) placeHerd();
  running = true;
  requestAnimationFrame(frame);
}
export function stopTitle() { running = false; }
// Redraw once with the latest look (after the character creator).
export function refreshTitle() { if (ctx) draw(); }
