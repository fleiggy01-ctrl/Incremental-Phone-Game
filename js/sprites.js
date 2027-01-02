// All art is drawn in code, pixel by pixel. No image assets.
import { W, H, GRID, LOOK_OPTS as O, DECOR_SIZE, PRESTIGE_MATERIALS, FAIR_HAT, FAIR_SCARF, FAIR_HELD, petInfo } from './data.js?v=87';
import { rng } from './util.js?v=87';

const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

// ---------------- Farmer ----------------
// The farmer is a 16x24 sprite with a dark outline, built once per look/pose and cached.
// Coordinates below are body space: (0,0) is the top-left of the 16x24 box; hats may poke above it.
// Padding leaves room for wings (sides), halos and tall hats (top).
const PAD_X = 6, PAD_Y = 10, BUF_W = 28, BUF_H = 36;
const OUTLINE = [42, 26, 18];
const playerCache = new Map();

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ---------- prestige cosmetics ----------
const RAINBOW = ['#ff5a5a', '#ffa83a', '#ffe03a', '#5ad05a', '#3aa0ff', '#9a5aff'];
// Material colour at a pixel: plain materials use base/light; rainbow cycles by row; cosmic gets star specks.
function matColor(level, x, y, light = false) {
  const m = PRESTIGE_MATERIALS[level] || PRESTIGE_MATERIALS[0];
  if (m.rainbow) return RAINBOW[(((y + 40) % 6) + 6) % 6];
  if (m.cosmic) return ((x * 7 + y * 13) % 11 === 0) ? '#ffffff' : light ? m.l : m.c;
  return light ? m.l : m.c;
}
const lvlOf = (val, fam) => (typeof val === 'string' && val.startsWith(fam) ? +val.slice(fam.length) : -1);
// 1px dark outline around everything drawn on a canvas so far.
function outlineCanvas(c, w, h) {
  const img = c.getImageData(0, 0, w, h), d = img.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) {
      d[i * 4] = OUTLINE[0]; d[i * 4 + 1] = OUTLINE[1]; d[i * 4 + 2] = OUTLINE[2]; d[i * 4 + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
}
// Cape and wings sit behind the farmer on their own outlined layer.
function drawBack(look) {
  const cape = lvlOf(look.back, 'cape'), wings = lvlOf(look.back, 'wings');
  if (cape < 0 && wings < 0) return null;
  const cv = document.createElement('canvas');
  cv.width = BUF_W; cv.height = BUF_H;
  const c = cv.getContext('2d');
  const P = (x, y, w, h, light) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { c.fillStyle = matColor(cape >= 0 ? cape : wings, x + i, y + j, light); c.fillRect(x + i + PAD_X, y + j + PAD_Y, 1, 1); } };
  if (cape >= 0) {
    P(2, 11, 12, 3); P(1, 14, 14, 5); P(0, 19, 16, 3); P(1, 22, 14, 1);
    P(1, 15, 1, 6, true); P(14, 15, 1, 6, true);
  } else {
    for (const side of [-1, 1]) {
      const wing = (x, y, w, h, light) => { const x0 = side < 0 ? x : 16 - x - w; P(x0, y, w, h, light); };
      wing(-2, 8, 4, 2); wing(-4, 10, 6, 3); wing(-5, 13, 6, 2); wing(-4, 15, 4, 2); wing(-3, 17, 2, 1);
      wing(-3, 11, 1, 3, true); wing(-1, 9, 1, 5, true);
    }
  }
  outlineCanvas(c, BUF_W, BUF_H);
  return cv;
}
// Aura: a soft glowing ring two pixels out from the farmer's outline.
function drawAura(body, level) {
  const cv = document.createElement('canvas');
  cv.width = BUF_W; cv.height = BUF_H;
  const c = cv.getContext('2d');
  const d = body.getContext('2d').getImageData(0, 0, BUF_W, BUF_H).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < BUF_W && y < BUF_H && d[(y * BUF_W + x) * 4 + 3] > 0;
  for (let y = 0; y < BUF_H; y++) for (let x = 0; x < BUF_W; x++) {
    if (solid(x, y)) continue;
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && solid(x + dx, y + dy)) { near = true; break; }
    if (!near) continue;
    const sparkle = (x * 3 + y * 5) % 9 === 0;
    c.globalAlpha = sparkle ? 0.95 : 0.5;
    c.fillStyle = matColor(level, x, y, sparkle);
    c.fillRect(x, y, 1, 1);
  }
  return cv;
}

const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
// Hats with an open top or a low band: a bun or mohawk still shows above them.
const LOW_HATS = new Set(['cap', 'bandana', 'flowercrown', 'crown', 'straw', 'goldstraw', 'sunhat', 'earmuffs', 'fairyband', 'visor', 'captain']);

