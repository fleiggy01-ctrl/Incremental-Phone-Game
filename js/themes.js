// Farm themes from the shop: decorations drawn over the farm in game coordinates.
// Each theme is data: what to scatter on the ground, what happens in the sky, an optional tint,
// and optionally which animals replace the cows, sheep and hens (see life.js).
// back: on the ground (under animals and the farmer). front: in the air and an overall tint.
import { rng } from './util.js?v=80';
import { FAIR_THEME_DEFS } from './data.js?v=80';

// items: [kind, count, size, where] (where: 'ground' anywhere free, 'top' upper farm only)
// sky: { flakes, stars, petals, rain, fireflies } ; flyers: [[kind, count]] ; tint: css colour over everything
export const THEME_DEFS = {
  christmas: { items: [['snow', 22, 4], ['pine', 1, 9, 'top']], sky: { flakes: 46 }, roofSnow: true, eaveLights: true },
  easter: { items: [['egg', 26, 3], ['bloom', 26, 2]] },
  halloween: { items: [['pumpkin', 8, 5]], flyers: [['bat', 3]], tint: 'rgba(70,24,100,0.20)' },
  summer: { items: [['sunflower', 20, 4], ['daisy', 16, 2]], flyers: [['butterfly', 4]], tint: 'rgba(255,200,90,0.07)' },
  space: {
    items: [['crater', 10, 4], ['moonrock', 8, 3], ['rocket', 1, 9, 'top'], ['planet', 1, 8, 'sky']],
    sky: { stars: 40 }, flyers: [['ufo', 1]], tint: 'rgba(30,18,90,0.30)',
    animals: { cow: 'mooncow', sheep: 'moonsheep', hen: 'alien', brownhen: 'alien' },
  },
  castle: {
    items: [['banner', 5, 5], ['wall', 4, 7], ['torch', 4, 3], ['shield', 3, 4]],
    tint: 'rgba(60,50,40,0.08)', animals: { cow: 'horse' },
  },
  bees: {
    items: [['hive', 5, 5], ['honeypot', 4, 3], ['wildflower', 26, 2]],
    flyers: [['bee', 9]], tint: 'rgba(255,210,80,0.06)',
  },
  // ---- daily shop themes ----
  lunar: { items: [['lantern', 6, 4], ['plumtree', 2, 7], ['goldcoin', 10, 2]], sky: { petals: 18, petalCol: ['#ffb0c8', '#ffffff'] }, flyers: [['skylantern', 4]], tint: 'rgba(255,60,40,0.06)', animals: { cow: 'ox', hen: 'goldhen', brownhen: 'goldhen' } },
  solstice: { items: [['snow', 18, 4], ['pine', 2, 9, 'top'], ['candle', 6, 2]], sky: { flakes: 30, aurora: true }, tint: 'rgba(20,30,90,0.22)', roofSnow: true, animals: { cow: 'reindeer', hen: 'penguin', brownhen: 'penguin' } },
  shark: { items: [['pool', 3, 6], ['umbrella', 3, 5], ['shell', 10, 2]], tint: 'rgba(60,160,220,0.06)', animals: { cow: 'turtle', sheep: 'seal', hen: 'crab', brownhen: 'crab' } },
  dino: { items: [['volcano', 1, 7, 'top'], ['fern', 12, 3], ['dinoegg', 6, 2]], tint: 'rgba(255,140,40,0.05)', animals: { cow: 'bronto', sheep: 'trike', hen: 'raptor', brownhen: 'raptor' } },
  piratecove: { items: [['palm', 3, 6], ['chest', 3, 4], ['anchor', 3, 3], ['shell', 6, 2]], tint: 'rgba(255,220,140,0.06)', animals: { hen: 'parrot', brownhen: 'parrot', sheep: 'goat' } },
  fairy: { items: [['glowshroom', 12, 2], ['toadstool', 3, 5]], sky: { fireflies: 18 }, tint: 'rgba(120,60,180,0.12)', animals: { cow: 'unicorn', sheep: 'pastelsheep', hen: 'bunny', brownhen: 'bunny' } },
  harvest: { items: [['bale', 4, 6], ['applecrate', 4, 4], ['gourd', 8, 3]], sky: { leaves: 24 }, tint: 'rgba(255,150,40,0.07)', animals: { hen: 'turkey', brownhen: 'turkey' } },
  safari: { items: [['palm', 3, 6], ['tallgrass', 14, 3], ['moonrock', 4, 3]], tint: 'rgba(255,200,90,0.07)', animals: { cow: 'elephant', sheep: 'zebra', hen: 'toucan', brownhen: 'toucan' } },
  sweets: { items: [['lollipop', 6, 3], ['candycane', 6, 3], ['gumdrop', 10, 2], ['cupcake', 4, 3]], tint: 'rgba(255,120,200,0.07)', animals: { cow: 'strawcow', sheep: 'candysheep', hen: 'pastelhen', brownhen: 'pastelhen' } },
  rainbow: { items: [['rainbowarc', 1, 10, 'sky'], ['puddle', 8, 5], ['umbrella', 3, 5], ['bloom', 10, 2]], sky: { rain: 50 }, tint: 'rgba(80,100,140,0.12)', animals: { hen: 'duck', brownhen: 'duck' } },
  desert: { items: [['cactus', 8, 4], ['dune', 4, 7], ['palm', 2, 6], ['oasis', 1, 6]], tint: 'rgba(255,200,120,0.12)', animals: { cow: 'camel', sheep: 'goat' } },
  moonlit: { items: [['moon', 1, 8, 'sky'], ['lantern', 4, 4], ['glowshroom', 6, 2]], sky: { stars: 34, fireflies: 14 }, tint: 'rgba(20,20,70,0.34)', animals: { hen: 'owl', brownhen: 'owl', sheep: 'sleepysheep' } },
  blossom: { items: [['cherrytree', 3, 7], ['tulip', 16, 2]], sky: { petals: 30, petalCol: ['#ffc0d8', '#ffe0ec'] }, animals: { sheep: 'lamb', hen: 'bunny', brownhen: 'bunny' } },
  robots: { items: [['gear', 6, 3], ['solarpanel', 3, 6], ['antenna', 3, 4]], flyers: [['drone', 2]], tint: 'rgba(60,255,220,0.06)', animals: { cow: 'robocow', sheep: 'robosheep', hen: 'robohen', brownhen: 'robohen' } },
};
// Harvest Fair season themes: mixes of decorations and weather the themes above already draw (data.js)
Object.assign(THEME_DEFS, FAIR_THEME_DEFS);
export const themeAnimals = (theme) => (THEME_DEFS[theme] && THEME_DEFS[theme].animals) || null;

