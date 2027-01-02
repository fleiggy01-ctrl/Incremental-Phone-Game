// Copies the web game into www/, the folder Capacitor packages into the Android app.
// The app runs these files from the device, so it works fully offline.
//   Usage: node tools/build-www.mjs        (RELEASE=1 for a release build, PLATFORM=ios for the iOS checks)
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
// Release guard (see tools/release-guard.mjs): RELEASE=1 refuses to build with test keys; PLATFORM=ios checks the iOS keys.
import { releaseGuard } from './release-guard.mjs';
releaseGuard();
const root = new URL('../', import.meta.url);
const out = new URL('www/', root);
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ['index.html', 'privacy.html', 'manifest.webmanifest']) cpSync(new URL(f, root), new URL(f, out));
for (const d of ['css', 'js', 'icons']) cpSync(new URL(d + '/', root), new URL(d + '/', out), { recursive: true });
// Development and test builds: SPUD_ADS_TESTING=1 turns on Google's test ads in the COPY in www/ (js/shop.js in git stays as it is), so a debug APK
// handed to testers never shows real ads (tapping real ads on your own phone can get an AdMob account suspended). A release refuses it.
if (process.env.SPUD_ADS_TESTING === '1') {
  if (/^(1|true|yes)$/i.test(process.env.RELEASE || '')) { console.error('SPUD_ADS_TESTING=1 with RELEASE=1: a release must not use test ads.'); process.exit(1); }
  const f = new URL('js/shop.js', out), src = readFileSync(f, 'utf8');
  if (!/^export const ADS_TESTING = false;/m.test(src)) { console.error('js/shop.js: could not find "export const ADS_TESTING = false;" to switch on test ads.'); process.exit(1); }
  writeFileSync(f, src.replace(/^export const ADS_TESTING = false;/m, 'export const ADS_TESTING = true;   // (test ads: set by SPUD_ADS_TESTING=1 in tools/build-www.mjs)'));
  console.log('www/js/shop.js: Google test ads ON (development build)');
}
console.log('wrote www/');
