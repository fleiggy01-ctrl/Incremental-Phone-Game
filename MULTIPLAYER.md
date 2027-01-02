# Real multiplayer for Spudillion: design (build 88, nothing built)

This is a plan, not code. It covers weekly leaderboards, friend codes, visiting farms, community objectives and personal-best competitions. It builds on `FIREBASE.md` (Communes online), which already decides the Firebase project, the Sydney region, Play Games sign-in with App Check and the Cloud Functions style. Nothing here starts until the D-U-N-S number, the Play organisation account and the Firebase project exist.

Until then the game labels its computer players as practice players (build 88): the Top 100 board says "Practice rivals: computer farmers on your phone", and Commune members carry a "practice" tag. The labels stay for every computer player after launch, so real and practice players can share a board honestly.

## Rules that do not change
- All ages. No chat, no free text between players. The only text other players see is the farmer name and pet names, both through `js/namecheck.js`.
- Everything online is opt-in. Nothing is sent until the player taps "Go online" (one switch, off by default, in Settings). Turning it off stops all sending. "Delete my online data" removes everything (see Privacy).
- Minimal data: the fields listed below and nothing else. No location, no contacts, no advertising ID, no analytics added for these features.
- Purchases stay optional, no feature is sold, and rewarded ads are never part of any of these.
- The game works the same offline. Every online screen shows the last data it had, and says so.

## What each feature is

| Feature | What the player sees | Spudillion flavour |
|---|---|---|
| Weekly leaderboard | Top 100 for the week (Monday 00:00 AEST), the player's rank and the 5 players around them. Potatoes picked that week on the home farm, so Commune potatoes never count. | Discovery: a second board, "Furthest new farm this week" (the highest farm reached for the first time that week). |
| Friend codes | A code like `K7Q2-MX4D`. Enter a friend's code and you see each other's public card. Up to 30 friends. | A friend's card shows the farmer, the worn pet and the heirlooms found (x/24). |
| Visiting farms | Tap a friend to visit their farm as a snapshot (their farm, house, pet and look) with Visit pats, like visiting a Commune member today. | Exploration: you can see which farm number and farmhouse steps they have reached. |
| Community objectives | A weekly goal the whole valley works on together (for example "Dig 1 trillion potatoes"). Players who dug at least 1,000 potatoes that week get the reward when it is met. Never a loss if it is missed. | One small cosmetic or a few Skill Coins, the same for everyone. |
| Personal-best competitions | A weekly pet-game challenge (for example best Vole Patrol score). Scores are compared with your own best and with friends, not with strangers. | Uses the existing `petBest` scores. |

## Data (Firestore, region australia-southeast1)
All documents are small and written only by Cloud Functions.
- `players/{uid}` (private to the player): `createdAt`, `lastSeen`, `optIn`, `friendCode`, `blocked[]`, `flags` (server only: `shadow`, `nameHidden`), `schema`.
- `public/{uid}` (readable by signed-in players): `name`, `look` (the same compact look the Commune uses), `pet` (species, rarity, filtered name), `farm` (home farm number), `seeds` tier (a bucket, not the exact number), `heirlooms` count, `updated`.
- `farms/{uid}` (readable by friends): a snapshot for visiting: farm number, farmhouse steps, tools owned (counts), upgrade levels for the look of the farm. About 2 KB. Written at most once an hour.
- `boards/{weekId}/entries/{uid}`: `potatoes`, `farmBest`, `updated`. One per player per week.
- `boards/{weekId}/top`: one document holding the top 100 (name, potatoes, look). Rebuilt by a scheduled function every 10 minutes. Phones read this one document, never the entries.
- `friends/{uid}/list/{otherUid}`: `since`. Two documents per friendship (one for each side).
- `community/{weekId}`: `goal`, `total` kept as 10 shards (`shards/0..9`) so many players can add at once, `done`.
- `contests/{weekId}/entries/{uid}`: `game`, `score`, `updated`.
- `reports/{id}` and the name rules: exactly as in `FIREBASE.md`.
- Kept for: entries 8 weeks, `reports` 90 days, accounts not seen for 8 weeks (`cleanup` function, as in `FIREBASE.md`).

