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
| P1-1 | Worthwhile first return: Welcome-back even when the basket is full; Spudillion pays a small away rate before the Hauler | Spud (popup in Egg too) | S–M | – | Early pacing speeds up; check the Hauler still matters | 2 h at minute 10 pays ≥ $20k; popup always shows; 30-day tables within ±2 farms |
| P1-2 | "Save for the Hired Hauler" guidance | Spud | S | – | Nudge text needs 9 translations | Casual-sensible Hauler ≤ 12 min (from 12.8); random casual ≤ 18 |
| P1-3 | Keep the Egg Collector (and later the Auto Hatchery) through new farms | Egg | S | – | Generation perk "Heirloom Hatchery" loses value, so retune it | No empty return after farm 2; day-28 farms within ±1 |
| P1-4 | First pet earlier, or a teaser | both | S | Your decision | Changes an earlier decision | Pet or teaser seen by minute 5 |
| P1-5 | Analytics option 1 (and 2 if wanted) | both | S | Play Console (D-U-N-S) | None for option 1 | Journey shown in My stats (option 2) |
| P2-1 | Season: a free look at tier 5; keep the rest | both | S | – | Slight pass value shift | Casual sees a season cosmetic in week 1 |
| P2-2 | Starter set of heirlooms/breeds earlier (Spudillion farm ~10 or first Replant; Eggstillion farm ~12), rare ones stay late | both | M | – | Bonuses stack earlier, so retune them | Casual finds ≥ 1 by day 14; hardcore completion date moves ≤ 10% |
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
