# Spudillion: independent check of the "Dave" audit

Repo `Incremental-Phone-Game`, base `main` (build 85). Fixes are on branch `fix/review-dave` (one commit, `5c1dc90`, build 86, **not pushed**, main untouched).
Scratch scripts: `/projects/sandbox/qa/review-dave/spud/` (`pt.mjs` = playtest copy with extra milestone marks and save snapshots, `off1/off2/offline-realistic.mjs`, `away*.mjs`, `tiers.mjs`, `unl.mjs`).
Regression test: `test/review-dave-test.mjs` (prints `review-dave OK`). Tests all green after the fix: `sim` (extras OK), fair, treat, commune, pets, names, review-dave; `tools/build.mjs` builds; `tools/check-lang.mjs de` OK (no player-visible text changed, so no translations needed).

## Summary of verdicts

| # | Claim | Verdict |
|---|---|---|
| 1 | Tutorial completes at 6, goal bar needs 99 | **Confirmed**, and worse than the audit says (3 features hidden). Fixed. |
| 2 | Offline stops after 200 harvests; 1.6M instead of ~8.69M | **Confirmed** (exactly 200 x 8,000 = 1.6M). Same bug class also exists in active play (50 harvests per call). Both fixed. |
| 3a | Early offline rewards insufficient before automation | **Confirmed, by design**: without the Hauler, offline can only top up the basket. |
| 3b | Hauler too late for casual players | **Partly**. The 24.8 / 12.3 min figures are the repo's own "casual" (random buyer) and "regular" (cheapest-first) bots, which never save for the Hauler. Players who follow the in-game suggestion get it at 9.3 / 7.3 min. |
| 4 | First-session feature timing | **Partly met**: core action, first upgrade and first automation are inside the targets for regular and sensible casual; pets, collectible, milestone, first return are late. Table below. |
| 5 | Fair tiers / cosmetic in first 5 tiers | **Confirmed**: no cosmetic before tier 15 (free) / tier 10 (paid hat). Casual reaches tier 15 on day 17-19, regular day 10, idler never. |
| 6 | Recommendations already in game | Mostly **already done** (list below). Not present: delivery orders, Australian humour, an almanac (beyond heirloom/look lists). |
| 7 | Analytics | **No first-party analytics and no event telemetry.** Only local counters in the save. |

---

## 1. Tutorial completion value

**Verdict: confirmed.**

Evidence
- `js/tutorial.js` (main): `tickTutorial` does `G.s.tut++` after each step. `tutorialActive = () => G.s.tut < STEPS.length` (6 steps). After the 6th step `tut` is 6 and stays 6. Only the Skip button sets 99 (`tutorial.js:50`).
- Things that test `>= 99`: `ui.js:261` (Next goal bar: `s.tut >= 99 ? nextGoal() : null`), `ui.js:393` (the "hold a Buy button" tip, `holdTip`), `main.js:667` (`whatsNew`: `if (!hadSave || s.tut < 99) {...return}`).
- Reproduced in `test/review-dave-test.mjs`: stepping the tutorial to the end the normal way gave `tut == 6` on main (test fails with `actual: 6`).

Impact (anyone who finished the tutorial instead of skipping it)
- The **Next goal bar never shows** (achievement progress, the only always-visible "what next" cue).
- The **hold-to-buy tip never shows** in Upgrades/Tools.
- **"What's new" never shows**, on any update, forever (`seenBuild` is only set once).
- Other checks use `tutorialActive()` (6 < 6 is false, so they are fine: daily toast, gift popup, Replant nudge, guide).
- Progression guidance right after the tutorial on main: one toast ("You're a real farmer now! ... hire the Hired Hauler"), the daily tasks, and the Upgrades tab alert once `suggestedUpgrade()` is affordable. No goal bar.

Fix (`js/tutorial.js`, `js/state.js`)
- `tickTutorial`: when the last step completes, set `G.s.tut = TUT_DONE` (99). Finishing now equals skipping.
- `state.js` save sanitising: `if (s.tut >= TUT_STEPS) s.tut = TUT_DONE` so existing saves stuck at 6 are repaired on load. Half-way values (0-5) are untouched. `TUT_STEPS = 6`/`TUT_DONE = 99` are exported; the test checks `tutorialSteps === TUT_STEPS`. (Note: `tools/build.mjs` rejects `export const A = 1, B = 2`, so they are two lines.)
- Side effect to know about: repaired players will see the "What's new" list once, covering builds after their install build (`WHATS_NEW` has entries for builds 45, 46, 70, 80, 82, 83). Players installed after build 83 see nothing.