// Harvest Fair hats: the beanie, cap or bandana drawn in the season's colours, then its pattern laid over every pixel
// of the hat colour (stripes, dots or checks in the trim colour). No new drawing, only colour.
const rgbOf = (col) => (col.startsWith('#') ? [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)] : col.match(/\d+/g).slice(0, 3).map(Number));
const PATTERNS = { stripes: (x) => x % 3 === 0, dots: (x, y) => x % 3 === 1 && y % 2 === 0, check: (x, y) => (x + y) % 2 === 0 };
function patternHat(c, hv) {
  const img = c.getImageData(0, 0, BUF_W, PAD_Y + 6), d = img.data;
  const M = rgbOf(hv.main), MD = rgbOf(shade(hv.main, -0.25)), T = rgbOf(hv.trim), TD = rgbOf(shade(hv.trim, -0.25));
  const same = (i, q) => d[i] === q[0] && d[i + 1] === q[1] && d[i + 2] === q[2];
  const on = PATTERNS[hv.pattern] || PATTERNS.stripes;
  for (let y = 0; y < PAD_Y + 6; y++) for (let x = 0; x < BUF_W; x++) {
    const i = (y * BUF_W + x) * 4;
    if (!d[i + 3]) continue;
    const isM = same(i, M), isD = !isM && same(i, MD);
    if ((isM || isD) && on(x - PAD_X, y - PAD_Y)) { const q = isM ? T : TD; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
  }
  c.putImageData(img, 0, 0);
}

function buildPlayer(look, frame, carry) {
  const cv = document.createElement('canvas');
  cv.width = BUF_W; cv.height = BUF_H;
  const c = cv.getContext('2d');
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x + PAD_X, y + PAD_Y, w, h); };
  const fem = look.body === 'female';
  const skin = O.skin[look.skin], skinD = shade(skin, -0.18);
  const hair = O.hairColor[look.hairColor], hairD = shade(hair, -0.3), hairL = shade(hair, 0.25);
  const shirt = O.shirt[look.shirt], shirtD = shade(shirt, -0.25);
  const ov = O.overalls[look.overalls], ovD = shade(ov, -0.25);
  const hv = look.noHat ? null : FAIR_HAT[look.hat], sv = FAIR_SCARF[look.extra];   // a Harvest Fair hat or scarf
  const acc = hv ? hv.main : O.hatColor[look.hatColor], accD = shade(acc, -0.25);
  const eye = '#2a1a12';
  const outfit = look.outfit && look.outfit !== 'none' ? look.outfit : null;
  // noHat: preview the hair with nothing on the head (no hat and no outfit helmet)
  const hat = look.noHat ? 'none' : outfit ? 'outfit' : hv ? hv.base : look.hat, hs = look.hair;
  const tx = fem ? 5 : 4, tw = fem ? 6 : 8, ax = fem ? [3, 11] : [2, 12];
  const legs = [[4, frame === 1 ? 1 : 0], [9, frame === 3 ? 1 : 0]];

  // --- back hair (behind the body) ---
  if (hs === 'long') { R(hair, 2, 5, 12, 10); R(hairD, 2, 14, 12, 1); }
  if (hs === 'braids') { R(hair, 1, 7, 2, 8); R(hair, 13, 7, 2, 8); R(acc, 1, 14, 2, 1); R(acc, 13, 14, 2, 1); }
  if (hs === 'ponytail') { R(hair, 13, 3, 2, 3); R(hair, 14, 5, 2, 7); R(hairD, 14, 11, 2, 1); }

  if (outfit) drawOutfitBody(R, outfit, { tx, tw, ax, legs, skin, fem });
  else {
  // --- legs and shoes ---
  R(ov, 4, 18, 8, 2);
  for (const [lx, lift] of legs) {
    R(look.length === 'short' ? skin : ov, lx, 20, 3, 2 - lift);
    R('#6a4428', lx, 22 - lift, 3, 1);
    R('#4a2e1a', lx, 23 - lift, 3, 1);
  }
  if (look.length === 'short') { R(ovD, 4, 19, 3, 1); R(ovD, 9, 19, 3, 1); }

  // --- torso and arms ---
  R(shirt, tx, 12, tw, 6);
  R(shirt, ax[0], 12, 2, 5); R(shirt, ax[1], 12, 2, 5);
  R(shirtD, ax[0], 16, 2, 1); R(shirtD, ax[1], 16, 2, 1);
  // patterns: light lines on dark shirts, dark lines on light ones, so they always show
  const line = lum(shirt) < 0.45 ? shade(shirt, 0.45) : shade(shirt, -0.4);
  if (look.pattern === 'stripes') for (const y of [12, 14, 16]) { R(line, ax[0], y, 2, 1); R(line, ax[1], y, 2, 1); R(line, tx, y, tw, 1); }
  if (look.pattern === 'plaid') {
    R(line, ax[0], 14, 2, 1); R(line, ax[1], 14, 2, 1); R(line, tx, 13, tw, 1); R(line, tx, 16, tw, 1);
    R(line, ax[0], 12, 1, 5); R(line, ax[1] + 1, 12, 1, 5); R(line, tx, 12, 1, 6); R(line, tx + tw - 1, 12, 1, 6);
  }
  R(skin, ax[0], 17, 2, 2); R(skin, ax[1], 17, 2, 2);

  // --- overalls: bib, straps, buttons, pocket ---
  const bx = fem ? 6 : 5, bw = fem ? 4 : 6;
  R(ov, bx, 14, bw, 4);
  R(ov, bx, 12, 1, 2); R(ov, bx + bw - 1, 12, 1, 2);
  R('#f1c40f', bx, 14, 1, 1); R('#f1c40f', bx + bw - 1, 14, 1, 1);
  R(ovD, 7, 16, 2, 1);
  R(ovD, 7, 19, 2, 1);
  }

  // --- prestige: boots, gloves, belt and badge ---
  const boots = lvlOf(look.boots, 'boots'), gloves = lvlOf(look.gloves, 'gloves');
  const belt = lvlOf(look.belt, 'belt'), badge = lvlOf(look.badge, 'badge');
  if (boots >= 0) for (const [lx, lift] of legs) { R(matColor(boots, lx, 22, true), lx, 22 - lift, 3, 1); R(matColor(boots, lx, 23), lx, 23 - lift, 3, 1); }
  const gloveCol = gloves >= 0 ? matColor(gloves, 0, 17) : null;
  if (gloveCol) { R(gloveCol, ax[0], 17, 2, 2); R(gloveCol, ax[1], 17, 2, 2); R(matColor(gloves, 0, 17, true), ax[0], 17, 2, 1); R(matColor(gloves, 0, 17, true), ax[1], 17, 2, 1); }
  if (belt >= 0) { for (let x = 4; x < 12; x++) R(matColor(belt, x, 18), x, 18, 1, 1); R(matColor(belt, 7, 18, true), 7, 18, 2, 1); }
  const capeLv = lvlOf(look.back, 'cape');
  if (capeLv >= 0) { // cape drapes over the shoulders, fastened at the neck
    for (const sx of ax) { R(matColor(capeLv, sx, 12), sx, 12, 2, 2); R(matColor(capeLv, sx, 12, true), sx, 12, 2, 1); }
    R('#ffd84a', ax[0] + 2, 12, 1, 1); R('#ffd84a', ax[1] - 1, 12, 1, 1);
  }
  if (badge >= 0) { const bx0 = fem ? 8 : 9; for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) R(matColor(badge, bx0 + dx, 15 + dy), bx0 + dx, 15 + dy, 1, 1); R(matColor(badge, bx0, 15, true), bx0, 15, 1, 1); }

  // --- head: neck, face, ears ---
  R(skinD, 7, 11, 2, 1);
  R(skin, 4, 2, 8, 10); R(skin, 3, 3, 10, 8);
  R(skinD, 5, 11, 6, 1);
  R(skin, 2, 6, 1, 3); R(skin, 13, 6, 1, 3);
  // eyes, brows, mouth
  R(eye, 5, 7, 1, 2); R(eye, 10, 7, 1, 2);
  if (fem) {
    R(eye, 4, 6, 1, 1); R(eye, 11, 6, 1, 1);
    R('#f0909a', 4, 9, 2, 1); R('#f0909a', 10, 9, 2, 1);
    R('#c8505a', 7, 10, 2, 1);
  } else {
    R(hairD, 4, 5, 3, 1); R(hairD, 9, 5, 3, 1);
    R('#9a4a3a', 7, 10, 2, 1);
  }
  if (look.extra === 'freckles') {
    const fr = shade(skin, look.skin >= 4 ? -0.5 : -0.38);
    for (const [x, y] of [[3, 8], [4, 9], [5, 10], [6, 9], [12, 8], [11, 9], [10, 10], [9, 9]]) R(fr, x, y, 1, 1);
  }

  // --- front hair ---
  let mohawkTop = false;
  const cap = () => { R(hair, 4, 1, 8, 1); R(hair, 3, 2, 10, 3); R(hairL, 5, 2, 3, 1); };
  switch (hs) {
    case 'short': cap(); R(hair, 3, 5, 1, 2); R(hair, 12, 5, 1, 2); R(hair, 8, 5, 3, 1); break;
    case 'long': cap(); R(hair, 2, 4, 2, 9); R(hair, 12, 4, 2, 9); R(hair, 4, 5, 3, 1); R(hair, 9, 5, 2, 1); break;
    case 'ponytail': case 'braids': cap(); R(hair, 3, 5, 1, 3); R(hair, 12, 5, 1, 3); R(hair, 4, 5, 2, 1); R(hair, 10, 5, 2, 1); break;
    case 'bun': cap(); R(hair, 3, 5, 1, 3); R(hair, 12, 5, 1, 3); R(hair, 4, 5, 2, 1); R(hair, 10, 5, 2, 1);
      if (hat === 'none') { R(hair, 6, -2, 4, 3); R(hairL, 7, -2, 1, 1); }
      else if (LOW_HATS.has(hat)) { R(hair, 6, -4, 4, 3); R(hair, 7, -5, 2, 1); R(hairL, 7, -4, 1, 1); } // bun pokes out on top
      else { R(hair, 12, 7, 3, 3); R(hairD, 13, 9, 2, 1); R(hairL, 13, 7, 1, 1); } // tall hat: low bun at the side
      break;
    case 'curly':
      R(hair, 3, 0, 10, 5); R(hair, 2, 1, 12, 4); R(hair, 2, 5, 2, 4); R(hair, 12, 5, 2, 4); R(hair, 4, 5, 2, 1); R(hair, 10, 5, 2, 1);
      for (const [x, y] of [[4, 1], [7, 0], [10, 1], [3, 4], [12, 3], [6, 3], [9, 3]]) R(hairL, x, y, 1, 1);
      break;
    case 'mohawk':
      R(skinD, 4, 2, 8, 2);
      if (hat === 'none') { R(hair, 7, -3, 2, 6); R(hairL, 7, -3, 1, 2); }
      else if (LOW_HATS.has(hat)) { mohawkTop = true; } // drawn after the hat so it sticks out of the top
      R(skinD, 3, 5, 1, 2); R(skinD, 12, 5, 1, 2); // shaved sides show under any hat
      break;
    case 'bald': R(shade(skin, 0.35), 5, 3, 2, 1); break;
    default: break;
  }

  // --- accessories ---
  if (look.extra === 'glasses') {
    const g = '#3a3a3a';
    for (const x of [4, 9]) { R(g, x, 6, 3, 1); R(g, x, 9, 3, 1); R(g, x, 7, 1, 2); R(g, x + 2, 7, 1, 2); }
    R(g, 7, 7, 2, 1);
  }
  if (look.extra === 'shades') { R('#111', 4, 7, 3, 2); R('#111', 9, 7, 3, 2); R('#111', 7, 7, 2, 1); R('#5a6a8a', 4, 7, 1, 1); R('#5a6a8a', 9, 7, 1, 1); }
  if (look.extra === 'scarf') { R(acc, 4, 11, 8, 2); R(accD, 4, 12, 8, 1); R(acc, 10, 13, 2, 3); }
  if (sv) { const sd = shade(sv.main, -0.25); R(sv.main, 4, 11, 8, 2); R(sd, 4, 12, 8, 1); R(sv.main, 10, 13, 2, 3); for (const x of [5, 7, 9, 11]) R(sv.trim, x - 1, 11, 1, 1); R(sv.trim, 10, 14, 2, 1); }
  if (look.extra === 'eyepatch') { R('#111', 3, 5, 10, 1); R('#111', 9, 6, 3, 3); R('#3a3a3a', 10, 7, 1, 1); }
  if (look.extra === 'bowtie' && !outfit) { R('#c83a3a', 5, 11, 2, 2); R('#c83a3a', 9, 11, 2, 2); R('#8a2028', 7, 11, 2, 2); R('#e86a6a', 5, 11, 1, 1); R('#e86a6a', 10, 11, 1, 1); }
  if (look.extra === 'flower') { R('#ff6a9a', 12, 4, 2, 2); R('#ff6a9a', 13, 3, 1, 1); R('#ffd84a', 12, 4, 1, 1); R('#3f9a3a', 12, 6, 1, 1); }
  // daily shop extras
  switch (look.extra) {
    case 'hearts': for (const x of [4, 9]) { R('#ff4a8a', x, 6, 1, 1); R('#ff4a8a', x + 2, 6, 1, 1); R('#ff4a8a', x, 7, 3, 1); R('#ff4a8a', x + 1, 8, 1, 1); } R('#ff4a8a', 7, 7, 2, 1); R('#ffc0d8', 4, 7, 1, 1); R('#ffc0d8', 9, 7, 1, 1); break;
    case 'stars': for (const x of [4, 9]) { R('#ffd84a', x + 1, 6, 1, 1); R('#ffd84a', x, 7, 3, 1); R('#ffd84a', x, 8, 1, 1); R('#ffd84a', x + 2, 8, 1, 1); } R('#ffd84a', 7, 7, 2, 1); break;
    case 'monocle': R('#e0b020', 9, 6, 3, 1); R('#e0b020', 9, 9, 3, 1); R('#e0b020', 9, 7, 1, 2); R('#e0b020', 11, 7, 1, 2); R('#e0b020', 11, 10, 1, 1); R('#e0b020', 12, 11, 1, 2); break;
    case 'moustache': R('#4a2e1a', 5, 9, 6, 1); R('#4a2e1a', 4, 10, 2, 1); R('#4a2e1a', 10, 10, 2, 1); R('#6a4428', 6, 9, 1, 1); break;
    case 'facepaint': R('#3aa0ff', 4, 8, 1, 3); R('#3aa0ff', 3, 9, 3, 1); R('#ff6a9a', 10, 9, 1, 1); R('#ff6a9a', 12, 9, 1, 1); R('#ff6a9a', 10, 10, 3, 1); R('#ff6a9a', 11, 11, 1, 1); break;
    case 'snorkel':
      R('#3aa0ff', 4, 6, 8, 1); R('#3aa0ff', 4, 9, 8, 1); R('#3aa0ff', 3, 6, 1, 4); R('#3aa0ff', 12, 6, 1, 4);
      R('rgba(190,240,255,0.55)', 4, 7, 8, 2); R('#ffffff', 5, 7, 1, 1); R('#ff8a2a', 13, 2, 1, 7); R('#ff8a2a', 12, 9, 1, 1); break;
    case 'headphones': R('#2a2a2a', 3, 0, 10, 1); R('#2a2a2a', 2, 1, 1, 4); R('#2a2a2a', 13, 1, 1, 4); R('#e03a3a', 1, 5, 2, 4); R('#e03a3a', 13, 5, 2, 4); R('#ff8a8a', 1, 5, 1, 1); R('#ff8a8a', 13, 5, 1, 1); break;
    default: break;
  }

  // --- hats ---
  switch (hat) {
    case 'straw':
      R('#e8c860', 4, -1, 8, 4); R(acc, 4, 2, 8, 1);
      R('#d8b050', 0, 3, 16, 1); R('#b8902e', 1, 4, 14, 1); R('#f4dc88', 5, -1, 3, 1); break;
    case 'goldstraw': // Starter Pack: the straw hat in gold, with a red band and a sparkle
      R('#f2c62a', 4, -1, 8, 4); R('#c0392b', 4, 2, 8, 1);
      R('#e0a818', 0, 3, 16, 1); R('#b07c10', 1, 4, 14, 1); R('#fff3a0', 5, -1, 3, 1); R('#ffffff', 10, 0, 1, 1); break;
    case 'cap':
      R(acc, 3, 0, 10, 4); R(acc, 4, -1, 8, 1); R(accD, 2, 4, 12, 1); R('#ffffff', 7, 1, 2, 1); break;
    case 'beanie':
      R(acc, 3, 0, 10, 4); R(acc, 4, -1, 8, 1); R(accD, 3, 4, 10, 1); R('#ffffff', 7, -3, 2, 2);
      R(accD, 5, 0, 1, 4); R(accD, 8, 0, 1, 4); R(accD, 11, 0, 1, 4); break;
    case 'bandana':
      R(acc, 3, 1, 10, 3); R(acc, 4, 0, 8, 1); R(acc, 13, 3, 2, 3); R('#ffffff', 5, 2, 1, 1); R('#ffffff', 9, 1, 1, 1); R('#ffffff', 11, 3, 1, 1); break;
    case 'cowboy':
      R('#8a6038', 4, -3, 8, 6); R('#6a4424', 7, -3, 2, 1); R(acc, 4, 1, 8, 1);
      R('#7a5230', 0, 3, 16, 1); R('#7a5230', 0, 2, 1, 1); R('#7a5230', 15, 2, 1, 1); R('#5a3a20', 1, 4, 14, 1); break;
    case 'sunhat':
      R('#f0e0b0', 4, -1, 8, 4); R(acc, 4, 1, 8, 1); R('#f0e0b0', 0, 3, 16, 1); R('#d0c090', 1, 4, 14, 1);
      R('#ff6a8a', 10, 0, 2, 2); R('#ffd84a', 10, 0, 1, 1); break;
    case 'tophat':
      R('#222222', 4, -5, 8, 8); R('#444444', 5, -5, 1, 7); R(acc, 4, 1, 8, 1); R('#222222', 1, 3, 14, 2); break;
    case 'pirate':
      R('#222222', 1, 2, 14, 2); R('#222222', 4, -1, 8, 3); R('#222222', 2, 1, 12, 1); R('#ffd84a', 1, 3, 14, 1);
      R('#ffffff', 7, 0, 2, 1); R('#ffffff', 7, 1, 1, 1); R('#ffffff', 8, 1, 1, 1); break;
    case 'chef':
      R('#ffffff', 3, -5, 10, 3); R('#ffffff', 4, -6, 8, 1); R('#ffffff', 4, -2, 8, 4); R('#e4e4e4', 4, 1, 8, 2);
      R('#e4e4e4', 6, -5, 1, 3); R('#e4e4e4', 9, -5, 1, 3); break;
    case 'wizard': {
      const b = '#3a3ab8', bd = '#2a2a88';
      R(b, 1, 3, 14, 1); R(bd, 2, 4, 12, 1);
      R(b, 4, 1, 8, 2); R(b, 5, -1, 6, 2); R(b, 6, -3, 4, 2); R(b, 7, -5, 2, 2); R(b, 8, -6, 2, 1);
      R('#ffd84a', 6, 1, 1, 1); R('#ffd84a', 9, -1, 1, 1); R('#ffd84a', 7, -3, 1, 1); R('#fff3a0', 10, 2, 1, 1); break;
    }
    case 'flowercrown':
      R('#3f9a3a', 3, 2, 10, 1);
      for (const [x, col] of [[3, '#ff6a9a'], [5, '#ffd84a'], [7, '#ffffff'], [9, '#ffd84a'], [11, '#ff6a9a']]) { R(col, x, 1, 2, 2); }
      R('#c8a020', 4, 1, 1, 1); R('#c8a020', 8, 1, 1, 1); R('#c8a020', 12, 1, 1, 1); break;
    // ---- daily shop hats ----
    case 'dragonhat':
      R('#d82a2a', 3, -1, 10, 4); R('#d82a2a', 4, -2, 8, 1); R('#ffd84a', 3, 2, 10, 1);
      R('#ffffff', 5, -1, 2, 2); R('#ffffff', 9, -1, 2, 2); R('#2a1a10', 6, 0, 1, 1); R('#2a1a10', 10, 0, 1, 1);
      R('#ffd84a', 4, -4, 1, 2); R('#ffd84a', 11, -4, 1, 2); R('#ffd84a', 2, 3, 1, 3); R('#ffd84a', 13, 3, 1, 3); break;
    case 'earmuffs': R('#8a8a9a', 4, -1, 8, 1); R('#8a8a9a', 3, 0, 1, 2); R('#8a8a9a', 12, 0, 1, 2); R('#ff8ab0', 1, 4, 3, 4); R('#ff8ab0', 12, 4, 3, 4); R('#ffc0d8', 2, 4, 1, 2); R('#ffc0d8', 13, 4, 1, 2); break;
    case 'sharkhood':
      R('#7a8a9a', 2, -1, 12, 5); R('#7a8a9a', 2, 4, 2, 6); R('#7a8a9a', 12, 4, 2, 6); R('#7a8a9a', 7, -5, 3, 4); R('#7a8a9a', 8, -6, 2, 1);
      R('#c8d4e0', 4, 3, 8, 1); for (let x = 4; x < 12; x += 2) R('#ffffff', x, 4, 1, 1); R('#1a1a1a', 4, 1, 1, 1); R('#1a1a1a', 11, 1, 1, 1); break;
    case 'dinohood':
      R('#5ac05a', 2, -1, 12, 5); R('#5ac05a', 2, 4, 2, 5); R('#5ac05a', 12, 4, 2, 5);
      R('#ffd84a', 4, -3, 2, 2); R('#ffd84a', 7, -4, 2, 3); R('#ffd84a', 10, -3, 2, 2);
      for (let x = 4; x < 12; x += 2) R('#ffffff', x, 4, 1, 1); R('#1a1a1a', 5, 1, 1, 1); R('#1a1a1a', 10, 1, 1, 1); break;
    case 'captain': R('#ffffff', 3, -1, 10, 2); R('#1f2f5f', 3, 1, 10, 2); R('#1a1a1a', 2, 3, 12, 1); R('#ffd84a', 7, 1, 2, 1); break;
    case 'fairyband': R('#c8a0ff', 3, 2, 10, 1); R('#c8a0ff', 5, -2, 1, 4); R('#c8a0ff', 10, -2, 1, 4); R('#ffe07a', 5, -3, 1, 1); R('#ffe07a', 10, -3, 1, 1); R('#ffffff', 4, -3, 1, 1); R('#ffffff', 11, -4, 1, 1); break;
    case 'acorn':
      R('#8a5a2a', 3, -1, 10, 4); for (let x = 4; x < 12; x += 2) { R('#a87a44', x, 0, 1, 1); R('#a87a44', x + 1, 1, 1, 1); }
      R('#5a3a1a', 7, -3, 2, 2); R('#6a4220', 2, 3, 12, 1); break;
    case 'safari': R('#d8c89a', 4, -2, 8, 5); R('#d8c89a', 3, -1, 10, 4); R('#b8a878', 1, 3, 14, 1); R('#8a6a3a', 3, 2, 10, 1); R('#ece0b8', 5, -2, 3, 1); break;
    case 'propeller': {
      const cols = ['#ff5a5a', '#ffd84a', '#5ad05a', '#3aa0ff', '#9a5aff'];
      for (let i = 0; i < 10; i++) R(cols[Math.floor(i / 2)], 3 + i, 0, 1, 4);
      R('#ffd84a', 4, -1, 8, 1); R('#8a8a8a', 7, -3, 2, 2); R('#e04040', 4, -3, 3, 1); R('#3a6ad0', 9, -3, 3, 1); break;
    }
    case 'rainhat': R('#ffd23a', 4, -1, 8, 4); R('#ffd23a', 1, 3, 14, 2); R('#e8b020', 1, 4, 14, 1); R('#ffe880', 5, -1, 3, 1); break;
    case 'visor': R('#ffffff', 3, 2, 10, 1); R('#3aa0ff', 2, 3, 12, 1); R('#2a7ad0', 3, 4, 10, 1); break;
    case 'nightcap':
      R('#3a4ab0', 3, 0, 10, 4); R('#3a4ab0', 5, -2, 7, 2); R('#3a4ab0', 10, -3, 4, 2); R('#3a4ab0', 13, -2, 2, 3);
      R('#ffffff', 14, 0, 2, 2); R('#ffffff', 3, 3, 10, 1); R('#ffd84a', 6, 0, 1, 1); R('#ffd84a', 9, 1, 1, 1); R('#ffd84a', 8, -1, 1, 1); break;
    case 'bunnyears': R('#f4f0f2', 3, 2, 10, 1); R('#f4f0f2', 4, -5, 2, 7); R('#f4f0f2', 10, -5, 2, 7); R('#ffb0c8', 5, -4, 1, 5); R('#ffb0c8', 10, -4, 1, 5); break;
    case 'robohelm':
      R('#b8c4d0', 3, -1, 10, 5); R('#d8e0ea', 4, -1, 3, 1); R('#3a4450', 3, 2, 10, 1); R('#7ae0ff', 4, 2, 8, 1);
      R('#8a96a4', 7, -4, 1, 3); R('#ff5a5a', 7, -5, 1, 1); R('#5a6470', 3, 3, 1, 1); R('#5a6470', 12, 3, 1, 1); break;
    // ---- 1 Jan: hats earned by picking ----
    case 'beret': R('#b8303a', 4, -1, 9, 1); R('#b8303a', 2, 0, 12, 3); R('#d8505a', 4, 0, 4, 1); R('#8a2028', 3, 3, 10, 1); R('#8a2028', 8, -2, 1, 1); break;
    case 'hardhat':
      R('#f2c230', 4, -2, 8, 1); R('#f2c230', 3, -1, 10, 4); R('#ffe070', 5, -1, 2, 1); R('#d8a820', 7, -2, 2, 4);
      R('#d8a820', 1, 3, 14, 1); R('#b88a18', 2, 4, 12, 1); break;
    case 'sombrero':
      R('#e0b860', 5, -4, 6, 5); R('#e8c878', 6, -5, 4, 1); R('#c89a40', 5, -1, 6, 1);
      for (const x of [6, 8, 10]) R('#e03a3a', x, -3, 1, 1);
      R('#e0b860', -2, 1, 20, 2); R('#c89a40', -2, 3, 20, 1); R('#e0b860', -3, 0, 1, 1); R('#e0b860', 18, 0, 1, 1); break;
    case 'bowler': R('#2a2a2a', 4, -2, 8, 4); R('#2a2a2a', 5, -3, 6, 1); R('#4a4a4a', 5, -2, 1, 3); R(acc, 4, 1, 8, 1); R('#2a2a2a', 2, 2, 12, 1); R('#1a1a1a', 2, 3, 12, 1); break;
    case 'viking':
      R('#9aa4ae', 3, -1, 10, 4); R('#9aa4ae', 4, -2, 8, 1); R('#c8d0d8', 5, -2, 3, 1); R('#6a747e', 3, 2, 10, 1); R('#6a747e', 7, -2, 2, 4);
      R('#9aa4ae', 7, 3, 2, 2);
      R('#f0e6c8', 1, 0, 2, 1); R('#f0e6c8', 0, -2, 2, 2); R('#f0e6c8', 0, -4, 1, 2);
      R('#f0e6c8', 13, 0, 2, 1); R('#f0e6c8', 14, -2, 2, 2); R('#f0e6c8', 15, -4, 1, 2); break;
    case 'gradcap':
      R('#2a2a2a', 3, -1, 10, 4); R('#1a1a1a', 3, 2, 10, 1); R('#2a2a2a', 0, -2, 16, 1); R('#3a3a3a', 1, -3, 14, 1);
      R('#ffd84a', 7, -3, 2, 1); R('#ffd84a', 13, -2, 1, 1); R('#ffd84a', 14, -1, 1, 4); R('#ffe880', 14, 3, 1, 1); break;
    case 'sailor':
      R('#f4f4f4', 4, -1, 8, 1); R('#f4f4f4', 3, 0, 10, 2); R('#f4f4f4', 2, 2, 12, 2); R('#d8d8d8', 2, 3, 12, 1); R('#2a4a9a', 3, 1, 10, 1); break;
    case 'feathercap':
      R('#3a8a3a', 3, 0, 11, 3); R('#3a8a3a', 5, -1, 7, 1); R('#3a8a3a', 10, -2, 4, 1); R('#5aaa4a', 5, 0, 3, 1); R('#2a6a2a', 3, 2, 11, 1);
      R('#e04a3a', 4, -1, 1, 1); R('#e04a3a', 3, -2, 1, 1); R('#e04a3a', 2, -3, 1, 1); R('#e04a3a', 1, -4, 1, 1); R('#ff8a6a', 2, -4, 1, 1); break;
    case 'outfit': drawOutfitHead(R, outfit, { skin, hair }); break;
    case 'crown':
      R('#ffd84a', 4, 0, 8, 3); R('#ffd84a', 4, -2, 1, 2); R('#ffd84a', 7, -2, 2, 2); R('#ffd84a', 11, -2, 1, 2);
      R('#c8a020', 4, 2, 8, 1); R('#e03a3a', 7, 1, 2, 1); R('#3a8ae0', 5, 1, 1, 1); R('#3a8ae0', 10, 1, 1, 1); break;
    default: break;
  }
  if (hv && hat === hv.base) patternHat(c, hv);

  if (mohawkTop) { const top = hat === 'straw' || hat === 'goldstraw' || hat === 'sunhat' ? -4 : hat === 'crown' ? -4 : -3; R(hair, 7, top, 2, 3); R(hairL, 7, top, 1, 1); }

  // --- something held, always in the hand on the left (the basket goes in the other one) ---
  if (look.held && look.held !== 'none') {
    const hx = ax[0] - 1, hand = gloveCol || (outfit && OUTFITS[outfit] && OUTFITS[outfit].hands) || skin;
    const wood = '#8a5a34', woodD = '#6a4426', steel = '#b8c0c8', steelD = '#8a929c';
    switch (look.held) {
      case 'pitchfork': R(wood, hx, 5, 1, 17); R(steel, hx - 2, 4, 5, 1); for (const x of [hx - 2, hx, hx + 2]) R(steel, x, 0, 1, 4); R('#e0e6ec', hx, 0, 1, 1); break;
      case 'shovel': R(wood, hx, 4, 1, 14); R(woodD, hx - 1, 3, 3, 1); R(steel, hx - 1, 18, 3, 3); R(steelD, hx - 1, 20, 3, 1); R(steel, hx, 21, 1, 1); break;
      case 'rake': R(wood, hx, 2, 1, 20); R(steel, hx - 3, 1, 7, 1); for (let x = hx - 3; x <= hx + 3; x += 2) R(steelD, x, 2, 1, 1); break;
      case 'wateringcan':
        R('#3a8ad0', hx - 1, 18, 5, 4); R('#6ab0f0', hx - 1, 18, 5, 1); R('#2a6aa8', hx - 1, 21, 5, 1);
        R('#3a8ad0', hx + 4, 17, 1, 2); R('#3a8ad0', hx + 5, 16, 1, 1); R('#2a6aa8', hx, 17, 3, 1); break;
      case 'lantern':
        R('#5a5a5a', hx, 18, 1, 1); R('#5a5a5a', hx - 1, 19, 3, 1); R('#3a3a3a', hx - 1, 20, 3, 3); R('#ffd84a', hx, 20, 1, 2); R('#fff3a0', hx, 20, 1, 1); R('#5a5a5a', hx - 1, 23, 3, 1); break;
      case 'sunflower':
        R('#3f9a3a', hx, 8, 1, 11); R('#5ab84a', hx + 1, 13, 2, 1); R('#5ab84a', hx - 2, 11, 2, 1);
        R('#ffd84a', hx - 2, 4, 5, 4); R('#ffd84a', hx - 1, 3, 3, 6); R('#ffe880', hx - 2, 4, 1, 1); R('#6a4424', hx - 1, 5, 3, 2); break;
      default: {
        const fh = FAIR_HELD[look.held];   // a Harvest Fair pennant: a pole with a flag in the season's colours
        if (fh) { R(wood, hx, 1, 1, 21); R(woodD, hx, 1, 1, 1); R(fh.trim, hx - 5, 1, 5, 1); R(fh.main, hx - 5, 2, 5, 2); R(fh.main, hx - 4, 4, 3, 1); R(fh.trim, hx - 5, 3, 1, 1); }
        break;
      }
    }
    R(hand, ax[0], 17, 2, 2);   // the hand holds it
  }

  // --- basket of potatoes ---
  if (carry > 0) {
    const n = Math.min(3, carry);
    const spots = [[13, 13], [15, 12], [16, 14]];
    for (let i = 0; i < n; i++) { R('#c8964a', spots[i][0], spots[i][1], 2, 2); R('#e0b46a', spots[i][0], spots[i][1], 1, 1); }
    R('#8a5a34', 12, 15, 6, 4); R('#a87444', 12, 15, 6, 1); R('#6a4426', 13, 17, 4, 1);
    R(gloveCol || skin, ax[1], 15, 2, 2);
  }

  // --- prestige: halo floats above everything on the head ---
  const halo = lvlOf(look.halo, 'halo');
  if (halo >= 0) {
    const M = (x, y, w, h, l) => R(matColor(halo, x, y, l), x, y, w, h);
    // sits two pixels above whatever is on the head
    const top = { none: 0, straw: -1, cap: -1, beanie: -3, bandana: 0, cowboy: -3, sunhat: -1, tophat: -5, crown: -2, pirate: -1, chef: -6, wizard: -6, flowercrown: 1, outfit: -4,
      dragonhat: -4, earmuffs: -1, sharkhood: -6, dinohood: -4, captain: -1, fairyband: -4, acorn: -3, safari: -2, propeller: -3, rainhat: -1, visor: 2, nightcap: -3, bunnyears: -5, robohelm: -5,
      beret: -2, hardhat: -2, sombrero: -5, bowler: -3, viking: -4, gradcap: -3, sailor: -1, feathercap: -2 }[hat] ?? -1;
    const hy = Math.min(top, hs === 'mohawk' && hat === 'none' ? -3 : hs === 'bun' && hat === 'none' ? -2 : top) - 4;
    M(5, hy, 6, 1); M(4, hy + 1, 1, 1); M(11, hy + 1, 1, 1); M(5, hy + 2, 6, 1); M(6, hy, 2, 1, true);
  }

  outlineCanvas(c, BUF_W, BUF_H);

  // --- prestige layers behind the farmer: aura, then cape or wings ---
  const aura = lvlOf(look.aura, 'aura'), back = drawBack(look);
  if (aura < 0 && !back) return cv;
  const fin = document.createElement('canvas');
  fin.width = BUF_W; fin.height = BUF_H;
  const fc = fin.getContext('2d');
  if (back) fc.drawImage(back, 0, 0);
  if (aura >= 0) fc.drawImage(drawAura(back ? (() => { const t = document.createElement('canvas'); t.width = BUF_W; t.height = BUF_H; const tc = t.getContext('2d'); tc.drawImage(back, 0, 0); tc.drawImage(cv, 0, 0); return t; })() : cv, aura), 0, 0);
  fc.drawImage(cv, 0, 0);
  return fin;
}

