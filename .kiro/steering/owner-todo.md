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
- [x] Monetization decided and built (MONETIZATION.md). Remaining owner setup: Play Console products, RevenueCat dashboard (products, one entitlement per cosmetic with the same id, Play service credentials), AdMob account + rewarded unit + consent message, app-ads.txt. Then swap test keys (REVENUECAT_API_KEY, ADMOB_REWARDED_UNIT, ADS_TESTING, manifest APPLICATION_ID).
- [ ] Set up Play Games Services Saved Games in the Play Console (cloud saves, needed before purchases go live).
- [ ] From 4 Jan 2027 (ABR registration was down over the holidays): register "Busted Plugger Studios" as a business name on the owner's ABN, then request a free D-U-N-S number (Dun & Bradstreet via Equifax in Australia; can take up to ~30 days; avoid paid services). Then create an **organisation** Play Console account (legal name/address must match D&B exactly). Organisation accounts generally skip the 12-tester/14-day closed test (per Google community/dev sources, not Google's own rules page).
- [ ] If a personal Play account is used instead: recruit 12+ testers for the 14-day closed test.
- [ ] Payments profile: ask an accountant about GST registration (if not GST-registered, Google may charge 10% GST on its service fee). Trader declaration for the EU shows a public address/phone: use a business address.

## Decided
- Shop: coin packs 100/210/440/600/1500 for A$4.99/9.99/19.99/24.99/49.99 (bonus 0/5/10/20/50%), first purchase of each 10% off via `_first` products; seasonal themes (background + outfit) A$9.99; full outfits A$9.99; single items A$2.99; shop cosmetics never unlockable otherwise; no subscriptions/Pro. Ads opt-in only, 2 coins each, 10/day cap (Kiro's default, owner did not specify).
- Privacy: RevenueCat anonymous only (no logIn, no attributes, MANUAL_ONLY device ids, diagnostics/ad tracking off); AdMob npa=true, AD_ID permission removed, UMP consent.
- Art: wooden boards/signs have no ropes unless they visibly hang from or are nailed to something. Never describe the art as hand-drawn or hand-made.
- Contact email: support@bustedpluggerstudios.com.
- The game must NOT be playable on bustedpluggerstudios.com. The studio site is a normal project repo (Spudillion-Webpage) with its own custom domain, so the game's github.io Pages site is not served under the domain; it can stay on as a test link. Never give the user-site repo (fleiggy01-ctrl.github.io) this custom domain. The privacy policy lives on the studio site at /spudillion/privacy.html; keep it in sync with privacy.html in this repo.
- Domain: bustedpluggerstudios.com (registered). Studio site at the root; the game is served at /Spudillion/ via the user-site custom domain.
- Target audience: 13+ (ads and purchases are planned).
- Package name: com.bustedpluggerstudios.spudillion.
