// Farm life: a few grazing animals and the occasional bird. Purely decorative.
// Sprites face right and are drawn from text maps, outlined like the farmer, and cached.
import { rng } from './util.js?v=91';

const OUTLINE = [42, 26, 18];
const PAL = {
  w: '#f4f0e8', k: '#3a3434', p: '#f0a0a0', h: '#e8e0c0', B: '#4a3428',
  f: '#f4f0e8', F: '#d8d0c4', d: '#3a3030', e: '#ffffff',
  r: '#e04040', y: '#f0a030', c: '#c8864a', C: '#a06a38',
};

const COW = {
  walk: [
    ['...........h..h.', '..........wwwwww', 'wwwwwwwwwwwkwwkw', 'wkkwwwwkkwwwwwww', 'wkkwwwwkkwwwpppp', 'wwwwwwwwwwwwpppp', 'wwwwkkwwwwww....', '.wwwkkwwwwww....', '.ww.ww..ww.ww...', '.ww.ww..ww.ww...', '.BB.BB..BB.BB...'],
    ['...........h..h.', '..........wwwwww', 'wwwwwwwwwwwkwwkw', 'wkkwwwwkkwwwwwww', 'wkkwwwwkkwwwpppp', 'wwwwwwwwwwwwpppp', 'wwwwkkwwwwww....', '.wwwkkwwwwww....', '..ww.ww..ww.ww..', '..ww.ww..ww.ww..', '..BB.BB..BB.BB..'],
  ],
  graze: ['................', '................', 'wwwwwwwwwwww....', 'wkkwwwwkkwwwh..h', 'wkkwwwwkkwwwwwww', 'wwwwwwwwwwwwkwwk', 'wwwwkkwwwwwwwwww', '.wwwkkwwwwwwpppp', '.ww.ww..ww.wpppp', '.ww.ww..ww.ww...', '.BB.BB..BB.BB...'],
  speed: 4,
};
const SHEEP = {
  walk: [
    ['..fff.fff....', '.fffffffff.dd', 'ffffffffffddd', 'fFfffffFfffed', 'ffffffffffddd', '.fFfffffFf.d.', '..d.d..d.d...', '..d.d..d.d...'],
    ['..fff.fff....', '.fffffffff.dd', 'ffffffffffddd', 'fFfffffFfffed', 'ffffffffffddd', '.fFfffffFf.d.', '...d.d..d.d..', '...d.d..d.d..'],
  ],
  graze: ['.............', '..fff.fff....', '.fffffffff...', 'fFfffffFffdd.', 'ffffffffffddd', '.fFfffffFfded', '..d.d..d.ddd.', '..d.d..d.d...'],
  speed: 5,
};
const HEN = (col) => ({
  walk: [
    ['.....r.', `....${col}${col}.`, `....${col}ky`, `${col}..${col}${col}${col}.`, `${col}${col}${col}${col}${col}${col}.`, `.${col}${col}${col}${col}..`, '..y.y..'],
    ['.....r.', `....${col}${col}.`, `....${col}ky`, `${col}..${col}${col}${col}.`, `${col}${col}${col}${col}${col}${col}.`, `.${col}${col}${col}${col}..`, '.y...y.'],
  ],
  graze: ['.......', '.......', `${col}...r..`, `${col}${col}${col}${col}${col}${col}.`, `${col}${col}${col}${col}${col}ky`, `.${col}${col}${col}${col}..`, '..y.y..'],
  speed: 9,
});
const KINDS = { cow: COW, sheep: SHEEP, hen: HEN('w'), brownhen: HEN('c') };

