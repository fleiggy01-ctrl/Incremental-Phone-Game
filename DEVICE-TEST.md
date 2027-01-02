# Testing on a real Android phone

Some things can only be checked on a phone: touch, vibration, the back button, rotation and
speed. This list takes about 15 minutes.

## Install the test build

1. Open the repository on GitHub, then **Actions**, then the newest green **Android build** run on `main`.
2. Under **Artifacts**, download **spudillion-debug-apk** (a zip with `app-debug.apk` inside).
3. On the phone, open the zip, tap `app-debug.apk` and allow installing from this source when asked.
   It installs like any other app and can be uninstalled the same way.

## Touch
- [ ] Tap Buy once: it buys exactly one.
- [ ] Hold Buy: after about half a second it keeps buying, faster and faster, and stops when the money runs out. Letting go does not buy one more.
- [ ] Start a hold on a Buy button and drag up to scroll: the list scrolls and nothing more is bought.
- [ ] Hold an upgrade's name (not its button): the details popup opens. Scrolling over a name does not open it.
- [ ] Tune-up and Learn (Skills) hold the same way.

## Vibration (Settings > Vibration: on)
- [ ] Tabs and x1/x10/Max: a very light tick.
- [ ] A purchase: a medium buzz.
- [ ] A purchase you can't afford: a soft double buzz.
- [ ] A new tool, a new farm or an achievement: a firmer pattern.
- [ ] Vibration: off silences all of them.

## Back button
- [ ] Closes the open popup, then the open panel, then leaves the game (it stays in the background).
- [ ] Settings > Save backup: back returns to Settings.
- [ ] Me > My stats: back closes it.

## Leaving and coming back
- [ ] Start a Golden Rush, go to the home screen for a minute, come back: the rush carries on with the same time left.
- [ ] The music fades out when leaving and fades back in on return.

## First return, first pet and farming story (build 87)
- [ ] Force-stop the app (swipe it away), wait more than 5 minutes, open it again (a cold start): Welcome back shows. Before the Hired Hauler it pays potatoes and cash (up to 2 hours' worth, at half the Hauler's rate) and says the Hauler pays double.
- [ ] With no tools yet, away for 10 minutes: Welcome back still shows, says how long you were away and to buy a Pitchfork in the Tools tab. Away for 2 minutes: no popup.
- [ ] Press Home and come back within a minute: no popup. Two returns before the popup is dismissed make one popup, not two.
- [ ] With the Android Watch an ad button (after a paying return): "collect x2" doubles the cash shown.
- [ ] Upgrades tab, with a tool and no Hauler: a "Saving for the Hired Hauler: $... / $1.50K" row with a bar at the top, gone once you can afford it (then the Hauler row says Suggested and the Upgrades tab blinks).
- [ ] New farm: the Next goal bar reads "Pick 1,000 potatoes in total" with "Reward: your first pet!" under it. At 1,000 potatoes a "New pet: Brown dog!" message appears and the Pets menu lists it. Reaching farm 2 no longer brings it. A save that already had the Brown dog keeps it.
- [ ] Me > My stats > "Your farming story" lists the first-upgrade, first-tool, Hauler, first-pet, farm 2, farm 5, Replant, pet game and Fair times (an old save shows "Earlier" for what it had already done), plus returns and rewards collected.
- [ ] Settings > Send feedback: the email body ends with one "Your farming story (min): ..." line. Nothing is sent until you press Send.

## Phone on its side
- [ ] Rotate to landscape: the tabs move to a column on the right, the farm fills the middle.
- [ ] Open a panel: it sits beside the farm. Nothing is hidden under the camera cut-out or the navigation bar.
- [ ] The title screen fits: logo, Play and the copyright line don't overlap.
- [ ] Rotate back: everything returns to normal.

## TalkBack (Android's screen reader, Settings > Accessibility)
- [ ] The mute, settings and close (X) buttons are read out by name, in the game's language.
- [ ] The colour swatches in Me read their name and whether they're picked.

## Reminders (Settings > Reminders)
- [ ] Turning them on asks Android for permission. Saying no leaves them off with a message.
- [ ] With them on, leave the game with tools running: a "Your basket is full" reminder arrives about when the basket fills (never between 21:00 and 8:00). Opening the game clears any waiting reminders.
- [ ] The reminder's small icon in the status bar is the potato's outline.

