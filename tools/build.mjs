// Bundles the game into one HTML file (dist/spudillion.html) that runs by double-click,
// because browsers block ES modules on file://.   Usage: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const order = ['util', 'namecheck', 'lang_es', 'lang_pt', 'lang_de', 'lang_id', 'lang_ru', 'lang_hi', 'lang_ja', 'lang_ko', 'lang_zh', 'lang', 'i18n', 'data', 'fairsave', 'state', 'fair', 'heirloom', 'commune', 'native', 'sprites', 'daynight', 'icons', 'fx', 'life', 'title', 'pixelfont', 'themes', 'shop', 'cloud', 'notify', 'alerts', 'tutorial', 'leaderboard', 'audio', 'names', 'ui', 'fairui', 'heirui', 'guide', 'coui', 'petgame', 'petui', 'main'];
// Release guard: the RevenueCat Test Store key (test_...) must not ship.
if (/REVENUECAT_API_KEY\s*=\s*'test_/.test(read('js/shop.js'))) {
  console.warn('\n!!! WARNING: js/shop.js still has the RevenueCat TEST key (test_...). Purchases are not real. Put the goog_ key in before releasing. !!!\n');
  if (process.env.RELEASE === '1') { console.error('RELEASE=1: refusing to build with a test_ RevenueCat key.'); process.exit(1); }
}
let code = '';
for (const m of order) {
  let src = read(`js/${m}.js`);
  // `export const A = 1, B = 2;` only exports A in the bundle (B would be undefined at run time)
  if (/^export\s+(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*[^;\n(){}\[\]=>]*,\s*[A-Za-z_$][\w$]*\s*=/m.test(src)) throw new Error(`${m}.js: export one name per const ("export const A = 1, B = 2" is not supported by the bundler)`);
  const names = [];
  src = src.replace(/import\s*\{([^}]*)\}\s*from\s*'\.\/(\w+)\.js(?:\?v=\d+)?';/g,
    (_, items, mod) => `const {${items.replace(/\s+/g, ' ').replace(/ as /g, ': ')}} = M_${mod};\n`);
  src = src.replace(/export\s+(const|let|function|async function)\s+(\w+)/g, (_, k, n) => { names.push(n); return `${k} ${n}`; });
  if (/^export\s*\{/m.test(src)) throw new Error(`${m}.js: export { } lists are not supported by the bundler`);
  code += `const M_${m} = (() => {\n${src}\nreturn {${names.join(',')}};\n})();\n`;
}
const html = read('index.html')
  .replace(/<script type="module" src="js\/main.js[^"]*"><\/script>/, () => `<script>\n${code}</script>`)
  .replace(/<link rel="stylesheet" href="css\/style.css[^"]*">/, () => `<style>\n${read('css/style.css').replace(/url\('fonts\/([^']+)'\)/g, (_, f) => `url('data:font/ttf;base64,${readFileSync(new URL('../css/fonts/' + f, import.meta.url)).toString('base64')}')`)}</style>`)
  .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/spudillion.html', import.meta.url), html);
console.log('wrote dist/spudillion.html', html.length, 'bytes');