// ---------- themed animals ----------
// A farm theme can swap each kind for another. Swaps either recolour an existing sprite (pal)
// or bring their own rows. Positions, sizes and walking stay those of the original kind.
const HORSE = {
  walk: [
    ['..........mm....', '.........mhhh...', '.........hhkhh..', '.........hhhhhn.', 'm.hhhhhhhhhh....', 'mhhhhhhhhhhh....', 'm.hhhhhhhhhh....', '..hh......hh....', '..hh......hh....', '..BB......BB....'],
    ['..........mm....', '.........mhhh...', '.........hhkhh..', '.........hhhhhn.', 'm.hhhhhhhhhh....', 'mhhhhhhhhhhh....', 'm.hhhhhhhhhh....', '...hh....hh.....', '...hh....hh.....', '...BB....BB.....'],
  ],
  graze: ['................', '................', '................', 'm.hhhhhhhhhm....', 'mhhhhhhhhhhhh...', 'm.hhhhhhhhhhhh..', '..hh......hhkh..', '..hh......hhhhn.', '..hh......hh....', '..BB......BB....'],
  speed: 6,
  pal: { h: '#a0683a', m: '#4a2e1a', k: '#1a1010', n: '#7a4a2a', B: '#2a1a10' },
};
const ALIEN = {
  walk: [['.g...g.', '..ggg..', '.gkgkg.', '.ggggg.', '..ggg..', '.g...g.'], ['..g.g..', '..ggg..', '.gkgkg.', '.ggggg.', '..ggg..', '..g.g..']],
  graze: ['.g...g.', '..ggg..', '.gegeg.', '.ggggg.', '..gmg..', '.g...g.'],
  speed: 8,
  pal: { g: '#7ae05a', k: '#1a2a1a', e: '#c8f0b0', m: '#3a8a3a' },
};
// Big animals (in place of cows)
const REINDEER = {
  walk: [
    ['..........a.a.a.', '...........aaa..', '..........bbbb..', '..........bkbbn.', 'bbbbbbbbbbbbb...', 'bwbbbbbbbbbb....', 'bbbbbbbbbbbb....', '.bbbbbbbbbbb....', '.bb.bb..bb.bb...', '.bb.bb..bb.bb...', '.BB.BB..BB.BB...'],
    ['..........a.a.a.', '...........aaa..', '..........bbbb..', '..........bkbbn.', 'bbbbbbbbbbbbb...', 'bwbbbbbbbbbb....', 'bbbbbbbbbbbb....', '.bbbbbbbbbbb....', '..bb.bb..bb.bb..', '..bb.bb..bb.bb..', '..BB.BB..BB.BB..'],
  ],
  graze: ['................', '................', '................', 'bbbbbbbbbbbb....', 'bwbbbbbbbbbba.a.', 'bbbbbbbbbbbbbaa.', '.bbbbbbbbbbbbbb.', '.bbbbbbbbbb.bkbn', '.bb.bb..bb.bb...', '.bb.bb..bb.bb...', '.BB.BB..BB.BB...'],
  speed: 5,
};
const TURTLE = {
  walk: [
    ['................', '....ssssss......', '...sSsSsSss.....', '..sSsssSssss.gg.', '..ssssssssssgkgg', '.gssssssssssggg.', '..gg......gg....', '..gg......gg....'],
    ['................', '....ssssss......', '...sSsSsSss.....', '..sSsssSssss.gg.', '..ssssssssssgkgg', '.gssssssssssggg.', '...gg....gg.....', '...gg....gg.....'],
  ],
  graze: ['................', '................', '....ssssss......', '...sSsSsSss.....', '..sSsssSssss....', '.gssssssssssgg..', '..gg......ggkgg.', '..gg......gg....'],
  speed: 2,
};
const BRONTO = {
  walk: [
    ['............gg..', '...........gkgg.', '...........gg...', '..........gg....', '.........gg.....', '...gggggggg.....', '.gggggggggg.....', 'gggGgGgggg......', '.gggggggggg.....', '..gg.gg.gg.gg...', '..gg.gg.gg.gg...'],
    ['............gg..', '...........gkgg.', '...........gg...', '..........gg....', '.........gg.....', '...gggggggg.....', '.gggggggggg.....', 'gggGgGgggg......', '.gggggggggg.....', '...gg.gg.gg.gg..', '...gg.gg.gg.gg..'],
  ],
  graze: ['................', '................', '................', '................', '................', '...gggggggg.....', '.gggggggggggg...', 'gggGgGgggg..gg..', '.gggggggggg..gg.', '..gg.gg.gg.gggkg', '..gg.gg.gg.gg...'],
  speed: 3,
};
const ELEPHANT = {
  walk: [
    ['.........ee.....', '........eeggg...', '........eggkgg..', '.ggggggggggggg..', 'ggggggggggggwgg.', 'gggggggggggg..g.', 'gggggggggggg..g.', '.gg.gg..gg.gg.g.', '.gg.gg..gg.gg...', '.dd.dd..dd.dd...'],
    ['.........ee.....', '........eeggg...', '........eggkgg..', '.ggggggggggggg..', 'ggggggggggggwgg.', 'gggggggggggg..g.', 'gggggggggggg..g.', '..gg.gg..gg.ggg.', '..gg.gg..gg.gg..', '..dd.dd..dd.dd..'],
  ],
  speed: 3,
};
ELEPHANT.graze = ELEPHANT.walk[0];
const CAMEL = {
  walk: [
    ['.............c..', '............ccc.', '............ckcn', '....cc......cc..', '...cccc.cc..cc..', '..cccccccccccc..', '.ccccccccccccc..', 'c.ccccccccccc...', '..c..c....c..c..', '..c..c....c..c..', '..d..d....d..d..'],
    ['.............c..', '............ccc.', '............ckcn', '....cc......cc..', '...cccc.cc..cc..', '..cccccccccccc..', '.ccccccccccccc..', 'c.ccccccccccc...', '...c..c..c..c...', '...c..c..c..c...', '...d..d..d..d...'],
  ],
  speed: 4,
};
CAMEL.graze = CAMEL.walk[0];
const UNICORN = { walk: HORSE.walk.map((rows) => ['..........mmu...', ...rows.slice(1)]), graze: HORSE.graze.map((r, i) => (i === 6 ? '..hh......hhkhu.' : r)), speed: 6 };
const ZEBRA = { walk: HORSE.walk.map((rows) => rows.map((r) => r.replace(/h/g, (c, x) => (x % 2 ? 'h' : 'z')))), graze: HORSE.graze.map((r) => r.replace(/h/g, (c, x) => (x % 2 ? 'h' : 'z'))), speed: 6 };
// Middle animals (in place of sheep)
const SEAL = {
  walk: [['..........gg.', '.........gkgg', '........ggggn', '..gggggggggg.', '.gggggggggg..', 'gglgggggggg..', 'g.gg.....gg..'], ['..........gg.', '.........gkgg', '........ggggn', '..gggggggggg.', '.gggggggggg..', 'gglgggggggg..', '.gg......gg..']],
  graze: ['.............', '.............', '.............', '..gggggggggg.', '.ggggggggggkg', 'gglgggggggggn', 'g.gg.....gg..'],
  speed: 3,
};
const TRIKE = {
  walk: [['........FF.f.', '.......FFttf.', '.tttttFFtkttt', 'ttttttttttttt', 'tTtTttttttt..', '.tttttttttt..', '..tt.tt.tt.t.'], ['........FF.f.', '.......FFttf.', '.tttttFFtkttt', 'ttttttttttttt', 'tTtTttttttt..', '.tttttttttt..', '.tt.tt.tt.tt.']],
  speed: 4,
};
TRIKE.graze = TRIKE.walk[0];
// Small animals (in place of hens)
const small = (a, b, g = a) => ({ walk: [a, b], graze: g, speed: 9 });
const PENGUIN = small(['..kkk..', '.kkewo.', '.kwwwk.', 'kkwwwkk', '.kwwwk.', '.kwwwk.', '..o.o..'], ['..kkk..', '.kkewo.', '.kwwwk.', 'kkwwwkk', '.kwwwk.', '.kwwwk.', '.o...o.']);
const CRAB = small(['.e...e.', 'r.rrr.r', 'rrrrrrr', '.rrrrr.', 'r.r.r.r'], ['.e...e.', 'r.rrr.r', 'rrrrrrr', '.rrrrr.', '.r.r.r.'], ['r.e.e.r', 'r.rrr.r', '.rrrrr.', '.rrrrr.', 'r.r.r.r']);
const RAPTOR = small(['....gg.', '...gkgg', 'g..gg..', 'gggggg.', '.gggg..', '.g..g..', 'gg.gg..'], ['....gg.', '...gkgg', 'g..gg..', 'gggggg.', '.gggg..', '..g.g..', '.gg.gg.']);
const PARROT = small(['...rr..', '..rkry.', '..rrr..', '.rrbbr.', 'rrbbbr.', 'y.rrr..', '...k.k.'], ['...rr..', '..rkry.', '..rrr..', '.rrbbr.', 'rrbbbr.', 'y.rrr..', '..k...k']);
const BUNNY = small(['...w.w.', '...w.w.', '...wwww', '..wwkwp', 'wwwwww.', 'wwwwww.', '.w..w..'], ['...w.w.', '...w.w.', '...wwww', '..wwkwp', '.wwwww.', 'wwwwww.', 'w....w.']);
const TURKEY = small(['oro....', 'roror..', 'ororbb.', '.obbbky', '.bbbbbr', '..bbbb.', '...y.y.'], ['oro....', 'roror..', 'ororbb.', '.obbbky', '.bbbbbr', '..bbbb.', '..y...y']);
const TOUCAN = small(['...kk..', '..kekoo', '..kwkyy', '.kkkk..', 'kkkkk..', '.kkk...', '..b.b..'], ['...kk..', '..kekoo', '..kwkyy', '.kkkk..', 'kkkkk..', '.kkk...', '.b...b.']);
const DUCK = small(['....gg.', '...gkgy', '....ww.', 'w..www.', 'wwwwww.', '.wwww..', '..y.y..'], ['....gg.', '...gkgy', '....ww.', 'w..www.', 'wwwwww.', '.wwww..', '.y...y.'], ['.......', '.......', 'w......', 'w..ggg.', 'wwwwkgy', '.wwww..', '..y.y..']);
const OWL = small(['.o...o.', '.ooooo.', 'oykoyko', 'ooonooo', 'obbbbbo', '.obbbo.', '..n.n..'], ['.o...o.', '.ooooo.', 'oykoyko', 'ooonooo', 'obbbbbo', '.obbbo.', '.n...n.'], ['.o...o.', '.ooooo.', 'okkokko', 'ooonooo', 'obbbbbo', '.obbbo.', '..n.n..']);

