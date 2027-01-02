# Google Play blockers (brief section 11)

Firebase and AdMob are separate services from Play. Each is listed on its own. Nothing here was published or enabled, and no credentials were invented.

## A. Needs the Google Play Console account

### A1. Play Billing verification (BOTH-003)
- **Done before the account:** the whole purchase flow is tested against a mocked RevenueCat (`test/purchase-test.mjs`): exactly-once crediting, pending, interruption, replay, refund, older-save restore, Fair Pass at rollover. Catalogue checked (89 products, `tools/products.mjs`). `tools/play-products.mjs` and the "Play products" workflow can create them.
- **Remaining dependency:** Play Console app, products created, RevenueCat connected to Play, a `goog_` key in `js/shop.js`, a licence-tester Google account on a real phone.
- **Preparation status:** ready to run.
- **Licence-test plan (run on the internal test track build):**
  1. Install the Play build with a licence tester. Confirm the price shows in local currency.
  2. Buy each pack once. Coins arrive once; reopen the app three times; coins do not change.
  3. Buy a pack and force-stop the app the moment the Play sheet closes. Reopen online: coins arrive once.
  4. Turn on airplane mode after tapping Buy (before confirming): message says to check the connection and that a charge will arrive once back online.
  5. Use the licence tester "slow card" (pending) response: the game says payment pending; approve it later; toast and coins once.
  6. Buy the Spud Jar at 60+ coins in the jar, twice in a row: two payouts, jar resets each time.
  7. Buy a cosmetic; reinstall; Settings > Restore purchases: it returns, no coins change.
  8. Refund a coin pack and a cosmetic in the Play Console: record what happens (design: nothing is taken back).
  9. Buy the Fair Pass a few minutes before a season boundary (Monday 00:00 Australian Eastern time, every 4 weeks from 4 Jan 2027) and let a pending one complete after it: confirm the season it lands in.
  10. Buy a discounted first-purchase pack: the second purchase of that pack is full price.
  11. Clear app data, then reopen: the ledger is empty and `synced` false: check that no consumable is re-credited and that cosmetics are restored.
  12. Record the RevenueCat customer id from Settings and check the purchases in the RevenueCat dashboard.
- **Next step once unblocked:** run 1 to 12, record each in `QA_TEST_RESULTS.md` as physical device results.

### A2. Play Games Services and cloud saves (SPUD-009 live part, BOTH-008)
- **Done:** merge rules tested; the plugin is a no-op until `game_services_project_id` is set.
- **Remaining dependency:** Play Games project id (STORE.md section 7) and an owner decision on identity (BOTH-008).
- **Next:** run the conflict test on two phones.

### A3. Crash, ANR and performance vitals; pre-launch report (T-043)
- **Remaining dependency:** an uploaded build. **Next:** read Android vitals after the first internal test.

### A4. Store listing, content rating, Data safety forms
- **Done:** answers drafted (`store/PLAY-FORMS.md`), audited against behaviour (differences in PRE_LAUNCH_AUDIT F-13). **Remaining:** the account, a pre-Firebase version of the forms, the listing text fixes (F-6, F-14). **Next:** owner approves edits.

### A5. Closed-testing requirement
- Personal accounts need 12 testers for 14 days before production (STORE.md section 1). Not started.

## B. Firebase (needs D-U-N-S and the Firebase project)
- **BOTH-CLD-001.** Communes, Top 100, names, reports, account deletion and leaderboards are practice (simulated) until then (owner decision). `FIREBASE.md` and `MULTIPLAYER.md` hold the designs. The privacy policy already says "once they start".
- **Preparation status:** designs written; nothing built online. **Next:** D-U-N-S, Firebase project, then Stage 2.

## C. AdMob (separate from Play)
- The app id and rewarded unit are real (`AndroidManifest.xml`, `js/shop.js`). Development builds now use Google test ads. **Remaining:** AdMob app linked to the Play listing after the first upload, `app-ads.txt` on the website (already in `Spudillion-Webpage/app-ads.txt`), payments profile. **Next:** after release, check AdMob "Apps" shows the store link.

## D. RevenueCat
- Test Store key (`test_...`) is in the source. **Remaining:** connect to Play, products and entitlements (75 entitlements listed by `tools/products.mjs`), paste the `goog_` key. The release guard refuses to build until then.
