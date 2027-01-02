# Shop and ads setup

The game code is done (`js/shop.js`, `js/state.js` ledger, shop panel in `js/ui.js`). This file is the
setup you do in the Google Play Console, RevenueCat and AdMob, and what to switch before release.

## What is sold

Product titles in the Play Console should say **Skill Coins** (e.g. "120 Skill Coins"), matching the game.

| Product ID | Type in Play Console | Price (AUD) | Gives |
|---|---|---|---|
| `coins_55` | Consumable | A$1.49 | 55 Skill Coins |
| `coins_120` | Consumable | A$2.99 | 120 Skill Coins |
| `coins_350` | Consumable | A$7.99 | 350 Skill Coins (+9% per dollar) |
| `coins_760` | Consumable | A$15.99 | 760 Skill Coins (+18% per dollar) |
| `coins_1650` | Consumable | A$32.99 | 1650 Skill Coins (+25% per dollar) |
| `coins_4500` | Consumable | A$79.99 | 4500 Skill Coins (+40% per dollar) |
| `coins_*_first` | Consumable | 10% off | First purchase of each pack |
| `spud_jar` | Consumable | A$2.99 | Opens the Spud Jar: the Skill Coins it has collected (60 to open; 300 max, +50 and +10% bonus per opening) |
| `fair_pass` | Consumable | A$4.99 | Fair Pass: the pass row of the Harvest Fair for the current 4-week season (see "Harvest Fair and the Fair Pass") |
| `starter_pack` | Non-consumable | A$4.99 | Cash per potato x2 forever + Golden straw hat; shown from farm 2 |
| `season_christmas` | Non-consumable | A$8.99 | Snowy farm theme + Santa suit + mythical Pegasus |
| `season_easter` | Non-consumable | A$8.99 | Easter egg farm theme + bunny suit + mythical Unicorn |
| `season_halloween` | Non-consumable | A$8.99 | Halloween farm theme + witch costume + mythical Dragon |
| `season_summer` | Non-consumable | A$8.99 | Sunflower farm theme + beach outfit + mythical Phoenix |