const SKINS = {
  // Lunar New Year
  ox: { base: COW, pal: { w: '#8a5a34', k: '#5a3a20', p: '#d8a888', h: '#ffe8a0', B: '#3a2418' } },
  goldhen: { base: HEN('w'), pal: { w: '#ffc840', r: '#e02020' } },
  // Winter Solstice
  reindeer: { base: REINDEER, pal: { b: '#9a6a3a', w: '#f0e0c8', a: '#e8d8b0', k: '#1a1010', n: '#3a2018', B: '#2a1a10' } },
  penguin: { base: PENGUIN, pal: { k: '#2a2a3a', w: '#f4f4f4', e: '#1a1010', o: '#ff9a2a' } },
  // Shark Splash
  turtle: { base: TURTLE, pal: { s: '#4a8a3a', S: '#6ab04a', g: '#a0c870', k: '#1a1010' } },
  seal: { base: SEAL, pal: { g: '#8a9aa8', l: '#c8d4de', k: '#1a1010', n: '#2a2a2a' } },
  crab: { base: CRAB, pal: { r: '#e8502a', e: '#1a1010' } },
  // Dino Days
  bronto: { base: BRONTO, pal: { g: '#6ac05a', G: '#4a9a3a', k: '#1a1010' } },
  trike: { base: TRIKE, pal: { t: '#e0a040', T: '#c07820', F: '#d05a3a', f: '#f4f0e0', k: '#1a1010' } },
  raptor: { base: RAPTOR, pal: { g: '#5ab0e0', k: '#1a1010' } },
  // Pirate Cove, Desert Oasis
  parrot: { base: PARROT, pal: { r: '#e03a3a', b: '#3a7ae0', y: '#ffd84a', k: '#2a2a2a' } },
  goat: { base: SHEEP, pal: { f: '#d8c8b0', F: '#b8a890', d: '#5a4a3a', e: '#ffffff' } },
  camel: { base: CAMEL, pal: { c: '#d8a868', k: '#1a1010', n: '#8a6038', d: '#6a4a28' } },
  // Fairy Garden, Cherry Blossom
  unicorn: { base: UNICORN, pal: { h: '#f8f4ff', m: '#ff9ad0', u: '#ffd84a', k: '#1a1010', n: '#e8c8d8', B: '#c8b8e8' } },
  bunny: { base: BUNNY, pal: { w: '#f4f0f2', k: '#1a1010', p: '#ff9ab0' } },
  pastelsheep: { base: SHEEP, pal: { f: '#e8d8ff', F: '#ffd8f0', d: '#6a5a8a', e: '#ffffff' } },
  lamb: { base: SHEEP, pal: { f: '#fff8f8', F: '#ffd8e0', d: '#8a6a6a', e: '#ffffff' } },
  // Autumn Harvest
  turkey: { base: TURKEY, pal: { o: '#e8902a', r: '#c0502a', b: '#7a4a2a', k: '#1a1010', y: '#ffc040' } },
  // Jungle Safari
  elephant: { base: ELEPHANT, pal: { g: '#9aa0aa', e: '#8a8f98', k: '#1a1010', w: '#f4f0e0', d: '#6a6f78' } },
  zebra: { base: ZEBRA, pal: { h: '#f4f4f4', z: '#2a2a2a', m: '#2a2a2a', k: '#1a1010', n: '#5a5a5a', B: '#1a1a1a' } },
  toucan: { base: TOUCAN, pal: { k: '#2a2a3a', e: '#7ae0ff', o: '#ff8a2a', y: '#ffd84a', w: '#fff8e0', b: '#5a7ae0' } },
  // Sweet Treats
  strawcow: { base: COW, pal: { w: '#ffd0e0', k: '#ff5a8a', p: '#ff9ab8', h: '#fff0a0', B: '#c84a7a' } },
  candysheep: { base: SHEEP, pal: { f: '#ffc0e0', F: '#a8d8ff', d: '#e88ab0', e: '#ffffff' } },
  pastelhen: { base: HEN('w'), pal: { w: '#c8f0ff', r: '#ff8ab0', y: '#ffd84a' } },
  // Rainy Rainbow
  duck: { base: DUCK, pal: { g: '#2a8a4a', k: '#1a1010', y: '#ffa82a', w: '#f4f0e8' } },
  // Moonlit Night
  owl: { base: OWL, pal: { o: '#8a6a4a', y: '#ffd84a', k: '#1a1010', n: '#e8a040', b: '#c8a878' } },
  sleepysheep: { base: SHEEP, pal: { f: '#b8c0e0', F: '#9aa4c8', d: '#3a3a5a', e: '#d8e0ff' } },
  // Robot Farm
  robocow: { base: COW, pal: { w: '#c8d0d8', k: '#5a6470', p: '#7ae0ff', h: '#ff5a5a', B: '#3a4450' } },
  robosheep: { base: SHEEP, pal: { f: '#b8c4d0', F: '#8a96a4', d: '#4a5462', e: '#7ae0ff' } },
  robohen: { base: HEN('w'), pal: { w: '#c8d0d8', r: '#7ae0ff', y: '#5a6470', k: '#ff5a5a' } },
  mooncow: { base: COW, pal: { w: '#d8e4f8', k: '#7a5ad8', p: '#b8a0f0', h: '#ffd84a', B: '#5a4a8a' } },
  moonsheep: { base: SHEEP, pal: { f: '#eadcff', F: '#c4acf0', d: '#5a4a8a', e: '#ffd84a' } },
  alien: { base: ALIEN, pal: ALIEN.pal },
  horse: { base: HORSE, pal: HORSE.pal },
};
let swap = null;
// mapping like { cow: 'horse' }, or null for the usual animals
export function setAnimalTheme(map) { swap = map || null; }
function look(kind) {
  const sk = swap && SKINS[swap[kind]];
  return sk ? { k: sk.base, pal: sk.pal, id: swap[kind] } : { k: KINDS[kind], pal: null, id: kind };
}

