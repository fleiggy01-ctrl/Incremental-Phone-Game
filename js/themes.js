// Seasonal farm themes from the shop: decorations drawn over the farm in game coordinates.
// back: on the ground (under animals and the farmer). front: in the air and an overall tint.
import { rng } from './util.js?v=19';

let key = '', items = [], flakes = [], flyers = [];

// Pick free spots: inside the visible area, outside the field, house, farmer and decor boxes.
function spots(r, n, bounds, blocked, size) {
  const out = [];
  for (let tries = 0; out.length < n && tries < n * 40; tries++) {
    const x = bounds.x0 + r() * (bounds.x1 - bounds.x0), y = bounds.y0 + r() * (bounds.y1 - bounds.y0);
    const box = { x0: x - size, y0: y - size, x1: x + size, y1: y + size };
    if (blocked.some((b) => !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1))) continue;
    if (out.some((o) => Math.abs(o.x - x) < size * 2 && Math.abs(o.y - y) < size * 2)) continue;
    out.push({ x: Math.round(x), y: Math.round(y), k: r() });
  }
  return out;
}

// bounds: visible game area { x0, x1, y0, y1 }; blocked: boxes to keep clear
export function setupTheme(theme, seed, bounds, blocked) {
  const k = `${theme}|${seed}|${Math.round(bounds.x0)}|${Math.round(bounds.y1)}`;
  if (k === key) return;
  key = k;
  const r = rng(`${seed}-theme-${theme}`);
  items = []; flakes = []; flyers = [];
  if (theme === 'christmas') {
    items = spots(r, 22, bounds, blocked, 4).map((s) => ({ ...s, kind: 'snow' }));
    const tree = spots(r, 1, { ...bounds, y0: 8, y1: 56 }, blocked, 9)[0];
    if (tree) items.push({ ...tree, kind: 'pine' });
    for (let i = 0; i < 46; i++) flakes.push({ x: bounds.x0 + r() * (bounds.x1 - bounds.x0), y: bounds.y0 + r() * (bounds.y1 - bounds.y0), v: 6 + r() * 8, d: r() * 6 });
  } else if (theme === 'easter') {
    items = [...spots(r, 26, bounds, blocked, 3).map((s) => ({ ...s, kind: 'egg' })), ...spots(r, 26, bounds, blocked, 2).map((s) => ({ ...s, kind: 'bloom' }))];
  } else if (theme === 'halloween') {
    items = spots(r, 8, bounds, blocked, 5).map((s) => ({ ...s, kind: 'pumpkin' }));
    for (let i = 0; i < 3; i++) flyers.push({ cx: 150 + r() * 30, cy: 6 + r() * 14, rx: 14 + r() * 18, ry: 4 + r() * 5, sp: 0.8 + r() * 0.6, ph: r() * 6, kind: 'bat' });
  } else if (theme === 'summer') {
    items = [...spots(r, 20, bounds, blocked, 4).map((s) => ({ ...s, kind: 'sunflower' })), ...spots(r, 16, bounds, blocked, 2).map((s) => ({ ...s, kind: 'daisy' }))];
    for (let i = 0; i < 4; i++) flyers.push({ cx: bounds.x0 + r() * (bounds.x1 - bounds.x0), cy: 10 + r() * 40, rx: 10 + r() * 20, ry: 6 + r() * 8, sp: 0.4 + r() * 0.4, ph: r() * 6, kind: 'butterfly', col: ['#ff7aa0', '#7ec8f0', '#ffd84a', '#c88af0'][i] });
  }
}

