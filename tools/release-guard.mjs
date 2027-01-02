// Release guard, shared by tools/build.mjs and tools/build-www.mjs, the Android workflow and the npm release scripts.
//   RELEASE=1 (or true/yes)    fail unless the Android build is configured for production:
//                              a goog_ RevenueCat key, ADS_TESTING === false, real (non-Google-sample) AdMob unit and app id
//                              of the same publisher, no debuggable WebView or manifest, one consistent applicationId,
//                              and an Android versionCode above the last one uploaded to Play.
//   RELEASE=1 PLATFORM=ios     the iOS equivalents (appl_ key, real AdMob iOS unit, real Info.plist app id).
//   node tools/release-guard.mjs --signing   (with RELEASE=1) also fail unless the upload key is configured
//                              (android/keystore.properties or the SPUD_KEYSTORE_* variables). Run it right before gradle.
//   node tools/release-guard.mjs --bundle <file.aab|file.apk>   read js/shop.js out of a built bundle and apply the same rules,
//                              so what is shipped is checked, not only what is in git.
// Without RELEASE the problems are only printed as warnings, so development and debug builds keep working.
// Missing or unreadable configuration counts as a problem (the guard fails closed).
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const GOOGLE_SAMPLE_PUBLISHER = '3940256099942544';   // Google's published AdMob test app and ad unit ids all start with this
// Only a real declaration counts (a comment that mentions "ADS_TESTING = true" must not be read as the setting).
const decl = (name) => `^[ \\t]*(?:export\\s+)?(?:const|let|var)\\s+${name}\\s*=\\s*`;
const grab = (src, name) => (src.match(new RegExp(`${decl(name)}'([^']*)'`, 'm')) || [])[1];
const grabRaw = (src, name) => (src.match(new RegExp(`${decl(name)}([A-Za-z0-9_'"]+)`, 'm')) || [])[1];
const isRelease = (env = process.env) => /^(1|true|yes)$/i.test(String(env.RELEASE || ''));

// The rules on js/shop.js (also used on the copy inside a built bundle).
export function checkShop(shop, ios) {
  const problems = [];
  const add = (m) => problems.push(m);
  const testing = grabRaw(shop, 'ADS_TESTING');
  if (testing !== 'false') add(`js/shop.js: ADS_TESTING must be false in a release, it is ${testing === undefined ? 'missing' : testing}.`);
  const unitName = ios ? 'ADMOB_IOS_REWARDED_UNIT' : 'ADMOB_REWARDED_UNIT';
  const unit = grab(shop, unitName);
  if (!unit) add(`js/shop.js: ${unitName} is missing or empty.`);
  else if (!/^ca-app-pub-\d+\/\d+$/.test(unit)) add(`js/shop.js: ${unitName} must be the AdMob rewarded unit (ca-app-pub-.../...), it is "${unit}".`);
  else if (unit.includes(GOOGLE_SAMPLE_PUBLISHER)) add(`js/shop.js: ${unitName} is Google's sample test unit "${unit}". Put the real unit in.`);
  if (ios) {
    const key = grab(shop, 'REVENUECAT_IOS_API_KEY');
    if (!key) add('js/shop.js: REVENUECAT_IOS_API_KEY is missing or empty.');
    else if (!/^appl_(?!.*REPLACE)[A-Za-z0-9]{16,}$/.test(key)) add(`js/shop.js: REVENUECAT_IOS_API_KEY must be the RevenueCat App Store key (appl_...), it is "${key}".`);
  } else {
    const key = grab(shop, 'REVENUECAT_API_KEY');
    if (!key) add('js/shop.js: REVENUECAT_API_KEY is missing or empty. Purchases would not work.');
    else if (/^test_/.test(key)) add('js/shop.js still has the RevenueCat TEST key (test_...). Purchases are not real. Put the goog_ key in before releasing.');
    else if (!/^goog_(?!.*REPLACE)[A-Za-z0-9]{16,}$/.test(key)) add(`js/shop.js: REVENUECAT_API_KEY must be the RevenueCat Google Play key (goog_...), it is "${key}".`);
  }
  return problems;
}