let key = '', items = [], flakes = [], flyers = [], aurora = false;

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

const BUTTERFLY = ['#ff7aa0', '#7ec8f0', '#ffd84a', '#c88af0'];
// bounds: visible game area { x0, x1, y0, y1 }; blocked: boxes to keep clear
export function setupTheme(theme, seed, bounds, blocked) {
  const k = `${theme}|${seed}|${Math.round(bounds.x0)}|${Math.round(bounds.y1)}`;
  if (k === key) return;
  key = k;
  const def = THEME_DEFS[theme];
  items = []; flakes = []; flyers = [];
  if (!def) return;
  const r = rng(`${seed}-theme-${theme}`);
  const W = bounds.x1 - bounds.x0, H = bounds.y1 - bounds.y0;
  for (const [kind, n, size, where] of def.items || []) {
    if (where === 'sky') { items.push({ kind, x: Math.round(bounds.x0 + 12 + r() * 40), y: Math.round(8 + r() * 8), k: r() }); continue; }
    const area = where === 'top' ? { ...bounds, y0: 8, y1: 56 } : bounds;
    items.push(...spots(r, n, area, blocked, size).map((s) => ({ ...s, kind })));
  }
  // things lower on screen are drawn later so they overlap correctly
  items.sort((a, b) => (a.kind === 'planet' ? -1 : b.kind === 'planet' ? 1 : a.y - b.y));
  const sky = def.sky || {};
  const scatter = (n, extra) => { for (let i = 0; i < n; i++) flakes.push({ x: bounds.x0 + r() * W, y: bounds.y0 + r() * H, v: 6 + r() * 8, d: r() * 6, ...extra(i) }); };
  if (sky.flakes) scatter(sky.flakes, () => ({ kind: 'flake' }));
  if (sky.stars) scatter(sky.stars, () => ({ kind: 'star', y: bounds.y0 + r() * Math.min(H, 70) }));
  if (sky.petals) scatter(sky.petals, (i) => ({ kind: 'petal', col: sky.petalCol[i % sky.petalCol.length], v: 4 + r() * 5 }));
  if (sky.leaves) scatter(sky.leaves, (i) => ({ kind: 'leaf', col: ['#e8782a', '#d0502a', '#e8b020'][i % 3], v: 5 + r() * 6 }));
  if (sky.rain) scatter(sky.rain, () => ({ kind: 'rain', v: 70 + r() * 30 }));
  if (sky.fireflies) scatter(sky.fireflies, () => ({ kind: 'firefly', y: 20 + r() * (H - 30) }));
  aurora = !!sky.aurora;
  for (const [kind, n] of def.flyers || []) for (let i = 0; i < n; i++) {
    const f = { kind, ph: r() * 6, col: BUTTERFLY[i % BUTTERFLY.length] };
    if (kind === 'bat') Object.assign(f, { cx: 150 + r() * 30, cy: 6 + r() * 14, rx: 14 + r() * 18, ry: 4 + r() * 5, sp: 0.8 + r() * 0.6 });
    else if (kind === 'ufo') Object.assign(f, { cx: bounds.x0 + W / 2, cy: 12, rx: W / 2 - 14, ry: 4, sp: 0.25 });
    else if (kind === 'skylantern') Object.assign(f, { x: bounds.x0 + r() * W, y: bounds.y0 + r() * H, sp: 3 + r() * 3 });
    else if (kind === 'drone') Object.assign(f, { cx: bounds.x0 + W / 2, cy: 16 + r() * 20, rx: W / 2 - 20, ry: 6, sp: 0.5 + r() * 0.3 });
    else if (kind === 'bee') Object.assign(f, { cx: bounds.x0 + r() * W, cy: 30 + r() * (H - 40), rx: 6 + r() * 12, ry: 4 + r() * 8, sp: 1.6 + r() * 1.4 });
    else Object.assign(f, { cx: bounds.x0 + r() * W, cy: 10 + r() * 40, rx: 10 + r() * 20, ry: 6 + r() * 8, sp: 0.4 + r() * 0.4 });
    flyers.push(f);
  }
}

