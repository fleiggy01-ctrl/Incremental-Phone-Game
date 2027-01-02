// Shop: in-app purchases through RevenueCat (Google Play Billing or the App Store underneath) and opt-in rewarded ads
// through AdMob. Both only exist in the phone apps (Android, iOS); in a browser the shop shows but nothing is for sale.
//
// Privacy choices (keep these when changing this file):
// - RevenueCat: anonymous App User ID only (never logIn), no customer attributes, device identifier
//   collection MANUAL_ONLY, diagnostics off, ad tracking off.
// - AdMob: non-personalised ads only (npa), Google's consent form where the law requires it, and an
//   ad only ever plays after the player taps "Watch an ad".
import { SHOP, COSMETIC_PRODUCTS, ALL_PRODUCT_IDS, firstId, productAvailable, isDaily, seasonWindow, FAIR, fairSeason, fairOpen } from './data.js?v=91';
import {
  G, grantProducts, ownsProduct, isUnlocked, creditCoinPurchase, firstDiscountAvailable, markFirstUsed,
  adsLeftToday, creditAdReward, useAd, creditJar, syncLedger, jarReady, addBoost, extendRush, creditOfflineDouble, creditSkip, creditPass, passOwned,
} from './state.js?v=91';
import { isNative, platform } from './native.js?v=91';

// RevenueCat public SDK key. "test_" keys use RevenueCat's Test Store (no real money).
// Before release, replace with the Google Play key from RevenueCat (starts with "goog_").
export const REVENUECAT_API_KEY = 'test_xsybQFMuTTTwDRuEHuKMRHgpoPN';
// iOS: the App Store key from RevenueCat (starts with "appl_"). TODO(owner): replace the placeholder, see IOS.md.
// While it is a placeholder the iOS shop stays off (nothing is sold). A test_ key also works for testing.
// tools/build-www.mjs refuses an iOS release build (RELEASE=1 PLATFORM=ios) until this is a real appl_ key.
export const REVENUECAT_IOS_API_KEY = 'appl_REPLACE_WITH_REVENUECAT_IOS_KEY';
// AdMob rewarded ad unit "Spudillion Rewarded Coins" (App ID is in android/app/src/main/AndroidManifest.xml).
// Real ads: never tap ads on your own phone unless it is added under AdMob Settings > Test devices.
// To go back to Google's test ads, set ADS_TESTING = true.
export const ADMOB_REWARDED_UNIT = 'ca-app-pub-3604225147039574/7081712693';
// iOS rewarded unit (AdMob > Apps > Spudillion iOS). TODO(owner): replace the placeholder, see IOS.md.
// The iOS AdMob app id is GADApplicationIdentifier in ios/App/App/Info.plist. Ads stay off on iOS until both are real.
export const ADMOB_IOS_REWARDED_UNIT = 'ca-app-pub-3604225147039574/REPLACE_WITH_IOS_UNIT';
export const ADS_TESTING = false;

const placeholder = (s) => /REPLACE/.test(s);
const revenueCatKey = () => (platform() === 'ios' ? REVENUECAT_IOS_API_KEY : REVENUECAT_API_KEY);
const rewardedUnit = () => (platform() === 'ios' ? ADMOB_IOS_REWARDED_UNIT : ADMOB_REWARDED_UNIT);

const P = () => (isNative && window.Capacitor && window.Capacitor.Plugins) || {};
const listeners = new Set();
export const onShopChange = (fn) => listeners.add(fn);
const changed = () => listeners.forEach((fn) => { try { fn(); } catch (e) { /* ignore */ } });

export const shop = {
  available: false,        // RevenueCat configured and reachable
  products: new Map(),     // productId -> store product (with localized priceString)
  busy: false,             // a purchase or restore is running
  adReady: false,
  adBusy: false,
  consentOk: false,
};

// ---------- shop clock ----------
// Daily and seasonal offers follow RevenueCat's server time (customerInfo.requestDate) once the shop
// has spoken to it, so changing the phone's clock doesn't change what is on sale.
let clockOffset = 0;
function syncClock(info) {
  const t = info && Date.parse(info.requestDate);
  if (Number.isFinite(t)) clockOffset = t - Date.now();
}
export const shopNow = () => Date.now() + clockOffset;
const timed = (id) => isDaily(id) || !!seasonWindow(id);

const COIN_IDS = new Set(SHOP.coinPacks.flatMap((p) => [p.id, firstId(p.id)]));
const COSMETIC_IDS = new Set(COSMETIC_PRODUCTS.map((p) => p.id));

