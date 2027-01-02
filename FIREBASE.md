# Communes online: the Firebase plan (Stage 2)

Stage 1 is in the game now. The whole feature runs on the phone, and the other team members are practice farmers worked out from the clock (`js/commune.js`, the `service` object). Stage 2 swaps `service` for Firebase so the teams are real players. The rules, the screens and the save format stay the same.

## What the owner sets up (after the Play organisation account)
1. Create a Firebase project and add the Android app (package name from `capacitor.config.json`). Put `google-services.json` in `android/app/`. It identifies the app and is not a secret, but keep it out of public posts.
2. **Billing: Blaze (pay as you go).** Cloud Functions need it. At launch size it should stay inside the free allowance (50,000 Firestore reads and 20,000 writes a day, 2 million function calls a month). Set a budget alert at A$10 a month.
3. **Firestore** in Native mode, region `australia-southeast1` (Sydney).
4. **Authentication:** turn on *Play Games* sign-in, with *Anonymous* as the fallback. Link it to the Play Games project from `store/PLAY-FORMS.md`.
5. **App Check** with Play Integrity, so only the real app can call the functions.

## Data (Firestore)
- `players/{uid}`: public name (made up, or picked by the player and filtered), look, the worn pet, its rarity and its name, home farm number, the team, last seen, and this week's potatoes with the time of the last report.
- `teams/{teamId}`: week number, member uids (4 to 6), the target, the total so far, and the free and paid boost counts per member per day.
- `teams/{teamId}/events/{id}`: boosts sent, votes, joins and leaves (kept 2 weeks).
- `reports/{reportId}`: a name report: the reported uid, the reporter's uid, which name (player or pet), the name as it was, and the time. Kept 90 days.
- Nothing else. No chat; the only typed text is the public name and pet names, both filtered.

## Cloud Functions (all writes go through these; the rules let clients read their own team only)
- `join`: finds a team that has room and whose farm numbers are mixed: one member below the player's farm, one near it and one above it if it can, otherwise the team with the most room. If none fits, it starts a new team.
- `report`: the game sends its potatoes total every few minutes while the player is on the Commune farm. The function rejects totals that are impossible for the time since the last report, given the farm level and skills reported. It caps each player's counted share at 40% of the target.
- `sendBoost`: checks the daily limits (1 free, 5 paid) and takes the skill coins from the player's next report. Coins stay on the phone, so the function records the spend and the phone settles it.
- `vote`: opens from day 3 of the week (AEST). It passes when most of the other members say yes, and it fills the place from the waiting players.
- `weekly` (scheduled Monday 00:00 AEST): settles every team, marks the winners (each phone collects its DNA Boost or Hybridisation pick the next time it opens), resets the weekly totals and tops teams back up to 6.
- `deleteAccount`: deletes `players/{uid}`, removes the player from their team and deletes the Auth user. The game calls it from Settings → Danger zone, and the support email deletion uses the same function.
- `cleanup` (daily): deletes accounts not seen for 8 weeks and events older than 2 weeks.

## The game side
- The new `service` in `js/commune.js` makes the same calls: `join`, `members`, `sendBoost`, `vote`, `leave`, `deleteAccount`. While the phone is offline, it keeps using the last team snapshot and sends its total when it is back online.
- `memberEggs`/`memberPots` reads the reported totals instead of the play-style curves. The practice-member code stays for testing.
- Remove the "practice farmers" note in the menu once the teams are real.

## Names, pets and reports (2 Jan)
The game now lets players pick the name others see, and name their pets. Both go through `js/namecheck.js` on the phone (ten languages, look-alike letters, spaced-out letters, web addresses and long numbers). The server has to check them too, because a changed app could skip the phone's check:
- `setName` (Cloud Function): takes the public name and the worn pet's name, runs the same `checkName` from `js/namecheck.js` (it has no DOM, so it runs in Node as it is), and stores them on `players/{uid}` only if they pass. Rules: clients can't write `name` or `petName` directly. Rate limit: 10 changes a day.
- `reportName` (Cloud Function): a member reports another member of the same team. Writes `reports/{id}` once per reporter and name. When 3 different players report the same name, the function replaces it with a made-up one (`publicName` in the game's commune file) and sets `nameHidden` on the player, so it stops showing for everyone; the player sees a note to pick a new name.
- The owner reviews reports in the Firebase console (Firestore → `reports`). To remove a name by hand, set `nameHidden: true` on `players/{uid}`. Add new words with `node tools/badwords.mjs add <word>` and redeploy the functions.
- The phone already hides a reported name for the player who reported it (`s.reported`), so Stage 2 only needs to send the report.
- `report` (the potatoes total) also sends the team pet bonus inputs: each member's worn pet and its rarity. The bonus is 1% for a normal pet, 2% rare, 3% legendary and 5% mythical (Treats can upgrade a pet), added up for the whole team and applied to everyone's Commune farm (`teamPetBonus`). The function should read the pets from `players/` rather than trust the phone.

## Before launch
- Update the Data safety form with the Communes rows already in `store/PLAY-FORMS.md`, and add the account deletion web link.
- The privacy policy already describes Communes and Firebase (in this repo and on the website). Check it again against the final build.
- Test with 6 phones or emulators: joining, a full week, votes, deleting an account partway through the week, and going offline.

## Leaderboards, friends and visiting (3 Jan)
The weekly boards, friend codes, visiting farms, community objectives and personal-best competitions are designed in `MULTIPLAYER.md` (same Firebase project, same region, same name filter and reports). Until they exist the game labels its computer rivals as practice players.