const EGG = ['#ff9ac0', '#9ad0ff', '#ffe07a', '#b8f0a0', '#d8b0ff'];
function drawItem(R, it, time) {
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
      const glow = (0.75 + 0.25 * Math.sin(time * 6 + k * 10)).toFixed(2);
      R(`rgba(255,220,80,${glow})`, x - 2, y - 4, 1, 1); R(`rgba(255,220,80,${glow})`, x + 2, y - 4, 1, 1); R(`rgba(255,220,80,${glow})`, x - 2, y - 2, 5, 1);
      break;
    }
    case 'daisy': R('#ffffff', x - 1, y - 2, 3, 1); R('#ffffff', x, y - 3, 1, 3); R('#ffd23a', x, y - 2, 1, 1); break;
    case 'sunflower':
      R('#3f9a3a', x, y - 8, 1, 8); R('#3f9a3a', x - 2, y - 4, 2, 1); R('#3f9a3a', x + 1, y - 5, 2, 1);
      R('#ffd23a', x - 2, y - 12, 5, 5); R('#ffd23a', x - 3, y - 11, 7, 3); R('#6a4020', x - 1, y - 11, 3, 3);
      break;
    // ---- Space Farm ----
    case 'crater': R('#6a6a8a', x - 3, y - 1, 7, 2); R('#4a4a6a', x - 2, y - 1, 5, 1); R('#8a8aa8', x - 3, y + 1, 7, 1); break;
    case 'moonrock': R('#8a8aa0', x - 2, y - 3, 4, 3); R('#a8a8c0', x - 1, y - 3, 2, 1); R('#5a5a78', x - 2, y - 1, 4, 1); break;
    case 'rocket':
      R('#e8ecf4', x - 2, y - 14, 5, 12); R('#e8ecf4', x - 1, y - 16, 3, 2); R('#e04040', x, y - 18, 1, 2); R('#e04040', x - 1, y - 16, 3, 1);
      R('#6ab8f0', x - 1, y - 11, 3, 3); R('#3a70b0', x, y - 10, 1, 1);
      R('#e04040', x - 4, y - 5, 2, 4); R('#e04040', x + 3, y - 5, 2, 4); R('#8a96a4', x - 1, y - 2, 3, 2);
      if (Math.floor(time * 6) % 2) R('#ffd84a', x, y, 1, 1);
      break;
    case 'planet':
      R('#f0a060', x - 4, y - 4, 9, 9); R('#f0a060', x - 5, y - 2, 11, 5); R('#c87840', x - 3, y, 7, 1); R('#ffd0a0', x - 2, y - 3, 3, 1);
      R('#e8d8ff', x - 8, y + 1, 17, 1); R('#c8b8f0', x - 7, y + 2, 2, 1); R('#c8b8f0', x + 6, y, 2, 1);
      break;
    // ---- Castle Farm ----
    case 'banner': {
      const col = ['#d03040', '#3a6ad0', '#e8b020'][Math.floor(k * 3)], wave = Math.floor(time * 3 + k * 6) % 2;
      R('#6a4a2a', x, y - 13, 1, 13); R('#ffd84a', x, y - 14, 1, 1);
      R(col, x + 1, y - 12, 5, 6); R(col, x + 1, y - 6, 2 + wave, 1); R(col, x + 4 - wave, y - 6, 2, 1); R('#ffffff', x + 3, y - 10, 1, 2);
      break;
    }
    case 'wall':
      R('#9a9aa0', x - 6, y - 5, 13, 5); R('#b8b8c0', x - 6, y - 5, 13, 1);
      for (const dx of [-6, -2, 2, 6]) R('#9a9aa0', x + dx, y - 7, 2, 2);
      R('#7a7a82', x - 3, y - 3, 1, 1); R('#7a7a82', x + 2, y - 2, 1, 1); R('#7a7a82', x - 5, y - 1, 13, 1);
      break;
    case 'torch': {
      R('#6a4a2a', x, y - 7, 1, 7); R('#4a3a2a', x - 1, y - 8, 3, 1);
      const f = Math.floor(time * 8 + k * 10) % 3;
      R('#ff8a2a', x - 1, y - 10, 3, 2); R('#ffd84a', x, y - 11 - (f === 1 ? 1 : 0), 1, 2);
      break;
    }
    case 'shield': R('#3a6ad0', x - 2, y - 5, 5, 4); R('#3a6ad0', x - 1, y - 1, 3, 1); R('#ffd84a', x, y - 5, 1, 5); R('#ffd84a', x - 2, y - 4, 5, 1); break;
    // ---- Bee Farm ----
    case 'hive':
      R('#f0e0b0', x - 4, y - 7, 9, 7); R('#d8c890', x - 4, y - 4, 9, 1); R('#d8c890', x - 4, y - 2, 9, 1);
      R('#c89a58', x - 5, y - 8, 11, 1); R('#4a3a2a', x - 1, y - 1, 3, 1); R('#6a5a3a', x - 4, y, 2, 1); R('#6a5a3a', x + 3, y, 2, 1);
      break;
    case 'honeypot': R('#e8a020', x - 2, y - 4, 5, 4); R('#ffd060', x - 1, y - 4, 2, 1); R('#c87810', x - 2, y - 5, 5, 1); R('#ffffff', x - 1, y - 2, 3, 1); break;
    case 'wildflower': { const col = ['#ff8ab0', '#ffffff', '#c8a0ff', '#ffd84a'][Math.floor(k * 4)]; R('#3f9a3a', x, y - 2, 1, 3); R(col, x - 1, y - 3, 3, 1); R(col, x, y - 4, 1, 3); R('#ffe07a', x, y - 3, 1, 1); break; }
    // ---- daily shop themes ----
    case 'lantern': {
      R('#6a4a2a', x, y - 12, 1, 12); R('#6a4a2a', x, y - 12, 4, 1);
      const sw = Math.round(Math.sin(time * 2 + k * 6) * 0.6);
      R('#e02a2a', x + 2 + sw, y - 11, 4, 5); R('#ffd84a', x + 2 + sw, y - 11, 4, 1); R('#ffd84a', x + 2 + sw, y - 7, 4, 1); R('#ffe880', x + 3 + sw, y - 9, 2, 1); R('#ffd84a', x + 3 + sw, y - 6, 1, 2);
      break;
    }
    case 'plumtree': R('#5a3a2a', x, y - 9, 2, 9); R('#5a3a2a', x - 3, y - 9, 3, 1); R('#5a3a2a', x + 2, y - 11, 3, 1);
      for (const [dx, dy] of [[-4, -10], [-2, -12], [1, -13], [3, -11], [5, -12], [-1, -10], [2, -9], [6, -10], [-5, -12]]) R(dy % 2 ? '#ffb0c8' : '#ffffff', x + dx, y + dy, 2, 2);
      break;
    case 'goldcoin': R('#c89a20', x - 1, y - 2, 3, 3); R('#ffd84a', x - 1, y - 2, 2, 2); break;
    case 'candle': { R('#f4ecd8', x - 1, y - 4, 2, 4); const f = Math.floor(time * 7 + k * 9) % 2; R('#ffb02a', x - 1, y - 6 - f, 2, 2); R('#fff4a0', x, y - 6, 1, 1); break; }
    case 'pool': {
      R('#2a7ac0', x - 9, y - 4, 18, 6); R('#2a7ac0', x - 7, y - 5, 14, 8); R('#6ab8f0', x - 6, y - 3, 4, 1); R('#6ab8f0', x + 2, y, 4, 1);
      const fx = x + Math.round(Math.cos(time * 0.8 + k * 6) * 5), fy = y - 2 + Math.round(Math.sin(time * 0.8 + k * 6) * 1.5);
      R('#7a8a9a', fx, fy - 3, 2, 3); R('#7a8a9a', fx + 2, fy - 1, 1, 1); R('#ffffff', fx - 1, fy, 4, 1);
      break;
    }
    case 'umbrella': { const col = ['#ff6a6a', '#ffd84a', '#6ab8f0'][Math.floor(k * 3)]; R('#e8e0d0', x, y - 9, 1, 9); R(col, x - 5, y - 11, 11, 2); R(col, x - 3, y - 12, 7, 1); R('#ffffff', x - 2, y - 11, 2, 2); R('#ffffff', x + 2, y - 11, 2, 2); break; }
    case 'shell': R(k < 0.5 ? '#ffc8b0' : '#ffe8d8', x - 1, y - 2, 3, 2); R('#e8a090', x, y - 2, 1, 2); break;
    case 'volcano':
      R('#7a5a4a', x - 10, y - 4, 21, 4); R('#7a5a4a', x - 7, y - 8, 15, 4); R('#7a5a4a', x - 4, y - 11, 9, 3); R('#5a4034', x - 2, y - 12, 5, 1);
      R('#4a8a3a', x - 10, y - 1, 21, 1);
      for (let i = 0; i < 3; i++) { const t = (time * 0.4 + i / 3) % 1; R(`rgba(230,230,230,${(0.6 * (1 - t)).toFixed(2)})`, x - 1 + Math.round(t * 4), y - 14 - Math.round(t * 10), 3, 2); }
      break;
    case 'fern': R('#3a8a3a', x, y - 5, 1, 5); for (let i = 0; i < 4; i++) { R('#4aa04a', x - 2, y - 5 + i, 2, 1); R('#4aa04a', x + 1, y - 4 + i, 2, 1); } break;
    case 'dinoegg': R('#f0e8d0', x - 1, y - 4, 3, 4); R('#f0e8d0', x - 2, y - 3, 5, 2); R(k < 0.5 ? '#7ac06a' : '#e08a6a', x - 1, y - 3, 1, 1); R(k < 0.5 ? '#7ac06a' : '#e08a6a', x + 1, y - 2, 1, 1); break;
    case 'palm': R('#8a6a3a', x, y - 12, 2, 12); R('#6a4a2a', x, y - 8, 2, 1); R('#6a4a2a', x, y - 4, 2, 1);
      R('#3a9a3a', x - 5, y - 14, 5, 2); R('#3a9a3a', x + 2, y - 14, 5, 2); R('#3a9a3a', x - 3, y - 15, 8, 1); R('#3a9a3a', x - 6, y - 12, 2, 2); R('#3a9a3a', x + 6, y - 12, 2, 2); R('#8a5a2a', x, y - 13, 2, 2);
      break;
    case 'chest': R('#8a5a2a', x - 4, y - 5, 9, 5); R('#a8743a', x - 4, y - 6, 9, 2); R('#ffd84a', x - 4, y - 4, 9, 1); R('#ffd84a', x, y - 4, 1, 2);
      if (Math.floor(time * 2 + k * 5) % 4 === 0) R('#ffffff', x + 3, y - 7, 1, 1);
      break;
    case 'anchor': R('#6a7a8a', x, y - 7, 1, 7); R('#6a7a8a', x - 2, y - 6, 5, 1); R('#6a7a8a', x - 3, y - 2, 1, 2); R('#6a7a8a', x + 3, y - 2, 1, 2); R('#6a7a8a', x - 2, y - 1, 5, 1); R('#6a7a8a', x - 1, y - 8, 3, 1); break;
    case 'glowshroom': { const g = (0.7 + 0.3 * Math.sin(time * 2 + k * 8)).toFixed(2); R('#f0e8d8', x, y - 2, 1, 2); R(`rgba(140,240,255,${g})`, x - 2, y - 4, 5, 2); R(`rgba(220,255,255,${g})`, x - 1, y - 4, 1, 1); break; }
    case 'toadstool': R('#f0e8d8', x - 2, y - 5, 5, 5); R('#e04040', x - 4, y - 9, 9, 4); R('#e04040', x - 3, y - 10, 7, 1); R('#ffffff', x - 2, y - 8, 1, 1); R('#ffffff', x + 2, y - 9, 1, 1); R('#6a4a2a', x, y - 3, 1, 3); R('#ffd84a', x - 2, y - 4, 1, 1); break;
    case 'bale': R('#e0c050', x - 6, y - 6, 12, 6); R('#b89a30', x - 6, y - 4, 12, 1); R('#b89a30', x - 6, y - 2, 12, 1); R('#c8a840', x - 2, y - 6, 1, 6); break;
    case 'applecrate': R('#a87444', x - 4, y - 4, 8, 4); R('#8a5a30', x - 4, y - 2, 8, 1); for (const dx of [-3, -1, 1]) R('#e03a3a', x + dx, y - 6, 2, 2); R('#3f9a3a', x, y - 7, 1, 1); break;
    case 'gourd': R(k < 0.5 ? '#e8902a' : '#e8c040', x - 2, y - 4, 5, 4); R('#3f7a2a', x, y - 5, 1, 1); R('rgba(0,0,0,0.15)', x, y - 4, 1, 4); break;
    case 'tallgrass': R('#7ab040', x - 2, y - 5, 1, 5); R('#8ac050', x, y - 6, 1, 6); R('#6aa038', x + 2, y - 4, 1, 4); break;
    case 'lollipop': { const col = ['#ff5a8a', '#5ad0ff', '#ffd84a'][Math.floor(k * 3)]; R('#ffffff', x, y - 6, 1, 6); R(col, x - 2, y - 10, 5, 5); R('#ffffff', x - 1, y - 9, 1, 1); R('#ffffff', x + 1, y - 7, 1, 1); break; }
    case 'candycane': R('#ffffff', x, y - 8, 1, 8); R('#ffffff', x + 1, y - 9, 2, 1); R('#ffffff', x + 3, y - 8, 1, 2); for (let i = 0; i < 8; i += 2) R('#e02a2a', x, y - 8 + i, 1, 1); R('#e02a2a', x + 2, y - 9, 1, 1); break;
    case 'gumdrop': { const col = ['#ff6a9a', '#7ae07a', '#ffd84a', '#9a7aff'][Math.floor(k * 4)]; R(col, x - 1, y - 3, 3, 3); R(col, x, y - 4, 1, 1); R('#ffffff', x - 1, y - 3, 1, 1); break; }
    case 'cupcake': R('#c89a60', x - 2, y - 3, 5, 3); R('#ffb0d0', x - 3, y - 6, 7, 3); R('#ffb0d0', x - 2, y - 7, 5, 1); R('#e02a2a', x, y - 8, 1, 1); R('#ffffff', x - 1, y - 6, 1, 1); break;
    case 'rainbowarc': {
      const cols = ['#ff5a5a', '#ffa83a', '#ffe03a', '#5ad05a', '#3aa0ff', '#9a5aff'];
      cols.forEach((col, i) => { const rr = 22 - i; for (let a = 0; a <= 32; a++) { const t = Math.PI * a / 32; R(col, x + 40 + Math.cos(t) * rr * 1.6, y + 22 - Math.sin(t) * rr, 2, 1); } });
      break;
    }
    case 'puddle': R('#5a8ab8', x - 4, y - 1, 9, 2); R('#8ab8e0', x - 2, y - 1, 3, 1); { const t = (time * 0.8 + k) % 1; if (t < 0.5) R('rgba(255,255,255,0.6)', x - 1 - Math.round(t * 4), y, 3 + Math.round(t * 8), 1); } break;
    case 'cactus': R('#3a9a4a', x - 1, y - 9, 3, 9); R('#3a9a4a', x - 4, y - 6, 2, 3); R('#3a9a4a', x - 3, y - 4, 2, 1); R('#3a9a4a', x + 3, y - 7, 2, 3); R('#3a9a4a', x + 2, y - 5, 2, 1); R('#5ac06a', x, y - 8, 1, 6);
      if (k < 0.4) R('#ff6a9a', x, y - 10, 1, 1);
      break;
    case 'dune': R('#e8c888', x - 7, y - 2, 15, 2); R('#e8c888', x - 4, y - 4, 9, 2); R('#f4dca0', x - 3, y - 4, 4, 1); break;
    case 'oasis': R('#3aa0d0', x - 8, y - 3, 16, 4); R('#3aa0d0', x - 6, y - 4, 12, 6); R('#8ad0f0', x - 4, y - 2, 4, 1); R('#4aa04a', x - 9, y - 4, 2, 3); R('#4aa04a', x + 8, y - 3, 2, 3); break;
    case 'moon': R('#fff4c0', x - 4, y - 4, 9, 9); R('#fff4c0', x - 5, y - 2, 11, 5); R('#e8d8a0', x - 1, y - 1, 2, 2); R('#e8d8a0', x + 2, y + 2, 1, 1); break;
    case 'cherrytree': R('#6a4a3a', x, y - 9, 2, 9);
      R('#ffb0c8', x - 6, y - 15, 14, 6); R('#ffb0c8', x - 4, y - 17, 10, 2); R('#ffd0e0', x - 3, y - 15, 3, 2); R('#ff90b0', x + 3, y - 12, 3, 2); break;
    case 'tulip': { const col = ['#ff5a6a', '#ffd84a', '#ff9ac0', '#c88af0'][Math.floor(k * 4)]; R('#3f9a3a', x, y - 3, 1, 3); R(col, x - 1, y - 5, 3, 2); R(col, x - 1, y - 6, 1, 1); R(col, x + 1, y - 6, 1, 1); break; }
    case 'gear': { R('#8a96a4', x - 2, y - 5, 5, 5); R('#8a96a4', x - 3, y - 4, 7, 3); R('#8a96a4', x, y - 6, 1, 7); R('#5a6470', x, y - 3, 1, 1); break; }
    case 'solarpanel': R('#5a6470', x, y - 4, 1, 4); R('#2a4a8a', x - 5, y - 8, 11, 4); R('#6ab8f0', x - 4, y - 7, 2, 1); R('#6ab8f0', x + 1, y - 7, 2, 1); R('#8a96a4', x - 5, y - 6, 11, 1); break;
    case 'antenna': R('#8a96a4', x, y - 10, 1, 10); R('#8a96a4', x - 2, y - 8, 5, 1); R('#8a96a4', x - 1, y - 5, 3, 1); R(Math.floor(time * 2 + k * 4) % 2 ? '#ff5a5a' : '#6a2a2a', x, y - 11, 1, 1); break;
    default: break;
  }
}