## Cloud Functions
- `goOnline`: creates `players/{uid}` and `public/{uid}`, makes the friend code. Runs `checkName` on the name. Needs App Check.
- `submitScore` (phone calls it at most every 10 minutes while the game is open and the value changed): `{ week, potatoes (this week, home farm), farmBest, build }`. The server applies the cheating checks below and writes the entry.
- `setPublic`: name, look, pet, heirloom count. Name and pet names go through `checkName`.
- `addFriend(code)`, `removeFriend`, `block(uid)`. A code is 8 characters from an alphabet without look-alike letters and vowels (so it never spells a word). A code can be reset by the player.
- `getFarm(uid)`: friends only. Returns the snapshot.
- `addCommunity({ week, picked })`: adds to one random shard, at most once every 10 minutes per player, at most the potatoes the checks allow.
- `submitContest`.
- `weekly` (Monday 00:00 AEST): closes the week, writes the winners' tokens, rolls the board.
- `reportName`, `deleteAccount`, `cleanup`: as in `FIREBASE.md`.

## Security rules (sketch)
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function signedIn() { return request.auth != null; }
    match /players/{uid}   { allow read: if signedIn() && request.auth.uid == uid; allow write: if false; }
    match /public/{uid}    { allow read: if signedIn(); allow write: if false; }
    match /farms/{uid}     { allow read: if signedIn() && (request.auth.uid == uid ||
                               exists(/databases/$(db)/documents/friends/$(uid)/list/$(request.auth.uid))); allow write: if false; }
    match /boards/{week}/top          { allow read: if signedIn(); allow write: if false; }
    match /boards/{week}/entries/{u}  { allow read: if false; allow write: if false; }
    match /friends/{uid}/list/{o}     { allow read: if signedIn() && request.auth.uid == uid; allow write: if false; }
    match /community/{week}           { allow read: if signedIn(); allow write: if false; }
    match /{document=**}              { allow read, write: if false; }
  }
}
```
Every write goes through a function, so a modified app cannot write a score, a name or a friend link. The `exists()` rule costs one extra read per farm visit, which is counted in the cost table. App Check (Play Integrity) is required on every function and on reads.

## Cheating checks (building on the number checks the game already has)
The game already cleans every number it loads (`validate()` in `js/state.js`, `cleanFair`, `cleanOrders`, the Commune `report` check in `FIREBASE.md` that rejects totals impossible for the time since the last report). Online adds, on the server:
1. **Rate ceiling.** `js/state.js` has no DOM, so the same rules run in Node. The phone sends its build (farm, tools, upgrades, skills, seeds, hybridisations, pet bonus). The function runs `recalc()` on that build and gets the highest possible potatoes per second, then accepts at most `ceiling x time since the last report` plus one away-time payout (the 8-hour cap plus Long Nap, at the away rate).
2. **The build itself must be plausible.** Levels may only rise between reports except across a Replant (`replants` goes up and the run totals reset). Total spent on the build, using `upgCost`, `toolCost` and `skillCost`, may not be above the potatoes and coins the player could have earned in the time since the account was made at the ceiling rate.
3. **Monotonic and smooth.** `total` never goes down, a week's potatoes never go down, and a jump larger than 3x the player's own best day is held back and checked by hand.
4. **Rate limits.** `submitScore` once every 10 minutes per player, `addFriend` 20 a day, a new code attempt 5 a minute (so codes cannot be guessed; 8 characters from 30 is 6.5 x 10^11 codes).
5. **Clock.** The server time is used for the week and for elapsed time. The phone's clock is only a hint (the game already ignores a clock set back, `maxNow`).
6. **Shadow flag, not a ban.** A player who fails a check keeps playing. Their entries are left out of the boards and the objective, and nothing tells them. The owner can clear the flag.
7. **Tolerance.** A bug must not flag honest players: checks 1 to 3 get 25% headroom, and the first month runs in "log only" mode so the numbers can be tuned on real data before anything is hidden.

## Moderation
- Names and pet names: `checkName` on the phone for feedback and again in the function (the same file runs in Node). A name that passes can still be reported.
- Reports: a player who sees a name (board, friend card, visit) can report it. Three different reporters hide it and send the player a friendly reset (as in `FIREBASE.md`). The owner reviews `reports` in the Firebase console and can set `nameHidden`.
- A player can block another player. A blocked player disappears from the friend list, from visits and from "the 5 around you".
- There is no chat, no messages, no photos and no free text, so there is nothing else to review. Visiting only shows a snapshot.
- Hard limits for children: friend codes are shared by the player outside the game (it never shows a list of strangers to add); the boards show a name, a look and a number.
- Counts to watch: reports per 1,000 players a week, names hidden, players shadow-flagged.

## Privacy and the Play Data safety form
New data, all tied to an anonymous Firebase user id (or the Play Games id if the player signs in):
- name the player picked, farmer look, pet and pet name, farm number, heirlooms found, weekly potatoes, the farm snapshot, friend list, contest scores.
- Device or other IDs: none added (App Check sends an attestation token).
Changes to make:
- **Privacy policy** (`privacy.html` here and on the website): a new section "Online play (optional)" that lists the fields above, says they are sent only after the player switches "Go online" on, who can see them (name, look, pet, farm number and potatoes this week: all signed-in players; the farm snapshot: friends only), how long they are kept (8 weeks after last play), and how to delete them. Remove "Communes will be optional" wording only when Communes go online too.
- **Data safety form:** App activity (in-app actions: potatoes, farm), Personal info (name: the player's chosen game name, not a real name), App info (User IDs). Collected: yes, optional. Shared: no (Google Firebase is a service provider). Encrypted in transit: yes. Deletion: yes, in the app and through a web link.
- **Children.** The game is for all ages. Before launch the owner should decide, with advice, how this fits the Play Families policy, COPPA and Australia's Children's Online Privacy Code. The safest version keeps every online feature off until a parent-style gate is passed ("Ask a grown-up to switch this on"), with no friend codes shown until then.
- The existing "Reset all progress" does not touch online data. Add the same "Delete my online data" button beside it, which calls `deleteAccount`.

## Firebase cost estimates
Assumptions: monthly players = the number in the table, 25% play on a given day (DAU), and per active day each player does about 55 document reads (3 board views, 20 friend cards twice, 3 visits, 2 community reads, a few config reads), 12 writes (6 score submits, 1 farm snapshot, 3 community shards, contest and friend changes) and 12 function calls. The top-100 rebuild reads 100 documents every 10 minutes, whatever the player count (14,400 reads a day). Egress is about 55 KB per active day.

Prices used (firebase.google.com/pricing and cloud.google.com/firestore/pricing, read on the day of writing): free each day 50,000 reads, 20,000 writes; reads $0.03 and writes $0.09 per 100,000 beyond that (the Iowa rates: **Sydney is dearer; I could not read its rates from the page, so every figure below is shown as Iowa rate and as double, a ceiling**); functions free 2 million calls a month then $0.40 per million; outbound data free 10 GiB a month then $0.12 to $0.19 per GiB (Australia is $0.19).

| Players a month | Reads a day | Writes a day | Calls a month | Egress a month | Estimated cost a month |
|---|---|---|---|---|---|
| 1,000 | 28,000 | 3,000 | 90,000 | 0.4 GB | **$0** (inside the free allowance) |
| 10,000 | 152,000 | 30,000 | 0.9 million | 4 GB | **about $1.5** ($1.2 reads and writes; up to $3 at double rates) |
| 100,000 | 1.4 million | 300,000 | 9 million | 41 GB | **about $35 to $70**: reads $12, writes $8, functions $3, compute and logging about $5, egress $5 to $8, doubled for Sydney |

Authentication is the unknown at 100,000: it is free to 50,000 monthly active users and above that falls under Identity Platform pricing ("Then Google Cloud pricing" on the Firebase page). If anonymous users are billed, the second 50,000 could add a few hundred dollars a month. Check before 50,000 players, and test whether Play Games sign-in avoids it. Set a budget alert at $20 and $60 from day one. The top-100 rebuild and the friend-card reads are the levers: a 30-minute rebuild and friend cards cached for an hour would cut reads by about half.

## Build order
Each step ships on its own behind the "Go online" switch and can be stopped there.
1. **Accounts and deletion.** Firebase project, Auth, App Check, `goOnline`, `deleteAccount`, the switch and the delete button, privacy policy and Data safety form. Exit: a test phone can go online and be deleted, and the policy text matches.
2. **Public card and weekly board.** `setPublic`, `submitScore` (log-only checks), `weekly`, the `top` document. The Top 100 screen reads it. While there are fewer than 100 real players, the game fills the board with practice rivals, each still labelled. Exit: board correct for 50 test players; checks logged for 2 weeks.
3. **Turn on the cheating checks.** Tune the headroom from the log. Exit: no honest test account flagged over 2 weeks.
4. **Friend codes and the friends list.** `addFriend`, `removeFriend`, `block`, friend cards. Exit: rate limits and block tested.
5. **Visiting farms.** `farms/{uid}` snapshot and the visit screen (reuses the Commune visit view).
6. **Community objectives.** Shards, `addCommunity`, a weekly goal set from the median weekly total so it is met most weeks.
7. **Personal-best competitions.** Reuse `petBest`; compare with yourself and friends only.
8. **Review.** Costs against the table, reports per 1,000 players, flagged players. Only then consider a "Top 100 of your friends" view or bigger prizes.
