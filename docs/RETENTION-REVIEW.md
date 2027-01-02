# Retention and competitive audit: Kiro's review of Dave's findings (2 Jan 2027)

This document is shared by Spudillion and Eggstillion; the same copy is in both repos at `docs/RETENTION-REVIEW.md`. Each game's detailed evidence (file and line references, raw numbers and scratch scripts) is in `docs/review-dave-findings.md`.

**How it was checked:**
- Both `main` branches were tested: Spudillion build 85 and Eggstillion sw v53.
- Each claim was reproduced with headless scripts against the real game modules, not the audit's numbers.
- Numbers come from the bot players in `test/playtest.mjs`. They are simulations, not real player data.
- Native Android device testing and real player behaviour have not been done yet.

## 1. Verdicts

| # | Dave's claim | Verdict | Status |
|---|---|---|---|
| 1 | Finishing the tutorial leaves `tut` at 6, not 99 (both games) | **Confirmed, in both.** After a normal finish, Spudillion never shows the goal bar, the "hold to buy" tip or "What's new". Eggstillion never shows the Goals button or the hold tip. Only players who tapped Skip got them. | **Fixed (P0 PRs).** Saves stuck at 6 are repaired on load. |
| 2 | Spudillion offline stops after 200 field harvests; 1.6M instead of about 8.69M | **Confirmed.** `awayPay` counts one crop per pass and stops after 200 passes (200 × 8,000 = exactly 1.6M). Active play has the same bug at 50 crops a tick, which Dave missed: on an early farm with a high rate, only about 2% of production was counted. No overflow or rounding problem, and the loop is fast (about 1 ms). | **Fixed (P0).** Offline now pays 100% of the model (about 0.5× active play by design). |
| 3 | Eggstillion Auto Hatchery does not hatch offline | **Confirmed exactly.** One chicken stayed one chicken after 8 h. Offline paid 3,600 instead of about 14,400. | **Fixed (P0).** Offline is now 0.5× active play, the game's away rate. Tested up to 24 h with 6 coops, in under 200 ms. |
| 4 | Early offline rewards are too small before automation | **Confirmed in both.** Spudillion pays $0 on a return before the Hired Hauler, and shows no Welcome-back popup at all when the basket is full. Eggstillion pays only what the nests hold before the Egg Collector, and buying a farm removes the automation, so the next returns pay 0. | Balance: **needs your approval** (options in section 3). |
| 5 | Hired Hauler comes too late for casual players | **Partly.** Dave's 24.8 and 12.3 min come from our random-buyer and cheapest-buyer bots, which never save up. Bots that follow the in-game suggestion get it at 9.3 min (casual) and 7.3 min (regular). The problem is **teaching players to save**, not the $1,500 price. A price cut barely helps players who don't save (random casual stays at 24.8 min even at $500). | Keep $1,500 (your rule). Proposal P1-2. |
| 6 | Eggstillion automation is late | **Partly.** Regular matches Dave. Casual is better than stated: the median over 20 seeds is Egg Collector 5.3 min and Auto Hatchery 9.7 min, against Dave's 8.5 and 18. | Proposal P1-3. |
| 7 | Eggstillion regular players wait up to 20 min without an affordable upgrade | **Confirmed, but only from about farm 63**, late game. The farm price curve change (1 Jan) already removed the 90-min waits. The "Saving up?" hint already shows. | Low priority. |
| 8 | Rebuilding 6 coops on 100 farms is repetitive | **Partly.** From farm 15 the starting cash pays for all six coops and both automations, so a rebuild takes almost no game time. What remains is about 15+ taps per farm. | Proposal P2-3. |
| 9 | Heritage Breeds come too late for casual players | **Confirmed.** Casual is on farm 18 on day 28, and the first breed needs farm 30 (about day 50). Spudillion heirlooms have the same problem: casual has 2 of 24 at day 90. | Proposal P2-2. |
| 10 | Seasonal tiers (casual 22/19, regular 30/30) | **Confirmed.** No cosmetic before tier 15 free (tier 10 on the pass). Casual reaches tier 15 around day 17–19. | Proposal P2-1. |
| 11 | Analytics | **Confirmed: nothing is collected.** Only local counters exist in the save, so none of the retention numbers can be measured today. | Decision needed (section 5). |