// ---------- shop outfits ----------
// A full outfit replaces hat, shirt and overalls. Body coordinates as in buildPlayer.
const OUTFITS = {
  astronaut: { main: '#eef2f6', dark: '#b8c4d0', legs: '#eef2f6', shoes: '#8a96a4', hands: '#b8c4d0' },
  knight:    { main: '#b8c0c8', dark: '#7a8290', legs: '#b8c0c8', shoes: '#5a626e', hands: '#7a8290' },
  beekeeper: { main: '#f4f0e0', dark: '#cfc6a8', legs: '#f4f0e0', shoes: '#e8e0c8', hands: '#c89a58' },
  santa:     { main: '#d02828', dark: '#981818', legs: '#d02828', shoes: '#222222', hands: '#222222' },
  bunny:     { main: '#f8f4f6', dark: '#d8c8d0', legs: '#f8f4f6', shoes: '#f8f4f6', hands: '#f8f4f6' },
  witch:     { main: '#3a2858', dark: '#24183a', legs: '#3a2858', shoes: '#1a1a24', hands: null, robe: true },
  beach:     { main: '#20b0b0', dark: '#168888', legs: null, shoes: '#ff6a3a', hands: null, shorts: '#e0c080' },
  // won in Communes (25 and 50 weekly wins)
  champion:  { main: '#2e7a3a', dark: '#1e5a2a', legs: '#e8d8a8', shoes: '#6a4020', hands: null },
  legend:    { main: '#5a2a8a', dark: '#3e1a62', legs: '#5a2a8a', shoes: '#ffd84a', hands: null, robe: true },
  // Shop costumes (1 Jan)
  scarecrow:   { main: '#c8a050', dark: '#9a7a3a', legs: '#5a6ab0', shoes: '#6a4428', hands: '#e0c070' },
  ninja:       { main: '#2a2a3a', dark: '#1a1a24', legs: '#2a2a3a', shoes: '#1a1a24', hands: '#2a2a3a' },
  firefighter: { main: '#d8a020', dark: '#a87818', legs: '#d8a020', shoes: '#2a2a2a', hands: '#2a2a2a' },
  superhero:   { main: '#2a5ad0', dark: '#1a3a9a', legs: '#2a5ad0', shoes: '#d02828', hands: '#d02828' },
};
function drawOutfitBody(R, id, { tx, tw, ax, legs, skin }) {
  const o = OUTFITS[id];
  // legs and feet
  R(o.shorts || o.main, 4, 18, 8, 2);
  for (const [lx, lift] of legs) {
    if (o.robe) continue;
    R(o.legs || skin, lx, 20, 3, 2 - lift);
    if (id === 'beach') { R(skin, lx, 22 - lift, 3, 1); R(o.shoes, lx, 23 - lift, 3, 1); }
    else { R(o.shoes, lx, 22 - lift, 3, 2); }
  }
  if (o.robe) { R(o.main, 3, 18, 10, 4); R(o.dark, 3, 21, 10, 1); R(o.shoes, 4, 22, 3, 2); R(o.shoes, 9, 22, 3, 2); R(o.shoes, 3, 23, 1, 1); R(o.shoes, 12, 23, 1, 1); }
  // torso and arms
  R(o.main, tx, 12, tw, 6);
  R(o.main, ax[0], 12, 2, 5); R(o.main, ax[1], 12, 2, 5);
  R(o.dark, ax[0], 16, 2, 1); R(o.dark, ax[1], 16, 2, 1);
  R(o.hands || skin, ax[0], 17, 2, 2); R(o.hands || skin, ax[1], 17, 2, 2);
  switch (id) {
    case 'astronaut':
      R('#3a70b0', 6, 13, 4, 3); R('#e04a3a', 6, 13, 1, 1); R('#ffd84a', 9, 13, 1, 1); R('#6ab8f0', 7, 14, 2, 1);
      R('#8a96a4', 4, 17, 8, 1); R('#8a96a4', 4, 19, 8, 1); break;
    case 'knight':
      R('#e0e6ec', tx + 1, 13, 2, 3); R('#7a8290', 7, 12, 2, 5); R('#6a4428', 4, 17, 8, 1); R('#ffd84a', 7, 17, 2, 1);
      R('#e0e6ec', 5, 20, 1, 1); R('#e0e6ec', 10, 20, 1, 1); break;
    case 'beekeeper':
      R('#cfc6a8', 7, 12, 1, 6); R('#c89a58', 4, 17, 8, 1); break;
    case 'santa':
      R('#ffffff', 7, 12, 2, 6); R('#ffffff', tx, 17, tw, 1); R('#ffffff', ax[0], 16, 2, 1); R('#ffffff', ax[1], 16, 2, 1);
      R('#222222', 4, 15, 8, 1); R('#ffd84a', 7, 15, 2, 1); R('#ffffff', 4, 19, 8, 1); break;
    case 'bunny':
      R('#ffd0dc', 6, 13, 4, 4); R('#d8c8d0', 4, 19, 8, 1); break;
    case 'witch':
      R('#8a4ad0', tx, 15, tw, 1); R('#ffd84a', 7, 15, 2, 1); R('#24183a', tx, 12, tw, 1); break;
    case 'champion':
      for (let i = 0; i < 6; i++) R('#ffd84a', tx + i, 12 + i, 1, 1);
      R('#e8d8a8', tx, 17, tw, 1); R('#ffd84a', 9, 13, 2, 2); R('#c8962a', 10, 14, 1, 1); break;
    case 'legend':
      R('#f4f0e6', tx, 12, tw, 1); R('#f4f0e6', tx, 17, tw, 1); R('#222222', tx + 1, 12, 1, 1); R('#222222', tx + tw - 2, 17, 1, 1);
      R('#ffd84a', 7, 13, 2, 1); R('#ffd84a', 7, 15, 2, 1); R('#f4f0e6', 3, 21, 10, 1); break;
    case 'scarecrow':
      R('#c83a3a', tx + 1, 13, 2, 2); R('#5a8a3a', ax[1], 13, 2, 2); R('#8a6a3a', 4, 17, 8, 1);
      R('#f0d070', ax[0], 19, 1, 1); R('#f0d070', ax[1] + 1, 19, 1, 1); R('#f0d070', 6, 12, 1, 1); R('#f0d070', 9, 12, 1, 1);
      R('#8a94c8', 5, 20, 1, 1); R('#8a94c8', 10, 21, 1, 1); break;
    case 'ninja':
      R('#d03030', 4, 17, 8, 1); R('#3a3a4a', tx, 13, tw, 1); break;
    case 'firefighter':
      R('#e8e8e8', tx, 14, tw, 1); R('#e8e8e8', ax[0], 15, 2, 1); R('#e8e8e8', ax[1], 15, 2, 1); R('#2a2a2a', 7, 12, 2, 6);
      for (const [lx] of legs) R('#e8e8e8', lx, 21, 3, 1); break;
    case 'superhero':
      R('#d02828', ax[0] - 1, 12, 1, 9); R('#d02828', ax[1] + 2, 12, 1, 9); R('#a81818', ax[0] - 1, 20, 1, 1); R('#a81818', ax[1] + 2, 20, 1, 1);
      R('#ffd84a', 7, 13, 2, 2); R('#d02828', 7, 14, 1, 1); R('#ffd84a', 4, 17, 8, 1); break;
    case 'beach':
      for (const [x, y, col] of [[tx, 13, '#ff6a9a'], [tx + 3, 15, '#ffd84a'], [tx + tw - 2, 13, '#ff6a9a'], [ax[0], 14, '#ffd84a'], [ax[1] + 1, 13, '#ff6a9a'], [tx + 2, 13, '#ffffff']]) R(col, x, y, 1, 1);
      R('#168888', 7, 12, 2, 1); R('#c8a060', 7, 18, 2, 2); break;
    default: break;
  }
}
function drawOutfitHead(R, id, { skin }) {
  switch (id) {
    case 'astronaut': {
      const ring = '#dfe6ee';
      R('rgba(150,205,255,0.30)', 3, 0, 10, 12);
      R(ring, 4, -1, 8, 1); R(ring, 2, 0, 2, 1); R(ring, 12, 0, 2, 1); R(ring, 1, 1, 1, 10); R(ring, 14, 1, 1, 10);
      R(ring, 2, 11, 1, 1); R(ring, 13, 11, 1, 1); R('#8a96a4', 3, 11, 10, 1);
      R('#ffffff', 4, 1, 2, 1); R('#ffffff', 3, 2, 1, 2); break;
    }
    case 'knight':
      R('#b8c0c8', 3, 0, 10, 12); R('#b8c0c8', 4, -1, 8, 1); R('#e0e6ec', 4, 0, 3, 1); R('#7a8290', 3, 11, 10, 1);
      R('#2a1a10', 4, 6, 8, 1); R('#7a8290', 4, 7, 8, 1);
      R('#2a1a10', 6, 9, 1, 1); R('#2a1a10', 8, 9, 1, 1); R('#2a1a10', 10, 9, 1, 1);
      R('#d03030', 7, -4, 2, 3); R('#ff6a6a', 7, -4, 1, 1); break;
    case 'beekeeper':
      R('#e8dcb0', 4, -1, 8, 4); R('#d8c890', 0, 3, 16, 1);
      for (let y = 4; y < 12; y++) for (let x = 3; x < 13; x++) if ((x + y) % 2 === 0) R('rgba(40,40,40,0.45)', x, y, 1, 1);
      R('#ffd84a', 14, 8, 2, 2); R('#2a1a10', 14, 9, 2, 1); R('#ffffff', 14, 7, 1, 1); break;
    case 'santa':
      R('#d02828', 4, -1, 8, 3); R('#d02828', 10, -2, 3, 2); R('#d02828', 12, -1, 2, 2); R('#ffffff', 13, 0, 2, 2);
      R('#ffffff', 3, 2, 10, 2); R('#e8e8e8', 3, 3, 10, 1);
      R('#f4f4f4', 3, 9, 10, 3); R('#f4f4f4', 4, 12, 8, 1); R('#e0e0e0', 5, 9, 6, 1); break;
    case 'bunny':
      R('#f8f4f6', 4, -6, 2, 8); R('#f8f4f6', 10, -6, 2, 8); R('#ffb0c8', 5, -5, 1, 5); R('#ffb0c8', 10, -5, 1, 5);
      R('#f8f4f6', 3, 1, 10, 2); R('#ff8aa8', 7, 9, 2, 1); break;
    case 'witch': {
      const h = '#1a1a24';
      R(h, 0, 3, 16, 1); R(h, 1, 4, 14, 1);
      R(h, 4, 1, 8, 2); R(h, 5, -1, 6, 2); R(h, 6, -3, 4, 2); R(h, 7, -4, 3, 1); R(h, 8, -5, 3, 1); R(h, 10, -6, 2, 1);
      R('#8a4ad0', 4, 2, 8, 1); R('#ffd84a', 7, 2, 2, 1); break;
    }
    case 'champion':
      R('#3a8a2a', 3, 1, 2, 2); R('#6ac04a', 4, 0, 3, 1); R('#3a8a2a', 7, -1, 2, 1); R('#6ac04a', 9, 0, 3, 1); R('#3a8a2a', 11, 1, 2, 2);
      R('#ffd84a', 8, -1, 1, 1); R('#ffd84a', 4, 1, 1, 1); R('#ffd84a', 11, 1, 1, 1); break;
    case 'legend':
      R('#ffd84a', 4, 0, 8, 2); R('#ffd84a', 4, -2, 1, 2); R('#ffd84a', 7, -3, 2, 3); R('#ffd84a', 11, -2, 1, 2); R('#c8962a', 4, 1, 8, 1);
      R('#d03030', 7, 0, 2, 1); R('#3a70b0', 5, 0, 1, 1); R('#3a70b0', 10, 0, 1, 1); break;
    case 'scarecrow':
      R('#d8b060', 4, -1, 8, 3); R('#d8b060', 1, 2, 14, 1); R('#c09040', 2, 3, 12, 1); R('#8a6a3a', 4, 1, 8, 1); R('#e8c878', 5, -1, 2, 1);
      R('#f0d070', 2, 4, 1, 3); R('#f0d070', 13, 4, 1, 3); R('#f0d070', 3, 4, 1, 1); R('#f0d070', 12, 4, 1, 1);
      R('#e89a7a', 4, 9, 1, 1); R('#e89a7a', 11, 9, 1, 1); break;
    case 'ninja': {
      const m = '#2a2a3a', eye = '#2a1a12';
      R(m, 3, 0, 10, 12); R(m, 2, 3, 12, 6); R(m, 4, -1, 8, 1);
      R(skin, 4, 6, 8, 3); R(eye, 5, 7, 1, 2); R(eye, 10, 7, 1, 2);
      R('#d03030', 3, 4, 10, 1); R('#d03030', 13, 4, 2, 1); R('#d03030', 14, 5, 1, 2); R('#ff5a5a', 4, 4, 2, 1); break;
    }
    case 'firefighter':
      R('#d02828', 3, -1, 10, 4); R('#d02828', 4, -2, 8, 1); R('#ff6a6a', 5, -1, 2, 1); R('#d02828', 1, 3, 14, 1); R('#a01818', 12, 3, 3, 2);
      R('#ffd84a', 7, 0, 2, 2); R('#a01818', 3, 2, 10, 1); break;
    case 'superhero':
      R('#1a3a9a', 3, 6, 10, 3); R('#ffffff', 5, 7, 1, 2); R('#ffffff', 10, 7, 1, 2); R('#2a1a12', 5, 8, 1, 1); R('#2a1a12', 10, 8, 1, 1); break;
    case 'beach':
      R('#f0e070', 4, -1, 8, 4); R('#d8c858', 2, 3, 12, 1); R('#ff6a3a', 4, 2, 8, 1);
      R('#111111', 4, 7, 3, 2); R('#111111', 9, 7, 3, 2); R('#111111', 7, 7, 2, 1); R('#5a6a8a', 4, 7, 1, 1); R('#5a6a8a', 9, 7, 1, 1); break;
    default: break;
  }
}