export function drawThemeBack(c, theme, time) {
  const def = THEME_DEFS[theme];
  if (!def) return;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  if (def.roofSnow) {
    // snow on the farmhouse roof
    for (let row = 0; row < 4; row++) { const inset = Math.round((13 - row) * 1.1); R('#ffffff', 130 + inset, 8 + row, 60 - inset * 2, 1); }
    R('#f4f8ff', 129, 21, 62, 1);
  }
  for (const it of items) drawItem(R, it, time);
}

function drawFlyer(R, b, time) {
  const t = time * b.sp + b.ph;
  switch (b.kind) {
    case 'bat': {
      const x = b.cx + Math.cos(t) * b.rx, y = b.cy + Math.sin(t * 2) * b.ry, up = Math.floor(time * 10 + b.ph) % 2;
      R('#1a1420', x - 1, y, 3, 2);
      if (up) { R('#1a1420', x - 4, y - 1, 3, 1); R('#1a1420', x + 2, y - 1, 3, 1); } else { R('#1a1420', x - 4, y + 1, 3, 1); R('#1a1420', x + 2, y + 1, 3, 1); }
      break;
    }
    case 'butterfly': {
      const x = b.cx + Math.cos(t) * b.rx, y = b.cy + Math.sin(t * 1.7) * b.ry, open = Math.floor(time * 8 + b.ph) % 2;
      R('#2a1a10', x, y, 1, 2);
      if (open) { R(b.col, x - 2, y - 1, 2, 2); R(b.col, x + 1, y - 1, 2, 2); } else { R(b.col, x - 1, y - 1, 1, 2); R(b.col, x + 1, y - 1, 1, 2); }
      break;
    }
    case 'ufo': {
      const x = b.cx + Math.sin(t) * b.rx, y = b.cy + Math.sin(t * 3) * b.ry;
      R('#a8f0ff', x - 2, y - 3, 5, 2); R('#b8c4d0', x - 5, y - 1, 11, 2); R('#7a8696', x - 4, y + 1, 9, 1);
      const blink = Math.floor(time * 4) % 3;
      for (let i = 0; i < 3; i++) R(i === blink ? '#ffd84a' : '#5a6a7a', x - 3 + i * 3, y, 1, 1);
      break;
    }
    case 'skylantern': {
      const x = b.x + Math.sin(time + b.ph) * 3, y = 120 - ((time * b.sp + b.y + 20) % 140), g = (0.75 + 0.25 * Math.sin(time * 3 + b.ph)).toFixed(2);
      R(`rgba(255,120,60,${g})`, x - 1, y - 2, 3, 3); R(`rgba(255,220,120,${g})`, x, y - 1, 1, 1);
      break;
    }
    case 'drone': {
      const x = b.cx + Math.sin(t) * b.rx, y = b.cy + Math.sin(t * 2) * b.ry, spin = Math.floor(time * 20) % 2;
      R('#5a6470', x - 2, y, 5, 2); R('#7ae0ff', x, y, 1, 1); R('#8a96a4', x - 4, y - 1, 2, 1); R('#8a96a4', x + 3, y - 1, 2, 1);
      R('#c8d0d8', x - 5 + spin, y - 2, 3, 1); R('#c8d0d8', x + 2 + spin, y - 2, 3, 1);
      break;
    }
    case 'bee': {
      const x = b.cx + Math.cos(t) * b.rx, y = b.cy + Math.sin(t * 2.3) * b.ry, flap = Math.floor(time * 20 + b.ph) % 2;
      R('#ffd84a', x - 1, y, 3, 2); R('#2a1a10', x, y, 1, 2);
      R(flap ? '#ffffff' : '#d8ecff', x - 1, y - 1 - flap, 2, 1);
      break;
    }
    default: break;
  }
}