Seasonal packs only show in the shop near their holiday (AEST): Easter from 14 days before Easter Sunday to the end of Easter Monday; Halloween 17-31 October; Summer 17 November to 31 December; Christmas 11-25 December. Owners keep them forever. Keep the products **active** in the Play Console all year (the game hides them, Google doesn't need to).
| `theme_space` | Non-consumable | A$7.49 | Space Farm theme (goes with the Astronaut) |
| `theme_castle` | Non-consumable | A$7.49 | Castle Farm theme (goes with the Knight) |
| `theme_bees` | Non-consumable | A$7.49 | Bee Farm theme (goes with the Beekeeper) |
| `outfit_astronaut` | Non-consumable | A$4.99 | Astronaut outfit |
| `outfit_knight` | Non-consumable | A$4.99 | Knight armour |
| `outfit_beekeeper` | Non-consumable | A$4.99 | Beekeeper suit |
| `outfit_scarecrow` | Non-consumable | A$4.99 | Scarecrow costume |
| `outfit_ninja` | Non-consumable | A$4.99 | Ninja outfit |
| `outfit_firefighter` | Non-consumable | A$4.99 | Firefighter gear |
| `outfit_superhero` | Non-consumable | A$4.99 | Superhero suit |
| `item_hat_pirate` | Non-consumable | A$1.49 | Pirate hat |
| `item_hat_chef` | Non-consumable | A$1.49 | Chef's hat |
| `item_hat_wizard` | Non-consumable | A$1.49 | Wizard hat |
| `item_hat_flowercrown` | Non-consumable | A$1.49 | Flower crown |
| `item_hair_galaxy` | Non-consumable | A$1.49 | Galaxy hair colour |
| `item_hair_flame` | Non-consumable | A$1.49 | Flame hair colour |
| `item_eyepatch` | Non-consumable | A$1.49 | Eye patch |
| `item_pet_parrot` | Non-consumable | A$1.49 | Parrot (pet) |
| `item_pet_tortoise` | Non-consumable | A$1.49 | Tortoise (pet) |
| `item_pet_redpanda` | Non-consumable | A$1.49 | Red panda (pet) |
| `item_pet_penguin` | Non-consumable | A$1.49 | Penguin (pet) |
| `item_pet_axolotl` | Non-consumable | A$1.49 | Axolotl (pet) |
| `item_pet_hedgehog` | Non-consumable | A$1.49 | Hedgehog (pet) |
| `pet_dragon` | Non-consumable | A$2.99 | Dragon (mythical pet; also earned at farm 50, and in the Halloween pack) |
| `pet_phoenix` | Non-consumable | A$2.99 | Phoenix (mythical pet; also earned with 50 Replants, and in the Summer pack) |
| `pet_pegasus` | Non-consumable | A$2.99 | Pegasus (mythical pet; also earned with 25 Commune wins, and in the Christmas pack) |
| `pet_unicorn` | Non-consumable | A$2.99 | Unicorn (mythical pet; also earned when a pet reaches level 25, and in the Easter pack) |

The IDs are fixed in `js/data.js` (`SHOP`). Shop cosmetics can never be unlocked by picking potatoes, and
outfit/seasonal pieces are not sold separately.

**First-purchase discount:** each pack has a `_first` product at 10% off. The game offers it until that
pack has been bought once (any price), then offers the normal product. This is remembered on the device
and in RevenueCat's records for that install.

**Rewarded ads** (all share a limit of 10 a day, `SHOP.adsPerDay` in `js/data.js`): 2 Skill Coins (`SHOP.adCoins`), cash x2 for 4 hours, 2 hours of earnings straight away (`SHOP.skipHours`), doubled welcome-back earnings, and +60 seconds of Golden Rush.

## 1. Google Play Console

Play Console stopped importing products from CSV files in May 2025, so `tools/play-products.mjs` creates every
product through the Google Play Developer API: title, description, the AUD price for Australia and Google's own local
price for every other country, then puts it on sale. Running it again updates them.
1. Upload the signed `.aab` to **Internal testing** (Play won't accept products before a build with billing), and set
   up the payments profile.
2. **A service account** (one time, can be shared with Eggstillion): in Google Cloud Console, turn on the
   *Google Play Android Developer API*, then *IAM and admin > Service accounts > Create service account* (no roles
   needed) and *Keys > Add key > JSON*. A key file downloads.
3. **Give it access:** Play Console > *Users and permissions > Invite new user*, paste the service account's email,
   and give it the Spudillion app with **Manage store presence**.
4. **Store the key in GitHub, not anywhere else:** this repository > *Settings > Secrets and variables > Actions >
   New repository secret*, name `PLAY_SERVICE_ACCOUNT_JSON`, paste the whole key file.
5. **Create the products:** *Actions > Play products > Run workflow*. Run it once with *apply* off to see the list,
   then again with *apply* on (empty product box = all 89). On a computer: `node tools/play-products.mjs --apply`
   with the key in `PLAY_SERVICE_ACCOUNT_FILE`. Keep every product active all year; the game decides what shows.
6. **Setup → License testing**: add your Google account so test purchases are free.

## 2. RevenueCat

1. **Test Store (now):** the key in `js/shop.js` (`test_...`) uses RevenueCat's Test Store. In the dashboard,
   create the same product IDs in the Test Store so the shop works before Play is set up.
2. **Google Play app:** add an Android app with package `com.bustedpluggerstudios.spudillion`, then upload
   the Google Play service account key ([RevenueCat guide](https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials)).
3. **Products:** import the Play products.
4. **Entitlements:** create one entitlement per non-consumable, **with the same identifier as the product**
   (e.g. entitlement `season_christmas` attached to product `season_christmas`). The game checks
   entitlements and transactions by these IDs. Skill Coin packs need no entitlement.
5. **Offering (optional):** a `default` offering with the Skill Coin packs is useful for RevenueCat's dashboards,
   but the game loads products by ID, so the shop works without one.
6. Copy the **Google Play public SDK key** (starts with `goog_`).

Privacy settings in code (keep them): anonymous App User ID only, no customer attributes,
`deviceIdentifierCollectionMode: MANUAL_ONLY`, `diagnosticsEnabled: false`, `adTrackingEnabled: false`.

## 3. AdMob

1. Create an AdMob account, add the Android app, and create a **Rewarded** ad unit (reward: `2` × `Skill Coins`; partner bidding off).
2. **Privacy & messaging**: create a GDPR (European) consent message for the app; the game shows it automatically where required.
3. Put `app-ads.txt` (AdMob shows its contents) at https://bustedpluggerstudios.com/app-ads.txt (done: `google.com, pub-3604225147039574, DIRECT, f08c47fec0942fa0`)
   (root of the `Spudillion-Webpage` repo), and set the developer website in the Play listing to
   `https://bustedpluggerstudios.com`.

Privacy settings in code (keep them): ads only after the player taps, `npa: true` (non-personalised),
and the advertising ID permission is removed in `AndroidManifest.xml`.

## 4. Before release

- [ ] `js/shop.js`: replace `REVENUECAT_API_KEY` with the `goog_` key.
- [x] `js/shop.js`: rewarded unit `ca-app-pub-3604225147039574/7081712693` set and `ADS_TESTING = false`. Add your own phone under AdMob **Settings → Test devices** before trying ads on it.
- [x] `android/app/src/main/AndroidManifest.xml`: AdMob app ID set (`ca-app-pub-3604225147039574~6026605141`).
- [ ] Bump `versionCode`, run `node tools/bump.mjs`, build the signed `.aab`.
- [ ] Test every purchase with a license tester account on the internal track, including Restore purchases on a second device.
- [ ] Update the Play Console **Data safety** and **Ads** answers (see STORE.md).

## Pro Farmer and boosts for Skill Coins

- **Pro Farmer** (`pro_farmer`, non-consumable, A$7.99): ad rewards straight away without watching the ad (the same
  10 a day), and time away earns double. It lives in `COSMETIC_PRODUCTS` (no looks) so restore and entitlements work
  the same as for outfits.
- **Boosts for Skill Coins** (Shop > Coins, no money involved): Market Rush (15 coins, cash per potato x3 for 30
  minutes, up to 2 hours, on top of the ad boost) and Time Warp (25 coins, 2 hours of earnings now). Kept until used.
- **Master skills** (Skills > Legend): Grand Harvest and Bumper Crops open after 25 Replants.

## Daily shop (limited time)

Every day at 00:00 AEST (UTC+10, all year) the shop swaps in one farm theme (A$4.99) and three farmer items (A$1.49 each) under **Today only**, with a countdown. The rotation is fixed: 12 themes (`dtheme_*`) and 28 farmer items (`ditem_*`: 14 hats, 7 face extras, 7 hair colours), three new items a day. Anything the player already owns is skipped and the next one in the rotation takes its place, so nobody is offered the same look twice (`DAILY_ITEM_SLOTS` and `pickDaily` in `js/data.js`). Anything bought is kept forever and comes back with Restore purchases.

- **Holiday themes** skip the rotation and go on sale from 14 days before their real date until the end of the day after it (AEST): `dtheme_lunar` for Lunar New Year (dates listed to 2050 in `js/data.js`; extend the table after that) and `dtheme_solstice` for the Australian winter solstice (21 June). They show with the seasonal packs.
- The game uses RevenueCat's server time (`customerInfo.requestDate`) for the rotation once the shop is online, and checks the offer again right before payment, so changing the phone's clock doesn't unlock other days' items.
- Every theme and cosmetic is made for all ages: friendly animals, nothing scary or violent, and no brand names (Shark Splash, Dino Days, Lunar New Year, Sweet Treats).
- **Setup:** all 89 products (coin packs, seasonal packs, themes, outfits, items, the daily shop and Pro Farmer) are created by the *Play products* GitHub Action (section 1). Keep every product active all year; the game decides what shows. Create one RevenueCat entitlement per non-consumable (cosmetics, Starter Pack, Pro Farmer) with the same ID (75); `node tools/products.mjs` lists them.

## Harvest Fair and the Fair Pass (6 Jan 2027)

A free weekly event and season track, with one optional purchase. Everything numeric is in `js/data.js` (`FAIR`, `FAIR_THEMES`, `FAIR_FREE`, `FAIR_PAID_COINS`); the rules are in `js/fair.js`.

- **Seasons:** 4 weeks, Monday 00:00 AEST, numbered from the week number (no server). Season 1 is Monday 4 Jan to Sunday 31 Jan 2027; before that the Fair shows "opens on Monday 4 January" and the pass can't be bought. 13 season sets make a year of 52 weeks (set = season mod 13), so season 14 (3 Jan 2028) brings the first set back.
- **Ribbons** (140 per tier, 30 tiers): a claimed daily challenge 12, the daily gift 30, a Vole Patrol game that gave XP (5 a day) 6, each weekly task 150-250, and 2 a minute of play up to 100 a day. Rewarded ads give none. Tuned with the playtest profiles (casual about tier 21, regular tier 30 in 3 weeks, hardcore in 2, an idler tier 8 by day 21).
- **Free row:** every tier has something (Skill Coins 50 in all, minutes of earnings, cash x2 hours, a Golden Rush, a Market Rush and a Time Warp for later, pet XP that does not use the 5 games a day) and two looks at tiers 15 and 30.
- **`fair_pass` (consumable, A$4.99):** extra 5 Skill Coins on every tier (150 in all, 3 times the free row's coins) three looks only the pass has (hat tier 10, scarf tier 20, farm theme tier 30), and **10 Mysterious Pet Treats** a season (1 on every 3rd paid tier: 3, 6, ... 30; `TREAT` in `js/data.js`). Treats are not sold on their own and the free row never gives them. Buying it mid-season unlocks every paid tier already reached. It is credited once per Google order id into `iap.passes` as `season:order` (kept by Reset all progress and merged by union with the cloud save), so restores and a second phone can never give a season's pass twice. When the store history is read on a fresh install, a `fair_pass` order is credited to the season of its purchase date.
- **Free row looks (build 87):** three per season, none paid: a pennant at tier 5 (held item), hair colour at tier 15, clothing dye at tier 30. The pass row is unchanged (hat 10, scarf 20, farm theme 30, Treats on every 3rd tier).
- **End of a season:** anything reached and not claimed (free row, and the pass row if owned) is given the next time the game opens, with one summary popup. Unclaimed Treats are given with the rest. Looks are kept for good; earning one again when its season returns pays 10 Skill Coins instead.
- **Coin value check:** the pass pays about A$4 of coin packs in Skill Coins (the A$1.49 pack is 55 coins) plus 3 looks, so it is worth the price without being needed. Raise `FAIR_PAID_COINS` or lower it if this eats into coin pack sales.
- **Setup:** create `fair_pass` as a consumable in Play (the *Play products* Action does it) and in RevenueCat import it like a coin pack (no entitlement).

## Rewarded ads (all optional, all share the 10-a-day cap)

- 2 Skill Coins (Shop > Coins).
- Cash x2 for 4 hours, stacking to 8 hours (Shop > Coins).
- Double the cash earned while away (Welcome back popup). From build 87 time away pays before the Hired Hauler too (half the Hauler's rate, up to 2 hours), so this ad is offered from the first return instead of only after the Hauler; the popup also says the Hauler pays double. Nothing is pushed: the ad button is the same opt-in one.
- +60 seconds on a Golden Rush, once per rush (button over the field).

## Free events and achievements

- Weekends (AEST Saturday and Sunday) alternate between **Double Seed Potatoes** (Replant gives x2) and the **Golden Potato Festival** (golden potatoes twice as often, on every farm).
- 29 achievements pay one-time Skill Coins. They can be linked to Google Play Games achievements once Play Games Services is set up.
- Reinstalls: the first time the store history is read on a fresh install, old coin pack and Spud Jar orders are recorded, not credited again. Fair Pass orders are the exception: each is credited (once per order id) to the season it was bought in.


## Value of Skill Coins (reviewed against AdVenture Capitalist, Idle Miner Tycoon, Egg, Inc.)

- Themes and packs (2 Jan): themes are A$7.49 and seasonal packs A$8.99. A pack holds a theme, a full outfit and a mythical pet (A$7.49 + A$4.99 + A$2.99 = A$15.47 bought one by one), so both are good value next to single items at A$1.49.
- Coin packs (1 Jan): the ladder follows the usual store price points (US$0.99 to US$49.99 converted to AUD) and is sized against free play. An engaged free player earns about 60 Skill Coins a day, so A$2.99 (120) is about two days and A$7.99 (350) about a week; bigger packs give up to 40% more coins per dollar. After launch, Play Console price experiments can test these against a control price.
- Free coins are deliberately generous (daily challenges, achievements, hidden coins): a casual player earns about a pack's worth a day. Coin packs are a helpful extra; most income is meant to come from cosmetics, themes, the Starter Pack and the Spud Jar. (Owner's choice: keep the game friendly.)
- Legend skills cost 5% more per level and multiply by 1.05 per level, so a pack always buys a real boost late in the game.

## Orders (build 88)
- The Greengrocer's orders (Daily tab) are free and never offer an ad or a purchase. They pay at most 6 Skill Coins a day in total (the rest pays cash), small cash and x2 cash boosts of 10 to 15 minutes, and 6 Ribbons for each of the first 3 claims a day. No Treats, no pass items. Rewarded ads give no order rewards.

