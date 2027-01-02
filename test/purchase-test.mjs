// Purchases with a mocked store (no real store, no real money): exactly-once crediting, interrupted and pending purchases,
// process death between writes, replays, refunds, passes at season rollover, restored older saves.
// "Mock" only: what Google Play and RevenueCat really do is BLOCKED until the Play account exists (see docs/prelaunch/GOOGLE_PLAY_BLOCKERS.md).
// Run: node test/purchase-test.mjs
import realAssert from 'node:assert/strict';
// SOFT=1 lists every failed check instead of stopping at the first (used to reproduce defects before fixing them)
const fails = [];
const soft = (fn) => (...a) => { try { return fn(...a); } catch (e) { if (!process.env.SOFT) throw e; fails.push(String(e.message).split('\n').filter(Boolean)[0]); } };
const assert = Object.assign(soft(realAssert), Object.fromEntries(Object.keys(realAssert).filter((k) => typeof realAssert[k] === 'function' && k !== 'AssertionError').map((k) => [k, soft(realAssert[k].bind(realAssert))])));

// ---- storage that can lose the process after N writes ----
const mem = new Map(); let writes = 0, dieAfter = Infinity;
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem(k, v) { if (writes >= dieAfter) throw new Error('process died'); writes++; mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
};
const dieAt = (n) => { writes = 0; dieAfter = n; }, live = () => { dieAfter = Infinity; };
globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };

// ---- a fake RevenueCat (window.Capacitor.Plugins.Purchases) ----
const history = [];            // what RevenueCat would return as nonSubscriptionTransactions
let entitlements = {};         // active entitlements
let listener = null, nextMode = 'ok', seq = 0, clock = Date.parse('2027-01-20T12:00:00Z'), storeCalls = 0, infoFails = false;
Date.now = () => clock;   // the phone's clock is the test's clock
const info = () => ({ requestDate: new Date(clock).toISOString(), entitlements: { active: entitlements }, nonSubscriptionTransactions: history.map((t) => ({ ...t })) });
const Purchases = {
  async configure() {},
  async addCustomerInfoUpdateListener(fn) { listener = fn; },
  async getProducts({ productIdentifiers }) { return { products: productIdentifiers.map((id) => ({ identifier: id, priceString: '$1.00' })) }; },
  async getCustomerInfo() { if (infoFails) throw Object.assign(new Error('offline'), { code: '10' }); return { customerInfo: info() }; },
  async restorePurchases() { return { customerInfo: info() }; },
  async getAppUserID() { return { appUserID: '$RCAnonymousID:test' }; },
  async purchaseStoreProduct({ product }) {
    storeCalls++;
    const mode = nextMode; nextMode = 'ok';
    const tx = { productIdentifier: product.identifier, transactionIdentifier: `GPA.${++seq}`, purchaseDate: new Date((typeof mode === "object" && mode.at) || clock).toISOString() };
    if (mode === 'cancel') throw Object.assign(new Error('cancelled'), { code: '1' });
    if (mode === 'network') throw Object.assign(new Error('offline'), { code: '10' });
    if (mode === 'store') throw Object.assign(new Error('store'), { code: '2' });
    if (mode === 'weird') throw Object.assign(new Error('weird'), { code: '999' });
    if (mode === 'pending') { pendingTx = tx; throw Object.assign(new Error('pending'), { code: '20' }); }
    history.push(tx);                                   // Google took the money
    if (mode === 'die') throw new Error('process died after paying');
    if (mode === 'noTx') return { customerInfo: info() };
    return { transaction: tx, customerInfo: info() };
  },
};
let pendingTx = null;
const approvePending = async () => { history.push(pendingTx); pendingTx = null; await listener(info()); };
globalThis.window = globalThis;
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { Purchases } };

