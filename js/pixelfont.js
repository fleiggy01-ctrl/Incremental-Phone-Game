// A 5x7 pixel font and the title-screen graphics built from it: the logo, the
// tagline sign, the Play button and the studio credit. They are drawn to canvases and shown
// as images, so they look identical on every phone, in every browser and in dark mode.

const G = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  J: ['..###', '...#.', '...#.', '...#.', '#..#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  1: ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
  2: ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '©': ['.#####.', '#.....#', '#.###.#', '#.#...#', '#.###.#', '#.....#', '.#####.'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
  ',': ['..', '..', '..', '..', '..', '.#', '#.'],
  '!': ['#', '#', '#', '#', '#', '.', '#'],
  "'": ['#', '#', '.', '.', '.', '.', '.'],
  '-': ['....', '....', '....', '####', '....', '....', '....'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  ':': ['.', '#', '.', '.', '.', '#', '.'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '♥': ['.....', '.#.#.', '#####', '#####', '.###.', '..#..', '.....'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##'],
};

// Small text drawn straight onto a canvas in the pixel font (floating numbers on the farm).
// Lowercase is drawn as uppercase. (x, y) is the centre of the baseline; returns the width.
const pixCache = new Map();
export function drawPixelText(c, text, x, y, color = '#fff', outline = '#2a1a10') {
  const key = text + color + outline;
  let cv = pixCache.get(key);
  if (!cv && !hasGlyphs(text)) {
    // other alphabets: the phone's font, small and outlined like the pixel text
    const f = 'bold 9px system-ui, "Noto Sans", sans-serif', meas = document.createElement('canvas').getContext('2d');
    meas.font = f;
    cv = document.createElement('canvas'); cv.width = Math.ceil(meas.measureText(text).width) + 4; cv.height = 13;
    const cc = cv.getContext('2d');
    cc.font = f; cc.textBaseline = 'alphabetic'; cc.lineWidth = 2.5; cc.strokeStyle = outline; cc.fillStyle = color;
    cc.strokeText(text, 2, 10); cc.fillText(text, 2, 10);
    pixCache.set(key, cv);
  }
  if (!cv) {
    const chars = [...String(text).toUpperCase()].map((ch) => G[ch] || G[' ']);
    const w = chars.reduce((a, g) => a + g[0].length + 1, 0) + 1, h = 9;
    cv = document.createElement('canvas'); cv.width = w + 1; cv.height = h;
    const cc = cv.getContext('2d');
    let px = 1;
    for (const g of chars) {
      g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '#') { cc.fillStyle = color; cc.fillRect(px + i, 1 + j, 1, 1); } }));
      px += g[0].length + 1;
    }
    // 1px outline so it reads on grass, soil and sky
    const img = cc.getImageData(0, 0, cv.width, h), d = img.data, solid = new Uint8Array(cv.width * h);
    for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;
    const [r, gg, b] = [1, 3, 5].map((k) => parseInt(outline.slice(k, k + 2), 16));
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < cv.width; xx++) {
      const i = yy * cv.width + xx;
      if (solid[i]) continue;
      if ((xx && solid[i - 1]) || (xx < cv.width - 1 && solid[i + 1]) || (yy && solid[i - cv.width]) || (yy < h - 1 && solid[i + cv.width])) { d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; }
    }
    cc.putImageData(img, 0, 0);
    if (pixCache.size > 300) pixCache.clear();
    pixCache.set(key, cv);
  }
  c.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - 8));
  return cv.width;
}