export function drawThemeFront(c, theme, time, dt, bounds) {
  const def = THEME_DEFS[theme];
  if (!def) return;
  const R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  if (def.eaveLights) {
    // twinkling lights along the eave
    const cols = ['#e04040', '#40c040', '#ffd84a', '#4a8ae0'];
    for (let i = 0, x = 131; x < 190; x += 4, i++) R(Math.floor(time * 2 + i) % 3 !== 0 ? cols[i % 4] : '#5a5a5a', x, 22, 1, 1);
  }
  if (def.tint) { c.fillStyle = def.tint; c.fillRect(bounds.x0, bounds.y0, bounds.x1 - bounds.x0, bounds.y1 - bounds.y0); }
  if (aurora) {
    // northern lights: soft waving bands near the top
    for (let x = Math.floor(bounds.x0); x < bounds.x1; x += 2) {
      const h1 = 10 + Math.sin(x * 0.05 + time * 0.6) * 4, h2 = 6 + Math.sin(x * 0.08 - time * 0.5) * 3;
      R('rgba(90,255,170,0.20)', x, bounds.y0 + 4 + Math.sin(x * 0.03 + time) * 3, 2, h1);
      R('rgba(140,120,255,0.16)', x, bounds.y0 + 10 + Math.cos(x * 0.04 + time * 0.7) * 3, 2, h2);
    }
  }
  for (const f of flakes) {
    if (f.kind === 'flake') {
      f.y += f.v * dt; f.x += Math.sin(time + f.d) * 4 * dt;
      if (f.y > bounds.y1) { f.y = bounds.y0 - 2; f.x = bounds.x0 + Math.random() * (bounds.x1 - bounds.x0); }
      R('#ffffff', f.x, f.y, 1, 1);
    } else if (f.kind === 'petal' || f.kind === 'leaf') {
      f.y += f.v * dt; f.x += Math.sin(time * 1.5 + f.d) * 8 * dt;
      if (f.y > bounds.y1) { f.y = bounds.y0 - 2; f.x = bounds.x0 + Math.random() * (bounds.x1 - bounds.x0); }
      R(f.col, f.x, f.y, f.kind === 'leaf' ? 2 : 1, 1);
    } else if (f.kind === 'rain') {
      f.y += f.v * dt; f.x -= 8 * dt;
      if (f.y > bounds.y1) { f.y = bounds.y0 - 4; f.x = bounds.x0 + Math.random() * (bounds.x1 - bounds.x0 + 10); }
      R('rgba(200,225,255,0.7)', f.x, f.y, 1, 3);
    } else if (f.kind === 'firefly') {
      const g = Math.sin(time * 2.5 + f.d * 4);
      if (g > 0) { R(`rgba(230,255,120,${(0.4 + 0.6 * g).toFixed(2)})`, f.x + Math.sin(time * 0.7 + f.d) * 4, f.y + Math.cos(time * 0.9 + f.d) * 3, 1, 1); }
    } else if (f.kind === 'star') {
      const tw = Math.sin(time * 2 + f.d * 3);
      if (tw > -0.4) R(tw > 0.7 ? '#ffffff' : '#c8c8f0', f.x, f.y, 1, 1);
      if (tw > 0.93) { R('#ffffff', f.x - 1, f.y, 1, 1); R('#ffffff', f.x + 1, f.y, 1, 1); }
    }
  }
  for (const b of flyers) drawFlyer(R, b, time);
}

// A small preview of a theme for the shop (w x h pixels, static).
export function drawThemeSample(c, theme, w, h) {
  const def = THEME_DEFS[theme];
  const R = (col, x, y, ww, hh) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), ww, hh); };
  R('#5fa341', 0, 0, w, h);
  if (!def) return;
  const kinds = (def.items || []).map((i) => i[0]).filter((k) => !['planet'].includes(k));
  const spotsXY = [[6, h - 3], [w - 6, h - 6], [w / 2, h / 2 + 4], [6, h / 2 - 2], [w - 7, h / 2 - 5]];
  spotsXY.forEach(([x, y], i) => { const kind = kinds[i % kinds.length]; if (kind) drawItem(R, { kind, x: Math.round(x), y: Math.round(y), k: i / 5 }, 0.3); });
  if (def.tint) { c.fillStyle = def.tint; c.fillRect(0, 0, w, h); }
  if (def.sky && def.sky.stars) for (let i = 0; i < 8; i++) R('#ffffff', (i * 7) % w, (i * 5) % 12, 1, 1);
  for (const [kind] of def.flyers || []) drawFlyer(R, { kind, cx: w / 2, cy: 6, rx: 0, ry: 0, sp: 0, ph: 0, col: '#ff7aa0' }, 0);
}