Saves/monetisation: no save format change. Goal bar and What's new come back; no effect on economy.

## 2. Offline production cap

**Verdict: confirmed. Root cause is a hard loop limit, not design, overflow or rounding.**

Code (main `js/state.js`)
- `awayPay` (about line 905): `for (let k = 0; k < 200 && left > 1e-9; k++)`, each iteration takes `min(left, def.target - m.picked)`, i.e. at most one crop (one "harvest" of the farm) per iteration. After 200 crops the rest of the potatoes and cash are discarded.
- `pick()` (line 187): `for (k < 50)` with the same one-crop-per-iteration limit, so active play has the same defect at 50 crops per call.
- Other caps are by design: `OFFLINE_CAP_SEC = 8 h` (+1 h per Long Nap level), efficiency 0.5 + 0.15 per `f3` level (x2 with Pro), basket limit without the Hauler.

Reproduction (`off2.mjs`, `offline-realistic.mjs`)
- Farm 1 crop = 8,000 potatoes. 200 x 8,000 = **1,600,000 = the audit's 1.6M**, exactly.
- Realistic post-Replant save, Hauler, 40 pitchforks + 3 vacuums + 1 tractor, 1,000 Seed Potatoes (tools 12,322/s, haul limit 3,836/s), 8 h away:

| standing on | expected (model) | main | fixed |
|---|---|---|---|
| farm 1 (8,000) | 5.52e7 | 1.60e6 (2.9%) | 5.52e7 |
| farm 2 (64,000) | 5.52e7 | 1.28e7 (23%) | 5.52e7 |
| farm 3 | 5.52e7 | 5.52e7 | 5.52e7 |

  With 10,000 Seed Potatoes the loss reaches farm 3 (18.7% paid) and a mid-Replant save on farm 7 (crop 2.1e9, 4e8/s tools) lost 37% over just 2 h away.
- Cause of the audit's 8.69M: any haul rate above 111 potatoes/s on farm 1 (or 890/s on farm 2) loses production. Cash is lost in proportion (cash per potato is constant once the regrow bonus is maxed at 10 clears).
- Active play on farm 1 with the same save (`off2.mjs ... mid6.json 0`): 2 h of ticks gave 2.1% of the production rate (the 50-crop cap in `pick`), versus 93% on farm 4+. So offline vs active were inconsistent in both directions.
- Performance: the old 200-iteration loop costs about 1 ms per call. The fix is O(1) (about 0.1-1 ms). The offline loop was never a performance problem.
- Without the Hauler, offline is limited by basket capacity by design (`awayPay` comment, `welcomeBack` note "waiting in your basket. Hire the Hired Hauler"). That is not a bug (but see claim 3).

Fix (`js/state.js`)
- New `wholeCrops(m, def)`: once a farm's regrow bonus is maxed (`clears >= CLEAR_BONUS_MAX`, so every potato pays the same), several crops picked in one go are counted at once (`clears += n`, `picked %= target`); `checkMap` still does the last clear and the unlock.
- Used in `awayPay` (takes the whole remainder in one chunk) and in `pick` (no longer capped by the crop in the ground). The first 10 clears still go one by one, so the +10% per clear price steps are unchanged. Small rates behave exactly as before (test case).
- Regression test (`test/review-dave-test.mjs`): 8 h away on farm 1 with a huge rate must pay `perSec x elapsed x eff` to 1e-9 (fails on main: "pays the full 8.629e+8 potatoes, not 1.600e+6"); cash must equal `amt x maxed price`; a single big `pick` must not stop at 50 crops; a small `pick` is unchanged.
- After the fix, offline / active = 0.535 on the same save, i.e. the nominal 0.5 offline efficiency over the 0.934 the haul model gives for active ticks (the active loop loses about 7% to tick granularity). Consistent.

Impact: only affects players who are on an early farm with a big haul rate, typically right after Replant (the game puts you on farm 1 and farm selection is manual). Such players were paid 3-25% of their offline production. Saves: none needed (no stored data changes). Monetisation: the ad "x2 offline" and Pro x2 multiply a larger base now. Economy change: production on low farms after a Replant rises to what the model says, but nobody could earn this while active either, so it is a correctness fix only. Mention to the owner that offline cash on an early farm is now 10-30x higher in those cases.

