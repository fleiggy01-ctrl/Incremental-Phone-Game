# Owner to-do list (remind the owner at the start of each session)

These are things only the owner (fleiggy01-ctrl) can do. At the start of a session, briefly remind them of any items still open, and move items to "Done" when they confirm.

## Open
- [x] RevenueCat account created (owner confirmed).
- [ ] RevenueCat: after the Play Console app exists, connect it (Google Play service account credentials) and send Kiro the `goog_` public API key.
- [x] Studio site merged in `fleiggy01-ctrl/Spudillion-Webpage`; Pages is on with custom domain bustedpluggerstudios.com.
- [x] DNS points to GitHub Pages; site live at https://bustedpluggerstudios.com (www redirects). Verification TXT present.
- [x] Spudillion PR #9 merged (privacy link points to bustedpluggerstudios.com/spudillion/privacy.html).
- [x] Enforce HTTPS ticked on Spudillion-Webpage Pages (owner confirmed).
- [x] AdMob App ID received and set in the manifest: ca-app-pub-3604225147039574~6026605141 (publisher pub-3604225147039574). app-ads.txt added to Spudillion-Webpage.
- [x] AdMob rewarded unit set (ca-app-pub-3604225147039574/7081712693), ADS_TESTING=false: real ads.
- [x] AdMob Privacy & messaging published for Europe and US states (owner confirmed).
- [ ] AdMob: add the owner's phone under Settings > Test devices (never tap real ads on it otherwise).
- [ ] When the Play Console is ready: create all 74 in-app products with *Actions > Play products > Run workflow* (MONETIZATION.md section 1: service account, secret `PLAY_SERVICE_ACCOUNT_JSON`; Play dropped CSV import in May 2025; all kept active all year) and create one RevenueCat entitlement per cosmetic with the same ID (61; includes Pro Farmer). Includes theme_space/castle/bees, 14 `dtheme_*` and 28 `ditem_*` daily shop products.
- [ ] Decide on creating the Play upload signing key (Kiro offered to generate it and store it as GitHub Actions secrets, with a backup copy for the owner). Explained 30 Dec 2026: with Play App Signing, Google holds the app signing key; this is only the upload key, which Google can reset if lost. Owner said keep it on the list for now; not needed until the organisation Play Console account exists.
- [x] Monetization decided and built (MONETIZATION.md). Remaining owner setup: Play Console products, RevenueCat dashboard (products, one entitlement per cosmetic with the same id, Play service credentials), AdMob account + rewarded unit + consent message, app-ads.txt. Then swap test keys (REVENUECAT_API_KEY, ADMOB_REWARDED_UNIT, ADS_TESTING, manifest APPLICATION_ID).
- [ ] Set up Play Games Services in the Play Console with Saved Games on (steps in STORE.md section 7), then send Kiro the Play Games project ID. Cloud-save code is built (PlayGamesSavesPlugin + js/cloud.js) and stays off while `game_services_project_id` is 0.
- [ ] From 4 Jan 2027 (ABR registration was down over the holidays): register "Busted Plugger Studios" as a business name on the owner's ABN, then request a free D-U-N-S number (Dun & Bradstreet via Equifax in Australia; can take up to ~30 days; avoid paid services). Then create an **organisation** Play Console account (legal name/address must match D&B exactly). Organisation accounts generally skip the 12-tester/14-day closed test (per Google community/dev sources, not Google's own rules page).
- [ ] If a personal Play account is used instead: recruit 12+ testers for the 14-day closed test.
- [ ] Payments profile: ask an accountant about GST registration (if not GST-registered, Google may charge 10% GST on its service fee). Trader declaration for the EU shows a public address/phone: use a business address.
- [ ] Translations (es, pt, de, id, ru, hi, ja, ko, zh) were drafted by Kiro: before launch, have a native speaker play through each language (Settings > Language) and send corrections. Files: `js/lang_<code>.js`.
- [ ] Optional: localised Play Store listings (title/short/full description, screenshots) for the 9 languages. Kiro can draft them from STORE.md.
- [x] Notifications: built as optional reminders scheduled on the phone (Settings > Reminders), no Play Console needed.
- [ ] After the Play Console account exists: real Play Games achievements and leaderboards. Owner put these on the list on 30 Dec 2026.
- [ ] Test the game on your own phone with the checklist in `DEVICE-TEST.md` (debug APK from GitHub Actions; about 15 minutes). Send Kiro anything that looks wrong.
- [ ] After the first upload to a Play testing track: read the free **pre-launch report** (Play Console > Test and release > Pre-launch report). Google runs the game on real devices and lists crashes, slow screens and accessibility issues. Also watch **Android vitals** (crashes and ANRs) after launch. Neither needs any extra data collection in the game.
- [ ] When setting up the listing: upload the **tablet screenshots** from `store/tablet/` (`<lang>-7in-NN.png` for 7-inch tablets, `<lang>-10in-NN.png` for 10-inch; 4 each, 10 languages).
- [ ] Store video: upload `store/video/spudillion-gameplay.webm` (31 s, portrait, no sound) to a YouTube channel for the studio as **Unlisted** or Public, with ads off, then paste its link in the Play listing (Main store listing > Video). One video serves every language.
- [ ] When setting up the listing: add the 9 translated listings and screenshots from `store/listings/` and `store/screenshots/` (Manage translations).

