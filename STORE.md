# Publishing Spudillion on Google Play

Everything the Play Console asks for, plus how to build and sign the app.

## 0. Your to-do list

- [ ] Create a RevenueCat account (in-app purchases), then its Google Play service account credentials
- [x] Register `bustedpluggerstudios.com`
- [ ] Publish the studio website: merge PR #1 in `Spudillion-Webpage`, turn on Pages, verify the domain, add the DNS records
- [ ] Set up email forwarding for `support@bustedpluggerstudios.com`
- [ ] Say yes/no to generating the upload signing key as GitHub secrets
- [x] Shop decided and built (see MONETIZATION.md): Skill Coin packs, seasonal themes, outfits, items, opt-in ads, all before v1
- [ ] Set up products in Play Console, RevenueCat and AdMob (MONETIZATION.md), then switch the test keys
- [ ] Turn on Play Games Services Saved Games (cloud saves)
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
`Dig spuds, buy tools and grow a cozy farm. From humble spud to potato empire!`

**Full description:**
```
From humble spud to potato empire!

Spudillion is a relaxing pixel-art idle game about one very important job: pulling potatoes out of the ground.

Tap the field to dig, fill your basket and haul it to the storehouse. Spend your earnings on stronger hands, bigger baskets and faster boots, then put your feet up while pitchforks, spud vacuums, tractors, drones and even a quantum digger pick for you.

FEATURES
• Tap-to-dig farming with lucky digs and hidden Skill Coins in the soil
• Six tools that pick on their own, with milestone bonuses and tune-ups
• A skill tree with four branches (Hands, Tools, Hauling and Fortune), unlocked with Skill Coins
• Endless farms: clear 98% of a field to unlock the next one, each paying more per potato
• A farmhouse that gets a little nicer on every new farm
• Dress up your farmer: unlock hair styles, hats, colours and outfits as you pick
• Daily challenges with streak bonuses
• Keep earning while you're away
• Cows, sheep and chickens wander the farm; birds drift by
• Original relaxing music, plays offline, no accounts
• Optional: seasonal themes (Christmas, Easter, Halloween, Summer), outfits and Skill Coin packs in the Shop, and ads only when you choose to watch one for Skill Coins

Made by Busted Plugger Studios.
```

**Category:** Game → Casual. **Tags:** Idle, Farming, Casual, Pixel art, Offline.

**Graphics** (all in `store/`):
| Asset | File | Play requirement |
|---|---|---|
| App icon | `store/icon-512.png` | 512 x 512 PNG |
| Feature graphic | `store/feature-graphic.png` | 1024 x 500 |
| Phone screenshots | `store/screenshot-00-title.png` to `screenshot-05-skills.png` | 2 to 8, 9:16, 1080 x 1920 |

**Privacy policy URL:** `https://bustedpluggerstudios.com/spudillion/privacy.html`

**Website:** `https://bustedpluggerstudios.com` · **Email:** `support@bustedpluggerstudios.com`

## 5. App content forms (Play Console → Policy → App content)

- **Ads:** **Yes**, the app contains ads (opt-in rewarded ads only; the listing will show "Contains ads").
- **In-app purchases:** yes (the listing will show "In-app purchases").
- **Data safety** (based on [Google's AdMob disclosure](https://developers.google.com/admob/android/privacy/play-data-disclosure) and RevenueCat's purchase records):
  - Does the app collect or share user data? **Yes.**
  - **Location → Approximate location** (IP address): collected and shared by the ads SDK; purposes Advertising, Analytics, Fraud prevention. Not optional for showing an ad.
  - **App activity → App interactions**: collected and shared by the ads SDK; Advertising, Analytics, Fraud prevention.
  - **App info and performance → Diagnostics**: collected and shared by the ads SDK; Analytics, Fraud prevention.
  - **Device or other IDs**: collected and shared by the ads SDK (app set ID; the advertising ID permission is removed); Advertising, Fraud prevention.
  - **Financial info → Purchase history**: collected (RevenueCat, as our service provider, for purchase verification); purpose App functionality. Not shared.
  - Data is encrypted in transit: **Yes**. Users can request deletion: **Yes** (support@bustedpluggerstudios.com, with the purchase support ID from Settings).
  - Data processed only by service providers acting on our behalf does not count as "shared"; the ads SDK's data does count as shared.
- **Content rating (IARC):** category Game. No violence, fear, sexuality, language or drugs. Answer **Yes** to "digital purchases"; no gambling, no chat, no location sharing. Expected: Everyone / PEGI 3, with an "In-app purchases" notice.
- **Target audience:** 13 and over.
- **Government apps, financial features, health, news:** No.

## 6. Release path

1. Upload the signed `.aab` to **Testing → Closed testing**, add at least 12 testers by email list, and share the opt-in link.
2. Keep them opted in for 14 days. Fix anything they report and upload new builds (with higher `versionCode`) as needed.
3. Apply for production access in the Console, then promote the build to **Production**.