## 3. Offline before automation; Hauler timing

### 3a. Early offline rewards

**Confirmed (by design).** Snapshots at minute 10 of play (`away.mjs`), 2 h and 8 h away:

| bot | at 10 min | 2 h away | 8 h away |
|---|---|---|---|
| casual (random buyer) | farm 1, no Hauler, $497, 2 tools kinds, basket 41/47 | +6 potatoes, $0 | +6 potatoes, $0 |
| casual-sensible | farm 1, no Hauler, $833, basket 79/79 | nothing (no popup at all) | nothing |
| regular | farm 1, no Hauler, $17, basket 92/103 | +11 potatoes, $0 | +11, $0 |

At minute 25 the same bots have the Hauler and are paid: casual (Hauler at 24.8) $486k for 2 h, $2.4M for 8 h; casual-sensible farm 14, $1.5e22 / $6.8e22; regular farm 18, $5e27 / $2.5e28.
Extra finding: when the basket is already full, `applyOffline` returns `null`, so **no Welcome-back popup at all** appears (casual-sensible at minute 10). First return before the Hauler gives nothing and shows nothing.

Friction also measured: before the Hauler, most taps are wasted on a full basket or a walking hauler: casual 31% of taps dig on day 1 and **6% on day 2**, casual-sensible 19% on day 1, regular 81%. The manual haul is a real first-session drag for casuals.

### 3b. Hauler timing (price kept at $1500)

Timings in minutes of play (`test/playtest.mjs`, `pt.mjs`):

| bot | first tool | Hauler | farm 2 |
|---|---|---|---|
| casual (random buyer, never saves) | 5.3 | 24.8 | 21.5 |
| casual-sensible (cheapest first) | 1.5 | 12.8 | 12.8 |
| casual-reads-hints (follows the in-game Suggested upgrade) | 1.5 | 9.3 | 11.8 |
| regular (cheapest first) | 0.7 | 12.3 | 11.1 |
| regular-reads-hints / regular-guided | 0.7 | 7.3 | 8.8 |
| idler-reads-hints (4 min a day) | 2.0 | 4.5 | 6.0 |

The audit's 24.8 and 12.3 are exactly the repo's stock `casual` and `regular` bots, so they are not an independent measurement. `casual` buys random things and the `cheapest` buyer spends the cash on every cheaper item before the $1500 Hauler, which is why a lower price does not change their timing at all (see options). The game already flags the Hauler: `suggestedUpgrade()` (`state.js:638`) recommends it as soon as a tool exists and 200 potatoes are picked, blinks the Upgrades tab, and shows a toast once it is affordable. The tutorial's closing toast also names it. What is missing is any cue **before** it is affordable (no "save for it" message, no offline explanation before the player leaves).

## 4. First-session milestones (measured, minutes of play; `pt.mjs`)

| audit target | casual (random) | casual-sensible | regular | regular-guided | verdict |
|---|---|---|---|---|---|
| Core action in 30 s (first tap, first haul) | 0:00 / 0.3 min | 0:00 / 0.3 | 0:00 / 0.2 | same | met |
| First upgrade in 1 min (Strong Grip) | 2.2 min | 0.8 | 0.3 | 0.3 | met for players who follow the tutorial step; the random bot does not |
| First automation in 2-3 min (first tool, Pitchfork $25) | 5.3 | 1.5 | 0.7 | 0.7 | met except random casual |
| Cosmetic / collectible / pet in 3-5 min | cosmetic 0.6 min (50 potatoes, hair colour); achievement "Pick 1,000" at 6.3; **pet at farm 2 = 21.5 min** | 0.6 / 5.3 / 12.8 | 0.4 / 3.9 / 11.1 | 0.4 / 5.1 / 8.8 | cosmetic met; collectible borderline; **pet late** |
| Milestone + next objective in 5-10 min | daily task done 2.2, farm 2 at 21.5 | 2.5 / 12.8 | 1.8 / 11.1 | 1.8 / 8.8 | late for casual; goal bar missing after normal tutorial (bug 1) |
| First return: worthwhile offline + immediate purchase | $0, no popup | $0, no popup | $0 | $0 | **not met before the Hauler** |