// files: { 'js/shop.js': text, ... } (a missing entry is a problem). released: the last versionCode uploaded to Play.
export function checkConfig(files, { ios = false } = {}) {
  const problems = [];
  const need = (p) => { if (typeof files[p] !== 'string' || !files[p].trim()) { problems.push(`${p}: missing or empty. A release cannot be checked without it.`); return null; } return files[p]; };
  const shop = need('js/shop.js');
  if (shop) problems.push(...checkShop(shop, ios));
  if (ios) {
    const plist = need('ios/App/App/Info.plist');
    if (plist) {
      const appId = (plist.match(/<key>GADApplicationIdentifier<\/key>\s*<string>([^<]*)<\/string>/) || [])[1] || '';
      if (!/^ca-app-pub-\d+~\d+$/.test(appId)) problems.push(`ios/App/App/Info.plist: GADApplicationIdentifier must be the AdMob iOS app id (ca-app-pub-...~...), it is "${appId}". The AdMob SDK crashes at start-up with a placeholder.`);
      else if (appId.includes(GOOGLE_SAMPLE_PUBLISHER)) problems.push(`ios/App/App/Info.plist: GADApplicationIdentifier is Google's sample app id "${appId}".`);
    }
    return problems;
  }
  const manifest = need('android/app/src/main/AndroidManifest.xml');
  if (manifest) {
    const appId = (manifest.match(/com\.google\.android\.gms\.ads\.APPLICATION_ID"\s*android:value="([^"]*)"/) || [])[1] || '';
    if (!/^ca-app-pub-\d+~\d+$/.test(appId)) problems.push(`AndroidManifest.xml: the AdMob APPLICATION_ID must be the real app id (ca-app-pub-...~...), it is "${appId}". The AdMob SDK crashes at start-up without one.`);
    else if (appId.includes(GOOGLE_SAMPLE_PUBLISHER)) problems.push(`AndroidManifest.xml: the AdMob APPLICATION_ID is Google's sample app id "${appId}".`);
    else {
      const unit = shop && grab(shop, 'ADMOB_REWARDED_UNIT');
      if (unit && /^ca-app-pub-\d+\//.test(unit) && unit.split('/')[0].split('-').pop() !== appId.split('~')[0].split('-').pop()) problems.push('AndroidManifest.xml: the AdMob app id and the rewarded unit in js/shop.js belong to different AdMob publishers.');
    }
    if (/android:debuggable\s*=\s*"true"/.test(manifest)) problems.push('AndroidManifest.xml: android:debuggable="true" in a release.');
    if (!/android:screenOrientation\s*=\s*"portrait"/.test(manifest)) problems.push('AndroidManifest.xml: the activity must stay portrait (owner decision).');
  }
  const cap = need('capacitor.config.json');
  let capJson = null;
  if (cap) { try { capJson = JSON.parse(cap); } catch (e) { problems.push('capacitor.config.json: not valid JSON.'); } }
  if (capJson && capJson.android && capJson.android.webContentsDebuggingEnabled === true) problems.push('capacitor.config.json: android.webContentsDebuggingEnabled must not be true in a release.');
  const gradle = need('android/app/build.gradle');
  if (gradle) {
    const appId = (gradle.match(/applicationId\s+"([^"]*)"/) || [])[1];
    if (!appId || /^com\.(example|getcapacitor)\b/.test(appId)) problems.push(`android/app/build.gradle: applicationId is "${appId || ''}", not the Play package.`);
    if (capJson && appId && capJson.appId !== appId) problems.push(`applicationId differs: build.gradle "${appId}", capacitor.config.json "${capJson.appId}".`);
    const code = Number((gradle.match(/versionCode\s+(\d+)/) || [])[1]);
    if (!(Number.isInteger(code) && code >= 1 && code <= 2100000000)) problems.push('android/app/build.gradle: versionCode must be a whole number from 1 to 2100000000.');
    else {
      const last = need('android/last-released-versioncode.txt');
      const lastCode = last === null ? NaN : Number(last.trim());
      if (last !== null && !Number.isInteger(lastCode)) problems.push('android/last-released-versioncode.txt must hold one whole number (0 before the first upload).');
      else if (last !== null && code <= lastCode) problems.push(`android/app/build.gradle: versionCode ${code} is not above the last one uploaded to Play (${lastCode}). Play rejects it. Raise versionCode.`);
    }
    if (!/versionName\s+"\d+\.\d+\.\d+"/.test(gradle)) problems.push('android/app/build.gradle: versionName must look like 1.2.3.');
  }
  return problems;
}

// Is the upload key configured? props: contents of android/keystore.properties or null; env: process.env.
export function checkSigning(props, env, fileExists = existsSync) {
  const kp = {};
  for (const line of String(props || '').split(/\r?\n/)) { const m = line.match(/^\s*([A-Za-z]+)\s*=\s*(.*?)\s*$/); if (m) kp[m[1]] = m[2]; }
  const pick = (p, e) => kp[p] || env[e] || '';
  const problems = [];
  const file = pick('storeFile', 'SPUD_KEYSTORE_FILE');
  if (!file) problems.push('No upload keystore: set storeFile in android/keystore.properties or SPUD_KEYSTORE_FILE. Gradle would otherwise build an UNSIGNED bundle.');
  else if (!fileExists(file)) problems.push('The upload keystore file does not exist.');
  for (const [p, e] of [['storePassword', 'SPUD_KEYSTORE_PASSWORD'], ['keyAlias', 'SPUD_KEY_ALIAS'], ['keyPassword', 'SPUD_KEY_PASSWORD']]) if (!pick(p, e)) problems.push(`Signing setting ${p} (${e}) is empty.`);
  return problems;
}

const root = new URL('../', import.meta.url);
const readOpt = (p) => { try { return readFileSync(new URL(p, root), 'utf8'); } catch (e) { return undefined; } };
export const CONFIG_FILES = ['js/shop.js', 'ios/App/App/Info.plist', 'android/app/src/main/AndroidManifest.xml', 'capacitor.config.json', 'android/app/build.gradle', 'android/last-released-versioncode.txt'];

function report(problems, label) {
  for (const p of problems) console.warn(`\n!!! WARNING: ${p} !!!`);
  if (problems.length) console.warn('');
  if (problems.length && isRelease()) {
    console.error(`RELEASE=1${label}: refusing to build (${problems.length} problem${problems.length === 1 ? '' : 's'} above).`);
    process.exit(1);
  }
}

export function releaseGuard() {
  const ios = process.env.PLATFORM === 'ios';
  const files = {};
  for (const f of CONFIG_FILES) files[f] = readOpt(f);
  report(checkConfig(files, { ios }), ios ? ' PLATFORM=ios' : '');
}

// What is inside a built .aab (base/assets/public/...) or .apk (assets/public/...)
export function bundleShop(file) {
  for (const inner of ['base/assets/public/js/shop.js', 'assets/public/js/shop.js']) {
    try { return execFileSync('unzip', ['-p', file, inner], { encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { /* try the next layout */ }
  }
  return null;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2);
  if (a.includes('--signing')) {
    report(checkSigning(readOpt('android/keystore.properties'), process.env), ' signing');
  } else if (a[0] === '--bundle') {
    const shop = a[1] && bundleShop(a[1]);
    report(shop ? checkShop(shop, process.env.PLATFORM === 'ios') : [`${a[1]}: could not read assets/public/js/shop.js out of the bundle.`], ' bundle');
    console.log(`${a[1]}: bundle contents checked`);
  } else releaseGuard();
}