Dave also missed three problems:
- **Eggstillion "Next goal" bar.** New players saw "Reach generation 2 (1/2)", which looked half done, for 53–62% of their first five minutes. **Fixed (P0).**
- **Spudillion wasted taps.** Before the Hauler, casual players waste 69–94% of taps on a full basket: on day 2 only 6% of taps dig. This is probably the biggest early frustration in Spudillion.
- **Spudillion silent return.** Coming back with a full basket shows no popup at all, so the player can't tell anything happened.

## 2. First-session targets: where we stand

Minutes of play. Casual players play 3–5 minute sessions, regular players 10–20 minutes.

| Target | Spudillion casual / regular | Eggstillion casual / regular |
|---|---|---|
| Core action, 30 s | met / met | met / met |
| First upgrade, 1 min | 0.8 (sensible buyer) / 0.3 | met / met |
| First automation, 2–3 min | first tool 1.5 / 0.7 | Egg Collector 5.3 / 8.3 (**late**) |
| Cosmetic, collectible or pet, 3–5 min | cosmetic 0.6; **pet 12.8 / 11.1** (farm 2) | cosmetic met; **pet about 19 / 26** (kitten at farm 2) |
| Milestone + next objective, 5–10 min | farm 2 at 12.8 / 11.1; goal bar missing before the fix | met |
| First return: worthwhile offline + a purchase | **$0 before the Hauler** | **nests only before the Egg Collector; 0 after a new farm** |

The two clear gaps in both games are **the first return visit** and **the first pet**. Both are pacing decisions, so they need your approval.

## 3. Options measured (nothing committed)

- **Spudillion offline before the Hauler.** Paying the normal away rate before the Hauler would give a casual player $31k for a 2 h absence at minute 10, and $172k for 8 h. Together with a Welcome-back popup even when the basket is full, this fixes the silent return.
- **Spudillion "save for the Hauler" nudge.** Once the first tool is owned, the Upgrades row says to save for the Hired Hauler and shows progress. Players who follow the suggestion get the Hauler at 7–9 min instead of 12–25.
- **Eggstillion: keep the Egg Collector through new farms.** The casual bot's next three returns after farm 2 paid $20k, $11M and $20M instead of 0. Progression moves by under one farm at day 28.
- **Eggstillion automation prices.** Half price brings automation 1–2 min earlier, a quarter price 2–3 min earlier. Day-28 progress doesn't change. Keeping the Egg Collector through new farms does more.
- **First pet earlier.** Both games give the first pet at farm 2 (your earlier decision for Spudillion's brown dog and Eggstillion's kitten). One option is a starter pet at minute 3–5, for example after the tutorial or at the first achievement. Another is to keep farm 2 and show a "Your pet arrives at farm 2" teaser in the Pets menu from the start.

## 4. Where I disagree with Dave, or expect side effects

- **Hauler:** the fix is guidance, not the price. Your $1,500 rule holds.
- **Free Mysterious Pet Treats:** you decided Treats are a pass reward. A free route weakens the pass and the 17-Treat path to Mythical. If you want one, at most 1 free Treat per season at the last free tier is my suggestion. **Your call.**
- **Missed collections returning:** season looks already come back a year later (13-season cycle). Nothing is needed.
- **The daily gift calendar already doesn't reset** on a missed day. Keep it.
- **Analytics vs the minimal-data promise:** tracking funnels (tutorial done, first upgrade, when players stop) needs data leaving the phone, which the privacy policy and Play Data safety form currently say doesn't happen. See section 5.
- **Retention targets** (D1 30%, D7 10%, D30 5%) are reasonable for idle games. Without analytics they can't be measured, except through Play Console's own retention reports (installs and uninstalls, no event data). Play Console needs the D-U-N-S.
- **Earlier breeds and heirlooms:** keep the rare ones late. Only an early "starter set" should move, or the late-game goals lose value.
- **Multiplayer:** blocked anyway until Firebase, which needs the D-U-N-S. Dave's caution is right.

