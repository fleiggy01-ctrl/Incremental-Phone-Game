# Publishing Spudillion on Google Play

Everything the Play Console asks for, plus how to build and sign the app.

## 0. Your to-do list

- [ ] Create a RevenueCat account (in-app purchases), then its Google Play service account credentials
- [x] Register `bustedpluggerstudios.com`
- [ ] Create the GitHub repo `fleiggy01-ctrl.github.io` (studio website), add the DNS records, and verify the domain on GitHub
- [ ] Set up email forwarding for `support@bustedpluggerstudios.com`
- [ ] Turn off GitHub Pages on the Spudillion repo so the game is not playable on the website
- [ ] Say yes/no to generating the upload signing key as GitHub secrets
- [ ] Decide ad rewards, coin packs, premium outfits, and whether they ship before or after v1
- [ ] Turn on Play Games Services Saved Games (cloud saves)
- [ ] Line up 12+ closed testers if your account needs the 14-day test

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
• Tap-to-dig farming with lucky digs and hidden coins in the soil
• Six tools that pick on their own, with milestone bonuses and tune-ups
• A skill tree with four branches: Hands, Tools, Hauling and Fortune
• Endless farms: clear 98% of a field to unlock the next one, each paying more per potato
• A farmhouse that gets a little nicer on every new farm
• Dress up your farmer: unlock hair styles, hats, colours and outfits as you pick
• Daily challenges with streak bonuses
• Keep earning while you're away
• Cows, sheep and chickens wander the farm; birds drift by
• Original relaxing music, works fully offline, no ads, no accounts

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

- **Ads:** No, the app contains no ads.
- **Data safety:** "Does your app collect or share any of the required user data types?" → **No**. The app has no internet permission and keeps progress only on the device. Data is not encrypted in transit (there is none) and players can delete it with Me → Reset all progress or by uninstalling.
- **Content rating (IARC questionnaire):** category Game. Answer No to violence, fear, sexuality, language, controlled substances, gambling, user interaction / chat, sharing location, and digital purchases. Expected rating: Everyone / PEGI 3.
- **Target audience:** 13 and over (ads and purchases are planned). When ads and purchases ship, the Ads, Data safety and content rating answers above change; update them in the same release.
- **Government apps, financial features, health, news:** No.

## 6. Release path

1. Upload the signed `.aab` to **Testing → Closed testing**, add at least 12 testers by email list, and share the opt-in link.
2. Keep them opted in for 14 days. Fix anything they report and upload new builds (with higher `versionCode`) as needed.
3. Apply for production access in the Console, then promote the build to **Production**.
