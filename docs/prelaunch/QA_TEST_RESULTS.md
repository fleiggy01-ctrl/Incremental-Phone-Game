# QA test results: Spudillion, cycle 1 (2 Jan 2027)

Every result is split by method. **Nothing here is a physical device or a real player result.** "Not run" and "blocked" are never reported as passed. Raw logs are in `docs/prelaunch/evidence/`.

## 1. Test categories and how to get a build on a phone (BOTH-QA-001)

| Category | What | Where |
|---|---|---|
| Automated (Node) | Unit and rule tests, no install: `node test/<name>-test.mjs` | `test/*-test.mjs` |
| Browser (headless Chromium) | Scripts driving the real page | `test/browser/*.js`, run with `qa/run-pw.cjs` |
| Simulation (bots) | Economy and mini-game bots, seeded | `test/playtest.mjs`, `commune-sim`, `shed-sim`, `tractor-sim`, `vole-sim`, `sim.mjs` |
| Physical device | DEVICE-TEST.md and the manual rows of the register | none available |
| Real player | Closed test feedback | none yet |

**Sideload the CI debug APK:** GitHub > Actions > "Android build" > newest run on `main` (or any pull request) > artifact `spudillion-debug-apk`. It holds `app-debug.apk` and `SHA256SUMS.txt`. Check the hash, copy the APK to the phone, open it, allow "install from this source". The development build shows Google **test ads** and the RevenueCat **Test Store**, so purchases cost nothing. The workflow only builds the debug APK on pushes and pull requests; a tag or manual run builds the signed bundle instead. The workflow was read and unit-tested for structure but **not run** from here (T-048).

## 2. Environment
Node v24.24.0; Chromium 151.0.7922.10 (headless, software rendering, Playwright 1.62); viewport 390 x 844, device scale 2; pages served by `python3 -m http.server`; no Android SDK, no Play account, no phone. Dates are simulated where stated. Build ids: baseline 88 (c2ed2d3), after 89, after the cross-port of Eggstillion's findings 91.

## 3. Automated (Node)
Run before and after. Commands: `for t in test/*-test.mjs; do node $t; done`; `node test/sim.mjs 30`; `for l in de es pt id ru hi ja ko zh; do node tools/check-lang.mjs $l; done`; `node tools/build.mjs`.

| Suite | Baseline c2ed2d3 (build 88) | After (build 89) |
|---|---|---|
| commune, fair, names, orders, pets, retention, review-dave, treat tests | 8 of 8 pass | 8 of 8 pass |
| `node test/sim.mjs 30` (rules, 30 simulated minutes) | pass | pass |
| `check-lang.mjs` x 9 | all OK, 1791 keys | all OK, 1791 keys |
| `node tools/build.mjs` | OK | OK |
| **New:** release-guard, save, purchase, lifecycle, catalogue tests | (did not exist) | 5 of 5 pass |
| Total | 9 runs, 0 failures | 14 runs, 0 failures |

Logs: `evidence/tests-baseline-c2ed2d3.txt`, `evidence/tests-after-build89.txt`. Each new test file was run against the baseline code or with the fix disabled, and failed there:
- `test/release-guard-test.mjs`: fails on the baseline workflow; the baseline guard passes empty key / ADS_TESTING true / sample unit.
- `test/save-test.mjs`: empty save (cut 0) became a new farm.
- `test/purchase-test.mjs`: `SOFT=1` on baseline lists 13 failed checks.
- Browser lifecycle script: 13 of 15 with `markAway` disabled.
Cross-port run (build 91): 13 test files, `sim.mjs 30` (extras OK), 9 language checks (1791 keys) and `tools/build.mjs` all pass. New checks: save-test section 8 (full storage), purchase-test sections 9, 11 and 12 (messages; older cloud farm against newer purchases, exactly once, restarts, death mid-payout). Each failed before its fix: see register T-070 to T-073. Baseline c2ed2d3 run with the new purchase scenario: older farm 55 coins, expected 175.
One flaky check (storage quota margin in save-test) was found on the first repeat runs and made deterministic; 15 repeat runs pass.
`test/sim.mjs` itself is not deterministic (F-20).

## 4. Browser (headless Chromium): performance (SPUD-011) and lifecycle (SPUD-012)
**Labelled: headless Chromium on a server CPU. Not a phone.** Build 89. Logs: `evidence/perf-start-frames-offline.json`, `evidence/perf-heap-long.json`, `evidence/browser-lifecycle.txt`.