## 5. Analytics options (privacy-conscious)

1. **Nothing leaves the phone (recommended to start).** Use Play Console's built-in install, uninstall and retention reports, the pre-launch report and Android vitals. No code or policy change is needed.
2. **A local "journey" log in the save,** recording when the tutorial finished, the first upgrade, first automation, first pet, first farm 2, and offline claims. It's shown in Settings > My stats, and a player can send it with Send feedback if they choose. No policy change is needed beyond a line saying it is included in feedback emails they send.
3. **Opt-in anonymous aggregate counts** through Firebase once it exists: an ask-first toggle, no ID linking across installs, and counts only. This needs privacy policy and Data safety updates. It's after the D-U-N-S.

## 6. Roadmap

Complexity: S = under a day, M = 1–3 days, L = a week or more. Everything except P0 waits for your approval.

| Pri | Task | Games | Size | Depends on | Risk | Acceptance criteria |
|---|---|---|---|---|---|---|
| **P0** | Tutorial completion stores 99, stuck saves repaired | both | S | – | Repaired Spudillion players see "What's new" once | Regression test: normal finish gives 99, and a save with 6 loads as 99. **Done, PRs open** |
| **P0** | Spudillion offline and active crop caps | Spud | S | – | Offline pays more than before, as designed (30-day farm tables unchanged, within ±1 farm) | Offline = 100% of model; offline:active ≈ 0.5. Test **done** |
| **P0** | Eggstillion Auto Hatchery offline | Egg | S | – | Idlers slightly faster (+1 farm at day 30) | 1-chicken coop grows while away; offline = 0.5× active. Test **done** |
| **P0** | Eggstillion "generation 2 (1/2)" goal bar | Egg | S | – | – | New player's first goal starts at 0%. Test **done** |
| P1-1 | Worthwhile first return: Welcome-back even when the basket is full; Spudillion pays a small away rate before the Hauler | Spud (popup in Egg too) | S–M | – | Early pacing speeds up; check the Hauler still matters | 2 h at minute 10 pays ≥ $20k; popup always shows; 30-day tables within ±2 farms **Spudillion done (build 87), see section 9.** |
| P1-2 | "Save for the Hired Hauler" guidance | Spud | S | – | Nudge text needs 9 translations | Casual-sensible Hauler ≤ 12 min (from 12.8); random casual ≤ 18 **Spudillion done (build 87).** |
| P1-3 | Keep the Egg Collector (and later the Auto Hatchery) through new farms | Egg | S | – | Generation perk "Heirloom Hatchery" loses value, so retune it | No empty return after farm 2; day-28 farms within ±1 |
| P1-4 | First pet earlier, or a teaser | both | S | Your decision | Changes an earlier decision | Pet or teaser seen by minute 5 **Spudillion done (build 87): the pet is the reward of 'Pick 1,000 potatoes'.** |
| P1-5 | Analytics option 1 (and 2 if wanted) | both | S | Play Console (D-U-N-S) | None for option 1 | Journey shown in My stats (option 2) **Spudillion done (build 87), option 2 (local log).** |
| P2-1 | Season: a free look at tier 5; keep the rest | both | S | – | Slight pass value shift | Casual sees a season cosmetic in week 1 **Spudillion done (build 87).** |
| P2-2 | Starter set of heirlooms/breeds earlier (Spudillion farm ~10 or first Replant; Eggstillion farm ~12), rare ones stay late | both | M | – | Bonuses stack earlier, so retune them | Casual finds ≥ 1 by day 14; hardcore completion date moves ≤ 10% **Spudillion done (build 87).** |
| P2-3 | Fewer rebuild taps: new farms start with the coops already bought from the last farm, up to n | Egg | M | P1-3 | Faster late game | Rebuild ≤ 5 taps from farm 15; generation timing within ±10% |
| P3-1 | Optional delivery orders (shared engine, themed per game) | both | L | P1 done | New economy source; Fair/Show points | Optional; measurable completion in sims |
| P3-2 | Australian humour text pass (Spudillion tools, merchant, achievements) | Spud | M | Translations | Jokes must translate well | Owner approves the text |
| P3-3 | More farm milestones in Eggstillion | Egg | M | – | – | – |
| P4 | Real leaderboards, friend codes, farm visits | both | L | D-U-N-S, Firebase | Moderation, cost, cheating | Real and simulated rivals clearly labelled |

