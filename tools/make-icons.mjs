// Generates every app icon from one piece of pixel art (no dependencies; PNGs are encoded by hand).
//   icons/icon-192.png, icons/icon-512.png       web / PWA
//   store/icon-512.png                           Google Play listing icon
//   android/app/src/main/res/mipmap-*/...        Android launcher icons (legacy, round, adaptive layers)
//   ios/App/App/Assets.xcassets/...              iOS app icon (1024, opaque RGB: the App Store rejects an alpha channel) and splash
// Usage: node tools/make-icons.mjs
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const root = new URL('../', import.meta.url);

// The potato mascot, 24x24. '.' is transparent.
const PAL = {
  k: [42, 26, 18], p: [224, 180, 106], P: [184, 136, 64], w: [255, 240, 200], e: [42, 26, 18],
  c: [240, 150, 150], l: [108, 200, 74], L: [46, 138, 42], m: [138, 74, 42],
};
const POTATO = [
  '..........lL............',
  '.........lllL...........',
  '........llLlLl..........',
  '.........LlLL...........',
  '......kkkkLkkkk.........',
  '....kkppppppppppkk......',
  '...kppwwppppppppppk.....',
  '..kppwppppppppppppPk....',
  '..kpppppppppppPpppPk....',
  '.kpppppekppppekpppppk...',
  '.kpppppeeppppeeppppPk...',
  '.kpPppppppppppppppppk...',
  '.kppppcppppppppcppppPk..',
  '.kppppppmmmmmmpppPpppk..',
  '.kpppppppmmmmppppppppk..',
  '..kpPppppppppppppppPk...',
  '..kppppppppPpppppppPk...',
  '...kppppppppppppPppk....',
  '....kkPpppppppppPkk.....',
  '......kkkkkkkkkkk.......',
  '........................',
  '........................',
  '........................',
  '........................',
];
const BG = [95, 163, 65], BG2 = [78, 138, 54], SOIL = [138, 90, 52], SOIL2 = [111, 70, 39];

// ---- PNG encoding ----
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
// pixel(x, y) -> [r, g, b, a]
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) raw.set(pixel(x, y), y * (size * 4 + 1) + 1 + x * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// Same, but 24-bit RGB with no alpha channel (iOS app icon). Alpha of pixel() is ignored.
function pngRGB(size, pixel) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) raw.set(pixel(x, y).slice(0, 3), y * (size * 3 + 1) + 1 + x * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const write = (rel, buf) => {
  const url = new URL(rel, root);
  mkdirSync(new URL('./', url), { recursive: true });
  writeFileSync(url, buf);
};

// Potato art sampled into a box of `box` px, centred at (cx, cy); returns rgba or null.
function potatoAt(x, y, box, cx, cy) {
  const s = box / 24, gx = Math.floor((x - (cx - box / 2)) / s), gy = Math.floor((y - (cy - box / 2)) / s);
  if (gx < 0 || gy < 0 || gx >= 24 || gy >= 24) return null;
  const ch = POTATO[gy][gx];
  return ch === '.' ? null : [...PAL[ch], 255];
}
// The potato as a single-colour shape (white, transparent where the face details are).
function monoAt(x, y, box, cx, cy) {
  const s = box / 24, gx = Math.floor((x - (cx - box / 2)) / s), gy = Math.floor((y - (cy - box / 2)) / s);
  if (gx < 0 || gy < 0 || gx >= 24 || gy >= 24) return [0, 0, 0, 0];
  const ch = POTATO[gy][gx];
  return ch === '.' || ch === 'e' || ch === 'm' || ch === 'c' ? [0, 0, 0, 0] : [255, 255, 255, 255];
}
// Background: grass with a strip of soil at the bottom, in chunky pixels.
function backgroundAt(x, y, size) {
  const s = size / 24, gx = Math.floor(x / s), gy = Math.floor(y / s);
  if (gy >= 19) return [...((gy + gx) % 3 === 0 ? SOIL2 : SOIL), 255];
  return [...((gx * 7 + gy * 13) % 11 === 0 ? BG2 : BG), 255];
}
// Full square icon: background + potato (potato shifted down a little to sit on the soil)
const fullIcon = (size) => png(size, (x, y) => potatoAt(x, y + size * 0.06, size * 0.86, size / 2, size / 2) || backgroundAt(x, y, size));

write('icons/icon-192.png', fullIcon(192));
write('icons/icon-512.png', fullIcon(512));
write('store/icon-512.png', fullIcon(512));

// Android launcher icons
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
if (existsSync(new URL('android/app/src/main/res/', root))) {
  for (const [d, k] of Object.entries(DENS)) {
    const legacy = Math.round(48 * k), layer = Math.round(108 * k);
    write(`android/app/src/main/res/mipmap-${d}/ic_launcher.png`, fullIcon(legacy));
    // round legacy icon: same art, transparent outside the circle
    write(`android/app/src/main/res/mipmap-${d}/ic_launcher_round.png`, png(legacy, (x, y) => {
      const r = legacy / 2, dx = x + 0.5 - r, dy = y + 0.5 - r;
      if (dx * dx + dy * dy > r * r) return [0, 0, 0, 0];
      return potatoAt(x, y + legacy * 0.06, legacy * 0.86, r, r) || backgroundAt(x, y, legacy);
    }));
    // adaptive layers (108dp canvas, launcher masks to the centre ~72dp): keep the potato inside the safe zone
    write(`android/app/src/main/res/mipmap-${d}/ic_launcher_foreground.png`, png(layer, (x, y) => potatoAt(x, y, layer * 0.62, layer / 2, layer * 0.53) || [0, 0, 0, 0]));
    write(`android/app/src/main/res/mipmap-${d}/ic_launcher_background.png`, png(layer, (x, y) => backgroundAt(x, y, layer)));
    // notification icon (status bar): the potato's white silhouette on a transparent background, 24dp
    const sb = Math.round(24 * k);
    write(`android/app/src/main/res/drawable-${d}/ic_stat_icon.png`, png(sb, (x, y) => monoAt(x, y, sb, sb / 2, sb / 2)));
    // themed icon (Android 13+): one colour, the phone tints it. Only the shape counts, so the eyes,
    // mouth and cheeks are cut out to keep the face readable.
    write(`android/app/src/main/res/mipmap-${d}/ic_launcher_monochrome.png`, png(layer, (x, y) => monoAt(x, y, layer * 0.62, layer / 2, layer * 0.53)));
  }
}

// iOS app icon (1024, no alpha) and launch image (the game's dark brown with the potato in the middle)
const IOS_ASSETS = 'ios/App/App/Assets.xcassets/';
if (existsSync(new URL(IOS_ASSETS, root))) {
  write(IOS_ASSETS + 'AppIcon.appiconset/AppIcon-512@2x.png', pngRGB(1024, (x, y) => potatoAt(x, y + 1024 * 0.06, 1024 * 0.86, 512, 512) || backgroundAt(x, y, 1024)));
  const splash = pngRGB(2732, (x, y) => potatoAt(x, y, 640, 1366, 1366) || [45, 32, 20]);
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) write(IOS_ASSETS + 'Splash.imageset/' + f, splash);
}
console.log('icons written');