// A pixel mask (rows of 0/1) for one line of text.
// Text the pixel font can't draw (other alphabets, accents): drawn with the phone's font at the
// same height, then snapped to pixels so it still looks like pixel art.
const hasGlyphs = (text) => [...text.toUpperCase()].every((ch) => G[ch]);
function fontMask(text, h) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  const font = `bold ${h}px system-ui, "Noto Sans", sans-serif`;
  c.font = font;
  const w = Math.max(1, Math.ceil(c.measureText(text).width));
  cv.width = w; cv.height = h + Math.ceil(h * 0.3);
  c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = '#000';
  c.fillText(text, 0, h);
  const d = c.getImageData(0, 0, cv.width, cv.height).data;
  const m = Array.from({ length: cv.height }, (_, y) => Uint8Array.from({ length: w }, (_, x) => (d[(y * w + x) * 4 + 3] > 110 ? 1 : 0)));
  return { m, w, h: cv.height };
}
function lineMask(text, scale = 1, gap = 1) {
  if (!hasGlyphs(text)) return fontMask(text, Math.max(11, 7 * scale));
  const glyphs = [...text.toUpperCase()].map((ch) => G[ch] || G[' ']);
  const w = glyphs.reduce((s, g) => s + g[0].length * scale + gap * scale, -gap * scale);
  const h = 7 * scale;
  const m = Array.from({ length: h }, () => new Uint8Array(Math.max(1, w)));
  let x = 0;
  for (const g of glyphs) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < g[r].length; c++) {
      if (g[r][c] !== '#') continue;
      for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) m[r * scale + dy][x + c * scale + dx] = 1;
    }
    x += g[0].length * scale + gap * scale;
  }
  return { m, w, h };
}

// ---- helpers over masks on a canvas-sized grid ----
const grid = (w, h) => Array.from({ length: h }, () => new Uint8Array(w));
function stamp(dst, src, ox, oy) {
  for (let y = 0; y < src.length; y++) for (let x = 0; x < src[y].length; x++) if (src[y][x]) {
    const yy = y + oy, xx = x + ox;
    if (yy >= 0 && yy < dst.length && xx >= 0 && xx < dst[0].length) dst[yy][xx] = 1;
  }
}
function dilate(m, r = 1) {
  const h = m.length, w = m[0].length, out = grid(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!m[y][x]) continue;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > r + (r > 1 ? 1 : 0)) continue;
      const yy = y + dy, xx = x + dx;
      if (yy >= 0 && yy < h && xx >= 0 && xx < w) out[yy][xx] = 1;
    }
  }
  return out;
}
function paint(c, m, colorAt) {
  for (let y = 0; y < m.length; y++) for (let x = 0; x < m[y].length; x++) {
    if (!m[y][x]) continue;
    const col = colorAt(x, y);
    if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
  }
}
function canvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  return [cv, cv.getContext('2d')];
}
const OUT = '#2a1a10';

// ---- logo: chunky gold letters with a highlight, an orange 3D edge, a dark outline and a sprout ----
export function logoCanvas(text = 'Spudillion') {
  // 2x letters made bold: every stroke is thickened one pixel to the right
  const base = lineMask(text, 2, 2), w = base.w + 1, h = base.h;
  const letters = base.m.map((row) => { const r = new Uint8Array(w); for (let x = 0; x < base.w; x++) if (row[x]) { r[x] = 1; r[x + 1] = 1; } return r; });
  const PAD = 6, DEPTH = 3, W = w + PAD * 2, H = h + PAD * 2 + DEPTH + 4;
  const top = PAD + 4; // room for the sprout
  const face = grid(W, H); stamp(face, letters, PAD, top);
  const body = grid(W, H);
  for (let d = 0; d <= DEPTH; d++) stamp(body, letters, PAD, top + d);
  const outline = dilate(body, 2);
  const shadow = grid(W, H); stamp(shadow, outline, 2, 2);
  // sprout on the first letter
  const sprout = ['..LL....', '.LllL.ll', 'LlllLlll', '.LLLLlL.', '....L...', '....L...'];
  const sx = PAD + 3, sy = top - 6;
  const sproutMask = grid(W, H);
  sprout.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && sy + y >= 0) sproutMask[sy + y][sx + x] = 1; }));
  const sproutOutline = dilate(sproutMask, 1);

  const [cv, c] = canvas(W, H);
  paint(c, shadow, () => 'rgba(42,26,16,0.35)');
  paint(c, sproutOutline, () => OUT);
  paint(c, outline, () => OUT);
  paint(c, body, () => '#b4561c');
  const rows = (y) => (y - top) / (h - 1);
  paint(c, face, (x, y) => {
    const t = rows(y);
    if (y > 0 && !face[y - 1][x]) return '#fffbe0';            // highlight on top edges
    return t < 0.35 ? '#ffe680' : t < 0.7 ? '#ffd23a' : '#f5a623';
  });
  paint(c, sproutMask, (x, y) => (sprout[y - sy][x - sx] === 'l' ? '#7ed957' : '#2e8a2a'));
  return cv;
}