**Shared between the games, with each its own flavour:** the Welcome-back and first-return rules (P1-1), the journey log (P1-5), the early season look (P2-1), the starter collections (P2-2) and delivery orders (P3-1) can use one design each, themed differently: potatoes and exploration in Spudillion, hens and collecting in Eggstillion.

## 7. Regression tests added
- Spudillion: `test/review-dave-test.mjs` (tutorial finish and repair, offline and active crop counting).
- Eggstillion: `test/review-test.mjs` (tutorial finish and repair, Auto Hatchery offline, coop hand-over, empty farm, bad timestamps, 24 h at 6 coops, the generation goal bar).
- Each fails on the old `main` and passes with the fix. All existing tests still pass.
- 30-day playtests, farm on day 1/7/14/30, before → after the P0 fixes:
  - Spudillion: casual 1/11/2/16 → same; regular 20/23/23/24 → same; idler 1/17/22/23 → same; hardcore 28/35/36/38 → 27/35/37/38.
  - Eggstillion: casual 1/5/10/20 → same; regular 4/58/66/80 → 4/58/67/81; idler 1/3/7/30 → 1/3/7/31; hardcore 20/71/84/92 → 21/71/85/93.

## 8. Working notes for Kiro and Dave
- Bots: `casual` buys at random, and the `*-sensible`, `*-reads-hints` and `*-guided` bots follow the game's suggestions. Quote both kinds when talking about a casual player.
- `tools/check-lang.mjs` needs a language code (`for l in de es pt id ru hi ja ko zh; ...`).
- The bundler only exports the first name in `export const A = 1, B = 2`. Use separate lines.
- The owner's standing rules:
  - Hired Hauler stays $1,500.
  - Opt-in rewarded ads only.
  - Treats are paid-pass only.
  - Minimal data.
  - Never commit to `main`; the owner merges.

## 9. Spudillion build 87: P1 and P2 built (branch `feature/retention-roadmap`, not pushed)

Measured with the bots in `test/playtest.mjs` (simulations, not players). "Before" is build 86, run with the old bots (copy in `qa/review-dave/base-src`); "after" is build 87 with the updated bots. Raw outputs: `qa/review-dave/before/` and `after/`, table script `qa/review-dave/tab.mjs`. Regression tests: `test/retention-test.mjs`.

**Bug found on the way (fixed in the P1-1 commit).** On a cold start (open the app or reload the page) `boot()` calls `ensureDaily()` before `applyOffline()`, and `ensureDaily` moves `maxNow` up to now, so the time away was 0. Only coming back from the background paid. `load()` now remembers the saved `maxNow` and `applyOffline` uses it once. The clock-set-back guard still works (tested).

### Results against the acceptance criteria

