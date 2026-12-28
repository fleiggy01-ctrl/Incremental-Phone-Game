// All art is drawn in code, pixel by pixel. No image assets.
import { W, H, GRID, DOOR, LOOK_OPTS as O, DECOR_SIZE } from './data.js';
import { rng } from './util.js';

const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

// ---------------- Farmer ----------------
export function drawPlayer(c, look, px, py, o = {}) {
  const { frame = 0, carry = 0, facing = 1, dig = 0 } = o;
  const skin = O.skin[look.skin], hair = O.hairColor[look.hairColor], hatc = O.hatColor[look.hatColor];
  const shirt = O.shirt[look.shirt], ov = O.overalls[look.overalls];
  const fem = look.body === 'female', short = look.length === 'short';
  let x = Math.round(px), y = Math.round(py) + (dig > 0 ? 1 : 0);
  c.save();
  if (facing < 0) { c.translate(x + 12, 0); c.scale(-1, 1); x = 0; }
  const R = (col, dx, dy, w, h) => rect(c, col, x + dx, y + dy, w, h);

  R('rgba(0,0,0,.25)', 1, 19, 10, 2);
  // back hair
  if (look.hair === 'long') R(hair, 2, 3, 8, 9);
  if (look.hair === 'ponytail') { R(hair, 9, 4, 2, 2); R(hair, 10, 6, 1, 4); }
  // legs
  const liftL = frame === 1 ? 1 : 0, liftR = frame === 3 ? 1 : 0;
  const leg = (dx, lift) => {
    const h = 4 - lift;
    if (short) { R(ov, dx, 15, 3, 2); R(skin, dx, 17, 3, h - 2); } else R(ov, dx, 15, 3, h);
    R('#4a3020', dx, 15 + h - 1, 3, 1);
  };
  leg(3, liftL); leg(6, liftR);
  // torso + arms
  const tx = fem ? 3 : 2, tw = fem ? 6 : 8;
  R(shirt, tx, 9, tw, 6);
  const ax = fem ? [1, 9] : [0, 10];
  R(shirt, ax[0], 9, 2, 5); R(shirt, ax[1], 9, 2, 5);
  R(skin, ax[0], 14, 2, 1); R(skin, ax[1], 14, 2, 1);
  // overalls
  R(ov, tx, 14, tw, 2);
  R(ov, 4, 11, 4, 3);
  R(ov, 3, 9, 1, 2); R(ov, 8, 9, 1, 2);
  R('#f1c40f', 3, 11, 1, 1); R('#f1c40f', 8, 11, 1, 1);
  // head
  R(skin, 3, 3, 6, 6);
  R('#222', 4, 5, 1, 1); R('#222', 7, 5, 1, 1);
  R('#b5654a', 5, 7, 2, 1);
  if (fem) { R('#e8908c', 3, 6, 1, 1); R('#e8908c', 8, 6, 1, 1); R('#222', 4, 4, 1, 1); R('#222', 7, 4, 1, 1); }
  // front hair
  switch (look.hair) {
    case 'short': R(hair, 3, 2, 6, 2); R(hair, 2, 3, 1, 3); R(hair, 9, 3, 1, 3); break;
    case 'long': case 'ponytail': R(hair, 3, 2, 6, 2); R(hair, 2, 3, 1, 3); R(hair, 9, 3, 1, 3); break;
    case 'bun': R(hair, 3, 2, 6, 2); R(hair, 2, 3, 1, 3); R(hair, 9, 3, 1, 3); R(hair, 4, 0, 4, 2); break;
    case 'curly': R(hair, 2, 1, 8, 3); R(hair, 2, 4, 1, 3); R(hair, 9, 4, 1, 3); break;
    case 'mohawk': R(hair, 5, 0, 2, 3); R(hair, 5, 2, 2, 1); break;
    default: break;
  }
  // hat
  switch (look.hat) {
    case 'straw': R('#e8c860', 0, 2, 12, 1); R('#d4a830', 3, 0, 6, 2); R(hatc, 3, 1, 6, 1); break;
    case 'cap': R(hatc, 3, 1, 6, 2); R(hatc, 8, 3, 3, 1); R('rgba(0,0,0,.25)', 8, 3, 3, 1); break;
    case 'cowboy': R('#7a5230', 0, 2, 12, 1); R('#8a6038', 3, -1, 6, 3); R(hatc, 3, 1, 6, 1); break;
    case 'beanie': R(hatc, 3, 1, 6, 2); R(hatc, 2, 3, 8, 1); R('#fff', 5, 0, 2, 1); break;
    case 'bandana': R(hatc, 3, 2, 6, 1); R(hatc, 9, 2, 2, 2); break;
    default: break;
  }
  // basket
  if (carry > 0) {
    R('#8a5a34', -5, 12, 6, 4); R('#a87444', -5, 12, 6, 1);
    const n = Math.min(3, 1 + Math.floor(carry * 3));
    for (let i = 0; i < n; i++) R('#d9a85b', -4 + i * 2, 10 + (i % 2), 2, 2);
  }
  c.restore();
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
};
export function drawIcon(c, id, x, y, s = 1) {
  const g = ICONS[id];
  if (!g) return;
  for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) {
    const ch = g[j][i];
    if (ch !== '.') rect(c, ICON_PAL[ch], x + i * s, y + j * s, s, s);
  }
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

