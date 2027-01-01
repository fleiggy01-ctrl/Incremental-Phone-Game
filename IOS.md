# Spudillion on iOS

Status: the iOS project is generated and the game code is platform-aware, but nothing has been built
or run on an iPhone. That needs a Mac (or a macOS CI runner) and an Apple Developer account, which the
owner does not have yet. Android is unchanged.

## 1. What is done (on Linux)

- **Platform:** `@capacitor/ios` 9.2.1 (same as `@capacitor/core`), project in `ios/` made with
  `npx cap add ios --packagemanager SPM` (Swift Package Manager, no CocoaPods, no `pod install`).
  Bundle id `com.bustedpluggerstudios.spudillion`, iOS 16+, iPhone and iPad. Build output, `App/public`
  and the generated `capacitor.config.json` are ignored (`ios/.gitignore`).
- **Plugins, iOS support:** all five plugins ship a `Package.swift` and support iOS 16+:
  `@capacitor-community/admob` 9.1.2 (pulls Google Mobile Ads 13.13.0 and the User Messaging Platform
  through SPM), `@capacitor/app`, `@capacitor/haptics`, `@capacitor/local-notifications`,
  `@revenuecat/purchases-capacitor` 15.5.2. `SystemBars` is part of `@capacitor/core` and supports iOS
  (status bar only). No plugin lacks iOS support. Our two **custom** plugins are Android only
  (`InAppReviewPlugin`, `PlayGamesSavesPlugin` in `android/`); the game never calls them on iOS.
- **`ios/App/App/Info.plist`:** name Spudillion; portrait only on iPhone and iPad (like Android; iPad
  portrait-only needs `UIRequiresFullScreen`); `ITSAppUsesNonExemptEncryption` = false;
  `GADApplicationIdentifier` **placeholder** (see owner list); the 50 `SKAdNetworkItems` from Google's
  list (developers.google.com/admob/ios/3p-skadnetworks, dated 30 Jan 2026; re-check before each
  release); **no** `NSUserTrackingUsageDescription` and no App Tracking Transparency: the game asks
  AdMob for non-personalised ads only and never reads the advertising ID. Keep it that way.
  Notifications need no plist key (iOS shows its own permission prompt when `requestPermissions()` runs).
- **`ios/App/App/PrivacyInfo.xcprivacy`** (added to the Xcode target): `NSPrivacyTracking` false, no
  tracking domains; collected data: purchase history and an anonymous device-scoped ID (RevenueCat, app
  functionality), product interaction (AdMob, third-party advertising, not linked); required-reason API:
  `UserDefaults` (CA92.1), because Capacitor stores its app id there. Checked and **not** used by the app:
  file timestamps, boot time, disk space, active keyboards (AdMob ships its own manifest for boot time).
  The web code only uses `localStorage` inside WKWebView, which is not a listed API.
  SPM packages bring their own manifests; Xcode merges them when you archive (Product > Archive, then
  Report > Generate Privacy Report to check).
- **Icons and launch image:** `tools/make-icons.mjs` now also writes the 1024 px iOS icon (RGB, no alpha,
  as the App Store requires) and a dark-brown launch image with the potato.
- **Code:** `platform()` and `isIOS()` in `js/native.js` (`'ios' | 'android' | 'web'` from
  `Capacitor.getPlatform()`).
  - Shop: `REVENUECAT_IOS_API_KEY` (`appl_...`) and `ADMOB_IOS_REWARDED_UNIT` in `js/shop.js`, chosen by
    platform. While either is a placeholder on iOS the shop/ads simply stay off (nothing crashes).
  - Cloud saves: off on iOS (`js/cloud.js` only talks to Play Games on Android), so no Settings row, popup
    or text offers Google Play Games. The "New farm started" popup drops its Play Games sentence on iOS.
  - Back button handler: registered on Android only. In-app review: Android only. On iOS it is a no-op; a
    StoreKit review plugin (`SKStoreReviewController` / `AppStore.requestReview`) can be added later as a
    small Swift plugin named `InAppReview` with a `request()` method, and the `platform() !== 'android'`
    check in `askForReview()` relaxed.
  - Texts: on iOS "Google Play" becomes "the App Store" (pending payment, store problem, payments note,
    "Connecting to…"), the notification-denied toast says iPhone, and the feedback email reports
    `iOS 17.4, iPhone` (iOS does not show web pages the exact model). Android text is unchanged.
    Nine languages are translated (6 new keys in `tools/i18n-keys.json`).
  - `tools/release-guard.mjs` (used by `build.mjs` and `build-www.mjs`): `RELEASE=1 PLATFORM=ios` fails
    unless the iOS RevenueCat key is a real `appl_` key, the iOS AdMob unit is real and
    `GADApplicationIdentifier` in `Info.plist` is a real id. Android's `RELEASE=1` check is unchanged.