// RevenueCat error codes (PURCHASES_ERROR_CODE); native rejections carry them as strings.
const ERR = { CANCELLED: '1', STORE_PROBLEM: '2', NOT_ALLOWED: '3', UNAVAILABLE: '5', ALREADY_OWNED: '6', NETWORK: '10', PENDING: '20', CONFIG: '23' };
const errCode = (e) => String((e && (e.code ?? (e.data && e.data.code))) ?? '');
export function purchaseErrorMessage(e) {
  switch (errCode(e)) {
    case ERR.CANCELLED: return null; // the player backed out: say nothing
    case ERR.PENDING: return platform() === 'ios' ? 'Payment pending. Your purchase arrives as soon as the App Store confirms it.' : 'Payment pending. Your purchase arrives as soon as Google Play confirms it.';
    case ERR.NETWORK: return 'No connection. If you were charged, your purchase arrives when you are back online. Tap Restore purchases to check.';
    case ERR.NOT_ALLOWED: return 'Purchases are turned off on this device or account.';
    case ERR.UNAVAILABLE: return 'That item is not available right now.';
    case ERR.ALREADY_OWNED: return 'You already own this. Tap Restore purchases to bring it back.';
    case ERR.STORE_PROBLEM: return platform() === 'ios' ? 'The App Store had a problem. Please try again in a moment.' : 'Google Play had a problem. Please try again in a moment.';
    case ERR.CONFIG: return 'The Shop is not set up yet.';
    default: return 'Something went wrong. If you were charged, your purchase arrives soon. Tap Restore purchases to check.';
  }
}

// ---------- customer info ----------
// Cosmetics: owned if the store reports them (entitlement or transaction with the same id).
// Coins: each transaction is credited once (the ledger remembers the order id).
function applyCustomerInfo(info) {
  if (!info) return [];
  syncClock(info);
  const owned = [];
  const active = (info.entitlements && info.entitlements.active) || {};
  for (const id of Object.keys(active)) if (COSMETIC_IDS.has(id)) owned.push(id);
  const txs = Array.isArray(info.nonSubscriptionTransactions) ? info.nonSubscriptionTransactions : [];
  // fresh install: old consumable orders were credited on the phone that bought them
  syncLedger(txs.filter((t) => COIN_IDS.has(t.productIdentifier) || t.productIdentifier === SHOP.jar.id).map((t) => t.transactionIdentifier));
  const credited = [];
  for (const tx of txs) {
    const id = tx.productIdentifier;
    if (id === FAIR.passId) {
      // a Fair Pass belongs to the season it was bought in (its date), and is credited once per Google order
      const at = Date.parse(tx.purchaseDate);
      creditPass(fairSeason(Number.isFinite(at) ? at : shopNow()), tx.transactionIdentifier);
    } else if (COSMETIC_IDS.has(id)) owned.push(id);
    else if (id === SHOP.jar.id) { const c = creditJar(tx.transactionIdentifier); if (c) credited.push(c); }
    else if (COIN_IDS.has(id)) {
      const coins = creditCoinPurchase(id, tx.transactionIdentifier);
      if (coins) credited.push(coins);
      // any purchase of a pack (discounted or not) uses up its first-purchase discount
      const pack = SHOP.coinPacks.find((p) => p.id === id || firstId(p.id) === id);
      if (pack) markFirstUsed(pack.id);
    }
  }
  grantProducts(owned);
  return credited;
}

// ---------- setup ----------
export async function initShop() {
  const { Purchases } = P();
  if (!Purchases || placeholder(revenueCatKey())) return;   // iOS before the owner's appl_ key is in: the shop stays off
  try {
    await Purchases.configure({
      apiKey: revenueCatKey(),
      appUserID: null,                              // anonymous: no account, no personal id
      diagnosticsEnabled: false,
      adTrackingEnabled: false,
      deviceIdentifierCollectionMode: 'MANUAL_ONLY',
    });
    await Purchases.addCustomerInfoUpdateListener((info) => {
      // fires after purchases complete elsewhere (e.g. a pending payment that went through)
      const got = applyCustomerInfo(info);
      if (got.length) shopToast(`Purchase complete: +${got.reduce((a, b) => a + b, 0)} Skill Coins`);
      changed();
    });
    const { products } = await Purchases.getProducts({ productIdentifiers: ALL_PRODUCT_IDS, type: 'NON_SUBSCRIPTION' });
    shop.products = new Map((products || []).map((p) => [p.identifier, p]));
    const { customerInfo } = await Purchases.getCustomerInfo();
    applyCustomerInfo(customerInfo);
    shop.available = true;
  } catch (e) {
    shop.available = false; // offline or misconfigured: the shop says so; the game is unaffected
  }
  changed();
}

