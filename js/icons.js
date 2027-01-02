// Pixel-art UI icons, drawn from text maps and given the same dark outline as the farmer.
// Each map character is a palette colour; '.' is transparent.
import { drawPlayer, drawIcon } from './sprites.js?v=89';
import { HEIR_BY_ID } from './data.js?v=89';

const PAL = {
  w: '#ffffff', c: '#f6e0b0', D: '#c8a878', y: '#ffd84a', Y: '#c8962a', o: '#e8a040', g: '#6cc84a', G: '#2e8a2a',
  b: '#a86a34', B: '#6a4020', r: '#e04a3a', l: '#6ab8f0', L: '#3a70b0', s: '#d8d8d8', S: '#8a8a8a',
  p: '#e0b46a', P: '#a87838', f: '#f0b98d', n: '#ff7aa0',
};
const OUTLINE = [42, 26, 18];

const MAPS = {
  upgrades: ['.....gg.....', '....gggg....', '...gggggg...', '..gggggggg..', '.gggggggggg.', '....gggg....', '....gggg....', '....gggg....', '....GGGG....', '....GGGG....'],
  items: ['..s..s..s...', '..s..s..s...', '..s..s..s...', '..sssssss...', '.....b......', '.....b......', '.....b......', '.....b......', '.....b......', '.....B......'],
  skills: ['....GGGG....', '..GGggggGG..', '.GggggggggG.', 'GggggggggggG', 'GggggggggggG', '.GggggggggG.', '..GGGggGGG..', '.....BB.....', '.....BB.....', '....BBBB....'],
  maps: ['ccccDcccDccc', 'ccccDcccDrcr', 'cgccDcccDcrc', 'cgglDcccDrcr', 'ccclDlccDccc', 'ccccDlllDccc', 'ccccDcclDlcc', 'ccccDcccDcll', 'ccccDcccDccc'],
  daily: ['..B.....B...', 'rrBrrrrrBrrr', 'rrrrrrrrrrrr', 'cccccccccccc', 'cSSccSSccSSc', 'cccccccccccc', 'cSSccggccSSc', 'cccccggccccc', 'cccccccccccc'],
  ranks: ['..yyyyyyyy..', 'yyywyyyyyyyy', 'y.ywyyyyyy.y', 'y.yyyyyyyy.y', '.yyyyyyyyyy.', '...yyyyyy...', '.....yy.....', '.....yy.....', '....YYYY....', '...YYYYYY...'],
  sound: ['.....S......', '....SS...l..', 'SSSSSS.l..l.', 'SSSSSS..l.l.', 'SSSSSS..l.l.', 'SSSSSS.l..l.', '....SS...l..', '.....S......'],
  muted: ['.....S......', '....SS......', 'SSSSSS.r..r.', 'SSSSSS..rr..', 'SSSSSS..rr..', 'SSSSSS.r..r.', '....SS......', '.....S......'],
  gear: ['.....ss.....', '..s.ssss.s..', '..ssssssss..', '...ssSSss...', 'ssssS..Sssss', 'ssssS..Sssss', '...ssSSss...', '..ssssssss..', '..s.ssss.s..', '.....ss.....'],
  cash: ['gggggggggggg', 'gGggggggggGg', 'gggggGGggggg', 'ggggGggGgggg', 'gggggGGggggg', 'gGggggggggGg', 'gggggggggggg'],
  coin: ['..yyyyyy..', '.yywyyyyy.', 'yywyyYyyyY', 'yyyyyYyyyY', 'yyyyyYyyyY', 'yyyyyYyyyY', '.yyyyyyyY.', '..YYYYYY..'],
  potato: ['...pppp.....', '.pppppppp...', 'pppPpppppp..', 'pppppppPppp.', '.ppppppppppp', '..pPpppppppp', '...pppppppp.', '....pppppp..'],
  basket: ['...p.pp.p...', '..pppppppp..', 'bbbbbbbbbbbb', 'bBbBbBbBbBbB', '.bbbbbbbbbb.', '.BbBbBbBbBb.', '..BBBBBBBB..'],
  lock: ['..SSSS..', '.S....S.', '.S....S.', 'yyyyyyyy', 'yyyBByyy', 'yyyBByyy', 'yyyyyyyy'],
  close: ['rr....rr', 'rrr..rrr', '.rrrrrr.', '..rrrr..', '..rrrr..', '.rrrrrr.', 'rrr..rrr', 'rr....rr'],
  fullscreen: ['www..www', 'w......w', 'w......w', '........', '........', 'w......w', 'w......w', 'www..www'],
  hand: ['...f.f.f....', '...f.f.f.f..', '...fffffff..', '.f.fffffff..', '.fffffffff..', '..ffffffff..', '...ffffff...', '....ffff....'],
  clover: ['.gg..gg.', 'gggggggg', 'gggGGggg', '.gGGGGg.', 'gggGGggg', 'gggggggg', '.gg..gg.', '....G...', '...G....'],
  chart: ['........yy', '........yy', '.....gg.yy', '.....gg.yy', '..ll.gg.yy', '..ll.gg.yy', 'SSSSSSSSSS'],
  boots: ['..BBBB....', '..BbbB....', '..BbbB....', '..BbbB....', '..BbbbbBB.', '..BbbbbbbB', '..BBBBBBBB'],
  chute: ['...yy...', '...yy...', '.yyyyyy.', '..yyyy..', '...yy...', 'bbbbbbbb', 'b......b', 'bbbbbbbb'],
  cart: ['..pp.pp...', '.pppppppp.', 'bbbbbbbbbb', 'bBbBbBbBbb', '.bbbbbbbb.', '..S....S..', '.SSS..SSS.', '..S....S..'],
  house: ['.....rr.....', '...rrrrrr...', '.rrrrrrrrrr.', 'rrrrrrrrrrrr', '.bbbbbbbbbb.', '.bllbbbBBbb.', '.bllbbbBBbb.', '.bbbbbbBBbb.'],
  paw: ['.b..b..b.', '.b..b..b.', '.........', 'b..bbb..b', '..bbbbb..', '.bbbbbbb.', '.bbbbbbb.', '..bb.bb..'],
  flag: ['S.........', 'Srrrrrr...', 'Srrrrrrr..', 'Srrrrrr...', 'Srrrrr....', 'S.........', 'S.........', 'S.........', 'S.........'],
  pencil: ['......rr', '.....ryr', '....yyy.', '...yyy..', '..yyy...', '.cyy....', '.Bc.....', 'B.......'],
  star: ['....y....', '....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.yy...yy.'],
  check: ['.......g', '......gg', '.....gg.', 'g...gg..', 'gg.gg...', '.ggg....', '..g.....'],
  commune: ['..g.....g...', '.ggg...ggg..', '.pPpp.pPpp..', 'ppppppppppp.', 'pPpppppPppp.', 'ppppppppppp.', '.ppppppppp..'],
  ribbon: ['..rrrr..', '.rrwwrr.', 'rrwyywrr', 'rrwyywrr', '.rrwwrr.', '..rrrr..', '.rr..rr.', 'rr....rr'],
  walk: ['....ff....', '....ff....', '...rrrr...', '..r.rr.r..', '....LL....', '...L..L...', '..L....L..'],
};