Feature introduction (gates from code):
- **Pets and pet mini games**: first pet is the farm-2 reward (`FARM_PETS = [{val:'pet10', earn:{farm:2}}]`), no starter pet; mini games need a worn pet. Farm 2 at 8.8 (guided/hint followers) to 21.5 min (random casual) of play.
- **Mini games** = same as pets.
- **Harvest Fair**: no gate, calendar only (open from 4 Jan 2027); visible in the Daily tab from minute 0.
- **Commune**: farm 5 (`CO.unlockMap = 4`): 10.6 (guided) / 14.7 (regular) / 15.0 (casual-sensible) min.
- **Replant**: opens at farm 12: 16.3 (guided) / 19.3 (regular) / 22.1 (casual-sensible) min; guided first Replant from farm 15 (`GUIDE.fromMap 14`): 18.1 / 21.2 / 24.0 min.
- **Golden potatoes**: farm 15.
- **Heirlooms**: first Replant or farm 20: first Replant 20.3 min (guided) or farm 20 at 26.6 / 35.0 min (not reached in 3 days by casuals who don't Replant); one find a day at most.

## 5. Seasonal (Fair), 28-day season, Fair on (`START=4 TIERS=1`)

Season has 30 tiers (`FAIR.tiers`, 140 Ribbons each).

| bot | tier by day 7 / 14 / 21 / 27 | best | first free cosmetic (tier 15, hair colour) |
|---|---|---|---|
| casual (random) | 5 / 12 / 16 / 20 | 20-21 | day 19 |
| casual-sensible-guided | 5 / 13 / 17 / 22 | 23 | day 17 |
| casual-reads-hints | 5 / 13 / 18 | 23 | day ~17 |
| regular | 11 / 20 / 30 / 30 | 30 (day 21) | day 10 |
| idler | 4 / 6 / 8 / 9 | 10 | never |

- Fair tiers 1-5 (free track): cash, coins, pet XP, 2 h boost, coins. **No cosmetic.** First free cosmetic is tier 15 (hair colour), second tier 30 (dye). Paid track: hat at tier 10, scarf 20, farm theme 30, plus 1 Mysterious Pet Treat every 3 tiers. No casual reaches tier 30 (dye) in a season. No free route to the paid cosmetics exists, as decided.
- The Fair has no 30 s hook: the first cosmetic arrives after 2-3 weeks for casuals. Options below.

## 6. Which audit recommendations already exist

| Recommendation | Status |
|---|---|
| Recommended-upgrade guidance | **Exists**: `suggestedUpgrade()`, Upgrades tab badge, toast, reason text (Hauler; bottleneck basket/boots/chute) |
| Explain a purchase before buying | **Exists**: hold a name to open "Next purchase" what-if popup (`ui.js:387 details`); hold-to-buy tip (hidden by bug 1 until fixed) |
| Preview future farms | **Exists**: Maps tab lists the next locked farm with target and cash multiplier (`ui.js:729`). |
| Preview future tools | **Partly**: tools show up to one past the best owned, then "N more tools to discover" (deliberate surprise, `ui.js:607`). |
| Preview rewards | **Partly**: Fair reward rows, look unlock progress (nextUnlock), legend pet progress, achievements list with goal bar. |
| Heirlooms earlier | **Not present**: first Replant or farm 20, 1 find a day (`HEIR`). A balance change, left alone. |
| Collection / almanac | **Partly**: Heirloom collection (24 in 6 sets), looks unlock list, pets menu, achievements. No single almanac. |
| Distinctive machinery art | **Exists**: each tool has its own sprite (`sprites.js`), tractor mini game. Not judged for quality. |
| Guided first Replant | **Exists**: `guideDue()`, `guide.js`. |
| Delivery orders | **Not present**. |
| Australian humour in text | **Not present** as a deliberate voice (Commune text mentions "Australian eastern time" only). Text change needs translation in 9 languages. |
| Daily gift calendar not resetting on a missed day | **Already done**: `claimCal` advances `cal.n` only on a claim; a missed day just skips (`state.js:735-746`), the 7-gift cycle continues. |

## 7. Analytics

- `privacy.html`: no usage analytics, no device advertising ID. Network only for Google AdMob (non-personalised rewarded ads, consent form in EEA/UK), RevenueCat (purchases), Google Play Games cloud save, and (future) Firebase Communes. Leaderboard is simulated on device. Feedback is a `mailto` the player sends.
- Code: the only `fetch` is `js/leaderboard.js`, and `LEADERBOARD.apiUrl` is `null`, so `submitScore` (called every 60 s from `main.js:743`) does nothing.
- Local-only telemetry: counters in the save only (`playTime`, `taps`, `trips`, `stuckT`, achievements, `Me > My stats`). There is no event log, so first-session funnels cannot be measured from real players. Adding one would need the privacy policy updated; not done.

## Other findings (not in the audit)

1. **Silent empty return** (claim 3a): basket already full means `applyOffline` returns `null` and no popup appears. Player sees nothing on return. Not fixed (design/UX choice); options below.
2. **Hauler hint only when affordable**: the Upgrades alert and toast fire only when cash >= cost, so nothing tells a player to save for $1500 (the `cheapest` bots spend it first). A small "Save for the Hired Hauler" line in the Upgrades row would be text, so it needs translation: proposed, not done.
3. **Build tooling**: `tools/build.mjs` fails with `export const A = 1, B = 2`; I hit this and split the lines. `tools/check-lang.mjs` needs a language argument (`node tools/check-lang.mjs de`).
4. Not reproduced: offline loop performance, numeric overflow, rounding.
5. Goal bar fix was verified in logic and test only; I did not render the game in a browser.

## Options for balance items (measured, none committed)

Hauler price ($1500 kept as decided). Effect on minutes-to-Hauler when the price changes (`HAULER=... pt.mjs`, 2 days):

| bot | $1500 | $1000 | $750 | $500 |
|---|---|---|---|---|
| casual (random) | 24.8 | 24.8 | 24.8 | 24.8 |
| casual-sensible (cheapest) | 12.8 | 12.8 | 12.8 | 12.8 |
| regular (cheapest) | 12.3 | 12.3 | 12.3 | 11.3 |
| casual-reads-hints | 9.3 | 7.8 | 6.0 | - |
| regular-reads-hints | 7.3 | 5.3 | 4.3 | - |
| idler-reads-hints | 4.5 | 4.5 | 4.5 | - |

Reading: price changes only help players who save for it. The random and cheapest bots are insensitive because they spend the cash first. So **teaching players to save** (a visible Hauler goal, or a "buy this first" nudge once the first tool is owned) does more for casuals than a price cut (24.8 to 9.3 min with hints at the current price, against 6.0 min for a $750 price with hints).

Offline before the Hauler: what it would pay if offline ran at the normal Hauler rate (50%) for everyone at minute 10 (`away2.mjs`):

| bot | 2 h | 8 h |
|---|---|---|
| casual | $31k (24k potatoes) | $172k |
| casual-sensible | $88k | $487k |
| regular | $192k | $964k |

This would buy the Hauler ($1500) on return many times over, so it would remove the incentive problem but also the reason to buy the Hauler; a reduced rate (for example 10-20% of that) still covers it ($3k-$6k in 2 h for the casual bot). Other cheap options: sell the full basket on return (worth about $50-100 at minute 10, too small), a one-off "first return" gift sized at the Hauler price (no sim needed: $1500 one-time), or show a popup when the basket is full ("Your basket filled up. Hire the Hauler to keep earning while away") (text, needs 9 translations).

Fair first-cosmetic: moving the hair colour from tier 15 to tier 5 (about day 5 for casual, day 3 for regular) is a data change in `FAIR_FREE` (swap with the tier-5 coins); no sim needed since tier-by-day is above. Not done (balance/reward change needs the owner).

First pet earlier (for the 3-5 min target): pets are the farm-2 reward; farm 2 arrives at 8.8-12.8 min for guided/sensible players. A starter pet would need a data change (`FARM_PETS` earn `{farm: 1}`) and touches the Replant/pet-treat tests; not simulated.

## Commits on `fix/review-dave`

- `5c1dc90` Fix: a finished guided start now stores 99 (goal bar and What's new were hidden); harvest loops no longer drop potatoes past 50 (play) and 200 (time away) crops of a small farm; regression test; build 86.
  Files: `js/state.js`, `js/tutorial.js`, `test/review-dave-test.mjs`, build bump (`index.html`, `sw.js`, `?v=` on all js and tests), `dist/spudillion.html`.