const EGG = ['#ff9ac0', '#9ad0ff', '#ffe07a', '#b8f0a0', '#d8b0ff'];
export function drawThemeBack(c, theme, time) {
  if (!theme || theme === 'none') return;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  if (theme === 'christmas') {
    // snow on the farmhouse roof and along the fence top
    for (let row = 0; row < 4; row++) { const inset = Math.round((13 - row) * 1.1); R('#ffffff', 130 + inset, 8 + row, 60 - inset * 2, 1); }
    R('#f4f8ff', 129, 21, 62, 1);
  }
  for (const it of items) {
    const { x, y, k } = it;
    switch (it.kind) {
      case 'snow': R('#ffffff', x - 3, y, 7, 2); R('#ffffff', x - 2, y - 1, 5, 1); R('#dfe8f4', x - 3, y + 2, 7, 1); break;
      case 'pine':
        R('#2e7a2a', x - 1, y - 14, 3, 2); R('#2e7a2a', x - 3, y - 12, 7, 3); R('#2e7a2a', x - 5, y - 9, 11, 4); R('#2e7a2a', x - 7, y - 5, 15, 4);
        R('#ffffff', x - 1, y - 14, 3, 1); R('#ffffff', x - 4, y - 9, 3, 1); R('#ffffff', x + 2, y - 5, 4, 1);
        R('#6b4423', x - 1, y - 1, 3, 3); R('#ffd84a', x, y - 16, 1, 2);
        for (const [dx, dy, col] of [[-2, -11, '#e04040'], [2, -8, '#4a8ae0'], [-4, -4, '#ffd84a'], [4, -3, '#e04040'], [0, -6, '#ffd84a']]) R(col, x + dx, y + dy, 1, 1);
        break;
      case 'egg': {
        const col = EGG[Math.floor(k * EGG.length)];
        R('#2a1a10', x - 2, y - 6, 5, 1); R('#2a1a10', x - 3, y - 5, 7, 5); R('#2a1a10', x - 2, y, 5, 1);
        R(col, x - 1, y - 5, 3, 1); R(col, x - 2, y - 4, 5, 4); R(col, x - 1, y, 3, 1);
        R('#ffffff', x - 2, y - 3, 5, 1); R(EGG[(Math.floor(k * EGG.length) + 2) % EGG.length], x - 2, y - 1, 5, 1); R('rgba(0,0,0,0.15)', x - 2, y + 1, 5, 1);
        break;
      }
      case 'bloom': R('#3f9a3a', x, y - 1, 1, 3); R(k < 0.5 ? '#ffb0d0' : '#d8b0ff', x - 1, y - 3, 3, 2); R('#ffe07a', x, y - 3, 1, 1); break;
      case 'pumpkin': {
        R('#3f7a2a', x, y - 7, 1, 2);
        R('#e8781a', x - 3, y - 5, 7, 5); R('#e8781a', x - 4, y - 4, 9, 3); R('#b8560e', x - 1, y - 5, 1, 5); R('#b8560e', x + 1, y - 5, 1, 5);
        const glow = 0.75 + 0.25 * Math.sin(time * 6 + k * 10);
        R(`rgba(255,220,80,${glow.toFixed(2)})`, x - 2, y - 4, 1, 1); R(`rgba(255,220,80,${glow.toFixed(2)})`, x + 2, y - 4, 1, 1);
        R(`rgba(255,220,80,${glow.toFixed(2)})`, x - 2, y - 2, 5, 1);
        break;
      }
      case 'daisy': R('#ffffff', x - 1, y - 2, 3, 1); R('#ffffff', x, y - 3, 1, 3); R('#ffd23a', x, y - 2, 1, 1); break;
      case 'sunflower':
        R('#3f9a3a', x, y - 8, 1, 8); R('#3f9a3a', x - 2, y - 4, 2, 1); R('#3f9a3a', x + 1, y - 5, 2, 1);
        R('#ffd23a', x - 2, y - 12, 5, 5); R('#ffd23a', x - 3, y - 11, 7, 3); R('#6a4020', x - 1, y - 11, 3, 3);
        break;
      default: break;
    }
  }
}

export function drawThemeFront(c, theme, time, dt, bounds) {
  if (!theme || theme === 'none') return;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  if (theme === 'christmas') {
    // twinkling lights along the eave
    const cols = ['#e04040', '#40c040', '#ffd84a', '#4a8ae0'];
    for (let i = 0, x = 131; x < 190; x += 4, i++) {
      const on = Math.floor(time * 2 + i) % 3 !== 0;
      R(on ? cols[i % 4] : '#5a5a5a', x, 22, 1, 1);
    }
    for (const f of flakes) {
      f.y += f.v * dt; f.x += Math.sin(time + f.d) * 4 * dt;
      if (f.y > bounds.y1) { f.y = bounds.y0 - 2; f.x = bounds.x0 + Math.random() * (bounds.x1 - bounds.x0); }
      R('#ffffff', f.x, f.y, 1, 1);
    }
  } else if (theme === 'halloween') {
    c.fillStyle = 'rgba(70,24,100,0.20)';
    c.fillRect(bounds.x0, bounds.y0, bounds.x1 - bounds.x0, bounds.y1 - bounds.y0);
    for (const b of flyers) {
      const t = time * b.sp + b.ph, x = b.cx + Math.cos(t) * b.rx, y = b.cy + Math.sin(t * 2) * b.ry, up = Math.floor(time * 10 + b.ph) % 2;
      R('#1a1420', x - 1, y, 3, 2);
      if (up) { R('#1a1420', x - 4, y - 1, 3, 1); R('#1a1420', x + 2, y - 1, 3, 1); } else { R('#1a1420', x - 4, y + 1, 3, 1); R('#1a1420', x + 2, y + 1, 3, 1); }
    }
  } else if (theme === 'summer') {
    c.fillStyle = 'rgba(255,200,90,0.07)';
    c.fillRect(bounds.x0, bounds.y0, bounds.x1 - bounds.x0, bounds.y1 - bounds.y0);
    for (const b of flyers) {
      const t = time * b.sp + b.ph, x = b.cx + Math.cos(t) * b.rx, y = b.cy + Math.sin(t * 1.7) * b.ry, open = Math.floor(time * 8 + b.ph) % 2;
      R('#2a1a10', x, y, 1, 2);
      if (open) { R(b.col, x - 2, y - 1, 2, 2); R(b.col, x + 1, y - 1, 2, 2); } else { R(b.col, x - 1, y - 1, 1, 2); R(b.col, x + 1, y - 1, 1, 2); }
    }
  }
}