// ---- cream letters on a wooden board ----
// Ropes only make sense when the board hangs from something, so they are off by default.
export function signCanvas(lines, { ropes = false } = {}) {
  const masks = lines.map((l) => lineMask(l, 1, 1));
  // LH: 9 for the pixel font; taller for lines drawn with the phone's font (other alphabets)
  const tw = Math.max(...masks.map((m) => m.w)), LH = Math.max(9, ...masks.map((m) => m.h + 1));
  const W = tw + 16, H = masks.length * LH + 9, top = ropes ? 4 : 0;
  const [cv, c] = canvas(W, H + top);
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  if (ropes) {
    R(OUT, 8, 0, 3, top + 2); R(OUT, W - 11, 0, 3, top + 2); R('#c8a060', 9, 0, 1, top + 2); R('#c8a060', W - 10, 0, 1, top + 2);
  }
  // board with outline, plank lines, highlight, nails
  R(OUT, 1, top, W - 2, H); R(OUT, 0, top + 1, W, H - 2);
  R('#c47a3a', 2, top + 1, W - 4, H - 2); R('#c47a3a', 1, top + 2, W - 2, H - 4);
  R('#e8a858', 2, top + 1, W - 4, 1);
  for (let y = top + 1 + LH; y < top + H - 2; y += LH) R('#8a4a1e', 1, y, W - 2, 1);
  R('#8a4a1e', 2, top + H - 3, W - 4, 1);
  for (const x of [4, W - 6]) { R('#5a2e10', x, top + 3, 2, 2); R('#f0e0c0', x, top + 3, 1, 1); }
  // text with a dark drop shadow
  masks.forEach((mk, i) => {
    const ox = Math.floor((W - mk.w) / 2), oy = top + 4 + i * LH;
    const g = grid(W, H + top); stamp(g, mk.m, ox, oy);
    const sh = grid(W, H + top); stamp(sh, mk.m, ox + 1, oy + 1);
    paint(c, sh, () => '#5a2e10');
    paint(c, g, () => '#fff3dc');
  });
  return cv;
}

// ---- Play button ----
export function buttonCanvas(label = 'Play', pressed = false) {
  const { m, w, h } = lineMask(label, 2, 1);
  const W = w + 22, H = h + 14;
  const [cv, c] = canvas(W, H);
  const R = (col, x, y, ww, hh) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
  const off = pressed ? 2 : 0;
  R(OUT, 2, 0, W - 4, H); R(OUT, 0, 2, W, H - 4); R(OUT, 1, 1, W - 2, H - 2);
  R('#2e7a2a', 2, 2, W - 4, H - 4);                       // dark lip
  R('#5cb83c', 2, 2 + off, W - 4, H - 8);                 // face
  R('#9ae070', 3, 2 + off, W - 6, 2);                     // top highlight
  R('#9ae070', 2, 3 + off, 1, 3);
  const ox = Math.floor((W - w) / 2), oy = 4 + off;
  const g = grid(W, H); stamp(g, m, ox, oy);
  const sh = grid(W, H); stamp(sh, m, ox + 1, oy + 1);
  paint(c, dilate(g, 1), () => OUT);
  paint(c, sh, () => OUT);
  paint(c, g, (x, y) => (y < oy + 3 ? '#ffffff' : '#fff3dc'));
  return cv;
}

// ---- small credit text: cream with a dark outline ----
export function creditCanvas(lines) {
  const masks = lines.map((l) => lineMask(l, 1, 1));
  // LH: 9 for the pixel font; taller for lines drawn with the phone's font (other alphabets)
  const tw = Math.max(...masks.map((m) => m.w)), LH = Math.max(9, ...masks.map((m) => m.h + 1));
  const W = tw + 4, H = masks.length * LH + 2;
  const [cv, c] = canvas(W, H);
  masks.forEach((mk, i) => {
    const g = grid(W, H); stamp(g, mk.m, Math.floor((W - mk.w) / 2), 1 + i * LH);
    paint(c, dilate(g, 1), () => 'rgba(42,26,16,0.85)');
    paint(c, g, () => '#fff3dc');
  });
  return cv;
}
