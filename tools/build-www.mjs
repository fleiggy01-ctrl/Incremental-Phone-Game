// Copies the web game into www/, the folder Capacitor packages into the Android app.
// The app runs these files from the device, so it works fully offline.
//   Usage: node tools/build-www.mjs
import { cpSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
// Release guard: the RevenueCat Test Store key (test_...) must not ship. RELEASE=1 makes it fatal.
if (/REVENUECAT_API_KEY\s*=\s*'test_/.test(readFileSync(new URL('../js/shop.js', import.meta.url), 'utf8'))) {
  console.warn('\n!!! WARNING: js/shop.js still has the RevenueCat TEST key (test_...). Purchases are not real. Put the goog_ key in before releasing. !!!\n');
  if (process.env.RELEASE === '1') { console.error('RELEASE=1: refusing to build with a test_ RevenueCat key.'); process.exit(1); }
}
const root = new URL('../', import.meta.url);
const out = new URL('www/', root);
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ['index.html', 'privacy.html', 'manifest.webmanifest']) cpSync(new URL(f, root), new URL(f, out));
for (const d of ['css', 'js', 'icons']) cpSync(new URL(d + '/', root), new URL(d + '/', out), { recursive: true });
console.log('wrote www/');