// Draws the farmer with the top-left of the 16x24 body at (px, py).
export function drawPlayer(c, look, px, py, o = {}) {
  const { frame = 0, carry = 0, facing = 1, dig = 0 } = o;
  const carryN = carry > 0 ? Math.min(3, 1 + Math.floor(carry * 3)) : 0;
  const key = `${look.body}|${look.skin}|${look.hair}|${look.hairColor}|${look.hat}|${look.hatColor}|${look.shirt}|${look.pattern}|${look.overalls}|${look.length}|${look.extra}|${look.outfit}|${look.back}|${look.aura}|${look.halo}|${look.boots}|${look.gloves}|${look.belt}|${look.badge}|${look.held}|${look.noHat ? 1 : 0}|${frame}|${carryN}`;
  let cv = playerCache.get(key);
  if (!cv) {
    if (playerCache.size > 150) playerCache.clear();
    cv = buildPlayer(look, frame, carryN);
    playerCache.set(key, cv);
  }
  const x = Math.round(px), y = Math.round(py) + (dig > 0 ? 1 : 0);
  rect(c, 'rgba(0,0,0,.25)', x + 2, Math.round(py) + 23, 12, 2);
  c.save();
  c.translate(x + 8, 0);
  c.scale(facing < 0 ? -1 : 1, 1);
  c.drawImage(cv, -8 - PAD_X, y - PAD_Y);
  c.restore();
}
export const PLAYER_BOX = { w: BUF_W, h: BUF_H, padX: PAD_X, padY: PAD_Y };

