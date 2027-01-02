# Master action register: Spudillion

Authoritative record for the Spudillion pre-launch work (brief phases 1 and 2, cycle 1). Dated 2 Jan 2027.

## Baseline

- Repository: `fleiggy01-ctrl/Incremental-Phone-Game`, branch `main`, baseline commit **c2ed2d326f885749e111e45e6b2ba5b1354d7c50** (merge of PR #82), game build **88**.
- Work branch: `prelaunch/cycle-1`, created from that commit. Not pushed. Game build on the branch: **91** (89 for the cycle-1 work; 90 is taken by PR #83, so the cross-port is bumped past it).
- **Pending, not in the baseline:** PR #83 (`tune/aussie-lighter`, build 90, text-only: lighter Australian wording and "Hey mate, a travelling merchant has rolled in."). It is open and unmerged. It bumps the build to 90 and touches every `?v=` import, so it will conflict textually with this branch's build 89 bump; resolve by taking either side and running `node tools/bump.mjs` again. Its text changes could affect translations (`js/lang_*.js` keys): re-run `tools/check-lang.mjs` after merging.
- Baseline tests: see `docs/prelaunch/evidence/tests-baseline-c2ed2d3.txt` (9 of 9 runs exit 0: 8 test files and `test/sim.mjs 30`; languages OK; build OK).

## Rules used
Statuses and priorities are those of the brief. A row is COMPLETED only when its acceptance criteria are verified; "ALREADY IMPLEMENTED" only after independent re-verification. Test methods are kept apart: automated (Node), browser (headless Chromium), simulation (bots), physical device (none available), real player (none). IDs are stable; no row is ever deleted.

## Register

| ID | Project | Action | Priority | Status | Progress | Next action | Evidence |
|---|---|---|---|---|---|---|---|
| SPUD-001 | Spudillion | Release validation on every signed build path | P0 | PARTIALLY COMPLETED | Guard rewritten, workflow and scripts use it | Dispatch the workflow | T-001..T-004 |
| SPUD-002 | Spudillion | Unique, increasing Android versionCode for every upload | P0 | PARTIALLY COMPLETED | Guard rule and record file | Use on first upload | T-002 |
| SPUD-003 | Spudillion | Signing, applicationId, bundle contents and configuration validation; artifact hashes | P0 | PARTIALLY COMPLETED | Verification steps written | Run in CI | T-003 |
| BOTH-004 | Spudillion | Separate development, test and production environments (evidence owner: Spudillion) | P0 | PARTIALLY COMPLETED | Dev builds use test ads; documented | Owner decision | T-004 |
| SPUD-005 | Spudillion | Save integrity: atomic writes, corruption detection, backup and recovery, migrations, rollback, size | P0 | PARTIALLY COMPLETED | Fixed empty-save, newer-save; tests | Device test | T-005 |
| BOTH-001 | Spudillion | Purchase recovery and idempotency (per game SPUD-006), mocks only | P0 | PARTIALLY COMPLETED | Fixes and mock test | Licence-tester run | T-006 |
| SPUD-007 | Spudillion | Season pass purchase date at rollover (Fair Pass) | P0 | PARTIALLY COMPLETED | Fixed and tested on mock | Licence tester | T-006 |
| BOTH-008 | Spudillion | Persistent player identity across reinstalls | P0 | BLOCKED | Documented; blocked | Owner decision | - |
| SPUD-009 | Spudillion | Cloud-save conflict and purchase reconciliation when an older save is restored | P0 | COMPLETED | Coins bought after the snapshot are paid once into the chosen save (SPUD-009.1); live Play Games part tracked in T-051 | - | T-007, T-070 |
| BOTH-003 | Spudillion | Google Play Billing verification | P0 | BLOCKED | Plan prepared | Play account | T-040 |
| SPUD-010 | Spudillion | Orientation: the manifest is portrait; no claim of landscape anywhere | P0 | REVIEW REQUIRED | Audited; edits listed | Approve edits | T-008 |
| SPUD-011 | Spudillion | Performance (headless Chromium only) | P0 | PARTIALLY COMPLETED | Browser numbers recorded | Device run | T-009..T-013 |
| SPUD-012 | Spudillion | Lifecycle: pause/resume, visibility, cold launch with a pending payout, date changes, clock set back, duplicate modals | P0 | PARTIALLY COMPLETED | Fixed; tests | Device test | T-014, T-015 |
| SPUD-RET-001 | Spudillion | Regression: tutorial completion (PR #81 / #54) | P1 | ALREADY IMPLEMENTED | Verified | - | T-014 |
| SPUD-RET-002 | Spudillion | Regression: offline crop cap (long offline intervals) | P1 | ALREADY IMPLEMENTED | Verified | - | T-014 |
| SPUD-RET-003 | Spudillion | Simulations at 5 min, 30 min, day 1, 3, 7, 14, 30, 90 | P1 | COMPLETED | Recorded | - | T-016 |
| SPUD-RET-004 | Spudillion | Existing retention features verified | P1 | ALREADY IMPLEMENTED | Verified | - | T-016 |
| SPUD-CMP-001 | Spudillion | Competitive proposals (brief section 4) | P2 | NOT STARTED | Waiting for the brief text | Brief section 4 | - |
| BOTH-MON-001 | Spudillion | Catalogue count versus "about 175" | P2 | COMPLETED | 89 products | - | T-017 |
| BOTH-MON-002 | Spudillion | Store regrouped into four categories, progressive disclosure | P2 | UNDER REVIEW | Described | Owner decision | - |
| BOTH-MON-003 | Spudillion | Accuracy of purchase descriptions that change progression, offline production or currency | P1 | PARTIALLY COMPLETED | Verified catalogue | Pro wording | T-017 |
| BOTH-MON-004 | Spudillion | Age and consent settings (`tagForUnderAgeOfConsent: false`) | P1 | UNDER REVIEW | Documented | Legal advice | T-018 |
| BOTH-MON-005 | Spudillion | Test ad units in development builds | P1 | COMPLETED | Fixed | - | T-004 |
| BOTH-A11Y-001 | Spudillion | Accessibility audit | P2 | COMPLETED | Audited | - | T-019 |
| BOTH-MKT-001 | Spudillion | Listing accuracy | P1 | REVIEW REQUIRED | Audited | Approve edits | T-020 |
| BOTH-MKT-002 | Spudillion | Data safety and content rating drafts against behaviour | P1 | REVIEW REQUIRED | Audited | Approve variant | T-021 |
| BOTH-CLD-001 | Spudillion | Firebase and community | P2 | BLOCKED | Blocked | D-U-N-S | - |
| BOTH-INF-001 | Spudillion | Shared studio infrastructure | P3 | DEFERRED | Deferred | After launch | - |
| BOTH-ANA-001 | Spudillion | Analytics with consent | P2 | UNDER REVIEW | Options recorded | Owner decision | - |
| BOTH-QA-001 | Spudillion | Test categories and the sideloadable APK instructions | P2 | PARTIALLY COMPLETED | Documented | Watch CI | T-001 |

BOTH- rows appear in both registers with the same ID and title. Evidence owner here: BOTH-001 to BOTH-004 and BOTH-QA-*. For the other BOTH rows Eggstillion holds the evidence; the Spudillion notes above are this game's own.

## Progress summary

Counts by status (30 actions; updated for the cross-port of Eggstillion's findings, build 91):

| Status | Count |
|---|---|
| COMPLETED | 5 |
| ALREADY IMPLEMENTED | 3 |
| PARTIALLY COMPLETED | 11 |
| REVIEW REQUIRED | 3 |
| UNDER REVIEW | 3 |
| NOT STARTED | 1 |
| BLOCKED | 3 |
| DEFERRED | 1 |
| IN PROGRESS | 0 |
| TESTING | 0 |
| FAILED | 0 |
| REJECTED | 0 |

- **Verified completion** = (COMPLETED + ALREADY IMPLEMENTED) / all applicable actions = (5 + 3) / 30 = **8/30 = 26.7%**. Blocked and deferred actions are in the denominator.
- **Pre-account verified completion** = the same, over the actions that can be done without the Play account. Excluded (need the account, Firebase or an owner decision that cannot be made yet): BOTH-003, BOTH-008, BOTH-CLD-001. So (5 + 3) / 27 = **8/27 = 29.6%**.
- Most PARTIALLY COMPLETED rows are missing only a step that needs GitHub Actions, a phone, or the store. They are not counted as verified.

The combined dashboard counts each BOTH row once.

## Individual records

### SPUD-001: Release validation on every signed build path

- **Project:** Spudillion. **Category:** Release safeguards. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 85% (verified by Node tests; CI not run)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Baseline `android.yml` ran `node tools/build-www.mjs && npx cap sync android` without `RELEASE=1` on the signed-bundle path (reproduced: `git show main:.github/workflows/android.yml` has no RELEASE anywhere). The old guard only refused a `test_` key: an EMPTY key, `ADS_TESTING = true`, Google sample AdMob ids and a missing file all passed (reproduced by running the baseline guard on such a `shop.js`: it exited 0). A release bundle without the upload key built unsigned with no error (`if (releaseStore) signingConfig ...`).
- **Proposed solution:** Rewrite `tools/release-guard.mjs` as pure, tested rules that fail closed; run it with `RELEASE=1` on tag and `workflow_dispatch` builds and in `npm run android:release`; check the signing inputs before gradle; make gradle refuse an unsigned release; read `js/shop.js` back out of the built bundle. Development and debug builds only warn. No ad-free variant (recommended: do not add one now).
- **Acceptance criteria:**
  - [x] Fails closed on: test_ key, empty key, non-goog_ key, ADS_TESTING not exactly `false`, sample or malformed AdMob unit and app id, publisher mismatch, debuggable manifest or WebView, non-portrait manifest, applicationId mismatch or placeholder, bad or stale versionCode, any missing config file
  - [x] `RELEASE=1` (also `true`/`yes`) exits 1; without it the same problems are warnings and the build still succeeds
  - [x] The workflow passes `RELEASE: '1'` on the release path only (tag v* and workflow_dispatch) and the development path never does
  - [x] A Node test covers the guard rules and checks the workflow and npm scripts
  - [x] SPUD-001.1 (cross-port of Eggstillion F3, manifest still holding Google's sample AdMob app id): the guard reads `AndroidManifest.xml` and refuses a sample, malformed or other-publisher app id. Reproduced on baseline c2ed2d3: the guard never opened the manifest (0 references), so a sample id would have shipped. On this branch the rule already existed (f0b37db) and `test/release-guard-test.mjs` lines 39-41 cover it; re-run for build 91 with the real manifest (`ca-app-pub-3604225147039574~...`, accepted) and with the sample id swapped in (refused). No code change. Limit: `--bundle` checks `js/shop.js` inside a built bundle, not the binary manifest of the .aab
  - [ ] A real GitHub Actions run on a tag or manual dispatch shows the guard failing on today's test key and passing with production values (NOT RUN: needs GitHub and the owner's secrets)
  - [ ] `./gradlew bundleRelease` without a keystore fails with the new message (NOT RUN: no Android SDK in this sandbox)
- **Implementation details and files modified:** tools/release-guard.mjs (rewritten), .github/workflows/android.yml, package.json (`android:release`), android/app/build.gradle (`gradle.taskGraph.whenReady` check), android/last-released-versioncode.txt (new), test/release-guard-test.mjs (new)
- **Commit or PR reference:** f0b37db, c439922 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-001 to T-004 PASSED (automated, 90+ assertions; mutation-checked: the test fails on the baseline workflow). Bundle check run against the real stale `app-release.aab` on disk: 3 problems found (see PRE_LAUNCH_AUDIT F-12).
- **Outstanding risks and external dependencies:** The gradle check and the workflow YAML have not been executed by Actions or Gradle. The release still cannot pass until the owner puts the goog_ key in `js/shop.js`.
- **Owner approval needed:** No (the owner supplies the production key and the secrets)
- **Next action:** Run the workflow by hand on a branch (workflow_dispatch) with the test key and confirm it fails at the guard step; then with real values.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified in the pre-launch brief (cycle 1).
  - 2 Jan 2027: IN PROGRESS. Reproduced the missing RELEASE=1 and the weak guard.
  - 2 Jan 2027: TESTING. Implemented; Node tests pass.
  - 2 Jan 2027: PARTIALLY COMPLETED. CI and gradle parts not executed.

### SPUD-002: Unique, increasing Android versionCode for every upload

- **Project:** Spudillion. **Category:** Release safeguards. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 80%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** versionCode is a literal `1` in `android/app/build.gradle` (`versionName "1.0.0"`). Nothing stopped a second upload with the same code, and nothing tied a tag to the version players see.
- **Proposed solution:** Keep the code in build.gradle (deterministic, reviewable). Record the last uploaded code in `android/last-released-versioncode.txt`. The guard fails a release unless versionCode is above it. The workflow also fails a tag that does not equal `v<versionName>`. Documented in RELEASE_CHECKLIST.md.
- **Acceptance criteria:**
  - [x] Release build fails when versionCode <= last uploaded (tested: equal, lower, zero, above 2100000000, non-numeric, missing record file)
  - [x] Tag must match versionName (workflow step; text checked, not run)
  - [x] Procedure documented
  - [ ] Exercised on a real tag build (NOT RUN)
- **Implementation details and files modified:** tools/release-guard.mjs, android/app/build.gradle (comment), .github/workflows/android.yml, android/last-released-versioncode.txt
- **Commit or PR reference:** f0b37db (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-002 PASSED (automated).
- **Outstanding risks and external dependencies:** A person has to write the uploaded code into the record file after each upload. Forgetting it does not break anything but weakens the check. A CI-derived code (github.run_number) was considered and rejected: it is not tied to what Play has.
- **Owner approval needed:** No
- **Next action:** After the first upload write its versionCode into the record file.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: TESTING. Implemented with SPUD-001.
  - 2 Jan 2027: PARTIALLY COMPLETED. Not exercised on a real tag.

### SPUD-003: Signing, applicationId, bundle contents and configuration validation; artifact hashes

- **Project:** Spudillion. **Category:** Release safeguards. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 70%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** No check that a built bundle is signed or that the game files inside it match the release rules; no artifact hashes; a stale local `app-release.aab` (build 15, 29 Dec) sits in `android/app/build/outputs` with the Google sample ad unit, `ADS_TESTING = true` and the test key.
- **Proposed solution:** CI steps: jarsigner verify, `release-guard.mjs --bundle <aab>` (reads `assets/public/js/shop.js` out of the bundle), `sha256sum` of the AAB (and of the debug APK), both uploaded with the artifact as SHA256SUMS.txt. The keystore is decoded to a temp file, never printed, removed on exit (trap). Secrets audit of the workflows.
- **Acceptance criteria:**
  - [x] No secret is echoed; keystore removed on exit (checked in test)
  - [x] Bundle contents checker works on .aab and .apk layouts (tested with zips and on the real stale artifacts)
  - [x] Hashes are printed and uploaded with each artifact (text checked)
  - [x] applicationId consistent (gradle and capacitor.config.json) and not a placeholder
  - [ ] Signed build produced and verified by CI (NOT RUN)
  - [ ] Hash recorded for a real release build (none yet)
- **Implementation details and files modified:** tools/release-guard.mjs (--bundle, --signing), .github/workflows/android.yml, test/release-guard-test.mjs
- **Commit or PR reference:** f0b37db (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-003 PASSED (automated). Real artifacts checked: see RELEASE_CHECKLIST.md hash table.
- **Outstanding risks and external dependencies:** Proguard/minify is on for release: a release-only crash would not show in the debug APK (MANUAL VERIFICATION REQUIRED on the signed build).
- **Owner approval needed:** No
- **Next action:** First real release run: confirm the signature step and the recorded hash.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: TESTING. Implemented.
  - 2 Jan 2027: PARTIALLY COMPLETED. CI run outstanding.

### BOTH-004: Separate development, test and production environments (evidence owner: Spudillion)

- **Project:** Spudillion. **Category:** Release safeguards. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 60%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** There is one config (`js/shop.js`) that holds the RevenueCat TEST key, the REAL AdMob unit and `ADS_TESTING = false`. So a debug APK from CI served real ads, and the only "production switch" was the guard. (Reproduced by reading `js/shop.js:18-30` and the workflow.)
- **Proposed solution:** Document how values are chosen today (RELEASE_CHECKLIST.md section 2). Development builds (`npm run android:debug`, the CI debug APK) now get Google test ads through `SPUD_ADS_TESTING=1` in the `www/` copy only. Releases are refused with it. Recommended next step (not done, owner decision): move the three values into one `config/<environment>.json` chosen by a build flag.
- **Acceptance criteria:**
  - [x] Dev and test builds use test ads by construction
  - [x] Release path uses production values only and is refused otherwise
  - [x] Documented
  - [ ] Separate config files per environment (recommendation only)
  - [ ] Test RevenueCat store products verified on a device (BLOCKED: Play account)
- **Implementation details and files modified:** tools/build-www.mjs, .github/workflows/android.yml, package.json, test/release-guard-test.mjs, docs/prelaunch/RELEASE_CHECKLIST.md
- **Commit or PR reference:** c439922 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-004 PASSED (automated).
- **Outstanding risks and external dependencies:** Test ads are Google test ads on the real unit id; RevenueCat test key uses the Test Store (no Play billing) so Play billing is not exercised until the goog_ key.
- **Owner approval needed:** Yes: whether to move to per-environment config files.
- **Next action:** Decide on per-environment config.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: PARTIALLY COMPLETED. Test ads for dev builds; documented; config split not done.

### SPUD-005: Save integrity: atomic writes, corruption detection, backup and recovery, migrations, rollback, size

- **Project:** Spudillion. **Category:** Save integrity. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 85% (automated); device kill test outstanding
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** (a) A save value cut down to an empty string was treated as "no save": a silent new farm while three valid autosaves sat unused (reproduced by the torn-save test at cut 0). (b) A save written by a newer build (cloud restore, save code, sideload) was rewritten by an older build and `seenBuild` was lowered; fields the older build does not know inside cleaned structures would be lost. (c) A missing main key with autosaves left was a new farm.
- **Proposed solution:** `load()` treats "" as unreadable and restores from the newest readable autosave; a missing main key with autosaves restores too; a newer save is copied once to `spudillion_save_v1_newer` before the older build can rewrite it; `seenBuild` is never lowered. Everything else already held and is now tested.
- **Acceptance criteria:**
  - [x] Writes are per-key atomic (localStorage) and a death before, between or after the two writes of a save leaves a loadable farm (tested at every position)
  - [x] Corruption: torn save at every cut point (100+ positions), bad autosave list, unreadable autosaves: no throw, damaged text kept in `_bak`
  - [x] 400 randomly damaged saves (junk in random fields) load, tick 30 times and stay finite; save/load/save is stable
  - [x] Migrations from pre-Replant, pre-tutorial, pre-story and sound-flag saves
  - [x] Older build on a newer save: unknown data survives and a copy is kept
  - [x] Size: a farm-300 save is 13.8 KB; with 3 autosaves and the damaged copy about 71 KB, 1.4% of the 5 MB origin limit; a full store never loses the save that is there
  - [x] SPUD-005.1 (cross-port of Eggstillion F6): when the main save does not fit because the autosave copies and the backup (`_bak`) fill the storage, `save()` drops those copies and writes the save again; the failure counter stays 0. Reproduced on baseline c2ed2d3 and on this branch before the fix (`save()` returned false and the copies stayed). If it still does not fit, the old save stays and `save()` returns false. Test: `test/save-test.mjs` section 8; the old "nearly full" check was made explicit (it removes the copies first) because copies now give way
  - [ ] Kill the app at random moments on a phone and reload (MANUAL VERIFICATION REQUIRED)
- **Implementation details and files modified:** js/state.js (load, save returns true/false; save retries without the copies), js/main.js (load(build), seenBuild), test/save-test.mjs (new; section 8 added)
- **Commit or PR reference:** b0a427a (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-005 PASSED (automated). Defect (a) reproduced before the fix.
- **Outstanding risks and external dependencies:** Android WebView flushes localStorage asynchronously; behaviour when the OS kills the process is a device question. No user-visible message for the `_newer` case (would need 9 translations): recovery is manual.
- **Owner approval needed:** No
- **Next action:** Device kill test (DEVICE-TEST.md).
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: IN PROGRESS. Crash windows simulated; empty-save defect reproduced.
  - 2 Jan 2027: PARTIALLY COMPLETED. Fixed and tested; device test outstanding.
  - 2 Jan 2027: SPUD-005.1 added (cross-port of Eggstillion F6): full storage no longer fails the main save. Status unchanged (device test outstanding).
  - 2 Jan 2027: SPUD-005.1 added (Eggstillion F6 cross-port): full storage no longer fails the main save. Status unchanged (device test outstanding).

### BOTH-001: Purchase recovery and idempotency (per game SPUD-006), mocks only

- **Project:** Spudillion. **Category:** Purchase reliability. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 70% (mock); real store BLOCKED
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Reproduced with a mocked store before fixing (13 failed checks, `SOFT=1 node test/purchase-test.mjs` on the baseline): (1) a death between the ledger write and the save write of a coin pack or Spud Jar credit marked the order credited with no coins in the save (coins lost for good); (2) the order ledger was capped at 500 ids while the store replays its whole history at every start, so order 501 onward were paid again; (3) `applyCloud` wrote the save before the ledger; (4) errors said "You have not been charged" even when the money may have been taken; (5) see SPUD-007.
- **Proposed solution:** Write the coins and the order id into the save in one write (`G.s.paid`), then the ledger; reconcile at load. Ledger cap 2000 ids. Write the ledger before the save in `applyCloud`. New honest messages in 9 languages.
- **Acceptance criteria:**
  - [x] Exactly-once crediting of packs and jars across replays (restore, listener, 3 restarts), pending purchases that complete while open or closed, death right after paying, a missing transaction id
  - [x] Death at every write position of a credit leaves the coins exactly once
  - [x] Consumable vs permanent: a permanent item is not in the consumable ledger; re-buy is refused before the store is asked
  - [x] Refund: nothing is clawed back (by design, recorded); reinstall does not re-credit old orders
  - [x] Honest messages when an outcome is unknown
  - [x] Coins bought after a cloud snapshot are not lost when the older cloud farm is chosen: done as SPUD-009.1
  - [x] BOTH-001.1 (cross-port of Eggstillion F8): the network-error message no longer says "Check your internet and try again" (an invitation to buy a consumable a second time after a charge that did go through), and the network and unknown-error messages both say "If you were charged, your purchase arrives ... Tap Restore purchases to check." Reproduced on baseline c2ed2d3 ("No connection. Check your internet and try again.", no mention of a charge or Restore) and on this branch (mentions a charge but still says try again, no Restore). New text in 9 languages (reused from Eggstillion's translations; the Restore wording matches each language's button). Test: `test/purchase-test.mjs` section 9, for codes 10, 999 and unknown
  - [ ] Real Google Play and RevenueCat behaviour (BLOCKED: Play account)
- **Implementation details and files modified:** js/state.js (rememberOrder, reconcileOrders, LEDGER_MAX), js/cloud.js, js/shop.js, js/lang_*.js (2 strings, rewritten for BOTH-001.1), tools/i18n-keys.json, test/purchase-test.mjs (new)
- **Commit or PR reference:** cde4452 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-006 PASSED (automated, mock store).
- **Outstanding risks and external dependencies:** Mocks encode my reading of RevenueCat; only a licence-tester run proves it. If the save write fails (storage full) the ledger is not written so the store history pays the order again at the next start.
- **Owner approval needed:** Yes: refund policy (keep vs claw back). (The older-save coin question is decided: SPUD-009.)
- **Next action:** Licence-tester run of the plan in GOOGLE_PLAY_BLOCKERS.md.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: IN PROGRESS. 13 failing checks recorded on baseline.
  - 2 Jan 2027: PARTIALLY COMPLETED. Fixed; real-store verification blocked.
  - 2 Jan 2027: BOTH-001.1 added (Eggstillion F8 cross-port): network and unknown error messages point to Restore purchases. Status unchanged (real-store verification blocked).

### SPUD-007: Season pass purchase date at rollover (Fair Pass)

- **Project:** Spudillion. **Category:** Purchase reliability. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 80%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** In `buy()` the season was taken from the shop clock after the payment finished; the history path (`applyCustomerInfo`) used Google's `purchaseDate`. A purchase completing after the rollover could be credited to the wrong season (reproduced: paid in season 1, answer after the rollover credited season 2 on a real-time clock; on the test clock the opposite case failed).
- **Proposed solution:** Use the transaction's `purchaseDate` in both paths (fallback: shop clock).
- **Acceptance criteria:**
  - [x] Paid just before rollover, answer after: season 1
  - [x] Paid after rollover: season 2
  - [x] Replay of the same order moves nothing and gives no second pass
  - [x] Two orders in a season give one pass
  - [x] Cannot be bought before season 1 opens
  - [ ] What Google records as purchaseDate for a PENDING purchase approved later (unverifiable without the store)
- **Implementation details and files modified:** js/shop.js, test/purchase-test.mjs
- **Commit or PR reference:** cde4452 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-006 (section 10) PASSED (automated, mock).
- **Outstanding risks and external dependencies:** Pending-purchase date semantics unknown.
- **Owner approval needed:** No
- **Next action:** Licence-tester: pending card purchase across a week boundary.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: PARTIALLY COMPLETED. Fixed and tested on the mock.

### BOTH-008: Persistent player identity across reinstalls

- **Project:** Spudillion. **Category:** Identity. **Priority:** P0
- **Status:** BLOCKED. **Completion:** 0% (documentation only)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Today: RevenueCat anonymous id (`appUserID: null`, random per install), no `logIn`; Play Games not configured (`game_services_project_id` not set). `allowBackup="true"` means Android Auto Backup may restore localStorage (saves and the purchase ledger) on a new phone of the same Google account, but that is the OS, not the game, and is not verified. A reinstall without backup gets a new RevenueCat id; the store history still returns non-consumables (restore), consumables are not re-credited by design (syncLedger).
- **Proposed solution:** Options (not implemented): A) keep anonymous (current); B) Play Games id as RevenueCat app user id (needs Play Games, changes privacy wording); C) Google sign-in only for cloud saves. Owner decision.
- **Acceptance criteria:**
  - [x] Current behaviour documented (PRE_LAUNCH_AUDIT F-9)
  - [ ] Decision and implementation (BLOCKED: owner decision, Play Games)
- **Implementation details and files modified:** docs only
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** Reasoned from code (js/shop.js initShop, android manifest).
- **Outstanding risks and external dependencies:** Customer support cannot look up a player after a reinstall; data deletion uses the random id from Settings.
- **Owner approval needed:** Yes
- **Next action:** Owner chooses A, B or C.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: BLOCKED. Owner decision; Play Games not configured.

### SPUD-009: Cloud-save conflict and purchase reconciliation when an older save is restored

- **Project:** Spudillion. **Category:** Purchase reliability. **Priority:** P0
- **Status:** COMPLETED. **Completion:** 100% of what can be done without Play Games (live conflict run tracked as T-051, BLOCKED)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** Cloud code is dormant until the Play Games id is set. Merge rules were untested against purchases; `applyCloud` ordering fixed (BOTH-001). Then: **SPUD-009.1** (cross-port of Eggstillion F7). Choosing an older cloud farm dropped the coins of packs bought on this phone after the snapshot: the order ids stayed in the merged ledger, so the store's history never paid them again. Reproduced on baseline c2ed2d3 and on this branch before the fix: older farm 55 coins, after the restart still 55, expected 175 (55 + the 120 of the pack bought after the snapshot).
- **Decision:** first recorded as an owner decision (F-15). **Kiro decided on 2 Jan 2027 that this is a purchase-integrity defect, not a design choice**: coins and items a player paid for on this phone must not vanish.
- **Proposed solution:** `iapPickingCloud()` in js/cloud.js: the ledger written by `applyCloud` is the union of both ledgers minus the order ids that this phone's save lists in `paid` (its newest 50 coin-pack and Spud Jar orders) and the chosen save does not. The store reports its whole history at the next launch, and each of those orders is paid once into the chosen save; `rememberOrder` then writes the id into the save (`paid`) and the ledger, so it can never pay twice. Cosmetics, passes and first-purchase flags stay a union (unchanged).
- **Acceptance criteria:**
  - [x] The ledger (credited orders, owned items, passes, first-purchase flags) is a union for everything but the re-opened coin orders; it never shrinks for cosmetics or passes, even with empty or damaged cloud ledgers
  - [x] Cosmetics and passes survive the older farm; nothing is credited twice after the restore
  - [x] A death between the ledger write and the save write leaves this phone's own farm (its `paid` list puts the ids back into the ledger at the next start)
  - [x] SPUD-009.1: restore the older save, restart: the coins bought after the snapshot are present exactly once; further restarts, Restore purchases and history replays do not pay again; an order already in the chosen save is not re-opened; a death while the order is paid at the next launch still ends with one payment
  - [ ] Live Play Games conflict resolution with a real account (BLOCKED: T-051, A2 in GOOGLE_PLAY_BLOCKERS.md). Not part of the completion of this row
- **Implementation details and files modified:** js/cloud.js (`iapPickingCloud`, `applyCloud`), test/purchase-test.mjs (sections 11 and 12; the old "known limit" assertion is replaced)
- **Commit or PR reference:** cde4452 (write order); cross-port commit on branch `prelaunch/cycle-1` (see `git log`, subject "Cross-port Eggstillion P0 fixes"), not pushed
- **Tests performed and evidence:** T-007 PASSED, T-070 PASSED (automated, mock store). Before the fix `node test/purchase-test.mjs` stops at "the coins bought after the snapshot are paid once into the older farm: 55 !== 175".
- **Outstanding risks and external dependencies:** Only the newest 50 orders of this phone's save can be told apart (`PAID_KEEP`); an order that has left that list, or was paid before build 89, stays hidden in the ledger. A Spud Jar order is paid with the chosen save's current jar contents, not the amount paid on the other farm. The same loss can happen when a player replaces the farm with a save code or an autosave (Settings > Save backup): not changed here. If the store no longer lists an order (refund), nothing is paid.
- **Owner approval needed:** No (decided by Kiro as purchase integrity)
- **Next action:** Live Play Games conflict run once the account exists (T-051).
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: PARTIALLY COMPLETED. Tested; limit recorded as an owner decision.
  - 2 Jan 2027: COMPLETED. Kiro decided the limit is a purchase-integrity defect, not a design choice; fixed (SPUD-009.1) and tested.

### BOTH-003: Google Play Billing verification

- **Project:** Spudillion. **Category:** Purchase reliability. **Priority:** P0
- **Status:** BLOCKED. **Completion:** Preparation 100% (plan written)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Needs the Play Console account, a licence tester and the goog_ key.
- **Proposed solution:** Licence-test plan written in GOOGLE_PLAY_BLOCKERS.md.
- **Acceptance criteria:**
  - [x] Plan written
  - [ ] Executed (BLOCKED)
- **Implementation details and files modified:** docs only
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-040 NOT RUN (BLOCKED)
- **Outstanding risks and external dependencies:** -
- **Owner approval needed:** No
- **Next action:** Run the plan when the account exists.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: BLOCKED. Waiting for the Play account.

### SPUD-010: Orientation: the manifest is portrait; no claim of landscape anywhere

- **Project:** Spudillion. **Category:** Store accuracy. **Priority:** P0
- **Status:** REVIEW REQUIRED. **Completion:** Audit 100%; fixes not made
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Android manifest (`screenOrientation="portrait"`), iOS Info.plist (phone and iPad portrait) and the web manifest are portrait. But STORE.md:86 and the listings in all 9 languages (`store/listings/*.md` line 32) advertise "Play upright or on its side"; DEVICE-TEST.md lines 46-51 and 129 ask the tester to rotate to landscape. Tablet screenshots are portrait (1600x2560, 1200x1920). Website (`Spudillion-Webpage`): no orientation claim found. Video: not inspected (no ffprobe).
- **Proposed solution:** Report only (per the brief). Proposed edits: remove the bullet in STORE.md and all 9 listings; change the DEVICE-TEST rotation steps to "locked to portrait".
- **Acceptance criteria:**
  - [x] Manifests confirmed portrait (guard enforces it on the Android manifest)
  - [x] Store text, website searched
  - [ ] Listing bullet removed in 10 places (needs owner OK: store text)
  - [ ] Video checked for landscape footage (NOT RUN)
- **Implementation details and files modified:** docs only
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-008 FAILED (claims found; see PRE_LAUNCH_AUDIT F-6).
- **Outstanding risks and external dependencies:** Play would show a false claim; a reviewer rotating the phone sees no rotation.
- **Owner approval needed:** Yes (store text).
- **Next action:** Apply the edits.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: REVIEW REQUIRED. Findings listed.

### SPUD-011: Performance (headless Chromium only)

- **Project:** Spudillion. **Category:** Performance. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 60% (browser rows done; device rows open)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Nothing measured before. Numbers below are from headless Chromium 151 with software rendering on a server CPU. They are NOT phone numbers.
- **Proposed solution:** Script `test/browser/perf.js`. Results in QA_TEST_RESULTS.md section 4.
- **Acceptance criteria:**
  - [x] Cold start to interactive (browser)
  - [x] Frame time and main-thread busy time in normal play and in all three pet games (browser)
  - [x] JS heap after 10 minutes (browser): 5.6 to 6.7 MB, DOM nodes stable
  - [x] 35 minutes of simulated time on a fake clock: heap 5.8 to 6.8 MB, no errors, save readable
  - [x] applyOffline for 7 and 30 days (browser): 0 ms (paid time is capped at 8 h, so 1, 7, 30 and 90 days cost the same)
  - [ ] Phone cold start, frame rate, battery, thermal, crashes, ANR (MANUAL VERIFICATION REQUIRED)
- **Implementation details and files modified:** test/browser/perf.js, test/browser/make-midgame.mjs, test/browser/midgame-save.json
- **Commit or PR reference:** 375b959 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-009 to T-013 PASSED (browser). T-041 to T-044 MANUAL VERIFICATION REQUIRED.
- **Outstanding risks and external dependencies:** Headless rAF is pinned to 60 Hz, so frame intervals show no load; busy% (task time / wall time) is the useful figure.
- **Owner approval needed:** No
- **Next action:** DEVICE-TEST.md speed section.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: PARTIALLY COMPLETED. Browser measurements done.

### SPUD-012: Lifecycle: pause/resume, visibility, cold launch with a pending payout, date changes, clock set back, duplicate modals

- **Project:** Spudillion. **Category:** Reliability. **Priority:** P0
- **Status:** PARTIALLY COMPLETED. **Completion:** 65%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Reproduced on a fake clock in headless Chromium: after 2 h in the background no Welcome back appeared (0 popups), because the 10 s save interval (and the tick and the daily timer) kept moving `lastSeen` and `maxNow` to now while the game was hidden, so `applyOffline` saw no time away. Same cause after a background kill: the next cold start would pay only from the last background save.
- **Proposed solution:** `markAway()` (called from visibilitychange-hidden and the Android onPause) freezes the game clock: saves and ticks keep `lastSeen` and `maxNow` at the moment the game left, and `applyOffline` pays from there once.
- **Acceptance criteria:**
  - [x] 2 h background then three resume events: exactly one Welcome back, none queued behind it
  - [x] Two absences before the player looks: one popup with both times
  - [x] Cold launch with a 3 h payout: one popup; a reload right after pays nothing more
  - [x] Clock set back 1 day: nothing paid, nothing lost; set back 40 days is believed; forward 40 days pays at most the cap once and rolls the day once
  - [x] Midnight rolls the daily challenges once
  - [x] Death before the first save of a launch pays the same time again once, not twice
  - [ ] Real Android pause/resume, doze, notifications, process death in the background (MANUAL VERIFICATION REQUIRED)
- **Implementation details and files modified:** js/state.js (markAway, seenNow, save, tick, applyOffline), js/main.js, test/lifecycle-test.mjs, test/browser/lifecycle.js
- **Commit or PR reference:** 305afbb (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-014 (Node) and T-015 (browser, 15 checks) PASSED. Baseline browser run: 2 of 15 failed.
- **Outstanding risks and external dependencies:** Whether a real WebView keeps running JS timers while backgrounded is unverified; the fix is safe either way.
- **Owner approval needed:** No
- **Next action:** Device test: background 10 min, return.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: IN PROGRESS. Defect reproduced on a fake clock.
  - 2 Jan 2027: PARTIALLY COMPLETED. Fixed; device run outstanding.

### SPUD-RET-001: Regression: tutorial completion (PR #81 / #54)

- **Project:** Spudillion. **Category:** Retention regression. **Priority:** P1
- **Status:** ALREADY IMPLEMENTED. **Completion:** 100%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** Verify only.
- **Proposed solution:** Re-ran `test/review-dave-test.mjs`; added a fresh-player test: guided start, finish, reload three times, quit mid-tutorial, then normal progression (first goal, first pet at 1000 potatoes, buying and picking).
- **Acceptance criteria:**
  - [x] Finished tutorial is 99 and stays 99 after reloads
  - [x] Quit mid-tutorial resumes at the same step
  - [x] Normal progression works on the reloaded farm
- **Implementation details and files modified:** test/lifecycle-test.mjs
- **Commit or PR reference:** 375b959 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-014 PASSED; review-dave-test PASSED.
- **Outstanding risks and external dependencies:** -
- **Owner approval needed:** No
- **Next action:** None.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: ALREADY IMPLEMENTED. Verified with tests.

### SPUD-RET-002: Regression: offline crop cap (long offline intervals)

- **Project:** Spudillion. **Category:** Retention regression. **Priority:** P1
- **Status:** ALREADY IMPLEMENTED. **Completion:** 100%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** Verify only.
- **Proposed solution:** Compared paid time away to an independent formula for 59 s to 30 days, with and without the Hired Hauler and the Long Shift skill; plus the existing 8 h / 200-crop test.
- **Acceptance criteria:**
  - [x] Pays min(away, cap) x rate x efficiency, exactly, for 36 combinations
  - [x] 90 days pays the same as 8 hours
  - [x] Paid once
- **Implementation details and files modified:** test/lifecycle-test.mjs
- **Commit or PR reference:** 375b959 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-014 PASSED; review-dave-test PASSED.
- **Outstanding risks and external dependencies:** -
- **Owner approval needed:** No
- **Next action:** None.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: ALREADY IMPLEMENTED. Verified.

### SPUD-RET-003: Simulations at 5 min, 30 min, day 1, 3, 7, 14, 30, 90

- **Project:** Spudillion. **Category:** Retention simulation. **Priority:** P1
- **Status:** COMPLETED. **Completion:** 100% (simulation)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** Record only.
- **Proposed solution:** `node test/playtest.mjs 90 <profile>`, seed 12345 (fixed), 5 profiles. These are SIMULATIONS (bots), not players. Table in QA_TEST_RESULTS.md section 5. Bots that spend nothing: all of them (none has `pro` or `boosts` in these runs); `idler-pro`, `regular-pro` and `regular-buys-boosts` exist in the script and were not run this cycle.
- **Acceptance criteria:**
  - [x] Deterministic seed
  - [x] Five profiles to day 90
  - [x] Labelled as simulation
- **Implementation details and files modified:** test/playtest.mjs (prints the 5 and 30 minute checkpoints)
- **Commit or PR reference:** 375b959 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-016 PASSED (simulation); logs in docs/prelaunch/evidence/.
- **Outstanding risks and external dependencies:** The 90-day logs were taken on build 88 code; the 14-day run on build 89 is identical to the baseline 14-day run.
- **Owner approval needed:** No
- **Next action:** None.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: COMPLETED. Recorded.

### SPUD-RET-004: Existing retention features verified

- **Project:** Spudillion. **Category:** Retention regression. **Priority:** P1
- **Status:** ALREADY IMPLEMENTED. **Completion:** 100%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** Verify only.
- **Proposed solution:** Re-ran the tests: Welcome back (time away popup), early pet, Greengrocer orders, tier-5 look, heirloom starter set, farming story.
- **Acceptance criteria:**
  - [x] Welcome back: shown above 5 min, explains "nothing earned", merges
  - [x] First pet as a goal
  - [x] Orders: orders-test
  - [x] Tier-5 season look and starter collection: retention-test, fair-test
  - [x] Farming story log: retention-test
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** retention-test, orders-test, fair-test, lifecycle-test PASSED; playtest output shows orders claimed 8.9 a day (regular), pennant on day 2-8.
- **Outstanding risks and external dependencies:** Verified in bots and unit tests only; no real players.
- **Owner approval needed:** No
- **Next action:** None.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: ALREADY IMPLEMENTED. Verified.

### SPUD-CMP-001: Competitive proposals (brief section 4)

- **Project:** Spudillion. **Category:** Competitive. **Priority:** P2
- **Status:** NOT STARTED. **Completion:** 0%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** The text of brief section 4 was not in the material given to this cycle, so no proposal could be mapped.
- **Proposed solution:** -
- **Acceptance criteria:**
  - [ ] Each proposal mapped to existing systems with a scope estimate (needs brief section 4)
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** -
- **Outstanding risks and external dependencies:** -
- **Owner approval needed:** -
- **Next action:** Supply brief section 4.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Not actionable without the brief text.

### BOTH-MON-001: Catalogue count versus "about 175"

- **Project:** Spudillion. **Category:** Monetisation. **Priority:** P2
- **Status:** COMPLETED. **Completion:** 100%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** The brief says about 175 products.
- **Proposed solution:** `node tools/products.mjs` and a test.
- **Acceptance criteria:**
  - [x] Count verified: 89 products (14 consumable, 75 non-consumable). 175 is not this catalogue (docs/RETENTION-REVIEW.md:187 uses 175 for something else)
- **Implementation details and files modified:** test/catalogue-test.mjs
- **Commit or PR reference:** 6895fcc (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-017 PASSED.
- **Outstanding risks and external dependencies:** If the brief meant both games together, Eggstillion would have to be about 86.
- **Owner approval needed:** No
- **Next action:** None.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: COMPLETED. 89 confirmed.

### BOTH-MON-002: Store regrouped into four categories, progressive disclosure

- **Project:** Spudillion. **Category:** Monetisation. **Priority:** P2
- **Status:** UNDER REVIEW. **Completion:** 0% (owner decision)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Current Shop (Me/Shop sheet, `js/ui.js:1591`): four sub-tabs Coins, Extras, Costumes, Themes; opens on Coins. Fair Pass lives in Daily > Fair; Pro Farmer and Starter Pack are cards in Coins/Extras. The brief wants customisation, supporter packs, seasonal passes, currency and assistance.
- **Proposed solution:** Owner decision; not started.
- **Acceptance criteria:**
  - [x] Current structure described
  - [ ] Decision
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** -
- **Outstanding risks and external dependencies:** -
- **Owner approval needed:** Yes
- **Next action:** Owner decides.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: UNDER REVIEW. Current structure described.

### BOTH-MON-003: Accuracy of purchase descriptions that change progression, offline production or currency

- **Project:** Spudillion. **Category:** Monetisation. **Priority:** P1
- **Status:** PARTIALLY COMPLETED. **Completion:** 80%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Checked every Play catalogue description against behaviour with a test. Findings: (1) all claims hold (first-purchase price is 10% off, pack bonus badges match coins per dollar, Starter Pack doubles cash, Pro doubles time away, Spud Jar opens at 60, Fair Pass gives 3 looks and 10 Treats, Treats only in the pass, season pack pets named correctly); (2) Pro Farmer: "Ad rewards straight away" does not say that each one still uses up the day's ad limit (`js/shop.js` rewardedAd); (3) the error message claim fixed (BOTH-001).
- **Proposed solution:** Fix real text bugs only. Not fixed this cycle: (2), a wording choice.
- **Acceptance criteria:**
  - [x] Catalogue descriptions tested
  - [x] Error messages made honest
  - [ ] In-game Shop card texts read one by one (not done)
  - [ ] Pro Farmer wording (owner)
- **Implementation details and files modified:** test/catalogue-test.mjs
- **Commit or PR reference:** 6895fcc, cde4452 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-017 PASSED.
- **Outstanding risks and external dependencies:** Limit of 200 characters in Play descriptions.
- **Owner approval needed:** Yes (wording).
- **Next action:** Decide the Pro wording.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: PARTIALLY COMPLETED. Catalogue verified.

### BOTH-MON-004: Age and consent settings (`tagForUnderAgeOfConsent: false`)

- **Project:** Spudillion. **Category:** Compliance. **Priority:** P1
- **Status:** UNDER REVIEW. **Completion:** 0% (owner / legal)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** `js/shop.js:233` (baseline line 231) hard-codes `tagForUnderAgeOfConsent: false` in the consent request, and ads are requested non-personalised (`npa: true`). Consent is asked through Google UMP only where required. The store target is 13+ (Play Families not targeted), which fits `false`, but regional rules for 13 to 15 year olds (for example consent ages of 16 in parts of the EU) are a legal question.
- **Proposed solution:** Document; no change.
- **Acceptance criteria:**
  - [x] Behaviour documented
  - [ ] Legal advice on 13 to 15 in the EEA/UK
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-018 PASSED (reading).
- **Outstanding risks and external dependencies:** If a regulator treats 13-15 as children in a region, the flag and the Data safety answers change.
- **Owner approval needed:** Yes (legal).
- **Next action:** Ask for advice before launch in the EEA.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: UNDER REVIEW. Documented.

### BOTH-MON-005: Test ad units in development builds

- **Project:** Spudillion. **Category:** Monetisation. **Priority:** P1
- **Status:** COMPLETED. **Completion:** 100% (automated); device ads NOT RUN
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** Development builds showed REAL ads (ADS_TESTING false with the real unit id), including the CI debug APK.
- **Proposed solution:** `SPUD_ADS_TESTING=1` for `npm run android:debug` and the CI development path; release refuses it; guard refuses ADS_TESTING true in a release and in a built bundle.
- **Acceptance criteria:**
  - [x] Debug build: `ADS_TESTING = true` in www/ only, source untouched
  - [x] Release: ADS_TESTING must be false (source and bundle)
  - [x] Workflow passes the switch on the development path only
- **Implementation details and files modified:** tools/build-www.mjs, .github/workflows/android.yml, package.json
- **Commit or PR reference:** c439922 (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-004 PASSED.
- **Outstanding risks and external dependencies:** Test ads on the real unit still need "Test device" setup for full safety.
- **Owner approval needed:** No
- **Next action:** None.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: COMPLETED. Fixed and tested.

### BOTH-A11Y-001: Accessibility audit

- **Project:** Spudillion. **Category:** Accessibility. **Priority:** P2
- **Status:** COMPLETED. **Completion:** 100% (audit)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed 2 Jan 2027
- **Issue or opportunity:** Recorded what exists and the gaps (PRE_LAUNCH_AUDIT F-10 and QA_TEST_RESULTS section 6). Exists: reduced-motion (7 CSS blocks, JS effects), haptics toggle, high contrast, text size (normal, large, larger), aria-labels on HUD buttons, a polite live region for toasts, `#game` canvas labelled. Gaps: 198 of 330 measured controls are under 44 dp (239 under 48 dp), smallest 26 x 26 (tip close) and 34 x 26 (Pets, Commune); viewport disables pinch zoom; modal has no dialog role; most canvases (icons) carry no text; 4 controls without a name; colour-only information not audited.
- **Proposed solution:** No changes (brief).
- **Acceptance criteria:**
  - [x] Exists/gaps listed
  - [x] Smallest touch target measured
  - [ ] TalkBack (MANUAL VERIFICATION REQUIRED)
- **Implementation details and files modified:** test/browser/a11y.js
- **Commit or PR reference:** 6895fcc (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-019 PASSED (measurement).
- **Outstanding risks and external dependencies:** 
- **Owner approval needed:** No
- **Next action:** Touch-target pass later.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: COMPLETED. Audit recorded.

### BOTH-MKT-001: Listing accuracy

- **Project:** Spudillion. **Category:** Store accuracy. **Priority:** P1
- **Status:** REVIEW REQUIRED. **Completion:** Audit 100%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** First screenshot (`store/screenshot-00.png`) is the TITLE SCREEN, not gameplay. The English description (STORE.md:62-96) does not mention pets, minigames, the Harvest Fair or orders; it does mention the collection book. It claims landscape play (SPUD-010). No real multiplayer or cloud save claim is live (cloud save not mentioned; Commune not mentioned). "Keep earning while you're away" ok.
- **Proposed solution:** List only.
- **Acceptance criteria:**
  - [x] Audit done
  - [ ] Reorder screenshots so gameplay is first; add pets, minigames, seasons; drop landscape (owner)
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-008 FAILED, T-020 FAILED (inspection).
- **Outstanding risks and external dependencies:** 
- **Owner approval needed:** Yes
- **Next action:** Apply edits.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: REVIEW REQUIRED. Changes listed.

### BOTH-MKT-002: Data safety and content rating drafts against behaviour

- **Project:** Spudillion. **Category:** Compliance. **Priority:** P1
- **Status:** REVIEW REQUIRED. **Completion:** Audit 100%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** `store/PLAY-FORMS.md` describes Communes as live (Firebase rows in the Data safety table, "Yes, names only" user interaction, account deletion URL). Today Communes and the Top 100 are practice (simulated) and nothing goes to Firebase, so submitting as written over-declares. Otherwise consistent: AD_ID removed (manifest), SCHEDULE_EXACT_ALARM removed, non-personalised ads, RevenueCat anonymous, feedback email opens the player's own mail app (privacy.html describes the body: version, phone model, language, story line), orders and the farming story are local only. PLAY-FORMS lists `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` as permissions; they come from the local-notifications plugin (merged manifest not inspected: no build).
- **Proposed solution:** List only.
- **Acceptance criteria:**
  - [x] Compared with code and privacy.html
  - [ ] A "before Firebase" variant of the forms (owner)
  - [ ] Merged manifest permissions checked on a build (NOT RUN)
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-021 FAILED (inspection).
- **Outstanding risks and external dependencies:** Mismatch between forms and app is a policy risk.
- **Owner approval needed:** Yes
- **Next action:** Create the pre-Firebase answers.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: REVIEW REQUIRED. Differences listed.

### BOTH-CLD-001: Firebase and community

- **Project:** Spudillion. **Category:** Cloud. **Priority:** P2
- **Status:** BLOCKED. **Completion:** Preparation per MULTIPLAYER.md / FIREBASE.md
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Waiting for D-U-N-S and the Firebase project.
- **Proposed solution:** -
- **Acceptance criteria:**
  - [ ] Firebase project (BLOCKED)
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** -
- **Outstanding risks and external dependencies:** -
- **Owner approval needed:** Yes
- **Next action:** Owner obtains D-U-N-S.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: BLOCKED. D-U-N-S / Firebase project.

### BOTH-INF-001: Shared studio infrastructure

- **Project:** Spudillion. **Category:** Infrastructure. **Priority:** P3
- **Status:** DEFERRED. **Completion:** Recommendation only
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Two repos, copies kept in step by hand. Duplicated: `tools/release-guard.mjs` (this cycle's new version), `tools/bump.mjs`, `tools/check-lang.mjs`, `tools/build.mjs` bundler, `js/cloud.js`, `js/shop.js` purchase flow, `js/native.js`, `js/i18n.js`, `js/namecheck.js`, the workflows, the save code (`load`/`save`/autosave) and the ledger code, the tests' fake storage. Every fix this cycle (save, ledger, guard, lifecycle) must be copied into Eggstillion by hand.
- **Proposed solution:** Defer: a shared package after launch.
- **Acceptance criteria:**
  - [x] List of duplicated parts
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** -
- **Outstanding risks and external dependencies:** Copy drift is the main risk this cycle.
- **Owner approval needed:** No
- **Next action:** Port the fixes to Eggstillion (its register).
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: DEFERRED. Until after launch.

### BOTH-ANA-001: Analytics with consent

- **Project:** Spudillion. **Category:** Analytics. **Priority:** P2
- **Status:** UNDER REVIEW. **Completion:** 0% (owner decision)
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** Conflicts with the minimal-data decision. Options from docs/RETENTION-REVIEW.md section 5: (1) nothing leaves the phone, use Play Console reports (recommended to start); (2) local journey log (built: the farming story, sent only if the player emails feedback); (3) opt-in anonymous aggregate counts through Firebase after D-U-N-S (needs policy and Data safety updates).
- **Proposed solution:** Owner decision.
- **Acceptance criteria:**
  - [x] Options recorded
  - [ ] Decision
- **Implementation details and files modified:** -
- **Commit or PR reference:** - (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** -
- **Outstanding risks and external dependencies:** -
- **Owner approval needed:** Yes
- **Next action:** Owner chooses.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: UNDER REVIEW. Options recorded.

### BOTH-QA-001: Test categories and the sideloadable APK instructions

- **Project:** Spudillion. **Category:** QA. **Priority:** P2
- **Status:** PARTIALLY COMPLETED. **Completion:** 80%
- **Dates:** identified 2 Jan 2027 (brief); commenced 2 Jan 2027; last updated 2 Jan 2027; completed -
- **Issue or opportunity:** CI builds `spudillion-debug-apk` on every push and pull request (workflow read, not run here). DEVICE-TEST.md explains the install. Test categories documented in QA_TEST_RESULTS.md section 1.
- **Proposed solution:** Document; add a hash file next to the APK (done).
- **Acceptance criteria:**
  - [x] Workflow builds and uploads the debug APK with SHA256SUMS.txt (text verified)
  - [x] Install steps documented (DEVICE-TEST.md, QA_TEST_RESULTS.md)
  - [ ] A green CI run seen (NOT RUN: no GitHub Actions access)
- **Implementation details and files modified:** .github/workflows/android.yml, docs
- **Commit or PR reference:** f0b37db (branch `prelaunch/cycle-1`, not pushed)
- **Tests performed and evidence:** T-001.
- **Outstanding risks and external dependencies:** The APK on disk from 30 Dec is build 43: stale.
- **Owner approval needed:** No
- **Next action:** Check the next Actions run.
- **Status history:**
  - 2 Jan 2027: NOT STARTED. Identified.
  - 2 Jan 2027: PARTIALLY COMPLETED. Documented; CI run not seen.

## Test table

Methods are never mixed: each row says which. "Not run" and "Blocked" are not passes.

| Test ID | Action ID | Description | Method | Expected | Actual | Status |
|---|---|---|---|---|---|---|
| T-001 | SPUD-001 | Release guard rules and the workflow/npm-script structure | automated (Node) test/release-guard-test.mjs | Empty, non-goog_, test_ keys, ADS_TESTING not false, sample or malformed AdMob ids, missing files, debug flags are refused with RELEASE=1 and only warned without it; workflow passes RELEASE=1 on release steps only; mutation check: baseline workflow fails the test | All pass; with the baseline workflow the test fails ("one development and one release copy step") | PASSED |
| T-002 | SPUD-002 | versionCode rules | automated (Node) | Refuses equal, lower, zero, too large, non-numeric, missing record | As expected | PASSED |
| T-003 | SPUD-003 | Bundle contents checker, signing inputs, secret handling, hashes | automated (Node); zips stand in for bundles; also run on the real stale app-release.aab and app-debug.apk | Bad bundle refused, good bundle accepted, unreadable bundle fails closed; no secret echoed; keystore removed by trap | As expected. Real stale AAB (build 15): 3 problems found; real stale debug APK (build 43): 1 problem | PASSED |
| T-004 | BOTH-004, BOTH-MON-005 | Development build gets test ads, release refuses | automated (Node) runs tools/build-www.mjs | www/js/shop.js ADS_TESTING true only with SPUD_ADS_TESTING=1; source untouched; release refused | As expected | PASSED |
| T-005 | SPUD-005 | Save integrity | automated (Node) test/save-test.mjs | See SPUD-005 criteria (write deaths, torn saves at every cut, 400 damaged saves, migrations, newer build, size, quota) | As expected. Baseline: empty save silently became a new farm | PASSED |
| T-006 | BOTH-001, SPUD-007 | Purchases with a mocked store | automated (Node) test/purchase-test.mjs (`SOFT=1` lists every failed check) | Exactly-once, pending, death between writes, replay of 600 orders, refunds, honest messages, pass season at rollover | Baseline: 13 checks failed (coins lost at one write position for packs and jar, ledger replay past 500, applyCloud order, misleading "not charged", pass season). After: 0 | PASSED |
| T-070 | SPUD-009 | Older cloud farm chosen over newer purchases (SPUD-009.1) | automated (Node) purchase-test sections 11 and 12 | Coins of orders missing from the chosen save are paid once at the next launch, never again (restart x2, restore, replay, death mid-payout) | Baseline and pre-fix branch: 55 coins instead of 175. After: 0 failures | PASSED |
| T-007 | SPUD-009 | Cloud merge and older-save restore | automated (Node) purchase-test section 11 | Ledger union never shrinks; restore keeps cosmetics and passes; death between writes keeps this phone's farm | As expected | PASSED |
| T-008 | SPUD-010 | No store text, doc or site claims landscape play | automated search (grep) of STORE.md, store/, DEVICE-TEST.md, Spudillion-Webpage (read only) | No claim | Claim found in STORE.md:86 and all 9 store/listings/*.md line 32; DEVICE-TEST.md asks to rotate | FAILED |
| T-009 | SPUD-011 | Cold start to interactive | browser (headless Chromium 151, 390x844, local server) | Recorded | Title drawn at a median 205 ms (184 to 212), page load 205 ms, Play tap to farm 400 ms (395 to 431) over 5 cold runs; warm reload 65 to 158 ms. Not a phone | PASSED |
| T-010 | SPUD-011 | Frame time in normal play (20 s) | browser | Recorded | rAF pinned at 16.7 ms (60 Hz), 0 long tasks, main thread busy 8.9% (script 2.2%) | PASSED |
| T-011 | SPUD-011 | Frame time in each pet game (12 s each) | browser | Recorded | Pinned 16.7 ms, 0 long tasks, busy 9.9 to 10.1% | PASSED |
| T-012 | SPUD-011 | JS heap over 10 minutes of play (GC forced before each reading) | browser | No runaway growth | 5.6 MB at 0, 6.2 at 1, 6.6 at 5, 6.7 at 10 min; +0.5 MB from minute 1 to 10; DOM nodes 453 to 1017 (tabs open and closed); no errors | PASSED |
| T-013 | SPUD-011 | 35 min of game time on a fake clock; applyOffline speed | browser | Stable heap, no errors, save readable; applyOffline cost | Heap 5.8 to 6.8 MB (+0.2 from minute 5), DOM nodes 858 to 848, no errors, save readable, 788 s real time. applyOffline: 0.1 ms (1 day) and 0 ms (7, 30, 90 days), all paid 28800 s (8 h cap) | PASSED |
| T-014 | SPUD-012, SPUD-RET-001, SPUD-RET-002 | Lifecycle, tutorial-reload and offline formula tests | automated (Node) test/lifecycle-test.mjs | See SPUD-012 and RET records | As expected | PASSED |
| T-015 | SPUD-012 | Browser lifecycle (15 checks on a fake clock) | browser test/browser/lifecycle.js | Cold launch, 2 h background, duplicate resume events, merged absences, clock set back, midnight, save on hide | 15/15. Baseline code (markAway disabled): 13/15, the two background-return checks fail | PASSED |
| T-016 | SPUD-RET-003, RET-004 | Bot simulations, seed 12345 | simulation (bots) test/playtest.mjs 90 <profile>; 14-day full run; commune-sim, shed-sim, tractor-sim, vole-sim | Recorded; economy unchanged by this cycle | Tables in QA_TEST_RESULTS section 5. The 14-day full run and the mini-game sims on build 89 are identical to the baseline runs | PASSED |
| T-017 | BOTH-MON-001, BOTH-MON-003 | Catalogue count and description accuracy | automated (Node) test/catalogue-test.mjs | 89 products; descriptions match behaviour | As expected | PASSED |
| T-018 | BOTH-MON-004 | Age and consent settings read | inspection | Documented | tagForUnderAgeOfConsent false; npa true; UMP where required | PASSED |
| T-019 | BOTH-A11Y-001 | Touch targets, names, features | browser test/browser/a11y.js (390x844) | Measured | 330 controls on 11 screens: 198 under 44 dp, 239 under 48 dp; smallest 26x26; 4 unnamed | PASSED |
| T-020 | BOTH-MKT-001 | Listing accuracy: first screenshot is gameplay; descriptions mention pets, minigames, seasons | inspection of store/ and STORE.md | Yes | First screenshot is the title screen; description lacks pets, minigames, the Harvest Fair | FAILED |
| T-021 | BOTH-MKT-002 | PLAY-FORMS matches what the game does today | inspection | Match | Communes/Firebase described as live; the game has no online service yet | FAILED |
| T-040 | BOTH-003 | Google Play Billing with a licence tester (plan in GOOGLE_PLAY_BLOCKERS.md) | physical device + Play account | Purchases credit once, pending and refunds behave | Not possible: no Play account | BLOCKED |
| T-041 | SPUD-011 | Cold start and frame rate on a phone | physical device | Recorded | Not run | MANUAL VERIFICATION REQUIRED |
| T-042 | SPUD-011 | Battery and thermal over 30 minutes | physical device | Recorded | Not run | MANUAL VERIFICATION REQUIRED |
| T-043 | SPUD-011 | Crash and ANR in Play Console vitals / pre-launch report | Play Console | None | Not possible: no account | BLOCKED |
| T-044 | SPUD-011 | JS heap on a phone (chrome://inspect) | physical device | Stable | Not run | MANUAL VERIFICATION REQUIRED |
| T-045 | SPUD-005 | Kill the app at random moments, reload | physical device | Farm loads each time | Not run | MANUAL VERIFICATION REQUIRED |
| T-046 | SPUD-012 | Android pause/resume, doze, process death in the background, notification reminders | physical device | Welcome back once, correct amount | Not run | MANUAL VERIFICATION REQUIRED |
| T-047 | BOTH-A11Y-001 | TalkBack walk-through | physical device | Usable | Not run | MANUAL VERIFICATION REQUIRED |
| T-048 | SPUD-001, SPUD-003 | Run the Android workflow on a tag / dispatch with the test key, then real values | GitHub Actions | Fails at the guard, then builds, signs, hashes | Not run: no Actions access | NOT RUN |
| T-049 | SPUD-001 | ./gradlew bundleRelease with no keystore | build (needs Android SDK) | Fails with the new message | Not run: no Android SDK in the sandbox | NOT RUN |
| T-050 | SPUD-003 | Signature and hash of a real signed bundle | build | jar verified; SHA-256 recorded | Not run | NOT RUN |
| T-051 | SPUD-009 | Play Games cloud save conflict with a real account | physical device | Player asked; purchases kept | Not possible: Play Games not configured | BLOCKED |
| T-052 | BOTH-QA-001 | Install the CI debug APK on a phone | physical device | Installs and runs | Not run | MANUAL VERIFICATION REQUIRED |
| T-053 | SPUD-003 | Signed, minified release build starts and plays (Proguard) | physical device | No release-only crash | Not run | MANUAL VERIFICATION REQUIRED |
| T-060 | all | Full suites before the changes (baseline c2ed2d3) | automated (Node) | All pass | 8 test files + sim.mjs 30 + 9 languages + build: pass | PASSED |
| T-061 | all | Full suites after the changes (build 89) | automated (Node) | All pass | 13 test files + sim.mjs 30 + 9 languages + build: pass; test/save-test.mjs made deterministic after one flaky quota check | PASSED |
| T-071 | SPUD-005 | Full storage (SPUD-005.1) | automated (Node) test/save-test.mjs section 8 | Copies and backup give way, the main save is written, no failure counted; with no room at all the old save stays | Baseline and pre-fix branch: save() returned false and the copies stayed. After: passes (12 repeat runs) | PASSED |
| T-072 | BOTH-001 | Purchase error messages (BOTH-001.1) | automated (Node) test/purchase-test.mjs section 9 | Codes 10, 999 and unknown: name Restore purchases, no "try again" | Baseline: "Check your internet and try again." Pre-fix branch: 4 checks failed. After: 0 | PASSED |
| T-073 | SPUD-001 | Manifest in the release guard (SPUD-001.1) | automated (Node) test/release-guard-test.mjs lines 39-41, plus a direct run of `checkConfig` on the real manifest and with the sample id | Sample, malformed and other-publisher app ids refused; the real id accepted | Baseline: guard had no manifest rule. Branch: already present, passes | PASSED |
| T-074 | all | Full suites after the cross-port (build 91) | automated (Node) | All pass | 13 test files + sim.mjs 30 (extras OK) + 9 languages (1791 keys) + build: pass. dist/spudillion.html sha256 d4e226173221f0447f732b74cc6382bd33da61ac094dbfb9735a35bc2c96efde | PASSED |

## Blocked register

| Action or test | Blocked by | Work done before the dependency | Next step once unblocked |
|---|---|---|---|
| BOTH-003 / T-040 | Google Play Console account, licence tester, goog_ key | Mock purchase tests, licence-test plan | Run the plan in GOOGLE_PLAY_BLOCKERS.md |
| BOTH-008 | Owner decision; Play Games not configured | Current behaviour documented | Owner picks option A, B or C |
| BOTH-CLD-001 | D-U-N-S and the Firebase project | MULTIPLAYER.md and FIREBASE.md designs exist; Communes are practice | Create the Firebase project |
| T-043 | Play Console vitals / pre-launch report | none | Read vitals after the first internal test |
| T-051 | Play Games project id | cloud merge tested with fakes | Configure and run the conflict test |

## Status history (register level)

- 2 Jan 2027 (build 91): cross-port of four Eggstillion cycle-1 findings. SPUD-009.1 older cloud farm vs newer purchases: reproduced, fixed, COMPLETED (Kiro decided: integrity, not design). SPUD-005.1 full storage: reproduced, fixed. BOTH-001.1 network-error message: reproduced, fixed in 9 languages. SPUD-001.1 manifest guard: baseline gap reproduced; already fixed on this branch, no code change. Counts: COMPLETED 5, PARTIALLY COMPLETED 11.
- 2 Jan 2027: register created from the brief with 30 actions; baseline c2ed2d3 audited; P0 software work done on `prelaunch/cycle-1`; see each record.