const cache = new Map();
function sprite(rows, flip, pal = null, id = '') {
  const key = rows.join('/') + flip + id;
  if (cache.has(key)) return cache.get(key);
  const w = Math.max(...rows.map((r) => r.length)) + 2, h = rows.length + 2;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const col = (pal && pal[ch]) || PAL[ch];
    if (ch === '.' || !col) return;
    c.fillStyle = col;
    c.fillRect(flip ? w - 2 - x : x + 1, y + 1, 1, 1);
  }));
  const img = c.getImageData(0, 0, w, h), d = img.data, solid = new Uint8Array(w * h);
  for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) continue;
    if ((x && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y && solid[i - w]) || (y < h - 1 && solid[i + w])) {
      d.set(OUTLINE, i * 4); d[i * 4 + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  cache.set(key, cv);
  return cv;
}

// ---------- animals ----------
let animals = [], animalKey = '', blocked = [];
const SIZE = { cow: [18, 13], sheep: [15, 10], hen: [9, 9], brownhen: [9, 9] };
// True if an animal standing with its feet at (x, y) would overlap scenery.
function clear(kind, x, y) {
  const [w, h] = SIZE[kind], ax0 = x - w / 2, ax1 = x + w / 2, ay0 = y - h;
  return blocked.every((b) => ax1 < b.x0 || ax0 > b.x1 || y < b.y0 || ay0 > b.y1);
}
function spot(kind, reg, fromX, fromY, span, rnd) {
  for (let i = 0; i < 12; i++) {
    const x = fromX == null ? reg.x0 + rnd() * Math.max(1, reg.x1 - reg.x0) : Math.min(reg.x1, Math.max(reg.x0, fromX + (rnd() - 0.5) * 2 * span));
    const y = fromY == null ? reg.y0 + rnd() * Math.max(1, reg.y1 - reg.y0) : Math.min(reg.y1, Math.max(reg.y0, fromY + (rnd() - 0.5) * span * 0.5));
    if (clear(kind, x, y)) return [x, y];
  }
  return null;
}
// regions: [{ x0, y0, x1, y1, big }] in game coordinates. avoid: [{x0, y0, x1, y1}] scenery boxes.
export function setupAnimals(def, regions, avoid = []) {
  blocked = avoid;
  const key = def.i + '|' + regions.map((r) => [r.x0, r.y0, r.x1, r.y1].map(Math.round).join(',')).join(';');
  if (key === animalKey) return;
  animalKey = key;
  const r = rng(def.seed + '-animals');
  const big = regions.find((g) => g.big) || regions[0];
  const small = regions.find((g) => !g.big) || regions[0];
  const herd = [];
  // a calm amount: up to two big animals and two chickens, varying by farm
  const nBig = 1 + Math.floor(r() * 2), nHen = 1 + Math.floor(r() * 2);
  // narrow side strips only fit sheep
  for (let i = 0; i < nBig; i++) herd.push([!big.narrow && r() < 0.5 ? 'cow' : 'sheep', big]);
  for (let i = 0; i < nHen; i++) herd.push([r() < 0.6 ? 'hen' : 'brownhen', small]);
  animals = [];
  for (const [kind, reg] of herd) {
    const at = spot(kind, reg, null, null, 0, r);
    if (!at) continue; // no clear spot on this farm: leave it out rather than overlap scenery
    const [x, y] = at;
    animals.push({ kind, reg, x, y, tx: x, ty: y, face: r() < 0.5 ? 1 : -1, mode: 'idle', t: r() * 4, anim: r() * 2 });
  }
}

// The animal at a farm point, if it can be patted now (each one has a 20 second cooldown).
// Patting makes it hop. Returns the animal or null.
export function patAt(x, y) {
  for (const a of animals) {
    const [w, h] = SIZE[a.kind];
    if (Math.abs(x - a.x) <= w / 2 + 3 && y <= a.y + 3 && y >= a.y - h - 4) {
      if (a.patT > 0) return null;
      a.patT = 20; a.hop = 0.5;
      return a;
    }
  }
  return null;
}
export function updateAnimals(dt) {
  for (const a of animals) {
    const k = KINDS[a.kind];
    a.t -= dt; a.anim += dt;
    if (a.patT > 0) a.patT -= dt;
    if (a.hop > 0) a.hop = Math.max(0, a.hop - dt);
    if (a.mode === 'walk') {
      const dx = a.tx - a.x, dy = a.ty - a.y, dist = Math.hypot(dx, dy);
      const step = k.speed * dt;
      if (dist <= step) { a.x = a.tx; a.y = a.ty; a.mode = Math.random() < 0.6 ? 'graze' : 'idle'; a.t = 2 + Math.random() * 5; }
      else { a.x += (dx / dist) * step; a.y += (dy / dist) * step; a.face = dx >= 0 ? 1 : -1; }
    } else if (a.t <= 0) {
      if (Math.random() < 0.55) {
        // wander a short way inside its pasture
        const span = a.kind.endsWith('hen') ? 22 : 34;
        const to = spot(a.kind, a.reg, a.x, a.y, span, Math.random);
        // only walk where the whole path end is clear; scenery is small, so this keeps them tidy
        if (to) { [a.tx, a.ty] = to; a.mode = 'walk'; } else { a.mode = 'idle'; a.t = 2; }
      } else { a.mode = Math.random() < 0.5 ? 'graze' : 'idle'; a.t = 2 + Math.random() * 4; }
    }
  }
}

// One animal's sprite for a given state, for scenes outside the farm (the title screen).
export function animalSprite(kind, mode, anim, face) {
  const k = KINDS[kind], hen = kind.endsWith('hen');
  let rows;
  if (mode === 'walk') rows = k.walk[Math.floor(anim * (hen ? 6 : 3)) % 2];
  else if (mode === 'graze') rows = hen && Math.floor(anim * 3) % 3 === 0 ? k.walk[0] : k.graze;
  else rows = k.walk[0];
  return sprite(rows, face < 0);
}
export const ANIMAL_SPEED = { cow: COW.speed, sheep: SHEEP.speed, hen: 9, brownhen: 9 };

export function drawAnimals(c) {
  const list = animals.slice().sort((p, q) => p.y - q.y);
  for (const a of list) {
    const { k, pal, id } = look(a.kind), hen = a.kind.endsWith('hen');
    let rows;
    if (a.mode === 'walk') rows = k.walk[Math.floor(a.anim * (hen ? 6 : 3)) % 2];
    else if (a.mode === 'graze') rows = hen && Math.floor(a.anim * 3) % 3 === 0 ? k.walk[0] : k.graze; // hens peck
    else rows = k.walk[0];
    const cv = sprite(rows, a.face < 0, pal, id);
    const x = Math.round(a.x - cv.width / 2), y = Math.round(a.y - cv.height - (a.hop > 0 ? Math.sin((0.5 - a.hop) * Math.PI * 2) * 3 : 0));
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.fillRect(x + 2, y + cv.height - 2, cv.width - 4, 2);
    c.drawImage(cv, x, y);
  }
}

// ---------- birds ----------
const BIRD = [
  ['k.....k', '.k...k.', '..kkk..', '...k...'],
  ['.......', '..kkk..', '.k.k.k.', 'k.....k'],
];
const BIRD_PAL = { k: '#3a3e52' };
let birds = [], nextBird = 6 + Math.random() * 10;

// tree: {x, y} canopy point; bounds: visible game-space rectangle {x0, x1, y0}
export function updateBirds(dt, tree, bounds) {
  nextBird -= dt;
  if (nextBird <= 0 && tree) {
    nextBird = 14 + Math.random() * 26;
    const fromTree = Math.random() < 0.5;
    const side = Math.random() < 0.5 ? bounds.x0 - 10 : bounds.x1 + 10;
    const edge = { x: side, y: bounds.y0 + 6 + Math.random() * 40 };
    const n = Math.random() < 0.4 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = fromTree ? tree : edge, b = fromTree ? edge : tree;
      const dur = Math.hypot(b.x - a.x, b.y - a.y) / (34 + Math.random() * 10);
      birds.push({ a, b, dur, t: -i * 0.35, off: i * 4, arc: 10 + Math.random() * 12, flap: Math.random() });
    }
  }
  for (const bd of birds) bd.t += dt;
  birds = birds.filter((bd) => bd.t < bd.dur);
}

export function drawBirds(c) {
  for (const bd of birds) {
    if (bd.t < 0) continue;
    const p = bd.t / bd.dur;
    const x = bd.a.x + (bd.b.x - bd.a.x) * p + bd.off;
    const y = bd.a.y + (bd.b.y - bd.a.y) * p - Math.sin(Math.PI * p) * bd.arc + bd.off * 0.5;
    const rows = BIRD[Math.floor((bd.t + bd.flap) * 8) % 2];
    const face = bd.b.x >= bd.a.x;
    c.fillStyle = BIRD_PAL.k;
    rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
      if (ch !== '.') c.fillRect(Math.round(x) + (face ? rx : 6 - rx) - 3, Math.round(y) + ry - 2, 1, 1);
    }));
  }
}