## Speed on an older phone
- [ ] Play for 5 minutes with tools running: the farm stays smooth and the phone doesn't get hot.
- [ ] Settings > Battery saver: on still looks smooth.
- [ ] At night (or set the phone's clock to 22:00), the fireflies and lit windows don't make it stutter.

Send Kiro anything that looks wrong, with the phone model.

## Communes (about 3 minutes, needs farm 5)
- [ ] Tap the button at the left of the bar above the farm. The panel slides down over the whole farm, and the farm stays the same size. Tap it again and the panel closes.
- [ ] Join a Commune. Four players show, and the week's goal bar fills as the members' potatoes come in.
- [ ] **Go there**. The bar above the farm turns blue and the farm starts at 1. Collect some potatoes: "your potatoes this week" goes up. **Back to my farm** brings your own farm back exactly as you left it.
- [ ] **Boost** a member: the free boost works once, then it asks for skill coins.
- [ ] **Visit** a member: their farmer and farm show, and the "Visiting ..." bar with **Back** sits where the haul bar is (the farmhouse is not covered). Their farmer walks to the farmhouse at the slow starting pace with no "+$" over it. Tapping an animal shows a heart and its sound only. None of your own farm's sounds play (no haul chime), only music. **Back** (or the phone's back button) returns, and your cash has kept going up at your normal speed.
- [ ] Settings → Danger zone → **Delete Commune account**: after you confirm, you are out of the Commune and your farms are unchanged.
- [ ] The Commune menu says how many more minutes to farm on the Commune farm this week to share the prize, and the number goes down while you play there.
- [ ] **Boost** → **Potato Sack** with enough Skill Coins: "You sent ... a Potato Sack!" and the coins go down.
- [ ] An achievement earned while the Commune menu is open (or while visiting) only slides in after you close it.

## Fixes from the 31 Dec audit (about 5 minutes)
- [ ] With the Hired Hauler and some tools, tap the field quickly while the farmer is hauling: every tap digs, shows the potatoes and a green "+$", and no "Your farmer is off hauling" message appears.
- [ ] Before the Hired Hauler (new farm): a full basket still says "Basket full, mate! Haul it to the storehouse." (build 88 wording)
- [ ] Tap a golden potato, press Home during the Golden Rush, come back a few minutes later: the away cash is the normal amount, and the rush carries on with the time it had left.
- [ ] Claim the daily gift, set the phone's date back a day and reopen: no new gift, challenges or ads. Set the date back to today.
- [ ] Signed in to Play Games: Settings → Reset all progress. After the restart the fresh farm stays (the old farm is not offered back).

## Coin balance (1 Jan)
- [ ] Dig until a hidden Skill Coin pays cash instead (after 20 hidden coins in a day). One message explains it, later finds just show "+$". The next day they pay coins again.
- [ ] A daily challenge never pays more than 12 Skill Coins, even on a high farm with a long streak and Daily Grind.
- [ ] Shop → Coins: six Skill Coin packs, 55 / 120 / 350 / 760 / 1650 / 4500, at A$1.49 / 2.99 / 7.99 / 15.99 / 32.99 / 79.99 (each 10% off the first time), with the Play prices shown on the buttons.

## Smaller fixes (1 Jan)
- [ ] Start a rewarded ad and close it before the end: the message says to watch the whole ad (not "could not play"), and no reward is given.
- [ ] Watch the Golden Rush ad just as the rush ends: "The Golden Rush ended before the ad finished, so this ad did not count", and today's ads left stays the same.
- [ ] On the Commune farm, Maps → Replant says "Go back to your own farm to Replant". Reaching Commune farm 10 does not ask for a review.
- [ ] In a Commune, Reset all progress: the Commune menu still shows your group with **Leave**.

## Collection day (1 Jan)
- [ ] Monday to Saturday the Commune menu says "Farming ends in …". At Saturday midnight (AEST) the week's result pops up and you are moved back to your own farm.
- [ ] On Sunday the menu says "Collection day", the Commune farm can't be entered, there are no Boost or Vote buttons, and a won Hybridisation can be picked.
- [ ] On Monday a fresh Commune farm opens.

