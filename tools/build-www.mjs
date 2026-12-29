// Copies the web game into www/, the folder Capacitor packages into the Android app.
// The app runs these files from the device, so it works fully offline.
//   Usage: node tools/build-www.mjs
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const out = new URL('www/', root);
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ['index.html', 'privacy.html', 'manifest.webmanifest']) cpSync(new URL(f, root), new URL(f, out));
for (const d of ['css', 'js', 'icons']) cpSync(new URL(d + '/', root), new URL(d + '/', out), { recursive: true });
console.log('wrote www/');