## Decided
- Shop: coin packs 100/210/440/600/1500 for A$4.99/9.99/19.99/24.99/49.99 (bonus 0/5/10/20/50%), first purchase of each 10% off via `_first` products; seasonal themes (background + outfit) A$9.99; full outfits A$9.99; single items A$2.99; shop cosmetics never unlockable otherwise; no subscriptions/Pro. Ads opt-in only, 2 coins each, 10/day cap (Kiro's default, owner did not specify).
- Privacy: RevenueCat anonymous only (no logIn, no attributes, MANUAL_ONLY device ids, diagnostics/ad tracking off); AdMob npa=true, AD_ID permission removed, UMP consent.
- Art: wooden boards/signs have no ropes unless they visibly hang from or are nailed to something. Never describe the art as hand-drawn or hand-made.
- Contact email: support@bustedpluggerstudios.com.
- The game must NOT be playable on bustedpluggerstudios.com. The studio site is a normal project repo (Spudillion-Webpage) with its own custom domain, so the game's github.io Pages site is not served under the domain; it can stay on as a test link. Never give the user-site repo (fleiggy01-ctrl.github.io) this custom domain. The privacy policy lives on the studio site at /spudillion/privacy.html; keep it in sync with privacy.html in this repo.
- Domain: bustedpluggerstudios.com (registered). Studio site at the root; the game is served at /Spudillion/ via the user-site custom domain.
- Cloud saves: Google Play Games Saved Games via our own small native plugin (no third-party Capacitor plugin). Conflicts keep the save with more potatoes picked; at launch the player chooses when the cloud is further along. Purchases ledger is merged, never replaced.
- Replant tiers (called prestige in code): 100 tiers (one per Replant); players only ever see "Replant", reward = 10 families x 10 materials. Daily shop: 1 theme (A$4.99) + 3 farmer items (A$2.99) per AEST day, fixed rotation of 12 themes / 28 items, owned ones skipped so nothing is offered twice; Lunar New Year and Winter Solstice (21 June) themes instead sell from 14 days before their date to the end of the day after (Lunar dates tabled to 2050), server time from RevenueCat requestDate. Seasonal packs on sale 14 days before their holiday to its end (Summer 17 Nov-31 Dec). All content suitable for all ages; avoid trademarks (Shark Week, Jurassic, Candy Land).
- Shop (economy update): coin packs 25/100/250/560/750/1750 for A$1.49/4.99/9.99/19.99/24.99/49.99, Spud Jar A$2.99, Starter Pack A$4.99 (x2 cash forever + Golden straw hat), daily themes A$4.99. Ads: coins, cash x2 boost (4 h, stacks to 8), welcome-back double, Golden Rush +60s, 10/day shared. Weekend events alternate. 29 achievements. Tagline stays in the game and at the top of the store description.
- Target audience: 13+ (ads and purchases are planned).
- Languages: English plus the 10 most-used Google Play app localisation languages: Spanish, Portuguese (Brazil), German, Indonesian, Russian, Hindi, Japanese, Korean, Chinese (Simplified). Settings > Language, 'Automatic' follows the phone. Jersey 10 pixel font for Latin; the phone's own font for Russian (the pixel font has no Cyrillic), Hindi, Japanese, Korean and Chinese.
- Package name: com.bustedpluggerstudios.spudillion.
