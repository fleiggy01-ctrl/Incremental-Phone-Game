# Play Console forms: the answers for Spudillion

Every app has to fill in the **App content** forms before it can be published
(Play Console → your app → **Policy and programs → App content**). This sheet gives the answer to
each question, in the order the forms ask them, based on what the game actually does (the code in
this repository and `privacy.html`). If the game changes how it handles data, update this sheet and
the privacy policy together.

Facts these answers rest on:
- No accounts, no sign-up, no names or emails asked for. The farmer's name is typed by the player and stays in the save.
- The studio runs no servers. Saves stay on the phone, plus the player's own Google Play Games account if they turn on cloud saves.
- **Google AdMob**: rewarded ads only, and only after the player taps **Watch**. Non-personalised ads are requested, and the advertising ID permission is removed from the app (`AD_ID` with `tools:node="remove"`). Consent comes through Google's UMP form.
- **RevenueCat**: purchase verification, set up anonymously (a random app user ID, no profile attributes, no advertising ID, no analytics).
- **Google Play Games Services**: optional sign-in for cloud saves.
- Permissions: `INTERNET`, `VIBRATE`, Google Play billing, and for the optional reminders `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` (so reminders survive a restart) and `WAKE_LOCK`. Exact alarms are removed (`SCHEDULE_EXACT_ALARM` with `tools:node="remove"`). Reminders are scheduled on the phone and send no data, so the Data safety answers don't change.
- **Send feedback** opens the player's own email app. The game itself sends nothing.

---

## 1. Privacy policy
`https://bustedpluggerstudios.com/spudillion/privacy.html`