- **npm scripts:** `npm run ios:sync` (build www + `cap sync ios`) and `npm run ios:release`
  (`RELEASE=1 PLATFORM=ios node tools/build-www.mjs && cap sync ios`). Android scripts are unchanged.
- **CI:** `.github/workflows/ios-build.yml` builds an unsigned Simulator app on `macos-latest`. It is
  manual-only (`workflow_dispatch`) because it has never run; once a manual run is green, uncomment the
  `push` / `pull_request` triggers in the file.

## 2. What only works on a Mac

Everything below needs macOS with Xcode 16+ (or the GitHub macOS runner):

```
npm ci
npm run ios:sync            # builds www/, copies it into ios/App/App/public, resolves SPM packages
npx cap open ios            # opens ios/App/App.xcodeproj in Xcode
```

In Xcode: select the *App* target > Signing & Capabilities > pick the team (after the Developer account
exists) and tick "Automatically manage signing"; add the **In-App Purchase** capability; set the version
(`MARKETING_VERSION`, currently 1.0) and build number (`CURRENT_PROJECT_VERSION`, raise it for every
upload). Run on a real iPhone (TestFlight or cable), then Product > Archive > Distribute App > App Store
Connect. Not possible on Linux: `xcodebuild`, simulator runs, signing, archive, upload.
Note: `ios:sync` alone does not check keys; use `npm run ios:release` for the build you upload.
The first Xcode open downloads the SPM packages (AdMob, UMP, RevenueCat); this needs internet.

## 3. What the owner needs

1. **Apple Developer Program, organisation account** (US$99/yr). It needs the same D-U-N-S number as the
   organisation Play Console account (owner-todo). Apple checks the legal name, and also a website on the
   company's domain and a work email on it (`support@bustedpluggerstudios.com` works).
2. **A Mac with Xcode**, or a cloud Mac (e.g. MacStadium, a rented Mac mini), or the GitHub Actions macOS
   runner. The runner can check the build unsigned. To upload from CI later, Kiro can add an App Store
   Connect API key (secrets `APP_STORE_CONNECT_KEY_ID`, `..._ISSUER_ID`, `..._KEY_P8`) and a signed
   archive job with fastlane or `xcodebuild`.
3. **App Store Connect app record:** name Spudillion, bundle id `com.bustedpluggerstudios.spudillion`
   (register it under Certificates, Identifiers & Profiles first), primary language English (Australia),
   SKU e.g. `spudillion-ios`.
4. **In-app purchases with the same product ids as Android**, created in App Store Connect
   (Monetization > In-App Purchases). Types as in `MONETIZATION.md` (consumable = "Consumable",
   non-consumable = "Non-Consumable"):
   - Consumable: `coins_55`, `coins_120`, `coins_350`, `coins_760`, `coins_1650`, `coins_4500`, the six
     `coins_*_first`, `spud_jar`, and **`fair_pass`**.
   - Non-consumable: `starter_pack`, the four `season_*` packs, `theme_*`, `dtheme_*`, `outfit_*`,
     `item_*`, `ditem_*`, `pet_*` (the full list of 88 is `node tools/play-products.mjs`, dry run).
   - Apple only offers fixed price points per country. Pick the nearest to the A$ prices (AUD 1.49,
     2.99, 4.99, 7.99 etc. exist; check 15.99, 32.99 and 79.99) and keep the order the same.
   - Every product needs a display name, description and (for review) a screenshot of the shop; the
     first ones must be submitted together with the app version. There is no App Store equivalent of
     `tools/play-products.mjs` yet; Kiro can write an App Store Connect API script like `play-products.mjs`
     once an API key exists.
   - Sign the **Paid Applications Agreement** and add bank and tax details, or products stay unavailable.