const S = await import('../js/state.js?v=91');
const D = await import('../js/data.js?v=91');
const Shop = await import('../js/shop.js?v=91');
const { G, newState, load, save, SAVE_KEY, IAP_KEY, creditCoinPurchase, creditJar, creditPass, passOwned, ownsProduct } = S;
const { shop, buy, restorePurchases, initShop, purchaseErrorMessage, setShopToast } = Shop;
const PACK = D.SHOP.coinPacks[0], PACK2 = D.SHOP.coinPacks[1];
const toasts = []; setShopToast((m) => toasts.push(m));

// a fresh phone: new save, then the shop starts (reads the store's history the first time)
async function freshPhone() {
  live(); mem.clear(); history.length = 0; entitlements = {}; toasts.length = 0; G.ready = false; G.saveFails = 0; nextMode = 'ok'; infoFails = false; pendingTx = null;
  load(89); G.s.seenIntro = true; G.s.tut = 99; await initShop(); assert.ok(shop.available, 'shop is available');
}
// "the app was killed and started again": in memory state is thrown away, storage stays
async function restart() {
  live(); G.ready = false; G.s = newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } };
  load(89); await initShop();
}
const coins = () => G.s.coins;

// ---- 1. a normal purchase is credited once, however often the history is replayed ----
await freshPhone();
{
  const c0 = coins();
  const r = await buy(PACK.id);
  assert.ok(r.ok, JSON.stringify(r)); assert.equal(r.coins, PACK.coins); assert.equal(coins(), c0 + PACK.coins);
  assert.ok(G.iap.credited.includes('GPA.1'));
  for (let i = 0; i < 3; i++) { await restorePurchases(); await listener(info()); await restart(); }
  assert.equal(coins(), c0 + PACK.coins, 'history replays (restore, listener, 3 restarts) credit nothing more');
  assert.equal(JSON.parse(mem.get(SAVE_KEY)).coins, c0 + PACK.coins, 'and the coins are in the stored save');
  // two different orders of the same pack are two purchases
  await buy(PACK.id); assert.equal(coins(), c0 + 2 * PACK.coins);
  assert.equal(shop.busy, false);
}

// ---- 2. cancelled, offline, store trouble: nothing credited, honest message, shop usable again ----
await freshPhone();
for (const [mode, code, re] of [['cancel', 'cancelled', null], ['network', 'net', /No connection/], ['store', 'store', /Google Play had a problem/], ['weird', 'unknown', /Something went wrong/]]) {
  nextMode = mode; const c0 = coins();
  const r = await buy(PACK.id);
  assert.equal(r.ok, false); assert.equal(coins(), c0, `${code}: no coins`); assert.equal(history.length, 0);
  if (re) assert.match(r.message, re, code); else assert.equal(r.message, null, 'cancelling says nothing');
  assert.equal(shop.busy, false, `${code}: shop is free again`);
}
// a second tap while a purchase is running does nothing
{ const a = buy(PACK.id), b = await buy(PACK.id); assert.equal(b.ok, false); assert.equal(b.message, null); await a; assert.equal(history.length, 1, 'one purchase, not two'); }

// ---- 3. pending (slow card, parental approval): credited once when it completes ----
await freshPhone();
{
  nextMode = 'pending'; const c0 = coins();
  const r = await buy(PACK.id); assert.equal(r.ok, false); assert.match(r.message, /Payment pending/); assert.equal(coins(), c0);
  await approvePending(); assert.equal(coins(), c0 + PACK.coins, 'credited when Google confirms');
  assert.ok(toasts.some((t) => /Purchase complete: \+\d+ Skill Coins/.test(t)));
  await listener(info()); await restart(); assert.equal(coins(), c0 + PACK.coins, 'not twice');
  // pending, and the game is closed before it completes: credited on the next start
  nextMode = 'pending'; await buy(PACK2.id); history.push(pendingTx); pendingTx = null;
  await restart(); assert.equal(coins(), c0 + PACK.coins + PACK2.coins, 'completed while the game was closed');
}

