# Owner to-do list (remind the owner at the start of each session)

These are things only the owner (fleiggy01-ctrl) can do. At the start of a session, briefly remind them of any items still open, and move items to "Done" when they confirm.

## Open
- [ ] Create a RevenueCat account (free; for in-app purchases of skill coins and premium farmer outfits). Then set up the Google Play service account credentials RevenueCat needs.
- [x] Studio site merged in `fleiggy01-ctrl/Spudillion-Webpage`; Pages is on with custom domain bustedpluggerstudios.com.
- [ ] DNS at Porkbun still has the parking defaults (ALIAS -> uixie.porkbun.com and wildcard CNAME *). Owner: delete those, add A x4 + AAAA x4 for @ and CNAME www -> fleiggy01-ctrl.github.io, keep the MX/SPF email-forwarding records, add the GitHub verification TXT, then Enforce HTTPS. Check with dns.google before saying it's live.
- [ ] After the site loads: merge Spudillion PR #9 (privacy link points to bustedpluggerstudios.com/spudillion/privacy.html).
- [ ] Set up email forwarding for support@bustedpluggerstudios.com at the registrar (used in privacy.html, the website and the Play Console), or give a different address.
- [ ] When AdMob is set up: add app-ads.txt (with the AdMob publisher ID) to the root of the Spudillion-Webpage repo.
- [ ] Decide on creating the Play upload signing key (Kiro offered to generate it and store it as GitHub Actions secrets, with a backup copy for the owner).
- [ ] Monetization decisions: coins per rewarded ad and daily cap, coin pack sizes/prices, premium outfit themes and pricing, and whether to ship it before or after the first Play release.
- [ ] Set up Play Games Services Saved Games in the Play Console (cloud saves, needed before purchases go live).
- [ ] If the personal Play developer account was created after Nov 13, 2023: recruit 12+ testers for the 14-day closed test.

## Decided
- Art: wooden boards/signs have no ropes unless they visibly hang from or are nailed to something. Never describe the art as hand-drawn or hand-made.
- Contact email: support@bustedpluggerstudios.com.
- The game must NOT be playable on bustedpluggerstudios.com. The studio site is a normal project repo (Spudillion-Webpage) with its own custom domain, so the game's github.io Pages site is not served under the domain; it can stay on as a test link. Never give the user-site repo (fleiggy01-ctrl.github.io) this custom domain. The privacy policy lives on the studio site at /spudillion/privacy.html; keep it in sync with privacy.html in this repo.
- Domain: bustedpluggerstudios.com (registered). Studio site at the root; the game is served at /Spudillion/ via the user-site custom domain.
- Target audience: 13+ (ads and purchases are planned).
- Package name: com.bustedpluggerstudios.spudillion.
