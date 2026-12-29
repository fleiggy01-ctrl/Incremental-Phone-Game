# Owner to-do list (remind the owner at the start of each session)

These are things only the owner (fleiggy01-ctrl) can do. At the start of a session, briefly remind them of any items still open, and move items to "Done" when they confirm.

## Open
- [ ] Create a RevenueCat account (free; for in-app purchases of skill coins and premium farmer outfits). Then set up the Google Play service account credentials RevenueCat needs.
- [ ] Create the GitHub repo `fleiggy01-ctrl.github.io` (Kiro cannot create repos), then Kiro pushes the studio site (prepared in /projects/sandbox/studio-site). Owner adds DNS records (A x4, AAAA x4 for @, CNAME www -> fleiggy01-ctrl.github.io), turns on Pages with custom domain bustedpluggerstudios.com, verifies the domain, and enables Enforce HTTPS.
- [ ] Set up email forwarding for support@bustedpluggerstudios.com at the registrar (used in privacy.html, the website and the Play Console), or give a different address.
- [ ] When AdMob is set up: add app-ads.txt (with the AdMob publisher ID) to the root of the studio site repo.
- [ ] Decide on creating the Play upload signing key (Kiro offered to generate it and store it as GitHub Actions secrets, with a backup copy for the owner).
- [ ] Monetization decisions: coins per rewarded ad and daily cap, coin pack sizes/prices, premium outfit themes and pricing, and whether to ship it before or after the first Play release.
- [ ] Set up Play Games Services Saved Games in the Play Console (cloud saves, needed before purchases go live).
- [ ] If the personal Play developer account was created after Nov 13, 2023: recruit 12+ testers for the 14-day closed test.

## Decided
- Contact email: support@bustedpluggerstudios.com.
- The game must NOT be playable on the website: GitHub Pages for the Spudillion repo is to be turned off before the domain goes live (otherwise it appears at bustedpluggerstudios.com/Spudillion/). The privacy policy lives on the studio site at /spudillion/privacy.html; keep it in sync with privacy.html in this repo.
- Domain: bustedpluggerstudios.com (registered). Studio site at the root; the game is served at /Spudillion/ via the user-site custom domain.
- Target audience: 13+ (ads and purchases are planned).
- Package name: com.bustedpluggerstudios.spudillion.
