// Release guard (tools/release-guard.mjs) and the release paths of .github/workflows/android.yml and package.json.
// Node only: no Android SDK, no network. Run: node test/release-guard-test.mjs
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkConfig, checkShop, checkSigning, bundleShop, CONFIG_FILES } from '../tools/release-guard.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const real = {}; for (const f of CONFIG_FILES) { try { real[f] = read(f); } catch (e) { real[f] = undefined; } }
const KEY = "goog_AbCdEfGhIjKlMnOpQrStUvWxYz";
// the repository's own config, with the production key the owner has still to provide
const good = { ...real, 'js/shop.js': real['js/shop.js'].replace(/(export const REVENUECAT_API_KEY = ')[^']*/, `$1${KEY}`) };
const withShop = (fn) => ({ ...good, 'js/shop.js': fn(good['js/shop.js']) });
const bad = (files, re, opts) => { const p = checkConfig(files, opts); assert.ok(p.some((m) => re.test(m)), `expected a problem matching ${re}, got ${JSON.stringify(p)}`); return p; };

// ---- the repository is release-ready once the production key is in (nothing else blocks a release) ----
assert.deepEqual(checkConfig(good), [], 'real config with a goog_ key passes');
// ---- and as it stands the only problem is the RevenueCat test key ----
{ const p = checkConfig(real); assert.equal(p.length, 1, JSON.stringify(p)); assert.match(p[0], /TEST key/); }

