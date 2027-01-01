# Spudillion
*From humble spud to potato empire.*

A mobile-first incremental game about picking potatoes. Pure HTML5 canvas and ES modules, no build step, no dependencies.

(c) 2026 Busted Plugger Studios. All rights reserved. See `LICENSE`.

## Run
- **Easiest:** download `dist/spudillion.html` and open it. It is the whole game in one file and works by double-click, no server needed.
- **Dev:** browsers block ES modules on `file://`, so opening `index.html` directly shows the title screen but Play does nothing. Serve the folder instead:

      python3 -m http.server 8000     # then open http://localhost:8000

- **Online:** the game is deliberately not published on the website (it is coming to Google Play). The files still work on any static host if needed (PWA manifest and offline cache included).

After changing anything in `js/`, `css/` or `index.html`:

    node tools/bump.mjs     # new cache-busting build number, so phones never mix old and new files
    node tools/build.mjs    # rebuild dist/spudillion.html

`node tools/make-icons.mjs` regenerates every icon (web, store, Android launcher and the iOS app icon) from one piece of pixel art.

## iOS app (prepared, not published)
The iOS project (`ios/`, Capacitor with Swift Package Manager) and the iOS-aware game code are ready, but nothing has been built on a Mac yet. **IOS.md** lists what is done, the Mac/Xcode steps, what the owner needs (Apple Developer account, App Store Connect products, RevenueCat and AdMob iOS keys) and the privacy policy edits needed before release. Scripts: `npm run ios:sync`, `npm run ios:release`.

## Android app (Google Play)
The same game is packaged as an Android app with [Capacitor](https://capacitorjs.com) (`android/`). It runs from files on the device (the internet is only used by the shop and opt-in ads), and adds:
- the Android back button closing popups and panels (then going to the home screen),
- vibration on digs, Skill Coins and purchases (toggle in Settings),
- fullscreen that hides the status and navigation bars (toggle in Settings),
- saving when the app goes to the background.

Builds: `npm run android:debug` / `npm run android:release`, or download them from GitHub Actions. **STORE.md** has the full Play Store checklist, listing text, form answers and signing setup. Store graphics are in `store/`. Privacy policy: `privacy.html`.

## Features
- Tap to dig, fill the basket, haul it to the storehouse. Upgrades shrink trip time and enlarge the basket.
- Twelve tools that pick on their own (Pitchfork up to Spud Singularity; later tiers are revealed one at a time) with milestone doublers up to 3,000 owned and tune-ups. Hand upgrades for dig power, lucky digs and cash value.
- Replant: from farm 12, start again in the Home Garden for Seed Potatoes. Each one makes hand digs, tools and the basket 10% stronger, forever. Skill Coins, skills, looks and purchases are kept.
- 100 Replant tiers (one per Replant), each with a reward: capes, pets, auras, halos, boots, wings, sparkle trails, badges, gloves and belts in ten materials from Bronze to Cosmic. The Me tab shows the rewards earned plus the next one.
- Late game: Legend skills (no level cap, open after the first Replant) and golden potatoes from farm 15 that start a 60-second Golden Rush (tools and basket x5).
- Guided first five minutes, a daily gift calendar (missing a day never resets it), weather, a travelling merchant, animals you can pat, pets that dig, a Farm Manager Legend skill that buys for you, and a collection book.
- Settings: text size (normal, large, larger). Wider layout on tablets.
- Feedback: Skill Coins fly to the top bar and the counter rolls up (`js/fx.js`); confetti and a banner for a new farm, a new tool and Replant rewards; welcome-back numbers count up; sounds for panels, tabs, declines and Replant; music mood per farm look. Tap the cash or potato counter for the number in words; Settings > Number guide and About & credits. Branded Android launch screen (potato on the title's sky blue).
- 10 languages (en, es, pt, de, id, ru, hi, ja, ko, zh) via `js/i18n.js` and `js/lang_*.js`; Settings > Language, Automatic follows the phone. `node tools/check-lang.mjs` checks every table.
- Suggested upgrade: the Upgrades tab blinks and the best next upgrade is tagged, with the reason.
- Maps: 98% picked unlocks the next one. Six hand-tuned maps, then an endless seeded generator. The farmhouse gains one small improvement on each new farm (13 steps, from patched shack to gilded roof); Me > House lets players pick the upgrades, with left/right windows, flower boxes, lanterns and shutters. From farm 14 each farm adds +10% basket size there. Generated farms take their colours from the first word of their name (12 light themes).
- Hidden Skill Coins: every hand dig has a flat 1% chance to turn one up (one roll per dig, however many potatoes it yields; nothing raises the chance). Skill Coins buy nodes in the 15-node skill tree.
- Daily challenges (seeded per day, streak bonus), offline earnings, autosave.
- Character creator: start with male or female and a skin tone. 41 hair styles, hair colours, hats, clothing dyes, shirt patterns, short overalls and extras unlock as total potatoes picked grows (50 up to 810 billion).
- Original procedural background music (common chord progressions, random pentatonic melody), master/music/effects volume, a mute button and a fullscreen toggle.
- Shop (Android app): Skill Coin packs, seasonal farm themes with outfits, full outfits and single items via Google Play + RevenueCat, and opt-in rewarded ads (AdMob, non-personalised). See MONETIZATION.md.
- Top-100 scoreboard by total potatoes picked.
- Farm life: a few cows, sheep and chickens graze (in the pasture below the field when the screen has room), and birds occasionally fly between the farm's tree and the edge of the screen. Only taps on the potato field dig.
- Tips and messages can be closed with their X.
- Animated title screen: sky, clouds, hills, the farmhouse (nicer as you unlock farms), your farmer and a small herd of sheep, chickens and cows.

## Scoreboard
There is no server in this repo, so by default the other 99 pickers are simulated rivals. To use a real shared board, set `LEADERBOARD.apiUrl` in `js/leaderboard.js` (contract documented there).

## Test
    node test/sim.mjs 120    # headless bot plays 120 minutes, prints map unlock times

## Layout
`js/data.js` content and map generator, `js/state.js` rules, `js/sprites.js` pixel art, `js/icons.js` UI icons, `js/life.js` animals and birds, `js/title.js` title scene, `js/audio.js` sound and music, `js/ui.js` panels, `js/main.js` loop and input.