const cache = new Map();

function outline(c, w, h) {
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

// Every icon is centred on a square canvas so they line up in rows and buttons.
function fromMap(rows, pal = PAL) {
  const h0 = rows.length, w0 = Math.max(...rows.map((r) => r.length));
  const size = Math.max(14, w0 + 2, h0 + 2);
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const c = cv.getContext('2d');
  const ox = Math.floor((size - w0) / 2), oy = Math.floor((size - h0) / 2);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && pal[ch]) { c.fillStyle = pal[ch]; c.fillRect(ox + x, oy + y, 1, 1); }
  }));
  outline(c, size, size);
  return cv.toDataURL();
}

// Heirloom Potatoes: three potato shapes painted in each variety's colours, with its marks (eyes, speckles or stripes).
// s skin, d shade, h light, m mark. 'heirx:<id>' is the same potato as a dark shape, for one not found yet.
const HEIR_SHAPES = {
  round: ['...ssss.....', '.shhssssss..', 'shhsssssssss', 'ssssssssssds', '.ssssssssdss', '..sssssssdd.', '...sssddd...', '....dddd....'],
  long: ['..ssssssss....', '.shhsssssssss.', 'shhssssssssssd', 'sssssssssssssd', '.dsssssssssdd.', '..dddddddddd..'],
  finger: ['..ssssssssss.', '.shhsssssssss.', '.sssssssssssd.', '..ddddddddddd.'],
};
const MARK = { eyes: (x, y) => (x * 3 + y * 5) % 11 === 0, speckle: (x, y) => (x * 7 + y * 3) % 9 === 0, stripe: (x, y) => (x + y) % 4 === 0, none: () => false };
function heirloomMap(h) {
  const mark = MARK[h.mark];
  return HEIR_SHAPES[h.shape].map((row, y) => [...row].map((ch, x) => (ch === 's' && mark(x, y) ? 'm' : ch)).join(''));
}
function heirloomURL(id, found) {
  const h = HEIR_BY_ID.get(id);
  if (!h) return fromMap(MAPS.potato);
  const pal = found ? { s: h.col[0], d: h.col[1], h: h.col[2], m: h.col[3] } : { s: '#4a3a30', d: '#3a2c24', h: '#5a4a40', m: '#4a3a30' };
  return fromMap(heirloomMap(h), pal);
}

// Mysterious Pet Treat: a glowing purple and gold bone biscuit with a sparkle
const TREAT_MAP = ['.........y...', '........yyy..', '.vuu....uuy..', 'vuuuuuuuuuuu.', 'uudyyyyyydud.', 'duuuuuuuuuud.', '.duu....uud..'];
const TREAT_PAL = { u: '#a85ad8', v: '#dcb0f8', d: '#6a2a9a', y: '#ffd84a' };

export function iconURL(name) {
  if (!cache.has(name)) {
    if (name.startsWith('heir:')) cache.set(name, heirloomURL(name.slice(5), true));
    else if (name.startsWith('heirx:')) cache.set(name, heirloomURL(name.slice(6), false));
    else if (name === 'treat') cache.set(name, fromMap(TREAT_MAP, TREAT_PAL));
    else if (MAPS[name]) cache.set(name, fromMap(MAPS[name]));
    else {
      // item icons from the game sprites (they already carry their own dark pixels)
      const cv = document.createElement('canvas');
      cv.width = 14; cv.height = 14;
      drawIcon(cv.getContext('2d'), name, 2, 2, 1);
      cache.set(name, cv.toDataURL());
    }
  }
  return cache.get(name);
}

// <img> markup for an icon. Internal names only, never user text.
export const px = (name, cls = 'i') => `<img class="px ${cls}" src="${iconURL(name)}" alt="">`;

// The farmer's head and shoulders, for the Me tab.
export function portraitURL(look) {
  const cv = document.createElement('canvas');
  cv.width = 22; cv.height = 22;
  const c = cv.getContext('2d');
  drawPlayer(c, look, 3, 5, {});
  return cv.toDataURL();
}

// Swap every element with data-icon="name" for its pixel icon.
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((e) => { e.innerHTML = px(e.dataset.icon, e.dataset.cls || 'i'); });
}