| Measure | Result |
|---|---|
| Cold start (5 runs, fresh profile, local server) | title drawn median **205 ms** (184 to 212), page load 205 ms, Play tap to farm **400 ms** (395 to 431); warm reloads 65 to 158 ms |
| Normal play, 20 s, 67 taps | rAF 16.7 ms (pinned by headless to 60 Hz), 0 long tasks, main thread busy **8.9%** (script 2.2%, layout 0.5%) |
| Pet games, 12 s each (three games) | rAF 16.7 ms, 0 long tasks, busy **9.9 to 10.1%** |
| JS heap, 10 min real time, forced GC before each reading | 5.6 MB (0 min), 6.2 (1), 6.6 (5), 6.7 (10): +0.5 MB from minute 1 to 10; DOM nodes 453 to 1017 while tabs open and close; 0 errors |
| Long session, **35 min of game time on a fake clock** (788 s real time) | heap 5.8 MB at start, 6.6 at 5 min, 6.8 at 35 min; DOM nodes 858 then 848 flat; 0 errors; save readable |
| `applyOffline`, 20 runs each | 1 day 0.1 ms; 7, 30, 90 days 0 ms; all pay 28,800 s (the 8 h cap), so longer absences cost the same |
| Lifecycle script, 15 checks | **15 of 15 pass** (cold launch with 3 h pending: one popup and paid once; 2 h background plus 3 resume events: one popup; two absences merge; clock set back 1 day; midnight rolls once; hide saves) |
| Accessibility (`a11y.json`) | 330 controls on 11 screens: 198 under 44 dp, 239 under 48 dp; smallest 26x26; 4 unnamed. See PRE_LAUNCH_AUDIT F-10 |

Device, battery, thermal, crash and ANR rows: T-041 to T-047 **MANUAL VERIFICATION REQUIRED** (T-043 BLOCKED).

## 5. Simulation (bots): RET-003
**These are simulations**, not players. `node test/playtest.mjs 90 <profile>`, seed **12345**, simulated date from 10 Jan 2027, 90 days, run on build 88 code. The cycle's changes do not touch the economy: the 14-day full run on build 89 (`evidence/sim-playtest-14d-after.txt`) and the mini-game and Commune sims (`evidence/sims-minigames-commune-after.txt`) print the same numbers as the baseline runs.
**Spend:** none of these bots buys anything. None has `pro` or `boosts`; they also never watch ads. They are all free-to-play bots. `regular-pro`, `idler-pro` and `regular-buys-boosts` exist in the script and were not run. "Free-to-play profile" here means the same bots: `casual-reads-hints` is the free player who follows the game's hints.
Cells are "farm reached / potatoes picked so far". A drop in farm number is a Replant.

| Profile | Play pattern | After 5 min of play | After 30 min of play | Day 1 | Day 3 | Day 7 | Day 14 | Day 30 | Day 90 |
|---|---|---|---|---|---|---|---|---|---|
| casual | 3 sessions/day, 12 min/day, 2 taps/s, random buyer | farm 1, 647 | farm 5, 3.11e+7 | 2 / 16,100 | 7 / 3.30e+8 | 13 / 1.39e+14 | 10 / 3.93e+17 | 18 / 1.94e+20 | 20 / 2.10e+24 |
| regular | 4 sessions/day, 55 min/day, 3.5 taps/s, cheapest buyer | farm 1, 1,580 | farm 19, 2.29e+20 | 20 / 6.43e+20 | 22 / 1.62e+22 | 23 / 1.01e+23 | 23 / 6.58e+23 | 24 / 3.52e+24 | 25 / 4.19e+25 |
| hardcore | 6 sessions/day, 149 min/day, 6 taps/s, smart buyer | farm 1, 2,953 | farm 20, 1.89e+20 | 29 / 3.18e+28 | 33 / 6.22e+32 | 35 / 6.66e+34 | 33 / 1.34e+36 | 38 / 3.51e+37 | 42 / 2.23e+40 |
| idler | 2 sessions/day, 4 min/day, 0.5 taps/s, cheapest buyer | farm 2, 18,581 | farm 20, 2.17e+21 | 1 / 1,344 | 10 / 9.61e+11 | 20 / 1.06e+21 | 22 / 5.52e+22 | 23 / 4.03e+23 | 25 / 6.45e+24 |
| casual-reads-hints | 3 sessions/day, 12 min/day, 2 taps/s, cheapest buyer | farm 1, 5,416 | farm 19, 4.69e+20 | 9 / 3.20e+10 | 20 / 1.36e+21 | 21 / 3.82e+22 | 30 / 2.33e+30 | 21 / 4.44e+34 | 35 / 4.71e+38 |

Reading: the casual bot with a random buyer (an upper bound of poor play) is at farm 5 after 30 minutes; the idler (4 min a day) has picked only 1,344 potatoes by the end of day 1 and reaches farm 10 on day 3. Longest "nothing to buy" waits: casual 3.0 min, regular 20 min, hardcore 25 min, idler 1.5 min (in the late game). Logs: `evidence/sim-playtest-90d-*.txt`.

## 6. Physical device and real player
None available. Not run: T-040 to T-047, T-050 to T-053. See the register's test table.

## 7. Known gaps in the evidence
- The workflow YAML parses (checked with a YAML parser) and its structure is unit-tested, but no Actions run was seen.
- `android/app/build.gradle` was edited (release refusal) and not run: there is no Android SDK.
- The mock store encodes my reading of RevenueCat's API (`purchaseStoreProduct`, `getCustomerInfo`, error codes). Real behaviour is blocked.
