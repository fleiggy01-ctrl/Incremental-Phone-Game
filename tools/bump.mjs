// Bumps the cache-busting build number everywhere. Run after changing any game file:
//   node tools/bump.mjs
// Browsers cache files separately, so without this a phone can load a new page with old code.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const cur = Number(read('index.html').match(/SPUD_BUILD = '(\d+)'/)[1]);
const next = cur + 1;
const edit = (p, fn) => writeFileSync(new URL(p, root), fn(read(p)));
edit('index.html', (t) => t.replace(/SPUD_BUILD = '\d+'/, `SPUD_BUILD = '${next}'`).replace(/\?v=\d+/g, `?v=${next}`));
edit('sw.js', (t) => t.replace(/spudillion-v\d+/, `spudillion-v${next}`).replace(/\?v=\d+/g, `?v=${next}`));
for (const f of readdirSync(new URL('js/', root))) edit(`js/${f}`, (t) => t.replace(/\.js\?v=\d+'/g, `.js?v=${next}'`).replace(/BUILD = '\d+'/, `BUILD = '${next}'`));
for (const f of readdirSync(new URL('test/', root)).filter((f) => f.endsWith('.mjs'))) edit(`test/${f}`, (t) => t.replace(/\?v=\d+'/g, `?v=${next}'`));
console.log(`build ${cur} -> ${next}`);