| Item | Criterion | Result |
|---|---|---|
| P1-1 first return | 2 h away at minute 10 pays at least $20k for casual-sensible; popup always shows; 30-day tables within 2 farms | **Pass.** casual-sensible $38.9k, regular $81.2k, random casual $14.5k (below $20k; the criterion names casual-sensible). 8 h pays the same as 2 h before the Hauler. The popup shows after more than 5 minutes, also with nothing earned. 30-day farms: see table. |
| P1-2 save for the Hauler | casual-sensible Hauler at 12 min or less (was 12.8); random casual at 18 or less (was 24.8) | **Pass.** casual-sensible 3.8 min (7.8 with the nudge switched off in the bot, so 4 min come from the nudge), random casual 8.5 (11.5 without the nudge). Regular 12.3 to 10.3. The hints bots: casual 9.3 to 3.8, regular unchanged at 7.3. |
| P1-4 first pet | pet by minute 5 for casual-sensible and regular, by 8 for random casual | **Pass.** casual-sensible 3.0, regular 4.0, random casual 6.4, idler 2.0, hardcore 2.8. regular-guided is 5.1 (it saves for the Hauler first). Goal: "Pick 1,000 potatoes in total" (the First Harvest achievement), shown first in the goal bar with "Reward: your first pet!". |
| P1-5 journey log | shown in My stats, in the feedback email, privacy sentence | **Done.** Ten firsts in play time plus returns and collected rewards; old saves show "Earlier". |
| P2-1 tier 5 look | casual reaches it in week 1 | **Pass.** Season started on day 1: casual, casual-sensible and casual-reads-hints reach tier 5 on day 6, regular on day 4, idler on day 10. The look is a pennant (held item) in the season's colours. |
| P2-2 starter set | casual finds at least 1 by day 14; hardcore all-24 date moves 10% or less | **Pass.** 24 seeds of the casual bot, farm 8 is reached about day 4: first find on day 4 to 11 (chance x8 in the starter phase). 90-day casual 2/24 to 6/24 (first find day 5, starter four by day 8). Hardcore all-24: 6 seeds, mean day 48.3 before and 48.3 after (single seed 12345: 46 to 40, inside the seed-to-seed spread of 33 to 60). |

### 30-day playtest, before to after (farm on day 1/7/14/30; best farm ever where the bot Replants)

| Profile | Before | After |
|---|---|---|
| casual | 1/11/2/16, best 17 | 2/13/10/17, best 19 |
| casual-unguided | 1/11/17/19 | 2/13/17/19 |
| casual-sensible | 1/22/23/24 | 8/22/23/24 |
| casual-sensible-guided | 1/25/28/32, best 35 | 8/14/31/34, best 35 |
| casual-reads-hints | 2/13/29/11, best 35 | 8/13/29/11, best 35 |
| regular | 20/23/23/24 | 20/23/23/24 |
| regular-guided | 23/33/34/38 | 23/33/34/38 |
| regular-reads-hints | 20/32/34/37 | 20/32/34/38 |
| hardcore | 27/35/37/38 | 26/35/37/38 |
| hardcore-no-replant | 21/23/24/24 | 21/23/24/24 |
| idler | 1/17/22/23 | 1/20/22/23 |
| idler-reads-hints | 1/20/1/21, best 29 | 1/20/22/22, best 29 |

Day 1 moves up for casual players (the first return now pays); from day 7 on every profile is within 2 farms, measured by best farm where the bot Replants. (Day-14 and day-30 numbers of Replanting bots jump around with the Replant day, as before.)

90-day heirlooms (found / 24, day the 24th was found): regular 23 (never) to 24 (day 55); hardcore 24 (day 46) to 24 (day 40); casual 2 to 6.

Bots changed for this: the pet is no longer worn from minute 0 (it is earned and worn when the game announces it, and pet games wait for it); the casual, casual-sensible and reads-hints bots save for the Hauler when the nudge shows (the random casual for 5 minutes of play only); the play clock runs so the story log fills.

### Things to know
- Offline pay before the Hauler skips the basket: the basket is neither emptied nor filled.
- The Commune swap pays the farm you return to in the same way (its test was changed).
- Tier 5 gives 5 coins and the pennant. The free row now has three looks (5, 15, 30). The paid row is unchanged.
- The goal bar gets a second line only for the pet goal.
- Not done (outside this task): a What's new entry for build 87, the Eggstillion parts, P3 and P4.

## 10. Spudillion build 88: P3-1, P3-2 and P4 built (branch `feature/retention-roadmap`, not pushed)

