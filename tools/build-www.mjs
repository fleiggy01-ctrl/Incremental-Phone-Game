// Copies the web game into www/, the folder Capacitor packages into the Android app.
// The app runs these files from the device, so it works fully offline.
//   Usage: node tools/build-www.mjs        (RELEASE=1 for a release build, PLATFORM=ios for the iOS checks)
import { cpSync, rmSync, mkdirSync } from 'node:fs';
// Release guard (see tools/release-guard.mjs): RELEASE=1 refuses to build with test keys; PLATFORM=ios checks the iOS keys.
import { releaseGuard } from './release-guard.mjs';
releaseGuard();
const root = new URL('../', import.meta.url);
const out = new URL('www/', root);
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ['index.html', 'privacy.html', 'manifest.webmanifest']) cpSync(new URL(f, root), new URL(f, out));
for (const d of ['css', 'js', 'icons']) cpSync(new URL(d + '/', root), new URL(d + '/', out), { recursive: true });
console.log('wrote www/');