5. **RevenueCat:** add an iOS app (Apps & providers > + New > App Store), upload the App Store Connect
   In-App Purchase key (`.p8`), and import the same products (Products > import from the store).
   Create the same entitlements as on Android (one per cosmetic, same id). Send Kiro the public
   **`appl_...`** SDK key; Kiro puts it into `REVENUECAT_IOS_API_KEY` in `js/shop.js`.
6. **AdMob:** Apps > Add app > iOS (search the App Store listing, or "not listed yet"). Then create a
   rewarded unit "Spudillion Rewarded Coins iOS". Send Kiro the **app id** (`ca-app-pub-...~...`, goes into
   `GADApplicationIdentifier` in `Info.plist`) and the **unit id** (`ADMOB_IOS_REWARDED_UNIT`). Publish
   Privacy & messaging (consent) for the iOS app too, and add the owner's iPhone under Test devices.
   Add the iOS app to `app-ads.txt` / the developer website if AdMob asks.
7. **Firebase (when online Communes are built):** add an iOS app with the same bundle id and send
   `GoogleService-Info.plist`. On iOS the Commune account is anonymous only (there is no Play Games id to
   link), so a Commune account does not follow the player to a new iPhone. Decide whether that is fine.
8. **App privacy ("nutrition label") answers**, matching `privacy.html` and `PrivacyInfo.xcprivacy`:
   - Data collection: **Yes**. Tracking: **No** (no data is used to track; no ATT prompt).
   - *Purchases > Purchase history*: collected via RevenueCat; linked to the user (random app ID);
     purpose App Functionality; not used for tracking.
   - *Identifiers > Device ID*: the random RevenueCat ID; linked; App Functionality; no tracking.
   - *Usage data > Product interaction* (AdMob ad interactions) and *Diagnostics* if AdMob reports it:
     not linked; Third-Party Advertising; not used for tracking. (With `npa` and no IDFA, Google still
     receives IP address and device info to serve and secure ads. Answer "Other data" / "Coarse location"
     honestly if the AdMob iOS guidance at review time says the SDK collects them.)
   - Not collected: name, email, contacts, location, photos, health, browsing history, advertising ID.
   - When online Communes launch: add *User content > Other user content* (public name, pet name; app
     functionality; linked) and the Firebase ID; update the Privacy Policy too.
   - Privacy policy URL: `https://bustedpluggerstudios.com/spudillion/privacy.html`.
9. **Screenshots** (PNG or JPEG, no alpha, portrait; check the current sizes on Apple's
   "Screenshot specifications" page before uploading, they change with new devices):
   6.9" iPhone 1320 x 2868 (or 1290 x 2796); 6.5" iPhone 1284 x 2778 (or 1242 x 2688); 13" iPad
   2064 x 2752 (or 2048 x 2732). 6.9" is required; 6.5" is needed unless 6.9" is supplied; iPad is
   required because the app runs on iPad (setting `TARGETED_DEVICE_FAMILY` to `1` in Xcode makes it
   iPhone-only and removes that need). **Kiro can make them**: the same Playwright flow as
   `store/screenshots/` at those pixel sizes, in the 10 languages, without device frames. Up to 10 per size; 3 to 5 is plenty.
10. **Age rating** (App Store Connect > App Information > Age Rating; Apple's 2025 questionnaire has
    4+ / 9+ / 13+ / 16+ / 18+): target audience is 13+. Answers: no violence, horror, sexual content,
    profanity, drugs, alcohol, gambling, contests or medical content; **in-app purchases: yes**; unrestricted
    web access: no; messaging/chat: no; **user-generated content: none today; "Yes" once online Communes
    launch** (names only, from a word list or filtered, reportable). Apple may compute a lower rating
    than 13+; you can set the higher rating as an override if you want 13+ to stay the listed age.
11. **Review notes** (App Store Connect > App Review Information): no login needed; purchases are in the
    Shop tab (tap the Skill Coins counter) and work in the sandbox; "Restore purchases" is at the bottom of
    the Shop; ads only play when the player taps a "Watch" button and are non-personalised, the app asks
    for no tracking permission; notifications are optional local reminders (Settings > Reminders);
    Communes are practice teams made by the game on the phone (no online accounts yet); contact
    `support@bustedpluggerstudios.com`.
12. **Export compliance / other listing items:** encryption answer is already in `Info.plist` (standard
    HTTPS only). Support URL `https://bustedpluggerstudios.com/`, marketing text and promo text can be
    adapted from `store/listings/`. App Store "What's New" from `store/RELEASE-NOTES.md`.