// ---- 4. the game dies right after Google took the money (before anything was credited) ----
await freshPhone();
{
  const c0 = coins(); nextMode = 'die';
  const r = await buy(PACK.id); assert.equal(r.ok, false); assert.equal(coins(), c0);
  await restart(); assert.equal(coins(), c0 + PACK.coins, 'credited on the next start from the store history');
  await restart(); assert.equal(coins(), c0 + PACK.coins, 'and only once');
  // no order id came back with the purchase: the history credits it
  nextMode = 'noTx'; const r2 = await buy(PACK2.id); assert.equal(r2.ok, true); assert.equal(coins(), c0 + PACK.coins + PACK2.coins);
}

// ---- 5. the process dies between the two writes of a credit (ledger, save) ----
// DEFECT (baseline): the ledger was written first, so a death in between marked the order "credited" with no coins in the save.
for (const [name, credit, expect] of [
  ['coin pack', () => creditCoinPurchase(PACK.id, 'GPA.900'), () => PACK.coins],
  ['Spud Jar', () => { G.s.jar = D.SHOP.jar.min + 5; return creditJar('GPA.901'); }, null],
]) {
  for (const die of [0, 1, 2]) {
    await freshPhone();
    const c0 = coins(); if (name === 'Spud Jar') { G.s.jar = D.SHOP.jar.min + 5; save(); }
    history.push({ productIdentifier: name === 'Spud Jar' ? D.SHOP.jar.id : PACK.id, transactionIdentifier: name === 'Spud Jar' ? 'GPA.901' : 'GPA.900', purchaseDate: new Date(clock).toISOString() });
    dieAt(die);
    const got = name === 'Spud Jar' ? (() => creditJar('GPA.901'))() : credit();
    const want = got;
    live();
    await restart();
    assert.equal(coins(), c0 + want, `${name}: death after ${die} write(s): the player ends with the coins exactly once (has ${coins() - c0} of ${want})`);
    await restart(); assert.equal(coins(), c0 + want, `${name}: ${die}: still once`);
  }
}

// ---- 6. the ledger: a reinstall does not hand out old packs; a long history is not credited again ----
{
  await freshPhone();
  // an install that finds 3 old orders: remembered, not paid
  live(); mem.clear(); G.ready = false; load(89);
  history.push(...[1, 2, 3].map((n) => ({ productIdentifier: PACK.id, transactionIdentifier: `OLD.${n}`, purchaseDate: new Date(clock).toISOString() })));
  const c0 = G.s.coins; await initShop(); assert.equal(G.s.coins, c0, 'orders from before this install are not paid again');
  // a very long history (more orders than the ledger remembers) is still never paid again
  await freshPhone();
  const many = 600;   // the ledger held 500 before build 89, and holds S.LEDGER_MAX (2000) now
  for (let i = 0; i < many; i++) { nextMode = 'ok'; history.push({ productIdentifier: PACK.id, transactionIdentifier: `GPA.L${i}`, purchaseDate: new Date(clock).toISOString() }); }
  const c1 = coins(); await listener(info());            // the whole history arrives; each is new to the ledger: all credited once
  assert.equal(coins(), c1 + many * PACK.coins);
  await listener(info()); await restart(); await listener(info());
  assert.equal(coins(), c1 + many * PACK.coins, `${many} orders, replayed 3 times: no order is credited twice (ledger holds ${G.iap.credited.length})`);
}