## 2. App access
**All functionality is available without special access.** (No login is needed. Cloud saves use the reviewer's own Play Games account if they choose to.)

## 3. Ads
**Yes, my app contains ads.** (Rewarded ads that the player opts into. The listing will show "Contains ads".)

## 4. Content rating (IARC questionnaire)
- Email for the rating authority: support@bustedpluggerstudios.com
- Category: **Game**
- Violence, blood, fear or horror: **No** to every question.
- Sexuality, nudity, crude humour: **No**.
- Language (swearing): **No**.
- Controlled substances (drugs, alcohol, tobacco): **No**.
- Gambling or simulated gambling: **No**. There are no random paid rewards, no loot boxes and no casino games. The daily shop is a fixed rotation that shows its prices.
- Does the app let users interact or exchange content with other users (chat, sharing)? **Yes, names only** (from the Commune launch, Stage 2). Players in a Commune team see each other's public name and pet name. A typed name must pass the name filter (`js/namecheck.js`, ten languages, checked again on the server), there is no chat or other free text, and every name can be reported from the Commune menu (reported names are hidden at once for the reporter and reviewed). Until Stage 2 goes live the team members are computer players on the phone and nothing is exchanged.
- Does it share the user's current physical location with other users? **No**.
- Does it allow users to buy digital goods? **Yes**.
- Does it contain unrestricted internet access or a web browser? **No**. The only links open the studio's own help and privacy pages and an email to support.

Expected result: **Everyone / PEGI 3 / USK 0**, with the "In-app purchases" notice (plus "Contains ads" on the listing).

## 5. Target audience and content
- Target age groups: **13–15, 16–17 and 18+** (not under 13). This matches the privacy policy.
- "Could your store listing unintentionally appeal to children?" Answer **No**. The listing describes an idle and tycoon game for teens and adults, and doesn't use child-directed wording.
  - If Google decides the game appeals to children anyway, it will ask for the Families policy. Choosing an under-13 age group brings in extra rules for ads (Families-certified ad SDKs only) and needs a different privacy policy, so don't add one without asking Kiro first.

## 6. News app
**No.**

## 7. Data safety
**Data collection and security**
- Does your app collect or share any of the required user data types? **Yes**
- Is all of the user data collected by your app encrypted in transit? **Yes** (every SDK uses HTTPS)
- Do you provide a way for users to request that their data is deleted? **Yes**. Players email support@bustedpluggerstudios.com, as the privacy policy explains. Game progress can also be deleted in the game (Settings → Reset all progress), and cloud saves from the player's Play Games profile.
- **Account deletion** (accounts are created in the app when a player joins a Commune): in the app, Settings → Danger zone → Delete Commune account. Web link for the form: `https://bustedpluggerstudios.com/spudillion/help.html#delete-account` (it explains the in-app steps and the email option). Data deleted: everything in Firebase for that account. Nothing is kept, except Google's own backups and logs for up to 30 days.

**Data types.** Declare these and leave every other type unticked. "Shared" means sent to a third party that uses it for its own purposes (the ads SDK). Data handled only by a service provider on the studio's behalf (RevenueCat, Play Games saves) counts as **collected, not shared**.

| Data type | Collected | Shared | Optional? | Purposes | Who |
|---|---|---|---|---|---|
| Location → **Approximate location** | Yes | Yes | Required (Google's ads software starts with the app so an ad is ready; it only plays when the player taps Watch) | Advertising or marketing, Analytics, Fraud prevention, security and compliance | AdMob (from the IP address) |
| App activity → **App interactions** | Yes | Yes | Users can choose | Advertising or marketing, Analytics, Fraud prevention | AdMob |
| App activity → **Other user-generated content** (the farmer name and game progress in a cloud save) | Yes | No | Users can choose (cloud saves are optional) | App functionality | Play Games Saved Games |
| App info and performance → **Diagnostics** | Yes | Yes | Required (the ads software starts with the app) | Analytics, Fraud prevention, App functionality | AdMob, Play Games |
| Device or other IDs | Yes | Yes | Required (AdMob and RevenueCat start with the app) | Advertising or marketing, Fraud prevention, App functionality | AdMob (app set ID); RevenueCat (random app user ID, not shared); Google Firebase (account ID, only for players who join a Commune, not shared) |
| App activity → **Other actions** (Commune: the week's count, boosts sent, votes, team) | Yes | No | Users can choose (only players who join a Commune) | App functionality, Fraud prevention, security and compliance | Google Firebase (Firestore, Cloud Functions) |
| App activity → **Other user-generated content** (Commune: the public name (made up, or picked by the player and filtered), the pet's name, and the look shown to team members; name reports) | Yes | No | Users can choose | App functionality | Google Firebase |
| Financial info → **Purchase history** | Yes | No | Users can choose (purchases are optional) | App functionality | RevenueCat (purchase verification) |

**Communes (online teams).** Only players who tap Join send anything. Firebase Authentication gives the account an ID (linked to the Play Games player ID if the player is signed in). Firestore holds the team data for two weeks, and accounts unused for 8 weeks are deleted. There is no chat. The only typed text is the player's public name and pet names: both go through the name filter on the phone and again in the `setName` function, and other players can report them (the report holds the name, both account IDs and the time, and is kept 90 days). Without a picked name, the public name is made from a word list. Firebase is a service provider working for the studio, so this data is **collected, not shared**. Before submitting, set the Firestore region to Australia (`australia-southeast1`), and check [Firebase's data disclosure guide](https://firebase.google.com/docs/android/play-data-disclosure).

- Is the data processed ephemerally? Answer **No** for each type. That's the cautious answer, since the SDKs may keep it.
- Not declared, and why:
  - **Personal info (name, email):** the game never asks for or sends them. Feedback emails are written and sent by the player in their own email app, outside the game.
  - **Crash logs:** the game sends none.
  - **Messages, photos, contacts, health and similar:** none.

These match [Google's AdMob disclosure guide](https://developers.google.com/admob/android/privacy/play-data-disclosure) and [Play Games Services data collection](https://developer.android.com/games/pgs/data-collection). Check both pages again just before submitting in case Google has changed them.

## 8. Advertising ID
- Does your app use advertising ID? **No**. The `AD_ID` permission is removed from the manifest, and ads are non-personalised.

## 9. Government apps, financial features, health
**No** to all three.

## 10. Actions on the store listing
- **Category:** Game → **Casual** (tags: Idle, Clicker, Tycoon, Farming, Pixel art, Offline)
- **Contact details:** email support@bustedpluggerstudios.com, website https://bustedpluggerstudios.com. A phone number is optional; leave it blank unless Google asks.
- **Store listing video:** the YouTube link for `store/video/spudillion-gameplay.webm` once it's uploaded.
- **Release notes:** see `store/RELEASE-NOTES.md`.
