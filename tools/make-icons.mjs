// Writes icons/icon-192.png and icons/icon-512.png from a 16x16 pixel-art potato.
// No dependencies: PNG is encoded by hand with zlib.   Usage: node tools/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const PAL = { '.': [95, 163, 65], g: [78, 138, 54], d: [138, 90, 52], D: [111, 70, 39], p: [217, 168, 91], P: [184, 136, 64], k: [42, 26, 18], l: [63, 154, 58], L: [47, 122, 44], w: [255, 240, 200] };
const ART = [
  '................',
  '......lL........',
  '.....lllL.......',
  '....kkLlkk......',
  '...kppppppkk....',
  '..kpwppppppPk...',
  '..kpppppPpppk...',
  '.kppkppppkpppk..',
  '.kppkppppkpppk..',
  '.kpppppppppPpk..',
  '.kpPpkkkkppppk..',
  '..kpppppppPpk...',
  'dddkkpppppkkdddd',
  'DDDDDkkkkkDDDDDD',
  'dddddddddddddddd',
  'DDDDDDDDDDDDDDDD',
];

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function png(size) {
  const scale = size / 16;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const col = PAL[ART[Math.floor(y / scale)][Math.floor(x / scale)]];
      raw.set(col, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const s of [192, 512]) writeFileSync(new URL(`../icons/icon-${s}.png`, import.meta.url), png(s));
console.log('wrote icons/icon-192.png, icons/icon-512.png');