// ---------- pets (16x14, facing right; 2 Jan: twice the pixels of the first 8x7 pets) ----------
// Letters are each pet's own palette; the dark outline is added around the whole sprite.
const PETS = [
  { g: ['................', '................', '................', '................', '.........HHH....', '........HHHHH...', '........HHKGHOO.', '...BB...HHHHHOO.', '..BBBBBBBHHHH...', '..BBBWWBBBBB....', '...BBBWWBBBB....', '....BBBBBBB.....', '......L..L......', '.....LL.LL......'], pal: {H: '#ffe46a', B: '#ffd84a', W: '#f0b828', K: '#1a1a1a', G: '#ffffff', O: '#ff8a2a', L: '#ff8a2a'} }, // chick
  { g: ['................', '................', '..........HHHH..', '.........HHHHHH.', '.........EEHKGHH', '.T......EEEHHHHN', 'TT......EEHHHHNN', 'T.......E.HHHMN.', 'T...BBBBBBBHH...', '.TBBBBBBBBBBB...', '..BBWWWBBBBBB...', '..BBBBBBBBBBB...', '..LL.LL...LL.LL.', '..PP.PP...PP.PP.'], pal: {E: '#6a4424', H: '#c08a50', B: '#b07a44', W: '#e8c890', T: '#b07a44', K: '#1a1a1a', G: '#ffffff', N: '#2a1a10', M: '#e87090', L: '#b07a44', P: '#6a4424'} }, // puppy
  { g: ['................', '..........E...E.', '..........EE.EE.', '..........HHHHH.', '.........HHHHHHH', '.T.......HKGHKGH', 'TT.......HHHNHHH', 'T........HHMMHH.', 'T..BBBBBBBBBHH..', 'T.BBBBBBBBBBB...', '.TBBBBBBBBBBB...', '..BBWWWWBBBBB...', '..LL.LL...LL.LL.', '..PP.PP...PP.PP.'], pal: {E: '#9a9aa8', H: '#aaaab8', B: '#9a9aa8', W: '#e8e8f0', T: '#9a9aa8', K: '#2a7a3a', G: '#ffffff', N: '#ff9ab0', M: '#e8e8f0', L: '#9a9aa8', P: '#f0f0f0'} }, // kitten
  { g: ['................', '..........EE.EE.', '..........EI.EI.', '..........EI.EI.', '..........EE.EE.', '.........HHHHHH.', '.........HHHKGHH', '.........HHHHHHN', '...BBBBBBBHHHHH.', '.TTBBBBBBBBBHH..', 'TTTBBBBBBBBBB...', '.TTBBBBBBBBBB...', '...LL.....LLL...', '..LLL.....LL....'], pal: {E: '#f4f0f2', I: '#ffc0d0', H: '#ffffff', B: '#f4f0f2', T: '#ffffff', K: '#1a1a1a', G: '#8a6a7a', N: '#ff8aa8', L: '#e8e0e4'} }, // bunny
  { g: ['................', '................', '................', '................', '...........EE...', '..........HHHHE.', '.........HHHKHHH', '.T.......HHHHHNN', 'TT.BBBBBBHHHHHNN', 'T.BBBBBBBBBHHHH.', '..BBBBBBBBBBBB..', '..BBBBBBBBBBBB..', '..LL.LL...LL.LL.', '..DD.DD...DD.DD.'], pal: {E: '#ff90a8', H: '#ffb8c8', B: '#ffa8b8', T: '#ff90a8', K: '#1a1a1a', N: '#e87090', L: '#ffa8b8', D: '#c86080'} }, // piglet
  { g: ['................', '................', '................', '................', '.........HHH....', '........HHHHH...', '........HHKGHOOO', '........HHHHHOO.', '.BB.....HHHH....', '.BBBBBBBBBBB....', '..BBBWWWBBBB....', '...BBBBBBBB.....', '.....OO.OO......', '....OOO.OOO.....'], pal: {H: '#fff08a', B: '#ffe060', W: '#f0c030', K: '#1a1a1a', G: '#ffffff', O: '#ff9a2a'} }, // duckling
  { g: ['................', '.........E...E..', '.........EI.EI..', '.........HHHHH..', '........HHHHHHH.', '........HKGHHHHH', '.........WWHHHHN', 'TT.......WWWWW..', 'TTT.BBBBBBWWW...', 'TTTBBBBBBBBBB...', 'WTTBBBBBBBBBB...', 'WW..BBWWWBBBB...', '....BB.BB..BB.BB', '....DD.DD..DD.DD'], pal: {E: '#e8782a', I: '#2a1a10', H: '#f08a3a', B: '#e8782a', W: '#fff4e8', T: '#e8782a', K: '#1a1a1a', G: '#ffffff', N: '#1a1a1a', D: '#2a1a10'} }, // foxcub
  { g: ['................', '................', '....E......E....', '....EHHHHHHE....', '....HHHHHHHH....', '...HWWHHHHWWH...', '...HWKWHHWKWH...', '...HWWHNNHWWH...', '...BBHHNNHHBB...', '...BVBFFFFBVB...', '...BVBFCFCBVB...', '....BBFFFFBB....', '.....BBBBBB.....', '.....OO..OO.....'], pal: {E: '#6a4a2a', H: '#a07a50', B: '#8a6a4a', V: '#6a4a2a', W: '#ffe8b0', K: '#1a1a1a', N: '#e8a040', F: '#e8d0a0', C: '#c8a070', O: '#e8a040'} }, // owlet
  { g: ['................', '.......EEE...EEE', '.......EIEHHHEIE', '.......EEHHHHHEE', '........HKHHHKH.', '........HHHNNHH.', '........HHHNNHH.', '.........HWWWH..', '...BBBBBBHHHH...', '..BBBBBBBBBBB...', '..BBBWWWBBBBB...', '..BBBBBBBBBBB...', '..BB.BB...BB.BB.', '..DD.DD...DD.DD.'], pal: {E: '#8a8a96', I: '#e8e8f0', H: '#a8a8b4', B: '#9a9aa6', W: '#d8d8e0', K: '#1a1a1a', N: '#2a2a30', D: '#6a6a76'} }, // koala
  { g: ['................', '..........E..E..', '..........EHHE..', '...W.....HHHHHH.', '..WWW....HKGHHHH', '.WWWWW...HHHHHNN', '.WWWWWW..HHHHHH.', 'T.WWWBBBBBHHH...', 'TT.BBBBBBBBB....', '.TBBVVVVVBBB....', '..BBVVVVVBBB....', '..BBBBBBBBBB....', '..LL.LL..LL.LL..', '..CC.CC..CC.CC..'], pal: {E: '#ffd84a', H: '#5ad07a', B: '#4ac06a', V: '#c8f0a0', W: '#8ae0a0', T: '#3aa05a', K: '#1a1a1a', G: '#ffffff', N: '#2a8a4a', L: '#3aa05a', C: '#ffffff'} }, // babydragon
  { g: ['................', '................', '..........HHHH..', '.........HHHHHH.', '.........EEHKGHH', '.T......EEEHHHHN', 'TT......EEHHHHNN', 'T.......E.HHHMN.', 'T...BBBBBBBHH...', '.TBBBBBBBBBBB...', '..BBWWWBBBBBB...', '..BBBBBBBBBBB...', '..LL.LL...LL.LL.', '..PP.PP...PP.PP.'], pal: {E: '#5a3a1a', H: '#a87848', B: '#9a6a3a', W: '#d8b088', T: '#9a6a3a', K: '#1a1a1a', G: '#ffffff', N: '#1a1a1a', M: '#e87090', L: '#9a6a3a', P: '#5a3a1a'} }, // browndog
  { g: ['................', '................', '..........HHHH..', '.........HHHSHH.', '.........EEHKGHH', '.T......EEEHHHHN', 'TT......EEHHHHNN', 'T.......E.HHHMN.', 'T...BBSSBBBHH...', '.TBBSSBBBSSBB...', '..BSSBBBBSSBB...', '..BBBBBBBBBBB...', '..LL.LL...LL.LL.', '..PP.PP...PP.PP.'], pal: {E: '#2a2a2a', H: '#ffffff', B: '#f4f4f4', S: '#2a2a2a', T: '#f4f4f4', K: '#1a1a1a', G: '#ffffff', N: '#1a1a1a', M: '#e87090', L: '#f0f0f0', P: '#c8c8c8'} }, // spottydog
  { g: ['................', '..........E...E.', '..........EE.EE.', '..........HSHSH.', '.........HHHHHHH', '.T.......HKGHKGH', 'TS.......HHHNHHH', 'T........HHMMHH.', 'S..BSBSBBSBBHH..', 'T.BBSBBSBBSBB...', '.SBBSBBSBBSBB...', '..BBWWWWBBBBB...', '..LL.LL...LL.LL.', '..PP.PP...PP.PP.'], pal: {E: '#e8902a', H: '#f0a040', B: '#e8902a', S: '#c06a18', W: '#f8e0c0', T: '#e8902a', K: '#2a7a3a', G: '#ffffff', N: '#ff9ab0', M: '#f8e0c0', L: '#e8902a', P: '#f8e0c0'} }, // gingercat
  { g: ['................', '..........E...E.', '..........EE.EE.', '..........HHHHH.', '.........HHHHHHH', '.T.......HKGHKGH', 'TT.......HHHNHHH', 'T........HHMMHH.', 'T..BBBBBBBBBHH..', 'T.BBBBBBBBBBB...', '.TBBBBBBBBBBB...', '..BBWWWWBBBBB...', '..LL.LL...LL.LL.', '..PP.PP...PP.PP.'], pal: {E: '#2a2a32', H: '#34343c', B: '#2a2a32', W: '#44444e', T: '#2a2a32', K: '#ffd84a', G: '#fff6b0', N: '#ff9ab0', M: '#44444e', L: '#2a2a32', P: '#3a3a44'} }, // blackcat
  { g: ['................', '........YY......', '.......HHHH.....', '......HHHHHH....', '......HHGKHHNN..', '......HHKKHHNNN.', '......HHHHHHNN..', '.....BBBBBBH....', '....BBWWWBBB....', '...BBWWUUWBB....', '..TTBWWUUWB.....', '.TTT.BBBBB......', 'TTT....L.L......', 'TT.....LL.LL....'], pal: {Y: '#ffd84a', H: '#e83a3a', B: '#d82a2a', W: '#3a8ae0', U: '#2a6ac0', T: '#ffd84a', N: '#f0e0c0', K: '#1a1a1a', G: '#ffffff', L: '#6a6a6a'} }, // parrot
  { g: ['................', '................', '................', '................', '................', '.....SSSSSS.....', '...SSPSSSSPSS...', '..SPPPSPPSPPPS..', '.SSPSSSPPSSSPSHH', '.SSSSPSSSSPSSHKH', '..SSSSSSSSSSSHHH', '..DDDDDDDDDDD...', '..LLL.....LLL...', '..LL.......LL...'], pal: {S: '#5a8a3a', P: '#8ab05a', D: '#3a6a2a', H: '#a8b870', K: '#1a1a1a', L: '#8a9a60'} }, // tortoise
  { g: ['................', '.........EE..EE.', '.........EWHHWE.', '........HHHHHHHH', '........HWWHHWWH', '........HKGHHKGH', '........WWWWNWWW', '.........WWWWWW.', '...BBBBBBBBHH...', 'RRBBBBBBBBBBB...', 'SSBBBBBBBBBBB...', 'RRDDDDDDDDDDD...', 'SS.DD.DD..DD.DD.', '...DD.DD..DD.DD.'], pal: {E: '#a8381e', W: '#f4f0e8', H: '#c8582e', B: '#a8402a', R: '#c8582e', S: '#6a2212', D: '#2a1a1a', K: '#1a1a1a', G: '#ffffff', N: '#1a1a1a'} }, // redpanda
  { g: ['................', '................', '.......HHHH.....', '......HHHHHH....', '......HWWKGHO...', '......HWWWWHOO..', '.....BBWWWWB....', '....BBWWWWWWB...', '....BBWWWWWWB...', '....BBWWWWWWB...', '....BBWWWWWWB...', '.....BBWWWWB....', '......BBBBB.....', '.....OOO.OOO....'], pal: {H: '#2a2a3a', B: '#2a2a3a', W: '#f4f4f4', K: '#1a1a1a', G: '#8a8aa8', O: '#ff9a2a'} }, // penguin
  { g: ['................', '................', '................', '................', '...........G.G..', '..........GHHHG.', '.........GHHHHHG', '.........HHKHHKH', 'TT.BBBBBBHHHHHHH', 'TTBBBBBBBBHHMMH.', '.TTBBBBBBBBHH...', '..TTBBBBBBBB....', '....LL...LL.....', '...LL...LL......'], pal: {G: '#d83a7a', H: '#ffb0c8', B: '#ffa0bc', K: '#1a1a1a', M: '#e86a8a', T: '#ff90b0', L: '#ff90b0'} }, // axolotl
  { g: ['................', '................', '................', '................', '....PQPQPQP.....', '...PQPQPQPQP....', '..PQPQPQPQPQFF..', '.PQPQPQPQPQFFFF.', '.QPQPQPQPQFFKGF.', '.PQPQPQPQPFFFFFN', '..PQPQPQPQFFFF..', '...PPPPPPPPFF...', '....LL....LL....', '....LL....LL....'], pal: {P: '#6a4a2a', Q: '#a8805a', F: '#f0d0a0', K: '#1a1a1a', G: '#ffffff', N: '#2a1a10', L: '#a8805a'} }, // hedgehog
  { g: ['..........E..E..', '..........EE.EE.', '.W.......HHHHHH.', 'WWW......HKGHHHH', 'WWWW.....HHHHHNN', 'WWWWW....HHHHHHH', '.WWWWW..HHHHHFF.', 'T.WWWBBBBBHHH...', 'TT.BBBBBBBBBB...', 'TTBBVVVVVVBBB...', '.TBBVVVVVVBBB...', '..BBBBBBBBBBB...', '..LL.LL...LL.LL.', '..CC.CC...CC.CC.'], pal: {E: '#ffd84a', H: '#e85a3a', B: '#d8402a', V: '#ffb040', W: '#ffb040', T: '#a82a1a', K: '#1a1a1a', G: '#ffffff', N: '#ffd84a', F: '#ff9a2a', L: '#a82a1a', C: '#ffffff'} }, // dragon
  { g: ['.......Y..Y.....', '........YYY.....', '.......HHHH.....', '......HHHHHH....', '......HHGKHHNN..', '......HHKKHHNNN.', '.R....HHHHHH....', 'RRR..BBBBBBB....', 'RYRRBBWWWWBBB...', '.RYRRBWWWWWBB...', '.RRYRRWWWWWB....', 'RYYRRRRBBBB.....', 'RRY.RR..L.L.....', '.R.....LL.LL....'], pal: {Y: '#ffe060', H: '#ff7a1a', B: '#e84a1a', W: '#ffb020', R: '#ff5a1a', N: '#ffe080', K: '#1a1a1a', G: '#ffffff', L: '#a83a10'} }, // phoenix
  { g: ['...........E....', '..........MEE...', '.WW......MHHHH..', 'WWWW.....MHKGHH.', 'WWWWW...MMHHHHHN', '.WWWWW..MHHH.HH.', '..WWWW.MHHH.....', '.T.WWWMBBBB.....', 'TT.BBBBBBBB.....', 'T.BBBBBBBBB.....', 'T.BBBBBBBBB.....', '..BBBBBBBBB.....', '..L.L....L.L....', '..F.F....F.F....'], pal: {E: '#d0d8f0', M: '#a8c8ff', H: '#ffffff', B: '#f4f4ff', W: '#c8e4ff', T: '#a8c8ff', K: '#2a2a4a', G: '#ffffff', N: '#e0c0d0', L: '#e8e8f8', F: '#a8b0c8'} }, // pegasus
  { g: ['.............Y..', '...........EY...', '..........MEE...', '.........RHHHH..', '.........MHKGHH.', '........RMHHHHHN', '........MHHH.HH.', '.T.....RHHH.....', 'TR....MBBBB.....', 'R..BBBBBBBB.....', 'T.BBBBBBBBB.....', '..BBBBBBBBB.....', '..L.L....L.L....', '..Y.Y....Y.Y....'], pal: {Y: '#ffd84a', E: '#ffe0f0', M: '#ff8ad0', R: '#b08aff', H: '#ffffff', B: '#fff4fa', T: '#ff8ad0', K: '#2a1a3a', G: '#ffffff', N: '#ffc0d8', L: '#f8e8f4'} }, // unicorn
];
const petCache = new Map();
export const PET_BOX = { w: 18, h: 16 };   // a pet's canvas: 16x14 plus the outline
function petCanvas(i) {
  let cv = petCache.get(i);
  if (cv) return cv;
  cv = document.createElement('canvas');
  cv.width = 18; cv.height = 16;
  const c = cv.getContext('2d');
  const pet = PETS[i];
  pet.g.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = pet.pal[ch] || '#000'; c.fillRect(x + 1, y + 1, 1, 1); } }));
  outlineCanvas(c, 18, 16);
  petCache.set(i, cv);
  return cv;
}
// Pet standing with its feet on y, centred on x, hopping a little. facing: 1 right, -1 left.
export function drawPet(c, val, x, y, t, facing = 1, still = false) {
  const i = lvlOf(val, 'pet');
  if (i < 0) return;
  const cv = petCanvas(i);
  const hop = still ? 0 : Math.round(Math.max(0, Math.sin(t * 5)) * 2);
  const info = petInfo(val), mythic = !!info && info.rarity === 'mythical';
  if (mythic) {   // a soft purple glow behind the pet
    const pulse = 0.14 + 0.08 * Math.sin(t * 3);
    rect(c, `rgba(190,120,255,${pulse.toFixed(2)})`, Math.round(x) - 8, Math.round(y) - 13 - hop, 17, 13);
    rect(c, `rgba(190,120,255,${(pulse + 0.06).toFixed(2)})`, Math.round(x) - 6, Math.round(y) - 15 - hop, 13, 16);
  }
  rect(c, 'rgba(0,0,0,.22)', Math.round(x) - 6, Math.round(y), 13, 1);
  c.save();
  c.translate(Math.round(x), 0);
  c.scale(facing < 0 ? -1 : 1, 1);
  c.drawImage(cv, -9, Math.round(y) - 15 - hop);
  c.restore();
  // Mythical pets (the old legendary ones, and any pet upgraded with Treats) glow purple and twinkle in gold
  if (mythic) {
    const k = Math.floor(t * 3) % 4, sx = Math.round(x) + [-7, 6, -3, 8][k], sy = Math.round(y) - 16 - hop + [0, 3, -1, 7][k];
    rect(c, '#fff6b0', sx, sy, 1, 1);
    if (Math.floor(t * 6) % 2) { const a = 'rgba(255,214,90,.7)'; rect(c, a, sx - 1, sy, 1, 1); rect(c, a, sx + 1, sy, 1, 1); rect(c, a, sx, sy - 1, 1, 1); rect(c, a, sx, sy + 1, 1, 1); }
    const k2 = (k + 2) % 4, tx = Math.round(x) + [6, -6, 7, -4][k2], ty = Math.round(y) - 14 - hop + [1, 5, 8, -1][k2];
    rect(c, '#e0b0ff', tx, ty, 1, 1);
  }
}
// ---------- Vole Patrol: holes and voles ----------
// A hole in the field (x, y = centre of its front edge)
export function drawHole(c, x, y) {
  rect(c, '#2a1a10', Math.round(x) - 5, Math.round(y) - 2, 10, 3);
  rect(c, '#3e2818', Math.round(x) - 4, Math.round(y) - 3, 8, 1);
  rect(c, '#1a0e08', Math.round(x) - 3, Math.round(y) - 1, 6, 1);
}
const VOLE = ['..E....E..', '.EBBBBBBE.', '.BBBBBBBB.', 'BBKBBBBKBB', 'BBBBNNBBBB', 'BWBBBBBBWB', '.BBBBBBBB.', '.BBBBBBBB.'];
const VOLE_PAL = { B: '#8a6448', E: '#6a4832', K: '#1a1a1a', N: '#ff9ab0', W: '#f4e8d8' };
const VOLE_GOLD = { B: '#f0b828', E: '#c8901a', K: '#1a1a1a', N: '#ff9ab0', W: '#fff4c0' };
const voleCache = {};
function voleCanvas(gold, dazed) {
  const key = `${gold ? 1 : 0}${dazed ? 1 : 0}`;
  if (voleCache[key]) return voleCache[key];
  const cv = document.createElement('canvas');
  cv.width = 12; cv.height = 10;
  const c = cv.getContext('2d'), pal = gold ? VOLE_GOLD : VOLE_PAL;
  VOLE.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    c.fillStyle = dazed && ch === 'K' ? '#ffffff' : pal[ch]; c.fillRect(x + 1, y + 1, 1, 1);
  }));
  if (dazed) { c.fillStyle = '#1a1a1a'; c.fillRect(3, 4, 1, 1); c.fillRect(9, 4, 1, 1); }   // little x eyes
  outlineCanvas(c, 12, 10);
  voleCache[key] = cv;
  return cv;
}
// A vole's head poking out of a hole. up: 0 (hidden) to 1 (all the way up). dazed: just bonked.
export function drawVole(c, x, y, up, { gold = false, dazed = false, t = 0 } = {}) {
  const cv = voleCanvas(gold, dazed), h = Math.round(10 * Math.max(0, Math.min(1, up)));
  if (h <= 0) return;
  const bx = Math.round(x) - 6, by = Math.round(y) - 1 - h;
  c.drawImage(cv, 0, 0, 12, h, bx, by, 12, h);
  drawHole(c, x, y);
  if (dazed) for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; rect(c, '#ffe07a', Math.round(x + Math.cos(a) * 6), Math.round(by - 2 + Math.sin(a) * 1.5), 1, 1); }
}
// Sparkle trail: twinkling pixels around the farmer's feet (x, y = feet centre).
export function drawTrail(c, val, x, y, t) {
  const lv = lvlOf(val, 'trail');
  if (lv < 0) return;
  for (let k = 0; k < 6; k++) {
    const ph = t * 2.2 + k * 1.7;
    const life = ph % 1;
    const sx = Math.round(x + Math.sin(k * 2.3 + Math.floor(ph) * 1.1) * 8), sy = Math.round(y - 1 - life * 6);
    c.globalAlpha = 1 - life;
    rect(c, matColor(lv, sx, sy + k, true), sx, sy, 1, 1);
    if (life < 0.4) { rect(c, matColor(lv, sx, sy + k), sx - 1, sy, 1, 1); rect(c, matColor(lv, sx, sy + k), sx + 1, sy, 1, 1); }
  }
  c.globalAlpha = 1;
}