## More looks (1 Jan)
- [ ] Me → Extras: "In your hand" (pitchfork, shovel, rake, watering can, lantern, sunflower) and "Pet" (dogs and cats, plus shop pets). The held item shows in the farmer's left hand all the time; the basket is in the other hand.
- [ ] A pet follows the farmer on the farm.
- [ ] Shop: costumes are A$4.99 (Scarecrow, Ninja, Firefighter and Superhero are new), single items A$1.49, six exotic pets A$1.49.

## Pets, names and Legend skills (2 Jan)
- [ ] The paw button at the right of the farm bar drops the Pets menu down over the farm, like the Commune menu (only one of them is open at a time; Back closes it). It shows the worn pet with its rarity, level and XP bar. Tap the pencil to name it; a rude name is refused, a friendly one is kept. Renaming later costs 1 pet skill point.
- [ ] Play Vole Patrol: a 3-2-1 countdown, then voles pop out of the field for 40 seconds. Tap their heads; the pet jumps to where you tap. Voles left alone take a potato (the count at the top). The bottom tabs are faded and no popups or messages appear until the game ends.
- [ ] The result popup shows the score and the XP. Only the first 5 games a day give XP. Letting 10 voles get away ends the game early with half XP.
- [ ] Learn a pet skill with a skill point. Its effect works only while that pet is worn.
- [ ] Commune menu: pick your name (pencil next to "You"). Other members show their pet's name, and the flag button reports a name (it is hidden for you at once).
- [ ] Shop → Items: four mythical pets (Dragon, Phoenix, Pegasus, Unicorn) at A$2.99. Themes are A$7.49; seasonal packs A$8.99 with a mythical pet inside.
- [ ] Pick a pet in the Pets menu (Your pets → Wear). Pets are no longer in Me → Extras. "More pets" lists the ones still to get, and how.
- [ ] Skill Tree → Legend: three new skills (Legendary Luck, Legendary Rush, Legendary Stride) after the first Replant.

## Pet art and wandering (2 Jan)
- [ ] Pets are drawn with twice the pixels (16x14). Check the Fox Cub, Panda, Red Panda, Pegasus and Unicorn in the Pets menu.
- [ ] The worn pet wanders the open grass on its own, stops now and then, and hops with a heart when tapped. It no longer walks glued to the farmer.

## Held items (2 Jan)
- [ ] Wear a pitchfork (Me → Extras → In your hand). It stays visible while you play, always in the hand on the left; the basket stays in the other hand.

## Pets stay (2 Jan)
- [ ] The Brown dog unlocks when you reach farm 2, with a "New pet" message. Every unlocked pet is listed in the Pets menu under Your pets.
- [ ] Pets stay unlocked for good, also after Reset all progress.

## Harvest Fair and the Fair Pass (needs the Play test build and a licence-tester account; the first season opens Mon 4 Jan 2027)
- [ ] Daily tab > Fair: the week's theme and 3 tasks, the tier bar, the pass card and the two rows of rewards all fit at 1x, 1.15x and 1.3x text size, in portrait and landscape.
- [ ] Before Mon 4 Jan 2027 (or with the phone date earlier): the Fair says when the first season starts and the Store's pass button is greyed.
- [ ] Finish a daily challenge, open the daily gift and play a Vole Patrol game: Ribbons go up by 12, 30 and 6. Watch a rewarded ad: no Ribbons.
- [ ] A tier you reach has a gold tap target; tapping it gives the reward once. "Claim all" claims every free tier. The Daily tab shows a red dot while something can be claimed.
- [ ] Shop > Coins > Fair Pass > Buy (A$4.99, test card): the pass is owned straight away, the pass row can be claimed for every tier already reached, and 5 Skill Coins arrive per tier (plus a Mysterious Pet Treat on tiers 3, 6, 9 ... 30). Reopen the game: still owned.
- [ ] Pets menu (paw button): the Mysterious Pet Treats line shows your Treats. With 2 Treats a Normal pet upgrades to Rare (confirm popup, banner); with too few the button is greyed and says "From the Fair Pass". A Mythical pet (Dragon etc.) glows, and its skills go past level 10 for 1 Treat a level. Reset all progress and a Replant keep the Treats and the upgrades.
- [ ] Clear the app's data, reopen and sign in again (or Settings > Restore purchases): the pass comes back for this season only, and is not credited twice (Skill Coins do not change).
- [ ] Settings > Reset all progress: the Ribbons, earned season looks and the pass are still there; Heirloom Potatoes are gone. The Reset popup says so.
- [ ] Me tab: a look earned in the Fair shows up (hair colour, clothing dye, hat, scarf, farm theme) and can be worn. Unearned season looks are not listed.
- [ ] Change the phone date to the first Monday of the next season (AEST): on opening, one popup lists what was given automatically. Change the phone date back: the Fair does not go back.
- [ ] Cloud save on two phones: claim a tier on phone A, open the game on phone B (older save): B keeps the higher Ribbons and both phones' claims.
- [ ] No popup appears during a Vole Patrol game; messages about the Fair and heirlooms wait until it ends.