13. **Test first:** TestFlight build on a real iPhone with the `DEVICE-TEST.md` list (purchases with a
    sandbox Apple ID, restore, rewarded ad with the test device, reminders, Fullscreen toggle, notch and
    home-indicator spacing, portrait lock). Check safe-area spacing on a notched iPhone: the CSS uses
    `env(safe-area-inset-*)` and `viewport-fit=cover`, but it has not been seen on an iPhone.

## 4. Known differences and risks

- **No cloud save on iOS.** A new iPhone restores bought outfits/themes (Restore purchases) but not
  progress unless the player restores an iCloud device backup. An iCloud key-value or CloudKit save
  (a small Swift plugin) would be the iOS equivalent, and is not built.
- **Consumables on Apple:** Apple does not "restore" consumables; the game's ledger credits each
  transaction once and RevenueCat lists them in `nonSubscriptionTransactions`, as on Android. Test a
  reinstall in the sandbox to confirm coin packs are not credited twice.
- **AdMob UMP consent** on iOS shows Google's own form where required; with no ATT it is the same
  non-personalised setup as Android.
- **Store wording:** Apple may reject an app that mentions Google Play or Android. The browser smoke test
  with a mocked iOS platform showed no such text in Settings or the Shop. The web-only texts ("Purchases are
  available in the Android app" etc.) show only in a normal browser, never inside the app.

## 5. Privacy policy edits before the iOS release

`privacy.html` (and the copy on the website, `/spudillion/privacy.html`) is **not changed yet**. Before the
iOS version goes live, edit it as follows and move the "Effective" date:

1. **The short version:** change "in your own Google Play Games account if you use cloud saves" to "in your
   own Google Play Games account if you use cloud saves (Android only)"; change "RevenueCat (Google Play
   purchases)" to "RevenueCat (Google Play and App Store purchases)".
2. **Your game progress:** after "Android may include it in your device backup to your own Google account;"
   add "on iPhone, iCloud Backup may include it in your device backup to your own Apple account;".
3. **Cloud saves (Google Play Games):** start with "In the Android app only (there are no cloud saves in
   the iPhone app)," and keep the rest; do not offer Play Games on iOS anywhere.
4. **Communes (online):** change "If you are signed in to Google Play Games, the account is linked to your
   Play Games player ID" to add "(Android only); in the iPhone app the account is a random ID made for
   this copy of the game". Also mention the Apple side if Firebase stores data for iOS players.
5. **Purchases:** "are sold through Google Play" becomes "are sold through Google Play (Android) or the App
   Store (iPhone and iPad)"; "confirm it in Google Play" becomes "confirm it in Google Play or the App
   Store"; "RevenueCat receives the purchase record from Google Play (...Google's order number)" becomes
   "...from Google Play or the App Store (...the store's order number)"; the last sentence about
   purchase history: "Google Play keeps its own purchase history under your Google account" becomes
   "..., and Apple keeps its own under your Apple ID".
6. **Ads:** add "On iPhone the game does not ask to track you and never reads the advertising identifier
   (no App Tracking Transparency prompt)."
7. **Rating prompt:** say it is Android only for now ("the Android app may ask Google Play..."); when a
   StoreKit review plugin is added, add "the iPhone app may ask the App Store".
8. **Reminders:** "In the Android app you can turn on..." becomes "In the Android and iPhone apps ..."; "Android
   asks for permission" becomes "your phone asks for permission".
9. **Feedback emails:** "your phone's model and Android version" becomes "your phone's model and Android
   version, or the iOS version on iPhone".
10. **Permissions:** "The Android app uses the internet (... optional cloud saves ...), Google Play billing, ..."
    keeps the Android sentence and gets a second one: "The iPhone app uses the internet (only for the shop,
    ads and, once they start, online Communes), App Store purchases, haptic feedback for optional dig
    feedback, and notifications for optional reminders. It does not request your location, contacts, camera,
    microphone, photos or files, and it does not ask to track you."
11. **Your choices and deleting data:** add "Apple keeps its own purchase history under your Apple ID".
12. Check that **Play Store "Data safety"** and the **App Privacy** answers (section 3, item 8) still
    match the policy.

Also update `STORE.md`/`MONETIZATION.md` headings if the owner wants them to cover both stores; they are
Android-only for now.