// ---------------- Item icons (10x10) ----------------
const ICON_PAL = { k: '#2b2b2b', g: '#9a9a9a', w: '#e8e8e8', b: '#8a5a34', r: '#c0392b', y: '#f1c40f', l: '#3b8ed0', G: '#4caf50', o: '#e67e22', p: '#9b59b6', c: '#35d0c8' };
export const ICONS = {
  pitchfork: ['..g.g.g...', '..g.g.g...', '..ggggg...', '....b.....', '....b.....', '....b.....', '....b.....', '....b.....', '....b.....', '....b.....'],
  vacuum:    ['..........', '..wwwww...', '.wllllllw.', '.wllllllw.', '.wllllllw.', '..wwwww.k.', '.....k..k.', '..k..kkkk.', '.kkk......', '..........'],
  tractor:   ['..........', '....rrr...', '....rwr...', '..rrrrr...', '.rrrrrrr..', '.rrrrrrrr.', 'kkk.rrrkkk', 'kgkkrrkgkk', 'kkk...kkk.', '..........'],
  drone:     ['..........', 'k.k....k.k', 'kkkkkkkkkk', '...kkkk...', '..kllllk..', '..kllllk..', '...kkkk...', '....yy....', '..........', '..........'],
  harvester: ['..........', '...kkkk...', '..kwwwwk..', '.yyyyyyyy.', '.yyyyyyyy.', 'yyyyyyyyyy', 'yyyyyyyyyy', '.kk....kk.', 'kkkk..kkkk', '.kk....kk.'],
  quantum:   ['...pppp...', '..pppppp..', '.pppwwppp.', '.ppwwwwpp.', '.pppwwppp.', '..pppppp..', '...pppp...', '.c......c.', '..c....c..', '...cccc...'],
  robot:     ['....rr....', '....kk....', '..gggggg..', '..gcggcg..', '..gggggg..', '...gkkg...', '.gggggggg.', 'g.gyyyyg.g', '..gggggg..', '..kk..kk..'],
  satellite: ['....w.....', '....g.....', '...ggg....', 'll.gggg.ll', 'llkgwwgkll', 'll.gggg.ll', '...ggg....', '....g.....', '...y.y....', '..........'],
  teleporter:['...cccc...', '..c.ww.c..', '...cwwc...', '....ww....', '...cwwc...', '....ww....', '..pwwwwp..', '.pppppppp.', 'pkkkkkkkkp', '.pppppppp.'],
  planet:    ['...oooo...', '..oyyooo..', '.oooooooo.', 'wwwwwwwwww', '.ooobbooo.', '.oooooooo.', '..oobooo..', '...oooo...', '..........', '..........'],
  combine:   ['w.......w.', '...kkkk...', '..kcccck..', '.pppppppp.', '.pppppppp.', 'pppppppppp', 'ppwppppwpp', '.kk....kk.', 'kkkk..kkkk', '.kk..w.kk.'],
  singularity:['...pppp...', '..poooop..', '.pokkkkop.', 'pokkkkkkop', 'pokkwkkkop', 'pokkkkkkop', '.pokkkkop.', '..poooop..', '...pppp...', '..........'],
};
// Item icons are rendered once to a small canvas, then blitted.
const iconCache = new Map();
export function drawIcon(c, id, x, y, s = 1) {
  const g = ICONS[id];
  if (!g) return;
  let cv = iconCache.get(id);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = 10; cv.height = 10;
    const ic = cv.getContext('2d');
    for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) {
      const ch = g[j][i];
      if (ch !== '.') rect(ic, ICON_PAL[ch], i, j, 1, 1);
    }
    iconCache.set(id, cv);
  }
  const smooth = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(cv, Math.round(x), Math.round(y), 10 * s, 10 * s);
  c.imageSmoothingEnabled = smooth;
}