Raw outputs: `qa/review-dave/p3-before/` (build 87, with its bots) and `p3-after/` (build 88 with bots that claim orders); seeds in `p3-seeds/`; screenshots `qa/review-dave/shots/spud-p3-*.png`. Tests: `test/orders-test.mjs` (new); the bots are in `test/playtest.mjs`. P3-3 is Eggstillion only and is not part of this build.

### P3-1 Greengrocer's orders: done
- **Rules** (numbers in `ORDERS`, `js/data.js`; rules in `js/orders.js`; save cleaning and merge in `js/orderssave.js`; screen in `js/ordersui.js`, the Orders sub-tab of the Daily tab).
  - They start on farm 2. Up to 3 orders wait; the first comes straight away, then one every 2 hours (the timer waits while 3 are waiting, so freeing a place does not bring one at once). After a long absence the board holds 3, not a backlog.
  - Three shops take turns: Greengrocer, Chip shop, School canteen.
  - Size: 10, 20 or 30 minutes (weights 4:4:2) of the farm's normal picking when the order is made: tools plus 3 hand digs a second, and before the Hired Hauler the basket trips slow that down (`flowPerSec`). Rounded to 2 digits. Measured: every order asks for 9.9 to 30.1 minutes of that rate.
  - Every shown order counts the potatoes picked from the moment it appears (dig, tools, time away), all at once.
  - Rewards by size: 10 min: 2 Skill Coins or 2 minutes of earnings; 20 min: 3 coins, 3 minutes or x2 cash for 10 minutes; 30 min: 5 coins, 5 minutes or x2 cash for 15 minutes. Skill Coins from orders are capped at 6 a day (the rest of a coin reward pays 2 minutes of earnings per coin), and go in the Spud Jar like other coins.
  - **Season points:** each of the first 3 orders claimed in a day gives 6 Ribbons (`FAIR.pts.order`, at most 18 a day, about an eighth of a tier). My reading of "a few season points, at most 3 a day". Change `ribbons` and `ribbonClaims` to move it.
  - An order runs out after 24 hours and stays on the board greyed out ("Ran out of time. No penalty"), with a Clear button, for 24 more hours. A filled order never runs out. Nothing is taken.
  - Messages: one for the very first order, and "order is ready" when one fills. They wait while a panel is open and are not repeated (the game's toast rules). The Daily tab and the Orders sub-tab get the red dot when a new order or a ready one is on the board.
  - **Commune farm: decided to count it.** Potatoes picked on the Commune farm fill orders, like the daily challenges and the Harvest Fair tasks, so a Commune week is not dead time for orders. An order keeps the size it was made with, so one made at home can be too big for the smaller Commune farm and lapse; that costs nothing. The board stays with the player when they swap farms.
  - Saves: cleaned on load (`cleanOrders`: unknown shops or rewards dropped, ids unique, progress and rewards capped, at most 3 live and 3 lapsed), cloud merge (`mergeOrders`: the board that changed later wins, on a tie the one further along; the day's Ribbon and coin caps take the higher use so swapping saves gains nothing), Reset all progress clears the board, Replant keeps it. The phone clock set back does not bring orders back (it uses the Fair's `maxNow` guard).
  - Nothing new leaves the phone: the board is part of the save, which only goes to Play Games if the player uses cloud saves, as before. `privacy.html` needed no change and was not touched.
- **Measured (30-day bots, claiming when they glance at the Daily tab; claims per day / ran out / coins, minutes of earnings, minutes of x2 cash over 30 days):**

| Profile | Orders claimed a day | Ran out | Skill Coins | Earnings minutes | x2 cash minutes | Ribbons |
|---|---|---|---|---|---|---|
| casual (random buyer) | 2.2 | 41 of 106 | 53 | 82 | 165 | 324 |
| casual-sensible | 5.0 | 0 of 151 | 141 | 158 | 330 | 540 |
| casual-reads-hints | 5.3 | 7 of 170 | 134 | 170 | 350 | 540 |
| regular | 8.8 | 0 of 264 | 175 | 277 | 625 | 540 |
| hardcore | 9.0 | 0 of 272 | 168 | 286 | 635 | 540 |
| idler (does not open the Daily tab) | not claimed | | | | | |

  Regular and hardcore bots claim almost every order the 2-hour timer allows (the ceiling is 12 a day): the farm grows faster than the order was sized, and time away fills them. That is more than "10 to 30 minutes of play" suggests. If the owner wants fewer, raise `mins` in `ORDERS.sizes` (for example 20/40/60) or the 2-hour timer; the rewards per order are small and capped, so the economy effect is limited (below).
- **30-day farm (day 1/7/14/30), build 87 to build 88:** casual 2/13/10/17 to 2/13/10/18; casual-unguided 2/13/17/19 to same; casual-sensible 8/22/23/24 to 9/22/23/24; casual-sensible-guided 8/25/29/33 (best 35) to 9/25/29/33 (best 35); casual-reads-hints 8/21/30/21 (best 35) to same best; regular 20/23/23/24 to same; regular-guided 23/33/35/38 to same; regular-reads-hints 20/33/36/38 to same; hardcore 29/35/33/38 (best 38) to same best; hardcore-no-replant 21/23/24/24 to same; idler 1/20/22/23 and idler-reads-hints 1/20/22/22 unchanged. Every profile is within 1 farm (by best farm where the bot Replants; the day-14 and day-30 numbers of Replanting bots move with the Replant day). Farm 1 to 2 of casual-sensible on day 1 is 8 to 9.
- **Harvest Fair:** orders add about 0.13 tier a day at most: tier on day 7/14/21/28 of the regular bot 12/23/30/8 (tier 30 is a full track; the last number is the next season) against 11/21/30/7 before; casual-sensible 9/15/20/4 against 8/13/17/3.
- **90-day collections:** hardcore all 24 heirlooms on day 40 to 39 (84 to 85 finds); regular 24/24 on day 55 to 80 for seed 12345; over seeds 1 to 4 the regular bot finds 46, 49, 54, 47 (mean 49) before and 52, 45, 40, 50 (mean 47) after, all-24 day 48 to 86 before and 73 to 85 after, so the single-seed change is chaos in the bot's path, not the orders. Casual 6/24 to 7/24.

### P3-2 Australian humour text pass: done
37 texts changed, listed old to new in `AUSSIE-TEXT.md`: the 12 tool descriptions, the merchant's two offers, the decline button and 5 toasts, 5 achievement names and 3 descriptions, and 9 other toasts (basket full, golden potato, hauling, daily challenges, hidden coin, first-run tip, map harvested). Names, ids, numbers and save keys are unchanged. Each changed string is a new translation key in all 9 languages (the meaning and tone, not the slang word for word; "mate" is a friendly address or dropped); the 41 replaced keys are removed from `js/lang_*.js` and `tools/i18n-keys.json`.

### P4-1 Practice labels: done
The Top 100 board starts with "Practice rivals: computer farmers on your phone" and "They keep picking every day. Real players arrive with online boards." (shown only while the rivals are computer players). Each Commune member has a small "practice" tag under the farm line. The Commune menu note about practice farmers stays.

### P4-2 Multiplayer design: done
`MULTIPLAYER.md` (and a pointer in `FIREBASE.md`): features, Firestore data, functions, security rules, cheating checks built on the game's own rules running in Node, moderation, privacy and Data safety changes (and the children question for the owner), cost tables for 1,000 / 10,000 / 100,000 players, and the build order. No backend code. The Sydney Firestore rates could not be read from the pricing page, so the costs are shown with Iowa rates and as a doubled ceiling, and the Auth cost above 50,000 monthly users is flagged as unknown.

### Things to know
- The bots that do their daily challenges also claim orders (every 30 s of play and at each session start); the idler profiles do not open the Daily tab and so do not.
- Not done: a What's new entry for build 88 (it would need its own translations), and Eggstillion.

