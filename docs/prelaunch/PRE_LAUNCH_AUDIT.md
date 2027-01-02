# Pre-launch audit: Spudillion (cycle 1, 2 Jan 2027)

## 1. Baseline
- Repository `fleiggy01-ctrl/Incremental-Phone-Game`, `main` at **c2ed2d326f885749e111e45e6b2ba5b1354d7c50** (merge of PR #82), build 88.
- **PR #83** (`tune/aussie-lighter`, build 90, text only) is open and **not part of the baseline**. Expect a mechanical conflict on the build number; rerun `node tools/bump.mjs` and the language checks after merging.
- Baseline tests (run on a clean export of the commit): 8 test files, `test/sim.mjs 30`, 9 language checks and `node tools/build.mjs` all pass (`evidence/tests-baseline-c2ed2d3.txt`). Economy sims (`playtest`, `commune-sim`, mini-game sims) ran and give the same numbers after this cycle's changes.
- Environment: Node 24.24, headless Chromium 151 (Playwright 1.62), no Android SDK, no Play account, no phone.

## 2. Findings with evidence
Status: FIXED (on `prelaunch/cycle-1`), OPEN, or NOTE.

| # | Finding | Evidence | Status |
|---|---|---|---|
| F-1 | The release guard only refused a `test_` key. An empty key, `ADS_TESTING = true` and Google's sample ad unit all passed. The regex also read comments. | `tools/release-guard.mjs` (baseline). Reproduced: baseline guard run on a `shop.js` with an empty key, ADS_TESTING true and the sample unit exits 0 | FIXED (f0b37db) |
| F-2 | `android.yml` built `www/` without `RELEASE=1` even for the signed bundle (tag and dispatch). | `git show main:.github/workflows/android.yml` (no RELEASE anywhere). test/release-guard-test.mjs fails on it | FIXED |
| F-3 | A release bundle without the upload key built **unsigned** with no error; nothing checked a tag against versionName, the bundle contents, or printed hashes. | `android/app/build.gradle` baseline `if (releaseStore) signingConfig ...` | FIXED in the scripts; gradle check not executed (no SDK) |
| F-4 | A save value cut to an empty string became a silent new farm while autosaves were unused. | Torn-save test at cut 0 failed on baseline (`js/state.js` `if (raw)`) | FIXED (b0a427a) |
| F-5 | Coin pack and Spud Jar credits wrote the ledger first, the save second. A death between the writes left the order "credited" and the coins lost. | `SOFT=1 node test/purchase-test.mjs` on baseline: 4 checks fail | FIXED (cde4452) |
| F-6 | **Store text claims landscape play** ("Play upright or on its side") in STORE.md:86 and all 9 `store/listings/*.md` (line 32); DEVICE-TEST.md asks testers to rotate (lines 46-51, 129). All manifests are portrait. Website: no claim found. Video not inspected. | `grep` | OPEN (needs owner OK for store text) |
| F-7 | The purchase ledger kept 500 order ids; the store returns its whole history at every start, so order 501 and later were credited again. | purchase-test: 600 orders replayed, baseline ledger 500 | FIXED (limit 2000; more than that would replay again: a 2000-order player does not exist yet) |
| F-8 | Timers that run while the game is in the background (10 s save, tick, daily check) moved `lastSeen`/`maxNow` to now, so returning from the background (or starting after a background kill) paid little or nothing. | Browser lifecycle run on a fake clock: 0 popups after 2 h hidden; 13/15 on baseline | FIXED (305afbb); real-phone behaviour unverified |
| F-9 | Identity across reinstalls: RevenueCat anonymous id, no Play Games id, `allowBackup="true"`. | `js/shop.js` initShop, AndroidManifest | NOTE (owner decision BOTH-008) |
| F-10 | Accessibility gaps: 198 of 330 controls are under 44 dp, smallest 26x26 (tip close), 34x26 (Pets, Commune), goal bar 18 high; pinch zoom disabled (`user-scalable=no`); modal has no dialog role; 4 controls without a name (me tab, settings). Exists: text size (3 steps), high contrast, haptics toggle, reduced motion, aria labels on the HUD, live region for toasts. | `evidence/a11y.json` | OPEN (no big changes this cycle) |
| F-11 | Development builds, including the CI debug APK, showed **real ads** (real unit, ADS_TESTING false). Tapping real ads can get an AdMob account suspended. | `js/shop.js`, baseline workflow | FIXED (c439922) |
| F-12 | Stale local artifacts: `app-release.aab` (build 15, unsigned, **Google sample ad unit, ADS_TESTING true, test key**) and `app-debug.apk` (build 43). The new bundle checker reports 3 and 1 problems. | RELEASE_CHECKLIST.md section 5 | NOTE: run `./gradlew clean` |
| F-13 | `store/PLAY-FORMS.md` describes Communes and Firebase as live (Data safety rows, "names only" interaction, account deletion). Today they are practice only. Submitting as written over-declares. Otherwise consistent with the manifest (AD_ID removed, exact alarms removed), npa ads, RevenueCat anonymous, feedback email (privacy.html matches the body). | PLAY-FORMS.md vs `js/commune.js` Stage 1 | OPEN (owner) |
| F-14 | Listing: the first screenshot is the title screen, not gameplay; the English description does not mention pets, mini-games, the Harvest Fair or orders. | `store/screenshot-00.png`, STORE.md:62-96 | OPEN |
| F-15 | Restoring an older cloud farm dropped coins bought after its snapshot; their orders stayed in the ledger so they were not granted again. Kiro decided this is a purchase-integrity defect. | purchase-test sections 11 and 12. Reproduced on baseline c2ed2d3 and on the branch: 55 coins instead of 175 | FIXED (SPUD-009.1, build 91): those orders are re-opened and paid once into the chosen save at the next launch |
| F-16 | Error messages said "You have not been charged" for unknown errors, and "No connection" for network errors after a payment could have started. | purchase-test section 9 | FIXED (9 languages) |
| F-17 | Fair Pass season came from the shop clock after the payment in `buy()` but from `purchaseDate` in the history path. | purchase-test section 10 | FIXED |
| F-18 | `applyCloud` wrote the save before the ledger. | purchase-test section 11 | FIXED |
| F-19 | An older build opening a newer save rewrote it and lowered `seenBuild`. | save-test section 6 | FIXED (copy `spudillion_save_v1_newer` kept once) |
| F-20 | `test/sim.mjs` is not deterministic (totals differ by about 10% between runs: 2.37e13 to 2.59e13 at minute 30; unlock minute of farm 4 moves by one). Its asserts pass either way. `test/playtest.mjs` (seed 12345) is deterministic. | five runs | NOTE |
| F-21 | Clock forward: moving the phone clock forward pays up to the 8 h cap each time (idle-game norm). Shop offers follow RevenueCat's clock, so paid offers are safe. | lifecycle-test | NOTE |
| F-22 | The catalogue has 89 products, not "about 175". | `node tools/products.mjs` | NOTE (MON-001) |
| F-23 | Pro Farmer text does not say each instant ad reward still uses up the day's ad limit. | `js/shop.js` rewardedAd | OPEN (wording) |
| F-25 | Cross-port from Eggstillion (SPUD-005.1): a full localStorage (autosave copies and backup) made the main save fail. | save-test section 8; baseline and branch `save()` returned false | FIXED (copies dropped, save retried) |
| F-26 | Cross-port (BOTH-001.1): the network-error message said "Check your internet and try again" although the charge may have gone through (a second consumable purchase). | purchase-test section 9 | FIXED (points to Restore purchases, 9 languages) |
| F-27 | Cross-port (SPUD-001.1): baseline guard never read the AdMob app id in the manifest. The manifest holds a real id (not Google's sample) and this branch's guard checks it. | baseline `tools/release-guard.mjs` has no manifest rule; release-guard-test lines 39-41 | Baseline gap FIXED on this branch (f0b37db); nothing new needed |
| F-24 | `GAME.version` (`js/data.js`) and versionName are kept equal by hand; the guard does not compare them. | -- | NOTE |

## 3. Risks (after this cycle)
1. **Real store behaviour is unverified.** Every purchase result is against a mock. Highest-value test after the account exists: the licence-test plan.
2. **CI and gradle changes have not run.** The workflow and the gradle check are text-verified and unit-tested where possible, but a first dispatch run may find a typo. Do it before the first tag.
3. **Listing accuracy** (F-6, F-13, F-14) is a store review risk and a trust risk.
4. **No phone runs** for lifecycle, save-kill, performance, TalkBack.
5. **Two-repo drift:** every fix here must be ported to Eggstillion by hand.

## 4. Launch assessment
**Not ready to upload.** The software P0 work that can be done without an account is done and tested. Blocking items: production RevenueCat key and Play billing verification; the listing text and forms fixes; a first green CI run of the release path; a phone test pass (DEVICE-TEST.md plus the manual rows in the register); the upload key secrets confirmed; owner decisions (identity, refund policy, age/consent legal advice, Pro wording).