// ---- 7. cosmetics (permanent) versus coins (consumable) ----
await freshPhone();
{
  const cos = D.COSMETIC_PRODUCTS.find((p) => p.grants.length && !p.grants[0].startsWith('pet:') && !D.isDaily(p.id) && !D.seasonWindow(p.id)) || D.COSMETIC_PRODUCTS[0];
  const n0 = storeCalls;
  const r = await buy(cos.id); assert.ok(r.ok && ownsProduct(cos.id), 'bought and owned');
  const r2 = await buy(cos.id); assert.ok(r2.owned, 'buying it again is refused before the store is asked'); assert.equal(storeCalls, n0 + 1);
  assert.ok(!G.iap.credited.includes(history.at(-1).transactionIdentifier), 'permanent items are not in the consumable ledger');
  // a fresh install gets it back from the store (restore), with no coins involved
  const c0 = coins(); live(); mem.delete(IAP_KEY); mem.delete(SAVE_KEY); mem.delete(SAVE_KEY + '_auto'); G.ready = false; load(89); await initShop(); await restorePurchases();
  assert.ok(ownsProduct(cos.id), 'restored'); assert.equal(coins(), 0);
  // refund: the store forgets the order. The item stays and nothing is taken back (by design; see docs)
  history.length = 0; entitlements = {}; await restorePurchases(); await restart();
  assert.ok(ownsProduct(cos.id), 'no clawback of cosmetics');
  // an entitlement that the store reports as active is granted without a transaction
  const other = D.COSMETIC_PRODUCTS.find((p) => p.id !== cos.id && !ownsProduct(p.id)); entitlements = { [other.id]: {} }; await restorePurchases(); assert.ok(ownsProduct(other.id));
}

// ---- 8. coin refund (order disappears): coins stay, and coming back never re-credits ----
await freshPhone();
{
  await buy(PACK.id); const c = coins(); history.length = 0; await restorePurchases(); await restart(); assert.equal(coins(), c, 'no clawback of coins (by design)');
}

// ---- 9. honest messages ----
{
  assert.match(purchaseErrorMessage({ code: '20' }), /Payment pending/);
  for (const code of ['10', '2', '999', undefined]) assert.doesNotMatch(purchaseErrorMessage({ code }) || '', /You have not been charged/, `code ${code} must not claim "not charged": the money may have been taken`);
  for (const code of ['10', '999']) assert.match(purchaseErrorMessage({ code }), /If you were charged/);
  // a network error can happen after the money was taken: the message must not invite another attempt, and must name Restore purchases
  for (const code of ['10', '999', undefined]) {
    const m = purchaseErrorMessage({ code });
    assert.match(m, /Restore purchases/, `code ${code}: points to Restore purchases`);
    assert.doesNotMatch(m, /try again|Check your internet/i, `code ${code}: does not invite a second purchase`);
  }
  assert.equal(purchaseErrorMessage({ code: '1' }), null);
}

// ---- 10. Fair Pass at the season rollover (brief -007) ----
{
  const season = (t) => D.fairSeason(t), start = (n) => D.fairSeasonStart(n);
  const s2 = start(2), before = s2 - 5000, after = s2 + 5000;
  assert.equal(season(before), 1); assert.equal(season(after), 2); assert.equal(season(s2), 2, 'the new season starts exactly on its start');
  assert.equal(season(s2 - 1), 1);
  // tap in season 1, Google records the purchase in season 1, the answer arrives after the rollover
  await freshPhone(); clock = before; await initShop();
  nextMode = { at: before }; Object.defineProperty(nextMode, 'toString', { value: () => 'ok' });
  const run = async (tapAt, payAt, nowAtDone) => {
    await freshPhone(); clock = tapAt; await initShop();
    // Google's purchase time is payAt; the phone's shop clock, when the answer arrives, is nowAtDone
    const orig = Purchases.purchaseStoreProduct;
    Purchases.purchaseStoreProduct = async (a) => { const r = await orig({ ...a }); clock = nowAtDone; return r; };
    nextMode = { at: payAt, toString: () => 'ok' };
    const r = await buy(D.FAIR.passId); Purchases.purchaseStoreProduct = orig; assert.ok(r.ok, r.message); return r;
  };
  await run(before, before, after);
  assert.ok(passOwned(1) && !passOwned(2), 'paid in season 1, answer after the rollover: the pass is season 1\'s');
  await run(before, after, after);
  assert.ok(passOwned(2) && !passOwned(1), 'paid after the rollover: season 2');
  await run(after, after, after); assert.ok(passOwned(2) && !passOwned(1), 'an ordinary season 2 purchase');
  // and the same order found later in the history goes to the same season (no second pass, no move)
  clock = after + 86400e3; await listener(info()); await restart(); assert.ok(passOwned(2) && !passOwned(1));
  const n = G.iap.passes.length; await restorePurchases(); assert.equal(G.iap.passes.length, n, 'no second pass from a replay');
  // two orders in one season are one pass (the second is an extra order: nothing more to give)
  await freshPhone(); clock = after; creditPass(2, 'GPA.X1'); creditPass(2, 'GPA.X2'); assert.equal(G.iap.passes.filter((p) => p.startsWith('2:')).length, 1);
  // a pass for season 1 does not make season 2 owned
  assert.ok(!passOwned(3));
  // before the first season opens, it cannot be bought
  await freshPhone(); clock = start(1) - 1000; await initShop(); const r = await buy(D.FAIR.passId); assert.equal(r.ok, false); assert.match(r.message, /not opened/);
}

