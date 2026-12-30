# Publishing Spudillion on Google Play

Everything the Play Console asks for, plus how to build and sign the app.

## 0. Your to-do list

- [x] Create a RevenueCat account
- [ ] Connect RevenueCat to the Play Console app (after 4 Jan), then send Kiro the `goog_` key
- [x] Register `bustedpluggerstudios.com`
- [x] Studio website live at https://bustedpluggerstudios.com
- [x] Email forwarding for `support@bustedpluggerstudios.com`
- [ ] Say yes/no to generating the upload signing key as GitHub secrets
- [x] Shop decided and built (see MONETIZATION.md): Skill Coin packs, seasonal themes, outfits, items, opt-in ads, all before v1
- [ ] Set up products in Play Console, RevenueCat and AdMob (MONETIZATION.md), then switch the test keys
- [ ] Set up Play Games Services with Saved Games turned on, then send Kiro the Play Games project ID (see section 7). The code is built and waits for it.
- [ ] From 4 Jan: register the business name on your ABN, request a free D-U-N-S number, then open an organisation Play Console account
- [ ] Line up 12+ closed testers if you use a personal account instead

Target audience is **13+** (ads and purchases are planned).

## 1. Before the first upload (decisions only you can make)

- **Package name:** `com.bustedpluggerstudios.spudillion`. It is permanent once the first build is uploaded. To change it, edit `appId` in `capacitor.config.json` and `namespace` / `applicationId` in `android/app/build.gradle` first.
- **Contact email:** `support@bustedpluggerstudios.com` (set up forwarding to your inbox at the domain registrar). Play shows it on the listing. **Website:** `https://bustedpluggerstudios.com` (Play also uses it to find `app-ads.txt` once ads ship).
- **Developer account:** personal accounts created after November 13, 2023 must run a closed test with at least 12 testers, opted in for 14 days in a row, before production is unlocked ([Google's rule](https://support.google.com/googleplay/android-developer/answer/14151465)). Plan two weeks for this.

## 2. Signing

Play uses **Play App Signing**: Google holds the key that signs what players download. You sign uploads with your own **upload key**. If the upload key is ever lost, Play support can reset it, so it is recoverable, but keep a backup anyway.

The build reads the upload key from either:
- `android/keystore.properties` (local builds; git ignores it):
  ```
  storeFile=/full/path/to/upload.keystore
  storePassword=...
  keyAlias=upload
  keyPassword=...
  ```
- or GitHub Actions secrets: `SPUD_KEYSTORE_BASE64` (the keystore file, base64-encoded), `SPUD_KEYSTORE_PASSWORD`, `SPUD_KEY_ALIAS`, `SPUD_KEY_PASSWORD`.

Create a key with: `keytool -genkeypair -v -keystore upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000`

## 3. Building

| What | How |
|---|---|
| Debug APK to install on your phone | GitHub: **Actions → Android build** → latest run → artifact `spudillion-debug-apk`. Or locally: `npm run android:debug` |
| Signed bundle for Play | GitHub: **Actions → Android build → Run workflow** (needs the secrets), artifact `spudillion-release-aab`. Or locally: `npm run android:release` |

Local builds need Node 24+, JDK 21+ and the Android SDK (`ANDROID_HOME`).

**Every new upload:** raise `versionCode` by 1 (and `versionName` if you like) in `android/app/build.gradle`, update `GAME.version` in `js/data.js`, then `node tools/bump.mjs` and `node tools/build.mjs`.

## 4. Store listing

**App name** (30 max): `Spudillion: Potato Farm Idle`

**Short description** (80 max):
`Idle potato clicker, no forced ads. Dig, upgrade, replant: grow a spud empire!`

**Full description:**
```
From humble spud to potato empire!

No forced ads, ever: an ad only plays when you tap Watch.

Spudillion is a relaxing pixel-art idle clicker and incremental farming tycoon about one very important job: pulling potatoes out of the ground.

Tap the field to dig, fill your basket and haul it to the storehouse. Spend your earnings on stronger hands, bigger baskets and faster boots, then put your feet up while pitchforks, spud vacuums, tractors, drones, satellites and even a Spud Singularity pick for you.

FEATURES
• Tap-to-dig farming with lucky digs and hidden Skill Coins in the soil
• Twelve tools that pick on their own, from a pitchfork to a Spud Singularity, with milestone bonuses and tune-ups
• Replant for Seed Potatoes and grow back stronger every time
• 100 Replant tiers, each with its own reward: capes, pets, wings, halos and more
• Golden potatoes and Golden Rushes, plus endless Legend skills for dedicated farmers
• A new farm theme and cosmetic in the shop every day, plus seasonal packs
• A skill tree with four branches (Hands, Tools, Hauling and Fortune), unlocked with Skill Coins
• Endless farms: clear 98% of a field to unlock the next one, each paying more per potato
• A farmhouse that gets nicer on every new farm, and you choose its windows, flower boxes and lanterns
• Later farms each come with a bigger basket
• Dress up your farmer: unlock hair styles, hats, colours and outfits as you pick
• Daily challenges with streak bonuses, and 29 achievements to collect
• A daily gift calendar, weather, a travelling merchant and animals you can pat
• Day and night that follow your clock, with lit windows and fireflies after dark
• Play upright or on its side, on phones, foldables and tablets
• Save backups, larger text and a high-contrast option
• A collection book of every look, theme and Replant reward
• Free weekend events: Double Seed Potatoes and the Golden Potato Festival
• Keep earning while you're away, and double it when you come back if you like
• Cows, sheep and chickens wander the farm; birds drift by
• Original relaxing music, plays offline, no accounts
• Play in English, Español, Português, Deutsch, Bahasa Indonesia, Русский, हिन्दी, 日本語, 한국어 or 简体中文
• Optional: a Starter Pack, the Spud Jar, Skill Coin packs, seasonal and daily themes and outfits in the Shop. Ads only play when you choose to watch one for a reward

Made by Busted Plugger Studios.
```

**Category:** Game → Casual. **Tags:** Idle, Clicker, Tycoon, Farming, Pixel art, Offline.

**Graphics** (all in `store/`):
| Asset | File | Play requirement |
|---|---|---|
| App icon | `store/icon-512.png` | 512 x 512 PNG |
| Feature graphic | `store/feature-graphic.png` | 1024 x 500 |
| Phone screenshots | `store/screenshot-00.png` to `screenshot-07.png`, captioned (00 carries the tagline) | 2 to 8, 9:16, 1080 x 1920 |
| Translated listings | `store/listings/<code>.md`: app name, short and full description and screenshot captions for es, pt, de, id, ru, hi, ja, ko, zh (machine-drafted; have a native speaker check) | Play Console → Grow → Store presence → Main store listing → Manage translations |
| Translated screenshots | `store/screenshots/<code>-00.png` to `-07.png`: the game in that language with translated captions | Upload per language under the translated listing |

**Privacy policy URL:** `https://bustedpluggerstudios.com/spudillion/privacy.html`

**Website:** `https://bustedpluggerstudios.com` · **Email:** `support@bustedpluggerstudios.com`

## 5. App content forms (Play Console → Policy → App content)

The full question-by-question answer sheet is **`store/PLAY-FORMS.md`** (kept up to date with the privacy policy). Release notes for each version are in **`store/RELEASE-NOTES.md`**. Tablet screenshots are in `store/tablet/` and the gameplay video is `store/video/spudillion-gameplay.webm`. A summary follows.

- **Ads:** **Yes**, the app contains ads (opt-in rewarded ads only; the listing will show "Contains ads").
- **In-app purchases:** yes (the listing will show "In-app purchases").
- **Data safety** (based on [Google's AdMob disclosure](https://developers.google.com/admob/android/privacy/play-data-disclosure) and RevenueCat's purchase records):
  - Does the app collect or share user data? **Yes.**
  - **Location → Approximate location** (IP address): collected and shared by the ads SDK; purposes Advertising, Analytics, Fraud prevention. Not optional for showing an ad.
  - **App activity → App interactions**: collected and shared by the ads SDK; Advertising, Analytics, Fraud prevention.
  - **App info and performance → Diagnostics**: collected and shared by the ads SDK; Analytics, Fraud prevention.
  - **Device or other IDs**: collected and shared by the ads SDK (app set ID; the advertising ID permission is removed); Advertising, Fraud prevention.
  - **Financial info → Purchase history**: collected (RevenueCat, as our service provider, for purchase verification); purpose App functionality. Not shared.
  - **Google Play Games (cloud saves)**, from [Google's Play Games Services disclosure](https://developer.android.com/games/pgs/data-collection): the SDK collects gamer identity (Play Games name and avatar), analytics and diagnostics automatically, and stores Saved Games progress. Declare **App activity → Other actions / In-app activity** and **App info and performance → Diagnostics** (purposes App functionality, Analytics), and the save itself under **App activity → Other user-generated content** (farmer name typed by the player), optional. Users delete it from their Play Games profile. The studio never receives any of it.
  - Data is encrypted in transit: **Yes**. Users can request deletion: **Yes** (support@bustedpluggerstudios.com, with the purchase support ID from Settings).
  - Data processed only by service providers acting on our behalf does not count as "shared"; the ads SDK's data does count as shared.
- **Content rating (IARC):** category Game. No violence, fear, sexuality, language or drugs. Answer **Yes** to "digital purchases"; no gambling, no chat, no location sharing. Expected: Everyone / PEGI 3, with an "In-app purchases" notice.
- **Target audience:** 13 and over.
- **Government apps, financial features, health, news:** No.

## 6. Release path

1. Upload the signed `.aab` to **Testing → Closed testing**, add at least 12 testers by email list, and share the opt-in link.
2. Keep them opted in for 14 days. Fix anything they report and upload new builds (with higher `versionCode`) as needed.
3. Apply for production access in the Console, then promote the build to **Production**.

## 7. Cloud saves (Google Play Games)

The app saves the game to the player's Google Play Games account (Saved Games) every 3 minutes when something changed, when the app goes to the background, and when the player taps **Settings → Save to cloud now**. At launch it reads the cloud save:

- New phone (no game yet): the cloud save loads automatically, with a "Cloud save loaded" popup.
- Cloud save further along (more potatoes picked) than the phone: the player picks **Use cloud save** or **Keep this phone's save**. The back button can't dismiss this popup by accident.
- Phone up to date or ahead: the phone's save is kept and uploaded.
- Bought items and credited coin orders from both saves are combined, so picking either save never loses a purchase or credits a coin pack twice.
- If two phones upload at the same time, Google keeps the save with more potatoes picked.

Cloud saves stay switched off until the project ID is set, so test builds work without it.

**Owner setup (after the Play Console account exists):**

1. Play Console → your app → **Grow users → Play Games Services → Setup and management → Configuration**. Choose "No, my game doesn't use Google APIs" and create the project.
2. Under **Credentials**, add an **Android** credential for package `com.bustedpluggerstudios.spudillion`. It asks for an OAuth consent screen (app name Spudillion, support email support@bustedpluggerstudios.com, privacy policy https://bustedpluggerstudios.com/spudillion/privacy.html) and the SHA-1 fingerprint of the **app signing key** (Play Console → Test and release → App integrity). Add a second Android credential with the upload key's SHA-1 for testing sideloaded builds.
3. Under **Properties** (or the game details page), turn **Saved games** on.
4. Add yourself and testers under **Testers**, then **Publish** the Play Games configuration when releasing.
5. Send Kiro the **Project ID** shown on the Configuration page (a long number). It goes in `android/app/src/main/res/values/strings.xml` as `game_services_project_id`.