let shopToast = () => {};
export const setShopToast = (fn) => { shopToast = fn; };

// Localized price from the store (Google Play or the App Store), or the list price as a fallback.
export const priceOf = (id, fallback) => (shop.products.get(id) && shop.products.get(id).priceString) || fallback;

// ---------- buying ----------
// Returns { ok, coins?, owned?, message? }
export async function buy(productId) {
  const { Purchases } = P();
  if (!Purchases || !shop.available) return { ok: false, message: isNative ? 'The Shop is offline. Check your connection and reopen it.' : 'Purchases are available in the Android app.' };
  if (COSMETIC_IDS.has(productId) && ownsProduct(productId)) return { ok: true, owned: true };
  if (productId === FAIR.passId) {
    if (!fairOpen(shopNow())) return { ok: false, message: 'The Harvest Fair has not opened yet.' };
    if (passOwned(fairSeason(shopNow()))) return { ok: true, owned: true };
  }
  const cp = COSMETIC_PRODUCTS.find((p) => p.id === productId);
  if (cp && cp.grants.length === 1 && cp.grants[0].startsWith('pet:') && isUnlocked('pet', cp.grants[0].slice(4))) return { ok: true, owned: true };   // already owned another way (pack or earned)
  const product = shop.products.get(productId);
  if (!product) return { ok: false, message: purchaseErrorMessage({ code: ERR.UNAVAILABLE }) };
  if (productId === SHOP.jar.id && !jarReady()) return { ok: false, message: `The Spud Jar opens once it holds ${SHOP.jar.min} Skill Coins.` };
  if (shop.busy) return { ok: false, message: null };
  shop.busy = true; changed();
  try {
    if (timed(productId)) {
      // check the offer against the server's clock right before paying
      try { const { customerInfo } = await Purchases.getCustomerInfo(); syncClock(customerInfo); } catch (e) { /* use the last known time */ }
      if (!productAvailable(productId, shopNow(), ownsProduct)) return { ok: false, message: 'That offer has ended. Have a look at what is in the Shop today.' };
    }
    const res = await Purchases.purchaseStoreProduct({ product });
    let coins = 0;
    if (productId === SHOP.jar.id) {
      const txId = res.transaction && res.transaction.transactionIdentifier;
      if (txId) coins = creditJar(txId);
    } else if (productId === FAIR.passId) {
      // the order id makes it safe to credit twice
      // (the season of the purchase date Google recorded, like applyCustomerInfo: the clock at the end of the payment can be past the rollover)
      const txId = res.transaction && res.transaction.transactionIdentifier;
      const at = Date.parse(res.transaction && res.transaction.purchaseDate);
      if (txId) creditPass(fairSeason(Number.isFinite(at) ? at : shopNow()), txId);
    } else if (COIN_IDS.has(productId)) {
      // credit by Google's order id; if it is missing, the matching transaction in customerInfo credits it
      const txId = res.transaction && res.transaction.transactionIdentifier;
      if (txId) coins = creditCoinPurchase(productId, txId);
      const pack = SHOP.coinPacks.find((p) => p.id === productId || firstId(p.id) === productId);
      if (pack) markFirstUsed(pack.id);
    } else {
      grantProducts([productId]);
    }
    coins += applyCustomerInfo(res.customerInfo).reduce((a, b) => a + b, 0);
    return { ok: true, coins };
  } catch (e) {
    return { ok: false, message: purchaseErrorMessage(e) };
  } finally {
    shop.busy = false; changed();
  }
}

// The coin pack product to sell now: the 10%-off one if this pack's discount is unused and on sale.
export function coinPackProduct(pack) {
  const first = firstId(pack.id);
  if (firstDiscountAvailable(pack.id) && (!isNative || shop.products.has(first))) return { id: first, discounted: true };
  return { id: pack.id, discounted: false };
}

export async function restorePurchases() {
  const { Purchases } = P();
  if (!Purchases || !shop.available) return { ok: false, message: platform() === 'ios' ? 'The Shop is offline. Check your connection and reopen it.' : 'Purchases are available in the Android app.' };
  if (shop.busy) return { ok: false, message: null };
  shop.busy = true; changed();
  try {
    const before = G.iap.owned.length;
    const { customerInfo } = await Purchases.restorePurchases();
    applyCustomerInfo(customerInfo);
    const n = G.iap.owned.length - before;
    return { ok: true, message: n > 0 ? `Restored ${n} item${n === 1 ? '' : 's'}.` : 'Everything you own is already here.' };
  } catch (e) {
    return { ok: false, message: purchaseErrorMessage(e) || 'Restore was cancelled.' };
  } finally {
    shop.busy = false; changed();
  }
}