export function drawOpenedSecret(c, o, pal) {
  const x = o.x + o.w / 2, y = o.y + o.h - 4;
  rect(c, pal.soil2, x - 7, y, 14, 5);
  rect(c, '#2a180e', x - 5, y + 1, 10, 3);
  rect(c, '#c8902a', x - 4, y - 3, 8, 5);
  rect(c, '#ffd84a', x - 4, y - 3, 8, 1);
  rect(c, '#f4f0b0', x - 1, y - 1, 2, 2);
}

export function drawSparkle(c, x, y, t) {
  const r = t < 0.5 ? 1 + Math.round(t * 6) : 1 + Math.round((1 - t) * 6);
  rect(c, '#fff8c0', x - r, y, r * 2 + 1, 1);
  rect(c, '#fff8c0', x, y - r, 1, r * 2 + 1);
  rect(c, '#ffffff', x, y, 1, 1);
}

// ---------------- Map background (cached per map) ----------------
export function renderMapBg(def) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const p = def.pal, r = rng(def.seed + '-bg');
  rect(c, p.g1, 0, 0, W, H);
  for (let i = 0; i < 900; i++) rect(c, p.g2, Math.floor(r() * W), Math.floor(r() * H), 2, 1);
  for (let i = 0; i < 60; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * 62); rect(c, p.g2, x, y, 1, 3); rect(c, p.g2, x + 2, y + 1, 1, 2); }
  // path
  rect(c, 'rgba(210,180,130,.55)', 8, 56, 176, 6);
  rect(c, 'rgba(210,180,130,.55)', 152, 46, 16, 12);
  // storehouse
  rect(c, 'rgba(0,0,0,.2)', 134, 48, 54, 4);
  rect(c, p.wall, 136, 22, 48, 28);
  for (let i = 0; i < 6; i++) rect(c, 'rgba(0,0,0,.15)', 136 + i * 8, 22, 1, 28);
  for (let row = 0; row < 14; row++) {
    const inset = Math.round((13 - row) * 1.1);
    rect(c, p.roof, 130 + inset, 8 + row, 60 - inset * 2, 1);
    if (row % 3 === 2) rect(c, 'rgba(0,0,0,.18)', 130 + inset, 8 + row, 60 - inset * 2, 1);
  }
  rect(c, '#4a2e18', 152, 34, 16, 16); rect(c, '#6a4a2a', 153, 35, 14, 15); rect(c, '#f1c40f', 164, 42, 2, 2);
  rect(c, '#bfe3f0', 140, 28, 8, 8); rect(c, '#6a4a2a', 143, 28, 1, 8); rect(c, '#6a4a2a', 140, 31, 8, 1);
  drawPotato(c, 157, 26);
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
