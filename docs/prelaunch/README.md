# Pre-launch documents (Spudillion)

Cycle 1, 2 Jan 2027. Baseline `main` c2ed2d326f885749e111e45e6b2ba5b1354d7c50 (build 88). Work branch `prelaunch/cycle-1` (build 91 after the cross-port of Eggstillion's findings; 89 was cycle 1), not pushed.
Start with **MASTER_ACTION_REGISTER.md**: it is the authoritative record.

## Where each document the brief names lives

| Brief deliverable | File |
|---|---|
| Master action register | `docs/prelaunch/MASTER_ACTION_REGISTER.md` |
| Pre-launch audit | `docs/prelaunch/PRE_LAUNCH_AUDIT.md` |
| QA test results (split by method) | `docs/prelaunch/QA_TEST_RESULTS.md` (raw logs in `docs/prelaunch/evidence/`) |
| Google Play blockers | `docs/prelaunch/GOOGLE_PLAY_BLOCKERS.md` |
| Release checklist (build, signing, version code, config, hashes, platforms) | `docs/prelaunch/RELEASE_CHECKLIST.md` |
| Development roadmap | `docs/RETENTION-REVIEW.md` section 6 (existing; no new file) |
| Competitor analysis | `docs/RETENTION-REVIEW.md` sections 1 to 4 (existing; no new file). Brief section 4 proposals are still to be mapped (SPUD-CMP-001) |
| Retention analysis and simulations | `docs/RETENTION-REVIEW.md` (existing) plus the bot results of this cycle in `QA_TEST_RESULTS.md` section 5 |
| Analytics options | `docs/RETENTION-REVIEW.md` section 5 |
| Play Console listing, signing, build and upload steps | `STORE.md` |
| Store forms (content rating, Data safety) | `store/PLAY-FORMS.md` |
| Store listing text in 9 languages | `store/listings/*.md` |
| Monetisation design | `MONETIZATION.md` |
| Device test list | `DEVICE-TEST.md` |
| iOS | `IOS.md` |
| Firebase and Communes | `FIREBASE.md`, `MULTIPLAYER.md` |
| Outside review and its fixes | `docs/review-dave-findings.md` |

## Tests added this cycle (all Node, no install needed)

`node test/release-guard-test.mjs`, `save-test.mjs`, `purchase-test.mjs`, `lifecycle-test.mjs`, `catalogue-test.mjs`.
Browser scripts (headless Chromium) are in `test/browser/`: `perf.js`, `lifecycle.js`, `a11y.js`. How to run them is at the top of each file.
