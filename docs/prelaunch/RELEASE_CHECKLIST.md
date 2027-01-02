# Release checklist (Spudillion)

State on 2 Jan 2027, branch `prelaunch/cycle-1`, build 91. **Nothing below has been released.** Tick boxes only when done on a real build.

## 1. Current release readiness

| Item | State |
|---|---|
| RevenueCat key in `js/shop.js` | TEST key (`test_...`). Release guard refuses. **Owner: connect RevenueCat to Play, paste the `goog_` key.** |
| AdMob rewarded unit and app id | Real (`ca-app-pub-3604225147039574/...`, `~6026605141`), same publisher |
| `ADS_TESTING` | `false` in source (development builds switch it on in the `www/` copy only) |
| applicationId | `com.bustedpluggerstudios.spudillion` in gradle and `capacitor.config.json` |
| versionCode / versionName | 1 / 1.0.0. Last uploaded code in `android/last-released-versioncode.txt`: 0 |
| Orientation | portrait (manifest, iOS plist, web manifest) |
| Upload key | Not in the repo (correct). Secrets `SPUD_KEYSTORE_BASE64`, `SPUD_KEYSTORE_PASSWORD`, `SPUD_KEY_ALIAS`, `SPUD_KEY_PASSWORD` must exist in GitHub: owner to confirm (STORE.md to-do still open) |
| `GAME.version` in `js/data.js` | must be set to the same as versionName by hand (the guard does not check it) |

## 2. Environments: which values each build uses

| Build | How made | RevenueCat key | AdMob | ADS_TESTING |
|---|---|---|---|---|
| Development / debug APK | `npm run android:debug` or any push or PR in CI | whatever is in `js/shop.js` (today the test key, Test Store) | Google test ads (`SPUD_ADS_TESTING=1` rewrites the `www/` copy) | true in the copy, false in git |
| Test (licence tester) | a release build uploaded to the internal track | `goog_` | real unit (no test ads): add your own phone as an AdMob test device before tapping any ad | false |
| Production | tag `v<versionName>` or manual workflow run | `goog_` | real | false |

Guard: `RELEASE=1 node tools/release-guard.mjs` (warnings only without RELEASE). Bundle check: `RELEASE=1 node tools/release-guard.mjs --bundle <file.aab>`. Signing inputs: `RELEASE=1 node tools/release-guard.mjs --signing`.

## 3. Version code procedure (SPUD-002)
1. Before an upload, `versionCode` in `android/app/build.gradle` must be **above** the number in `android/last-released-versioncode.txt`. The guard fails the build otherwise.
2. Set `versionName` (for example `1.0.1`) and `GAME.version` in `js/data.js` to match, run `node tools/bump.mjs` and `node tools/build.mjs`.
3. Tag `v1.0.1` (the workflow fails if the tag and versionName differ).
4. After Play accepts the upload, write its versionCode into `android/last-released-versioncode.txt` and commit.

## 4. Build steps
- [ ] `main` is green: `for t in test/*-test.mjs; do node $t; done`, `node test/sim.mjs 30`, 9 `check-lang` runs, `node tools/build.mjs`.
- [ ] Delete old outputs first: `cd android && ./gradlew clean`. **Stale files are on the dev machine now** (see section 6).
- [ ] CI: Actions > Android build > Run workflow (or push the tag). The run: tests, `RELEASE=1` build of `www/`, keystore decoded to a temp file, tag check, guard and signing check, `bundleRelease`, `jarsigner -verify`, bundle content check, SHA-256.
- [ ] Download `spudillion-release-aab` (contains `app-release.aab` and `SHA256SUMS.txt`). Compare the hash with a local `sha256sum`.
- [ ] Install the internal-track build on a phone: run DEVICE-TEST.md, plus a start-up check of the **minified** release build (T-053).
- [ ] Record the hash in the table below.

## 5. Artifact hashes

| Artifact | Build | SHA-256 | Note |
|---|---|---|---|
| (none yet for a real release) | | | |
| `dist/spudillion.html` (web bundle, this branch) | 91 | `d4e226173221f0447f732b74cc6382bd33da61ac094dbfb9735a35bc2c96efde` | changes with every commit |
| `android/app/build/outputs/bundle/release/app-release.aab` (local, 29 Dec) | 15 | `bd63f64cfa95c70b5b70f65d45f4d8302fa73b8a2ea665d6f7c7936bd478a950` | STALE, unsigned, contains the Google sample ad unit and ADS_TESTING true. Never upload. |
| `android/app/build/outputs/apk/debug/app-debug.apk` (local, 30 Dec) | 43 | `c2eb10afbc429bf3ba80b10e4b8a5218e08572e932c4133a625c370405d5eace` | STALE debug build |

## 6. Findings about the current machine
- The two stale artifacts above are ignored by git but would be picked up by a careless upload. `jarsigner -verify` says the AAB is not signed, and `release-guard.mjs --bundle` reports 3 problems for it. Run `./gradlew clean`.
- No Android SDK in the cycle-1 sandbox: no gradle build was run (T-049, T-050).

## 7. Platform readiness

| Platform | State |
|---|---|
| Android | Code ready; blocked on keys, Play account, licence testing |
| iOS | Not released. `IOS.md`. The guard refuses `PLATFORM=ios` releases until the `appl_` key, the iOS AdMob unit and the Info.plist app id are real (tested) |
| Web | `dist/spudillion.html` and `index.html`; service worker cache `spudillion-v91` |

## 8. After release
- [ ] Write the versionCode into `android/last-released-versioncode.txt`.
- [ ] Check Android vitals and RevenueCat for the first purchases (GOOGLE_PLAY_BLOCKERS.md).