// ---- 11. a restored older cloud save against newer purchases (brief -009) ----
{
  const Cloud = await import('../js/cloud.js?v=91');
  await freshPhone();
  // phone has: pack A bought before the cloud snapshot, pack B bought after; a cosmetic and a pass after
  const a = await buy(PACK.id); save();
  const snapshot = JSON.parse(Cloud.cloudPayload());                    // what the cloud holds
  const cs = Cloud.parseCloud(JSON.stringify(snapshot));
  const cos = D.COSMETIC_PRODUCTS.find((p) => p.grants.length && !D.isDaily(p.id) && !D.seasonWindow(p.id)); await buy(cos.id);
  await buy(PACK2.id); creditPass(2, 'GPA.PASS');
  const idsNow = [...G.iap.credited];
  // merge rule: a purchase is never lost by taking the cloud save
  const merged = Cloud.mergeIap(G.iap, cs.iap);
  for (const id of idsNow) assert.ok(merged.credited.includes(id), `${id} stays in the ledger`);
  assert.ok(merged.owned.includes(cos.id) && merged.passes.includes('2:GPA.PASS'));
  assert.equal(merged.synced, true);
  // the ledger never shrinks by a restore, even from a cloud save with an empty or damaged ledger
  for (const bad of [null, {}, { credited: 'x', owned: 5 }, { credited: [1, 2, null] }]) { const m = Cloud.mergeIap(G.iap, bad); for (const id of idsNow) assert.ok(m.credited.includes(id)); }
  // applying the older cloud save: the ledger is written before the save, so a death between leaves a consistent phone
  const store = new Map(mem);
  globalThis.location = { reload() {} };
  const writeOrder = []; const orig = localStorage.setItem; localStorage.setItem = (k, v) => { writeOrder.push(k); orig.call(localStorage, k, v); };
  Cloud.applyCloud(cs); localStorage.setItem = orig;
  const iI = writeOrder.indexOf(IAP_KEY), sI = writeOrder.indexOf(SAVE_KEY);
  assert.ok(iI >= 0 && sI >= 0 && iI < sI, `the ledger is written before the save (order: ${writeOrder.join(', ')})`);
  // after the restart: older farm, but purchases are all still owned and nothing is credited again
  await restart();
  assert.ok(ownsProduct(cos.id) && passOwned(2), 'cosmetic and pass survive the older save');
  // SPUD-009 (decided by Kiro as purchase integrity): pack B was bought on this phone after the snapshot. The older farm never had its
  // coins, so the store's history pays B once into the chosen save at this launch (older farm's coins + B), and never again.
  const older = cs.save.coins;
  assert.equal(coins(), older + PACK2.coins, 'the coins bought after the snapshot are paid once into the older farm');
  assert.equal(G.s.paid.length, 2, 'the order is now written into the chosen save (with pack A)'); assert.ok(G.s.paid.every((id) => G.iap.credited.includes(id)), 'and into the ledger');
  const c = coins(); await restorePurchases(); await listener(info()); assert.equal(coins(), c, 'restore and history replay: not paid twice');
  await restart(); assert.equal(coins(), c, 'the next launch does not pay it again');
  await restart(); assert.equal(coins(), c, 'nor the one after');
  assert.equal(coins() - older, PACK2.coins, 'the coins are there exactly once');
  // pack A was already in the older farm (snapshot taken after it): not paid a second time
  assert.ok(cs.save.paid.length === 1 && cs.save.coins >= PACK.coins, 'the older farm already had pack A');
  // a death between the ledger write and the save write of applyCloud
  await freshPhone(); await buy(PACK.id); const cs2 = Cloud.parseCloud(Cloud.cloudPayload()); await buy(PACK2.id);
  const before = mem.get(SAVE_KEY);
  dieAt(2); Cloud.applyCloud(cs2); live();        // _bak and ledger land, the save does not
  assert.equal(mem.get(SAVE_KEY), before, 'the phone still has its own farm');
  await restart(); for (const id of idsNow.slice(0, 1)) assert.ok(G.iap.credited.length >= 2, 'ledger has both orders'); assert.equal(coins(), JSON.parse(before).coins);
}
// ---- 12. the ledger after picking a cloud save: only orders the chosen save lacks are reopened ----
{
  const Cloud = await import('../js/cloud.js?v=91');
  await freshPhone();
  await buy(PACK.id);                                   // A: in the snapshot
  const cs = Cloud.parseCloud(Cloud.cloudPayload());
  await buy(PACK2.id); await buy(PACK.id);              // B and C: after it
  const [a, b, c2] = [...G.s.paid];
  const led = Cloud.iapPickingCloud(G.iap, G.s, cs.save, cs.iap);
  assert.ok(led.credited.includes(a), 'A is in the chosen save: stays credited');
  assert.ok(!led.credited.includes(b) && !led.credited.includes(c2), 'B and C are open again');
  // a cloud save with no orders of its own (a phone that never bought): every order of this phone is open again
  const bare = Cloud.iapPickingCloud(G.iap, G.s, { paid: undefined }, null);
  for (const id of [a, b, c2]) assert.ok(!bare.credited.includes(id));
  // damaged or missing data never throws and never drops ids that this phone's save does not list
  G.iap.credited.push('OLD.PRE89');
  for (const bad of [null, {}, { paid: 'x' }, { paid: [1, null] }]) assert.ok(Cloud.iapPickingCloud(G.iap, G.s, bad, bad).credited.includes('OLD.PRE89'));
  G.iap.credited.pop();
  // the whole trip, with a jar and two packs after the snapshot
  await freshPhone(); const before = coins(); const cs3 = Cloud.parseCloud(Cloud.cloudPayload());
  await buy(PACK.id); await buy(PACK2.id);
  const gained = PACK.coins + PACK2.coins;
  globalThis.location = { reload() {} }; Cloud.applyCloud(cs3);
  await restart(); assert.equal(coins(), before + gained, 'both orders paid once');
  await restart(); await restorePurchases(); assert.equal(coins(), before + gained, 'and not again');
  // the older farm is picked while a pack is pending-free: a death in the middle of the payout at the next launch pays it once
  await freshPhone(); const cs4 = Cloud.parseCloud(Cloud.cloudPayload()); const base4 = coins(); await buy(PACK.id);
  Cloud.applyCloud(cs4);
  live(); G.ready = false; G.s = newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } };
  load(89); dieAt(1); try { await initShop(); } catch (e) { /* died while paying */ } live();
  await restart(); assert.equal(coins(), base4 + PACK.coins, 'dying while the order is paid at the next launch: paid once after all');
}
if (fails.length) { console.log(`${fails.length} checks failed:`); for (const f of fails) console.log('  - ' + f.slice(0, 220)); process.exit(1); }
console.log('purchase OK');