// ---------- Sorting Shed and Tractor Dash (2 Jan) ----------
// A small sprite from rows of letters and a palette ('.' is empty), with the same dark outline as the pets. Built once.
const gridCache = new Map();
function gridSprite(key, rows, pal) {
  let cv = gridCache.get(key);
  if (cv) return cv;
  const w = rows[0].length + 2, h = rows.length + 2;
  cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = pal[ch] || '#000'; c.fillRect(x + 1, y + 1, 1, 1); } }));
  outlineCanvas(c, w, h);
  gridCache.set(key, cv);
  return cv;
}
const drawGrid = (c, cv, x, y) => c.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2));
// potatoes: body P, light L, dark D
const SPUD_S = ['..LLLL...', '.LLPPPPP.', 'LPPPDPPPP', 'PPPPPPPPD', '.PPDPPPP.', '..PPPPP..'];
const SPUD_B = ['....LLLLLL....', '..LLLLPPPPPP..', '.LLLPPPPPPPPP.', 'LLPPPPPDPPPPPP', 'LPPPPPPPPPPPPP', 'PPPDPPPPPPPPDP', 'PPPPPPPPPPPPPP', '.PPPPPPPDPPPP.', '..PPPPPPPPPP..', '....PPPPPP....'];
const SPUD_PAL = {
  good: { P: '#c89a55', L: '#e3bd78', D: '#8a6a35' },
  gold: { P: '#f0b828', L: '#fff0a0', D: '#c8901a' },
  rotten: { P: '#7d8a55', L: '#9aa86c', D: '#3f4a22' },
};
// A potato on the belt, centred on (x, y). size: 0 small, 1 big. kind: 'good', 'gold' or 'rotten'. Rotten ones get flies.
export function drawSpud(c, x, y, size, kind = 'good', t = 0) {
  drawGrid(c, gridSprite(`spud${size}${kind}`, size ? SPUD_B : SPUD_S, SPUD_PAL[kind]), x, y);
  if (kind === 'rotten') {
    for (let k = 0; k < 2; k++) { const a = t * 7 + k * 3.1; rect(c, '#1a1a1a', x + Math.cos(a) * (size ? 9 : 7), y - (size ? 8 : 6) + Math.sin(a * 1.3) * 2, 1, 1); }
  } else if (kind === 'gold' && Math.floor(t * 5) % 2) { rect(c, '#ffffff', x + (size ? 5 : 3), y - (size ? 5 : 3), 1, 1); rect(c, '#ffffff', x - (size ? 6 : 4), y - 1, 1, 1); }
}
// The conveyor belt: a strip x to x + w, y to y + h, slats moving down by off pixels
export function drawBelt(c, x, y, w, h, off) {
  rect(c, '#2a1a10', x - 3, y, w + 6, h);
  rect(c, '#8a8f98', x - 2, y, 2, h); rect(c, '#8a8f98', x + w, y, 2, h);
  rect(c, '#4a4a52', x, y, w, h);
  const o = Math.floor(off) % 8;
  for (let yy = y - 8 + o; yy < y + h; yy += 8) { const y0 = Math.max(y, yy), y1 = Math.min(y + h, yy + 1); if (y1 > y0) rect(c, '#3a3a42', x, y0, w, y1 - y0); const y2 = Math.max(y, yy + 1); if (Math.min(y + h, yy + 2) > y2) rect(c, '#5a5a64', x, y2, w, 1); }
  rect(c, '#b8bcc4', x - 3, y + h - 3, w + 6, 3);   // the roller at the end
}
// A bin (front view) with a plank on the front that shows a potato: big = the big bin
export function drawBin(c, x, y, w, h, big) {
  rect(c, '#2a1a10', x, y, w, h);
  rect(c, '#1a0e08', x + 2, y + 2, w - 4, 5);                  // the dark opening
  rect(c, '#7a4e28', x + 2, y + 7, w - 4, h - 9);
  for (let yy = y + 9; yy < y + h - 2; yy += 6) rect(c, '#63401f', x + 2, yy + 3, w - 4, 1);
  rect(c, '#a87444', x + 2, y + 7, w - 4, 1);
  rect(c, '#c89a55', x + 4, y + 2, w - 8, 1);                  // potatoes heaped in the bin
  rect(c, '#e8d8b0', x + 6, y + 11, w - 12, h - 15);           // the label plank
  rect(c, '#8a5a30', x + 6, y + 11, w - 12, 1);
  drawSpud(c, x + w / 2, y + 11 + (h - 15) / 2 + 1, big ? 1 : 0);
}
// The compost pit where rotten potatoes fall
export function drawCompost(c, x, y, w, h, t = 0) {
  rect(c, '#2a1a10', x, y, w, h);
  rect(c, '#3e2a18', x + 2, y + 2, w - 4, h - 4);
  rect(c, '#5a6a32', x + 3, y + 3, w - 6, 3); rect(c, '#7d8a55', x + 5, y + 5, 6, 2); rect(c, '#3f4a22', x + w - 12, y + 6, 7, 2);
  rect(c, '#8a9a5a', x + w - 9, y + 3, 2, 2);
  if (Math.floor(t * 3) % 2) rect(c, '#9aa86c', x + 8, y - 1, 1, 1); else rect(c, '#9aa86c', x + w - 10, y - 1, 1, 1);
}
const ROCK = ['...GGGGG....', '..GLLLGGGG..', '.GLLGGGGGGG.', 'GLGGGGGDGGGG', 'GGGGGGGGGDGG', 'GGGDGGGGGGGD', '.GGGGGGGGDD.', '..DDDDDDDD..'];
const LOG = ['..DDDDDDDDDDDD.', '.DBBBBBBBBBBBBD', 'DRRRBBBBBBBBBBD', 'DRYRBBLBBBBBBBD', 'DRRRBBBBBBLBBBD', '.DBBBBBBBBBBBD.', '..DDDDDDDDDDD..'];
const PILE = ['...LPP..LPP...', '..LPPPDLPPPP..', '.DPPPPPPPDPPD.', 'LPPPLPPPPPLPPP', 'PPPPPPPPPPPPPP', '.DPPPDPPPPPDD.'];
export function drawRock(c, x, y) { drawGrid(c, gridSprite('rock', ROCK, { G: '#9a9a9a', L: '#c8c8c8', D: '#5a5a5a' }), x, y); }
export function drawLog(c, x, y) { drawGrid(c, gridSprite('log', LOG, { B: '#8a5a30', L: '#a87444', D: '#4a2e16', R: '#d9b070', Y: '#a87444' }), x, y); }
export function drawPile(c, x, y, gold = false, t = 0) {
  drawGrid(c, gridSprite(`pile${gold ? 1 : 0}`, PILE, gold ? SPUD_PAL.gold : SPUD_PAL.good), x, y);
  if (gold && Math.floor(t * 5) % 2) { rect(c, '#ffffff', x + 4, y - 4, 1, 1); rect(c, '#ffffff', x - 5, y, 1, 1); }
}
// The tractor seen from behind, centred on x with its rear wheels on y. frame (0 or 1) moves the tread. The pet sits on top.
export function drawTractor(c, x, y, frame = 0, hurt = false) {
  const key = `tractor${frame}${hurt ? 1 : 0}`;
  let cv = gridCache.get(key);
  if (!cv) {
    const T = hurt ? { R: '#ffb0a0', r: '#ff8a7a', d: '#c05a4a' } : { R: '#c0392b', r: '#e05a4a', d: '#8a2418' };
    cv = document.createElement('canvas'); cv.width = 24; cv.height = 28;
    const k = cv.getContext('2d');
    const R = (col, xx, yy, ww, hh) => { k.fillStyle = col; k.fillRect(xx, yy, ww, hh); };
    // front wheels and hood
    R('#2b2b2b', 5, 1, 3, 6); R('#2b2b2b', 16, 1, 3, 6);
    R(T.d, 9, 0, 6, 3); R(T.R, 8, 1, 8, 9); R(T.r, 9, 1, 2, 8);
    R('#9a9a9a', 14, 0, 2, 1);
    // body and seat
    R(T.R, 6, 10, 12, 13); R(T.r, 7, 10, 2, 12); R(T.d, 7, 14, 10, 1);
    // rear wheels with a moving tread
    R('#2b2b2b', 2, 10, 5, 16); R('#2b2b2b', 17, 10, 5, 16);
    for (let yy = 11 + (frame ? 3 : 0); yy < 26; yy += 6) { R('#5a5a5a', 2, yy, 5, 2); R('#5a5a5a', 17, yy, 5, 2); }
    R('#c8c8c8', 4, 15, 1, 6); R('#c8c8c8', 19, 15, 1, 6);
    R('#1a1a1a', 8, 23, 8, 2);
    outlineCanvas(k, 24, 28);
    gridCache.set(key, cv);
  }
  c.drawImage(cv, Math.round(x) - 12, Math.round(y) - 26);
}

export function drawPotato(c, x, y) {
  rect(c, '#b88840', x, y + 1, 5, 3); rect(c, '#d9a85b', x + 1, y, 3, 4); rect(c, '#b88840', x + 2, y + 2, 1, 1);
}

// ---------------- Decor ----------------
export function drawDecor(c, type, x, y, pal) {
  const R = (col, dx, dy, w, h) => rect(c, col, x + dx, y + dy, w, h);
  const [w, h] = DECOR_SIZE[type];
  R('rgba(0,0,0,.18)', 1, h - 2, w - 2, 2);
  switch (type) {
    case 'tree':
      R(pal.trunk, 8, 15, 4, 9);
      R(pal.canopy, 6, 0, 8, 2); R(pal.canopy, 3, 2, 14, 12); R(pal.canopy, 5, 14, 10, 2);
      R('rgba(255,255,255,.18)', 5, 3, 4, 2); R('rgba(0,0,0,.15)', 10, 10, 6, 4);
      break;
    case 'bush':
      R(pal.leaf2, 2, 2, 10, 7); R(pal.leaf2, 0, 4, 14, 5); R(pal.leaf, 4, 0, 6, 2); R(pal.leaf, 3, 3, 4, 2);
      R(pal.flower, 3, 5, 1, 1); R(pal.flower, 9, 6, 1, 1); break;
    case 'rock':
      R(pal.rock, 2, 1, 8, 7); R(pal.rock, 0, 3, 12, 5); R(pal.rock, 3, 0, 5, 1); R('rgba(255,255,255,.3)', 3, 2, 3, 1); R('rgba(0,0,0,.18)', 6, 6, 5, 2); break;
    case 'flowers':
      for (const fx of [1, 5, 9]) { R(pal.leaf, fx + 1, 4, 1, 4); R(pal.flower, fx, 2, 3, 3); R('#f8e060', fx + 1, 3, 1, 1); }
      break;
    case 'pond':
      R('#4a90c8', 2, 1, 22, 12); R('#4a90c8', 0, 3, 26, 8); R('#8cc8e8', 5, 4, 6, 1); R('#8cc8e8', 15, 8, 5, 1); break;
    case 'scarecrow':
      R(pal.trunk, 5, 6, 2, 16); R('#c8a050', 0, 8, 12, 2); R(pal.roof, 3, 8, 6, 6);
      R('#e0c080', 3, 1, 6, 5); R('#6a4a28', 2, 0, 8, 2); R('#222', 4, 3, 1, 1); R('#222', 7, 3, 1, 1); break;
    case 'well':
      R(pal.rock, 1, 5, 12, 9); R('#2a3a5a', 3, 7, 8, 3); R(pal.trunk, 1, 0, 2, 6); R(pal.trunk, 11, 0, 2, 6); R(pal.roof, 0, 0, 14, 2); break;
    case 'barrel':
      R('#8a5a30', 1, 0, 8, 12); R('#4a3a28', 1, 2, 8, 1); R('#4a3a28', 1, 9, 8, 1); R('#a87444', 2, 0, 6, 1); break;
    case 'hay':
      R('#e0c050', 1, 2, 14, 10); R('#e0c050', 3, 0, 10, 2); R('#b89a30', 3, 5, 10, 1); R('#b89a30', 2, 8, 12, 1); break;
    case 'stump':
      R(pal.trunk, 1, 2, 10, 7); R('#c8a070', 1, 1, 10, 3); R('#a07848', 4, 2, 4, 1); break;
    case 'mushroom':
      R('#f0e8d8', 4, 5, 2, 4); R('#d04040', 1, 1, 8, 4); R('#d04040', 2, 0, 6, 1); R('#fff', 3, 2, 1, 1); R('#fff', 6, 3, 1, 1); break;
    default: break;
  }
}