// ---------- rewarded ads ----------
export async function initAds() {
  const { AdMob } = P();
  if (!AdMob || placeholder(rewardedUnit())) return;   // iOS before the owner's AdMob ids are in: no ads
  try {
    await AdMob.initialize({ initializeForTesting: ADS_TESTING });
    // Ask for consent only where Google's consent rules apply (EEA, UK, Switzerland and similar).
    let info = await AdMob.requestConsentInfo({ tagForUnderAgeOfConsent: false });
    if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
    shop.consentOk = !!(info && info.canRequestAds);
    if (shop.consentOk) await loadAd();
  } catch (e) {
    shop.consentOk = false;
  }
  changed();
}
async function loadAd() {
  const { AdMob } = P();
  if (!AdMob || shop.adReady) return;
  try {
    await AdMob.prepareRewardVideoAd({ adId: rewardedUnit(), isTesting: ADS_TESTING, npa: true, immersiveMode: !!G.s.settings.immersive });
    shop.adReady = true;
  } catch (e) {
    shop.adReady = false;
  }
  changed();
}
// Plays one rewarded ad. Only ever called from the player's tap on a "Watch" button.
// Resolves { ok, message } and calls reward() only if the ad was watched to the end.
async function rewardedAd(reward, notFinished = 'Watch the whole ad to get the reward.') {
  // Pro Farmer: the reward straight away, no ad (it still counts towards the daily limit)
  if (ownsProduct(SHOP.pro.id)) {
    if (adsLeftToday() <= 0) return { ok: false, message: 'That is all the ad rewards for today. Come back tomorrow!' };
    return { ok: true, ...reward() };
  }
  const { AdMob } = P();
  if (!AdMob || placeholder(rewardedUnit())) return { ok: false, message: platform() === 'ios' ? 'Ads are not available right now.' : 'Ads are available in the Android app.' };
  if (adsLeftToday() <= 0) return { ok: false, message: 'That is all the ads for today. Come back tomorrow!' };
  if (!shop.consentOk) return { ok: false, message: 'Ads are not available right now.' };
  if (!shop.adReady) { await loadAd(); if (!shop.adReady) return { ok: false, message: 'No ad is ready yet. Try again in a moment.' }; }
  if (shop.adBusy) return { ok: false, message: null };
  shop.adBusy = true; changed();
  try {
    const done = await AdMob.showRewardVideoAd();
    shop.adReady = false;
    if (!done) return { ok: false, message: notFinished };
    return { ok: true, ...reward() };
  } catch (e) {
    shop.adReady = false;
    // the AdMob plugin rejects (REWARDED_AD_CANCELLED) when the player closes the ad before the end
    if (/cancel/i.test(String((e && (e.code || e.message)) || e))) return { ok: false, message: notFinished };
    return { ok: false, message: 'The ad could not play. Try again in a moment.' };
  } finally {
    shop.adBusy = false; changed();
    loadAd(); // get the next one ready
  }
}
export const watchAd = () => rewardedAd(() => ({ coins: creditAdReward() }), 'Watch the whole ad to earn Skill Coins.');
export const watchBoostAd = () => rewardedAd(() => (useAd() ? (addBoost(), { message: `Cash x${SHOP.boost.mult}! Your boost is running.` }) : {}));
// the ad only counts toward today's limit if the rush could still be extended when it finished
export const watchRushAd = () => rewardedAd(() => (extendRush() ? (useAd(), { message: `Golden Rush +${SHOP.rushAdSec} seconds!` }) : { ok: false, message: 'The Golden Rush ended before the ad finished, so this ad did not count.' }));
export const watchSkipAd = () => rewardedAd(() => (useAd() ? { cash: creditSkip(), message: `${SHOP.skipHours} hours of earnings added!` } : {}));
export const watchOfflineAd = (off) => rewardedAd(() => (useAd() ? { cash: creditOfflineDouble(off) } : {}));
export const adsAvailable = () => (ownsProduct(SHOP.pro.id) || (isNative && shop.consentOk)) && adsLeftToday() > 0;

// The random RevenueCat ID for this copy of the game, for support emails (e.g. data deletion).
export async function supportId() {
  const { Purchases } = P();
  if (!Purchases || !shop.available) return null;
  try { const r = await Purchases.getAppUserID(); return (r && r.appUserID) || null; } catch (e) { return null; }
}

// Google's privacy options form, for players who want to change their ad consent.
export async function adPrivacyOptions() {
  const { AdMob } = P();
  if (!AdMob) return false;
  try { await AdMob.showPrivacyOptionsForm(); return true; } catch (e) { return false; }
}