// ---- RevenueCat key ----
bad(withShop((s) => s.replace(/(REVENUECAT_API_KEY = ')[^']*/, "$1")), /missing or empty/);                 // was: an empty key passed
bad(withShop((s) => s.replace(/(REVENUECAT_API_KEY = ')[^']*/, '$1sk_secret_key_not_public_123456')), /goog_/);
bad(withShop((s) => s.replace(/(REVENUECAT_API_KEY = ')[^']*/, '$1goog_REPLACE_WITH_KEY_1234567')), /goog_/);
bad(withShop((s) => s.replace(/(REVENUECAT_API_KEY = ')[^']*/, '$1test_abcdefghijklmnop')), /TEST key/);
bad(withShop((s) => s.replace(/export const REVENUECAT_API_KEY[^\n]*\n/, '')), /missing or empty/);
// a comment that mentions a setting is not the setting
bad(withShop((s) => `// REVENUECAT_API_KEY = 'goog_AbCdEfGhIjKlMnOpQrStUvWxYz'\n` + s.replace(/(REVENUECAT_API_KEY = ')[^']*/, "$1test_abcdefghijklmnop")), /TEST key/);
assert.deepEqual(checkConfig(withShop((s) => `// set ADS_TESTING = true to test\n` + s)), [], 'comment about ADS_TESTING = true is ignored');
// ---- ads ----
bad(withShop((s) => s.replace('ADS_TESTING = false', 'ADS_TESTING = true')), /ADS_TESTING must be false/);
bad(withShop((s) => s.replace(/export const ADS_TESTING = false;\n/, '')), /ADS_TESTING must be false.*missing/);
bad(withShop((s) => s.replace('ADS_TESTING = false', 'ADS_TESTING = !!window.x')), /ADS_TESTING must be false/);
bad(withShop((s) => s.replace(/(ADMOB_REWARDED_UNIT = ')[^']*/, '$1ca-app-pub-3940256099942544/5224354917')), /sample/);
bad(withShop((s) => s.replace(/(ADMOB_REWARDED_UNIT = ')[^']*/, '$1')), /ADMOB_REWARDED_UNIT is missing/);
bad(withShop((s) => s.replace(/(ADMOB_REWARDED_UNIT = ')[^']*/, '$1REPLACE_ME')), /must be the AdMob rewarded unit/);
bad({ ...good, 'android/app/src/main/AndroidManifest.xml': good['android/app/src/main/AndroidManifest.xml'].replace(/ca-app-pub-\d+~\d+/, 'ca-app-pub-3940256099942544~3347511713') }, /sample app id/);
bad({ ...good, 'android/app/src/main/AndroidManifest.xml': good['android/app/src/main/AndroidManifest.xml'].replace(/ca-app-pub-\d+~\d+/, 'REPLACE') }, /APPLICATION_ID must be the real/);
bad({ ...good, 'android/app/src/main/AndroidManifest.xml': good['android/app/src/main/AndroidManifest.xml'].replace(/ca-app-pub-3604225147039574~/, 'ca-app-pub-1111111111111111~') }, /different AdMob publishers/);
// ---- debug flags and manifest ----
bad({ ...good, 'android/app/src/main/AndroidManifest.xml': good['android/app/src/main/AndroidManifest.xml'].replace('<application', '<application android:debuggable="true"') }, /debuggable/);
bad({ ...good, 'android/app/src/main/AndroidManifest.xml': good['android/app/src/main/AndroidManifest.xml'].replace('"portrait"', '"landscape"') }, /portrait/);
bad({ ...good, 'capacitor.config.json': good['capacitor.config.json'].replace('"webContentsDebuggingEnabled": false', '"webContentsDebuggingEnabled": true') }, /webContentsDebuggingEnabled/);
bad({ ...good, 'capacitor.config.json': '{oops' }, /not valid JSON/);
// ---- missing configuration: fail closed ----
for (const f of ['js/shop.js', 'android/app/src/main/AndroidManifest.xml', 'capacitor.config.json', 'android/app/build.gradle', 'android/last-released-versioncode.txt']) bad({ ...good, [f]: undefined }, new RegExp(f.replace(/[.\/]/g, '.') + '.*missing'));
bad({ ...good, 'android/app/build.gradle': '' }, /missing or empty/);
// ---- package id, version ----
bad({ ...good, 'capacitor.config.json': good['capacitor.config.json'].replace('"appId": "com.bustedpluggerstudios.spudillion"', '"appId": "com.example.app"') }, /applicationId differs/);
bad({ ...good, 'android/app/build.gradle': good['android/app/build.gradle'].replace(/applicationId "[^"]*"/, 'applicationId "com.example.app"') }, /not the Play package/);
const gradleWith = (code) => good['android/app/build.gradle'].replace(/versionCode \d+/, `versionCode ${code}`);
const last = (n) => ({ 'android/last-released-versioncode.txt': `${n}\n` });
assert.deepEqual(checkConfig({ ...good, ...last(0) }), []);
assert.deepEqual(checkConfig({ ...good, 'android/app/build.gradle': gradleWith(8), ...last(7) }), []);
bad({ ...good, 'android/app/build.gradle': gradleWith(7), ...last(7) }, /not above the last one uploaded/);     // the same code twice: Play rejects it
bad({ ...good, 'android/app/build.gradle': gradleWith(6), ...last(7) }, /not above the last one uploaded/);
bad({ ...good, 'android/app/build.gradle': gradleWith(0) }, /versionCode must be a whole number/);
bad({ ...good, 'android/app/build.gradle': gradleWith(2100000001) }, /versionCode must be a whole number/);
bad({ ...good, 'android/app/build.gradle': good['android/app/build.gradle'].replace(/versionCode \d+/, 'versionCode project.ext.code') }, /versionCode must be a whole number/);
bad({ ...good, ...last('abc') }, /one whole number/);
bad({ ...good, 'android/app/build.gradle': good['android/app/build.gradle'].replace(/versionName "[^"]*"/, 'versionName "one"') }, /versionName/);

// ---- iOS ----
const ios = (files) => checkConfig(files, { ios: true });
const iosGood = { ...good, 'js/shop.js': good['js/shop.js'].replace(/(REVENUECAT_IOS_API_KEY = ')[^']*/, '$1appl_AbCdEfGhIjKlMnOpQrSt').replace(/(ADMOB_IOS_REWARDED_UNIT = ')[^']*/, '$1ca-app-pub-3604225147039574/1234567890') };
const plist = (id) => `<key>GADApplicationIdentifier</key>\n<string>${id}</string>`;
assert.deepEqual(ios({ ...iosGood, 'ios/App/App/Info.plist': plist('ca-app-pub-3604225147039574~1111111111') }), []);
assert.ok(ios({ ...good, 'ios/App/App/Info.plist': plist('ca-app-pub-3604225147039574~1111111111') }).some((m) => /REVENUECAT_IOS_API_KEY/.test(m)), 'the placeholder iOS key is refused');
assert.ok(ios({ ...iosGood, 'ios/App/App/Info.plist': plist('ca-app-pub-3940256099942544~1458002511') }).some((m) => /sample/.test(m)));
assert.ok(ios({ ...iosGood, 'ios/App/App/Info.plist': plist('REPLACE') }).some((m) => /GADApplicationIdentifier/.test(m)));
assert.ok(ios({ ...iosGood, 'ios/App/App/Info.plist': undefined }).some((m) => /Info.plist/.test(m)));
assert.ok(ios({ ...iosGood, 'ios/App/App/Info.plist': plist('ca-app-pub-3604225147039574~1'), 'js/shop.js': iosGood['js/shop.js'].replace('ADS_TESTING = false', 'ADS_TESTING = true') }).some((m) => /ADS_TESTING/.test(m)));

// ---- signing inputs ----
const props = 'storeFile=/k/up.jks\nstorePassword=a\nkeyAlias=b\nkeyPassword=c\n';
assert.deepEqual(checkSigning(props, {}, () => true), []);
assert.deepEqual(checkSigning(null, { SPUD_KEYSTORE_FILE: '/k', SPUD_KEYSTORE_PASSWORD: 'a', SPUD_KEY_ALIAS: 'b', SPUD_KEY_PASSWORD: 'c' }, () => true), []);
assert.ok(checkSigning(null, {}, () => true).some((m) => /UNSIGNED/.test(m)), 'no keystore at all');
assert.ok(checkSigning(props, {}, () => false).some((m) => /does not exist/.test(m)));
assert.ok(checkSigning(props.replace('keyPassword=c', 'keyPassword='), {}, () => true).some((m) => /keyPassword/.test(m)));

// ---- the command line: RELEASE=1 stops, a development run only warns ----
const run = (env, args = []) => spawnSync(process.execPath, [new URL('../tools/release-guard.mjs', import.meta.url).pathname, ...args], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });
{
  const dev = run({}); assert.equal(dev.status, 0, 'development build keeps working'); assert.match(dev.stderr, /TEST key/);
  for (const v of ['1', 'true', 'yes']) { const r = run({ RELEASE: v }); assert.equal(r.status, 1, `RELEASE=${v} refuses the test key`); }
  assert.equal(run({ RELEASE: '0' }).status, 0, 'RELEASE=0 is a development build');
  const sg = run({ RELEASE: '1' }, ['--signing']); assert.equal(sg.status, 1, 'no keystore in this sandbox: --signing refuses');
  assert.equal(run({}, ['--signing']).status, 0, 'and only warns without RELEASE');
}

// ---- a built bundle is read back and checked (a zip stands in for the .aab) ----
{
  const dir = mkdtempSync(join(tmpdir(), 'spudguard-'));
  try {
    const mk = (name, shop, inner = 'base/assets/public/js') => {
      const d = join(dir, name); mkdirSync(join(d, inner), { recursive: true }); writeFileSync(join(d, inner, 'shop.js'), shop);
      const out = join(dir, name + '.zip'); execFileSync('zip', ['-qr', out, '.'], { cwd: d }); return out;
    };
    const okAab = mk('ok', good['js/shop.js']), badAab = mk('bad', good['js/shop.js'].replace('ADS_TESTING = false', 'ADS_TESTING = true')), apk = mk('apk', good['js/shop.js'], 'assets/public/js');
    assert.deepEqual(checkShop(bundleShop(okAab), false), []);
    assert.ok(checkShop(bundleShop(badAab), false).some((m) => /ADS_TESTING/.test(m)));
    assert.deepEqual(checkShop(bundleShop(apk), false), [], 'apk layout');
    assert.equal(bundleShop(join(dir, 'nothing.zip')), null);
    assert.equal(run({ RELEASE: '1' }, ['--bundle', badAab]).status, 1); assert.equal(run({ RELEASE: '1' }, ['--bundle', okAab]).status, 0);
    assert.equal(run({ RELEASE: '1' }, ['--bundle', join(dir, 'nothing.zip')]).status, 1, 'unreadable bundle fails closed');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// ---- development builds get Google's test ads, in the www/ copy only ----
{
  const root = new URL('../', import.meta.url).pathname, run2 = (env) => spawnSync(process.execPath, [root + 'tools/build-www.mjs'], { cwd: root, env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' });
  const before = read('js/shop.js');
  let r = run2({ SPUD_ADS_TESTING: '1' }); assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync(root + 'www/js/shop.js', 'utf8'), /^export const ADS_TESTING = true;/m, 'debug build: test ads on in www/'); assert.equal(read('js/shop.js'), before, 'the source file is untouched');
  r = run2({}); assert.equal(r.status, 0); assert.match(readFileSync(root + 'www/js/shop.js', 'utf8'), /^export const ADS_TESTING = false;/m, 'without the switch the copy is the source');
  r = run2({ SPUD_ADS_TESTING: '1', RELEASE: '1' }); assert.equal(r.status, 1, 'a release never builds with test ads');
  // (RELEASE=1 stops at the test RevenueCat key first on this repo; the explicit refusal is checked with a goog_ key in place)
}
// ---- the Android workflow: every release path is built with RELEASE=1 and verified ----
const wf = read('.github/workflows/android.yml');
const steps = wf.slice(wf.indexOf('\n    steps:')).split(/\n      - (?=name:|uses:)/).slice(1);
const RELEASE_IF = "github.event_name == 'workflow_dispatch' || startsWith(github.ref, 'refs/tags/v')";
const isRel = (s) => new RegExp(`if: \\$\\{\\{ ${RELEASE_IF.replace(/[.()|]/g, '\\$&')} \\}\\}`).test(s);
const isDev = (s) => new RegExp(`if: \\$\\{\\{ !\\(${RELEASE_IF.replace(/[.()|]/g, '\\$&')}\\) \\}\\}`).test(s);
const withRelease = (s) => /RELEASE: '1'/.test(s);
assert.match(wf, /workflow_dispatch:/); assert.match(wf, /tags: \['v\*'\]/);
const builds = steps.filter((s) => /build-www\.mjs/.test(s));
assert.equal(builds.length, 2, 'one development and one release copy step');
for (const s of builds) assert.ok((isRel(s) && withRelease(s)) || (isDev(s) && !withRelease(s)), `build-www step is RELEASE=1 exactly on the release path:\n${s}`);
assert.ok(builds.some((s) => isRel(s) && withRelease(s)), 'the release path runs build-www with RELEASE=1');
for (const s of steps.filter((x) => /RELEASE: '1'/.test(x))) assert.ok(isRel(s), `RELEASE=1 only on release steps:\n${s}`);
const signed = steps.find((s) => /bundleRelease/.test(s));
assert.ok(signed && isRel(signed) && withRelease(signed), 'the signed bundle step is a release step with RELEASE=1');
assert.ok(signed.indexOf('release-guard.mjs --signing') > 0 && signed.indexOf('release-guard.mjs --signing') < signed.indexOf('./gradlew bundleRelease'), 'signing is checked before gradle');
assert.ok(steps.filter((s) => /assembleDebug/.test(s)).every(isDev), 'the debug APK is built on the development path only');
assert.ok(builds.filter(isDev).every((s) => /SPUD_ADS_TESTING: '1'/.test(s)) && builds.filter(isRel).every((s) => !/SPUD_ADS_TESTING/.test(s)), 'the development build uses test ads, the release never');
const verify = steps.find((s) => /--bundle "\$AAB"/.test(s));
assert.ok(verify && isRel(verify) && withRelease(verify) && /jarsigner -verify/.test(verify) && /sha256sum app-release\.aab/.test(verify), 'the bundle is verified and hashed');
assert.ok(steps.some((s) => /sha256sum app-debug\.apk/.test(s)), 'the debug APK is hashed');
assert.ok(steps.filter((s) => /upload-artifact/.test(s)).every((s) => /SHA256SUMS\.txt/.test(s)), 'hashes travel with every artifact');
assert.ok(!/set -x|echo "\$SPUD_(KEYSTORE_PASSWORD|KEY_PASSWORD|KEY_ALIAS)|echo "\$\{?SPUD_KEYSTORE_BASE64\}?" *(?!\|)$/m.test(wf), 'no secret is echoed');
assert.ok(/echo "\$SPUD_KEYSTORE_BASE64" \| base64 -d >/.test(wf), 'the keystore is decoded to a file, not printed');
assert.ok(/trap 'rm -f/.test(wf), 'the keystore is removed even when the build fails');
assert.ok(/for t in test\/\*-test\.mjs/.test(wf), 'CI runs every test file');
// ---- the local scripts ----
const pkg = JSON.parse(read('package.json')).scripts;
assert.match(pkg['android:release'], /^RELEASE=1 node tools\/build-www\.mjs/); assert.match(pkg['android:release'], /RELEASE=1 node tools\/release-guard\.mjs --signing/);
assert.ok(pkg['android:release'].indexOf('--signing') < pkg['android:release'].indexOf('gradlew'));
assert.match(pkg['ios:release'], /^RELEASE=1 PLATFORM=ios node tools\/build-www\.mjs/);
assert.ok(!/RELEASE/.test(pkg['android:debug'] + pkg.sync + pkg['build:web']), 'development scripts are not release builds'); assert.match(pkg['android:debug'], /^SPUD_ADS_TESTING=1 /); assert.ok(!/SPUD_ADS_TESTING/.test(pkg['android:release'] + pkg['ios:release']));
// ---- gradle refuses an unsigned release ----
assert.match(read('android/app/build.gradle'), /wantsRelease && !releaseStore[\s\S]*GradleException/);
console.log('release guard OK');