export function drawCoin(c, x, y) {
  x = Math.round(x); y = Math.round(y);
  rect(c, '#8a6a10', x - 2, y - 3, 5, 7); rect(c, '#8a6a10', x - 3, y - 2, 7, 5);
  rect(c, '#ffd84a', x - 2, y - 2, 5, 5); rect(c, '#fff3a0', x - 1, y - 2, 2, 1); rect(c, '#c8a020', x, y - 1, 1, 3);
}

// ---------------- Farmhouse ----------------
// Each new farm (map index) adds one small improvement, so the house grows with the farmer's wealth.
export const HOUSE_STEPS = [
  'Patched-up shack', 'Glass window', 'Fixed roof', 'Flower box', 'Chimney', 'Door lantern', 'Painted trim',
  'Second window', 'Stone footing', 'Porch awning', 'Weathervane', 'Golden sign', 'Gilded roof',
];
export const houseTier = (map) => Math.min(map, HOUSE_STEPS.length - 1);
// The farmhouse on a farm: automatic (one more upgrade on each new farm) or the player's own pick
// from Me > House, used on every farm. Returns [highest step allowed, picked steps or null].
export const houseFor = (s, map) => (Array.isArray(s.house) ? [houseTier(s.unlockedMax), s.house] : [houseTier(map), null]);
// Things that come in a left and a right (Me > House can show either side or both). In the picked
// list they are '1L', '1R'…; everything else is just its step number.
export const HOUSE_PAIRS = [1, 3, 5, 7]; // glass window, flower box, door lantern, shutters
// The automatic farmhouse as a picked list: the left window first, the right one with "Second window"
export function autoHouse(tier) {
  const out = [];
  for (let n = 1; n <= tier; n++) {
    if (!HOUSE_PAIRS.includes(n)) { out.push(n); continue; }
    if (n === 1) out.push('1L'); else if (n === 3) out.push('3L'); else out.push(`${n}L`, `${n}R`);
  }
  if (tier >= 7) out.push('1R', ...(tier >= 3 ? ['3R'] : []));
  return out;
}

export function drawHouse(c, p, tier, pick = null) {
  const list = pick || autoHouse(tier);
  const has = (n) => n <= tier && list.includes(n);
  const side = (n, sd) => n <= tier && list.includes(`${n}${sd}`); // sd: 'L' or 'R'
  const trim = '#f0e8d8';
  rect(c, 'rgba(0,0,0,.2)', 134, 48, 54, 4);
  // walls: rough uneven planks at first, neat boards later
  rect(c, p.wall, 136, 22, 48, 28);
  for (let i = 0; i < 6; i++) rect(c, 'rgba(0,0,0,.15)', 136 + i * 8, 22, 1, 28);
  if (!has(2)) { rect(c, 'rgba(0,0,0,.22)', 171, 24, 6, 9); rect(c, 'rgba(0,0,0,.12)', 139, 40, 7, 6); }
  if (has(8)) { rect(c, '#8a8a8a', 135, 46, 50, 4); for (let x = 136; x < 184; x += 6) rect(c, '#6a6a6a', x, 46 + ((x / 6) % 2), 4, 1); }
  if (has(6)) { rect(c, trim, 136, 22, 2, 28); rect(c, trim, 182, 22, 2, 28); }
  // chimney (behind the roof edge)
  if (has(4)) { rect(c, '#8a4a3a', 172, 6, 6, 10); rect(c, '#6a3a2a', 171, 5, 8, 2); rect(c, 'rgba(230,230,230,.6)', 174, 1, 3, 3); rect(c, 'rgba(230,230,230,.4)', 176, -1, 3, 2); }
  // roof
  const roof = has(12) ? '#d4a020' : p.roof;
  for (let row = 0; row < 14; row++) {
    const inset = Math.round((13 - row) * 1.1);
    rect(c, roof, 130 + inset, 8 + row, 60 - inset * 2, 1);
    if (row % 3 === 2) rect(c, 'rgba(0,0,0,.18)', 130 + inset, 8 + row, 60 - inset * 2, 1);
  }
  if (!has(2)) { rect(c, '#8a6a40', 142, 14, 8, 4); rect(c, '#6a4a28', 142, 14, 8, 1); rect(c, '#8a6a40', 166, 18, 6, 3); }
  if (has(6)) rect(c, trim, 130, 21, 60, 1);
  if (has(10)) { rect(c, '#3a3a3a', 159, 2, 1, 7); rect(c, '#3a3a3a', 156, 3, 7, 1); rect(c, '#d4a020', 160, 1, 3, 2); }
  // porch awning
  if (has(9)) { rect(c, p.roof, 150, 30, 20, 3); rect(c, 'rgba(0,0,0,.2)', 150, 32, 20, 1); rect(c, p.trunk, 150, 33, 1, 17); rect(c, p.trunk, 169, 33, 1, 17); }
  // door
  rect(c, '#4a2e18', 152, 34, 16, 16); rect(c, '#6a4a2a', 153, 35, 14, 15); rect(c, '#f1c40f', 164, 42, 2, 2);
  if (has(6)) { rect(c, trim, 151, 33, 18, 1); rect(c, trim, 151, 34, 1, 16); rect(c, trim, 168, 34, 1, 16); }
  // door lanterns: a matching pair on brackets either side of the door frame (on the porch posts
  // from the awning on), below the windows and flower box
  for (const [sd, bx, lx] of [['R', 169, 170], ['L', 149, 147]]) {
    if (side(5, sd)) {
      rect(c, '#3a3a3a', bx, 39, 2, 1); rect(c, '#3a3a3a', lx, 40, 3, 1);
      rect(c, '#ffd84a', lx, 41, 3, 3); rect(c, '#fff8c0', lx + 1, 42, 1, 1); rect(c, '#3a3a3a', lx, 44, 3, 1);
    }
  }
  // windows: 7x7 panes with a centred cross, the same height on both sides and mirrored around
  // the door (x 160); the shutters sit right against the panes, leaving a gap to the corner trim,
  // the porch posts and the lanterns
  const win = (x, y, shutters) => {
    rect(c, '#bfe3f0', x, y, 7, 7); rect(c, '#6a4a2a', x + 3, y, 1, 7); rect(c, '#6a4a2a', x, y + 3, 7, 1); rect(c, 'rgba(255,255,255,.6)', x + 1, y + 1, 2, 1);
    if (shutters) { rect(c, p.roof, x - 1, y, 1, 7); rect(c, p.roof, x + 7, y, 1, 7); }
  };
  if (side(1, 'L')) win(140, 28, side(7, 'L'));
  else if (!pick && tier < 1) { rect(c, '#2a1a10', 140, 29, 7, 5); rect(c, p.wall, 143, 29, 1, 5); } // the shack's boarded-up window
  if (side(1, 'R')) win(173, 28, side(7, 'R'));
  // flower box under each window (automatic: the second one comes with the second window)
  const box = (x) => { rect(c, '#7a4a28', x - 1, 36, 9, 3); rect(c, '#e85a8a', x, 35, 1, 1); rect(c, p.flower, x + 3, 35, 1, 1); rect(c, '#e85a8a', x + 6, 35, 1, 1); rect(c, '#3f9a3a', x, 36, 7, 1); };
  if (side(3, 'L')) box(140);
  if (side(3, 'R')) box(173);
  // potato sign
  // centred on the door (x 152-167) and between the roof edge (y 22) and the porch awning (y 30)
  if (has(11)) { rect(c, '#d4a020', 155, 22, 10, 8); rect(c, '#fff3a0', 155, 22, 10, 1); rect(c, 'rgba(0,0,0,.2)', 155, 29, 10, 1); }
  rect(c, '#b88840', 157, 25, 6, 3); rect(c, '#d9a85b', 158, 24, 4, 4); rect(c, '#b88840', 159, 26, 1, 1); rect(c, '#b88840', 161, 25, 1, 1);
}

// What lights up on the farmhouse at night (js/daynight.js): windows and door lanterns.
export function houseLights(tier, pick = null) {
  const list = pick || autoHouse(tier);
  const side = (n, sd) => n <= tier && list.includes(`${n}${sd}`);
  const out = [];
  if (side(1, 'L')) out.push([140, 28, 7, 7, 'win']);
  if (side(1, 'R')) out.push([173, 28, 7, 7, 'win']);
  if (side(5, 'L')) out.push([147, 41, 3, 3, 'lamp']);
  if (side(5, 'R')) out.push([170, 41, 3, 3, 'lamp']);
  return out;
}

// ---------------- Map background (cached per map) ----------------
export function renderMapBg(def, house = [houseTier(def.i), null]) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const p = def.pal, r = rng(def.seed + '-bg');
  rect(c, p.g1, 0, 0, W, H);
  for (let i = 0; i < 900; i++) rect(c, p.g2, Math.floor(r() * W), Math.floor(r() * H), 2, 1);
  for (let i = 0; i < 60; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * 62); rect(c, p.g2, x, y, 1, 3); rect(c, p.g2, x + 2, y + 1, 1, 2); }
  // path
  rect(c, 'rgba(210,180,130,.55)', 8, 56, 176, 6);
  rect(c, 'rgba(210,180,130,.55)', 152, 46, 16, 10); // door path: ends where the main path starts (y 56), so the see-through colours don't double up
  drawHouse(c, p, house[0], house[1]);
  // field
  const fx = GRID.x - 4, fy = GRID.y - 4, fw = GRID.cols * GRID.tile + 8, fh = GRID.rows * GRID.tile + 8;
  rect(c, p.soil, fx, fy, fw, fh);
  for (let rr = 0; rr < GRID.rows; rr++) rect(c, p.soil2, fx, GRID.y + rr * GRID.tile + GRID.tile - 5, fw, 3);
  // fence (left, right, bottom)
  const fenceCol = p.fence;
  for (let y = fy; y < fy + fh + 6; y += 12) { rect(c, fenceCol, 3, y, 2, 7); rect(c, fenceCol, 187, y, 2, 7); }
  rect(c, fenceCol, 3, fy + 2, 2, fh + 6); rect(c, fenceCol, 187, fy + 2, 2, fh + 6);
  for (let x = 3; x < 189; x += 12) rect(c, fenceCol, x, fy + fh + 1, 2, 5);
  rect(c, fenceCol, 3, fy + fh + 3, 186, 1);
  // static decor
  for (const d of def.decor) drawDecor(c, d.type, d.x, d.y, p);
  return cv;
}

// ---------------- Grass around the farm ----------------
// Fills the whole canvas (beyond the 192x300 farm) so there are no empty bars on any screen.
// ox/oy: where the farm sits inside this canvas.
export function renderSurround(def, cw, ch, ox, oy) {
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const c = cv.getContext('2d');
  const p = def.pal, r = rng(def.seed + '-surround');
  rect(c, p.g1, 0, 0, cw, ch);
  for (let i = 0; i < (cw * ch) / 60; i++) rect(c, p.g2, Math.floor(r() * cw), Math.floor(r() * ch), 2, 1);
  for (let i = 0; i < (cw * ch) / 700; i++) { const x = Math.floor(r() * cw), y = Math.floor(r() * ch); rect(c, p.g2, x, y, 1, 3); rect(c, p.g2, x + 2, y + 1, 1, 2); }
  // a few flowers outside the fence
  for (let i = 0; i < (cw * ch) / 2500; i++) {
    const x = Math.floor(r() * cw), y = Math.floor(r() * ch);
    if (x > ox - 4 && x < ox + W + 4 && y > oy - 4 && y < oy + H + 4) continue;
    rect(c, p.flower, x, y, 2, 2); rect(c, p.leaf, x, y + 2, 1, 2);
  }
  return cv;
}

// ---------------- Potato plot ----------------
// g: 0 (just dug) .. 1 (fully grown). sway animates the leaves.
export function drawPlot(c, cx, cy, g, pal, t) {
  if (g < 1) {
    rect(c, pal.soil2, cx - 7, cy + 2, 14, 5);
    rect(c, '#2a180e', cx - 5, cy + 3, 10, 3);
    rect(c, pal.soil2, cx - 9, cy + 6, 3, 1);
    rect(c, pal.soil2, cx + 6, cy + 1, 2, 1);
    if (g > 0.35) {
      const s = Math.round(g * 4);
      rect(c, pal.leaf, cx - 1, cy + 2 - s, 2, s);
    }
    return;
  }
  const sw = Math.round(Math.sin(t * 2 + cx * 0.7 + cy) * 0.6);
  rect(c, pal.soil2, cx - 9, cy + 3, 18, 5);
  rect(c, pal.soil, cx - 8, cy + 1, 16, 5);
  rect(c, 'rgba(255,255,255,.12)', cx - 5, cy + 1, 8, 1);
  rect(c, pal.leaf2, cx - 3 + sw, cy - 8, 6, 5);
  rect(c, pal.leaf, cx - 7 + sw, cy - 5, 6, 4);
  rect(c, pal.leaf, cx + 1 + sw, cy - 6, 6, 5);
  rect(c, pal.leaf2, cx - 1, cy - 3, 2, 5);
  rect(c, '#d9a85b', cx - 3, cy + 2, 3, 2);
}