## Harvest Fair tier 5 (build 87)
- [ ] Fair tab, free row: tier 5 now gives 5 Skill Coins and the season's pennant (a flag on a pole, in the season's colours). Claim it, then Me > Farmer > In your hand: it is listed and can be held. The season's looks list shows it first ("Tier 5"); the hair colour (tier 15) and dye (tier 30) are unchanged.

## Heirloom Potatoes
- [ ] Maps tab: the Heirloom Potatoes card (from farm 6) opens the collection: 6 sets of 4, found ones in colour with their name, the rest dark with ???.
- [ ] From farm 20 (or after the first Replant) an heirloom turns up now and then while digging or with tools running (at most one a day): sparkle, a sound and a message. Keep digging all evening: no second one the same day.
- [ ] A duplicate gives Seed Potatoes (3 Skill Coins before the first Replant). Completing a set shows a popup.
- [ ] Starter set (build 87): from farm 8 (before the first Replant) only the 4 Purple Patch potatoes turn up, each one new, about one every few days. The Maps card says "A starter set ... from farm 8" before that, and the collection labels Purple Patch "Starter set: found from farm 8". The other 20 stay dark until farm 20 or the first Replant.

## Guided first Replant (a save that has never Replanted, farm 15 or later, 1000+ seeds on offer)
- [ ] One popup offers the Replant with the seed count. "Show me" pulses the Maps tab, then the Replant button. "Not now" never asks again.
- [ ] After the first Replant a tip says the Seed Potatoes work by themselves.

## Orders, practice labels and the Aussie text (build 88)
- [ ] Reach farm 2 (or use a save on farm 2+): a message says the village shops have an order, once. Daily tab > Orders (5 sub-tabs: Gift, Challenges, Fair, Orders, Achievements; the labels fit at 320 px wide, also in German).
- [ ] The Orders tab shows up to 3 orders (Greengrocer, Chip shop, School canteen), each with a bar, the reward and "Ends in ...". Dig and pick: all orders fill together. A filled order turns the Claim button gold and the Daily tab gets a "!" dot.
- [ ] Claim an order: Skill Coins, minutes of earnings or x2 cash for 10 to 15 minutes arrive. The first 3 claims of the day also add 6 Ribbons each in the Fair tab (check the Ribbons before and after). After 6 Skill Coins in a day, a coin order pays cash instead.
- [ ] Leave an order alone for 24 hours (or set the phone a day ahead, then back): it turns grey with "Ran out of time. No penalty...", and "Clear" removes it. Nothing is taken. A filled order never runs out.
- [ ] Close the game for 6+ hours: on return the board is full (3), not more. Picked potatoes while away (time away pay) count towards existing orders.
- [ ] Join a Commune and swap to the Commune farm: potatoes there still fill the orders; the orders stay when you swap back. Reset all progress clears the board.
- [ ] Orders are never shown with an ad or a purchase button. Nothing about them is sent anywhere (Settings > Save to cloud only carries the save as before).
- [ ] Top 100 (Ranks tab): a blue header says "Practice rivals: computer farmers on your phone". Commune members each show a small "practice" tag under their farm line (no clipped text at 320 px).
- [ ] Australian text: Tools tab descriptions ("A trusty fork, mate..."), the travelling merchant's pitch and buttons ("No worries, thanks"), "Crikey, a golden potato!", and the achievement names (Tough as Boots, Sharp Eyes, A Fair Dinkum Week, Shed Full of Gear, Billion-Spud Legend). Switch to German and Japanese and check the same places read naturally and nothing is cut off. Full list: AUSSIE-TEXT.md.

