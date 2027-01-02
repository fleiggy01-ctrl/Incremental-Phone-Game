// The product catalogue (tools/catalogue.mjs, what Google Play is given) against what the game does (brief BOTH-MON-001 and BOTH-MON-003):
// how many products there are, Play's length limits, and every description that promises something about progress, offline production or
// currency. Run: node test/catalogue-test.mjs   (prints "catalogue OK")
import assert from 'node:assert/strict';
const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const { catalogue } = await import('../tools/catalogue.mjs');
const D = await import('../js/data.js?v=91');
const S = await import('../js/state.js?v=91');
const { G } = S;
const list = catalogue(), byId = new Map(list.map((p) => [p.id, p]));

// ---- the count ----
assert.equal(list.length, 89, 'Spudillion sells 89 products (the brief says "about 175": that is not this catalogue)');
assert.equal(new Set(list.map((p) => p.id)).size, list.length, 'ids are unique'); assert.deepEqual([...byId.keys()].sort(), [...D.ALL_PRODUCT_IDS].sort(), 'the store catalogue and the game know the same ids');
assert.equal(list.filter((p) => p.type === 'consumable').length, 14, '6 packs + 6 first-purchase packs + Spud Jar + ... consumables'); assert.equal(list.filter((p) => p.type === 'non-consumable').length, 75);
for (const p of list) { assert.ok(p.title && p.title.length <= 55, `${p.id}: title ${p.title.length} chars`); assert.ok(p.description && p.description.length <= 200, `${p.id}: description ${p.description.length} chars`); assert.ok(p.cents >= 99 && p.cents <= 9999, `${p.id}: price ${p.cents}`); }

// ---- coin packs: the bonus badge, the first-purchase price, what is credited ----
const base = D.SHOP.coinPacks.find((p) => p.id === 'coins_120'), perDollar = (p) => p.coins / (Number(p.price.replace(/[^0-9.]/g, '')));
for (const p of D.SHOP.coinPacks) {
  const real = Math.max(0, Math.round(100 * (perDollar(p) / perDollar(base) - 1))), badge = Math.max(0, p.bonus);
  assert.ok(Math.abs(real - badge) <= 1, `${p.id}: badge +${badge}% but the pack is +${real}% per dollar`);
  const full = list.find((x) => x.id === p.id), first = list.find((x) => x.id === D.firstId(p.id));
  assert.ok(Math.abs(first.cents / full.cents - 0.9) < 0.005, `${p.id}: "10% off the first time" is ${(100 - 100 * first.cents / full.cents).toFixed(1)}% off`);
  assert.match(full.description, new RegExp(`^${p.coins} Skill Coins`)); assert.equal(full.description.includes('bonus'), p.bonus > 0, `${p.id}: the bonus is mentioned exactly when there is one`);
  assert.match(first.description, /10% off the first time/);
}
// ---- Starter Pack: "Double cash for every potato, forever, plus the Golden straw hat" ----
G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } }; S.recalc(); const v0 = S.valuePerPotato();
S.grantProducts([D.SHOP.starter.id]); S.recalc(); assert.ok(Math.abs(S.valuePerPotato() / v0 - 2) < 1e-9, 'Starter Pack doubles cash per potato');
assert.match(byId.get('starter_pack').description, /Double cash for every potato, forever/); assert.ok(D.SHOP.starter.grants.includes('hat:goldstraw')); assert.match(byId.get('starter_pack').description, /Golden straw hat/);
// ---- Pro Farmer: "Ad rewards straight away without watching the ad, and time away earns double" ----
{
  const proOff = (() => { G.s = S.newState(); G.s.tools = { pitchfork: 4 }; G.s.upg = { hauler: 1 }; G.s.tut = 99; G.iap.owned = []; S.recalc(); G.s.lastSeen = Date.now() - 3600e3; G.s.maxNow = G.s.lastSeen; return S.applyOffline().amt; })();
  const proOn = (() => { G.s = S.newState(); G.s.tools = { pitchfork: 4 }; G.s.upg = { hauler: 1 }; G.s.tut = 99; G.iap.owned = [D.SHOP.pro.id]; S.recalc(); G.s.lastSeen = Date.now() - 3600e3; G.s.maxNow = G.s.lastSeen; return S.applyOffline().amt; })();
  assert.ok(Math.abs(proOn / proOff - 2) < 1e-3, `time away earns double (the two runs start a few ms apart) with Pro (x${proOn / proOff})`); G.iap.owned = [];
  const pro = byId.get('pro_farmer'); assert.match(pro.description, /time away earns double/); assert.match(pro.description, /without watching the ad/);
  // (the description does not say that a Pro ad reward still uses up the day's ad limit: see docs, MON-003)
  assert.ok(D.SHOP.adsPerDay > 0);
}
// ---- Spud Jar ----
assert.match(byId.get('spud_jar').description, new RegExp(`opens at ${D.SHOP.jar.min}\\b`)); assert.match(byId.get('spud_jar').description, /Each new jar holds more/); assert.ok(D.SHOP.jar.capPerLevel > 0);
// ---- Fair Pass: looks, Skill Coins and Treats it promises ----
{
  const pass = byId.get('fair_pass').description, looks = Object.keys(D.FAIR_PAID_LOOKS).length;
  assert.match(pass, new RegExp(`${looks} exclusive season looks`), `the pass gives ${looks} looks`);
  assert.match(pass, new RegExp(`${D.treatsPerSeason()} Mysterious Pet Treats`), `the pass gives ${D.treatsPerSeason()} Treats`);
  const paidTreats = Array.from({ length: D.FAIR.tiers }, (_, i) => D.fairPaidReward(i + 1).filter((r) => r.k === 'treat').reduce((a, r) => a + r.n, 0)).reduce((a, b) => a + b, 0);
  assert.equal(paidTreats, D.treatsPerSeason(), 'the paid track pays exactly the Treats the description says');
  const freeTreats = Array.from({ length: D.FAIR.tiers }, (_, i) => D.fairFreeReward(i + 1).filter((r) => r.k === 'treat').length).reduce((a, b) => a + b, 0);
  assert.equal(freeTreats, 0, 'Mysterious Pet Treats come from the paid pass only (owner decision)');
  assert.match(pass, /extra Skill Coins on every tier/); assert.ok(D.FAIR_PAID_COINS > 0 && Array.from({ length: D.FAIR.tiers }, (_, i) => D.fairPaidReward(i + 1)[0]).every((r) => r.k === 'coins'));
  assert.match(pass, /4-week season/); assert.equal(D.FAIR.weeks, 4);
  assert.equal(list.filter((p) => /Treat/i.test(p.description)).map((p) => p.id).join(), 'fair_pass', 'no other product sells Treats');
}
// ---- packs and themes: the pets and outfits named are the ones granted ----
for (const s of D.SHOP.seasons) {
  const petVal = s.grants.find((g) => g.startsWith('pet:')).slice(4), pet = D.LEGEND_PETS.find((p) => p.val === petVal);
  assert.ok(pet, `${s.id}: pet ${petVal}`); assert.ok(s.desc.includes(`mythical ${pet.name}`), `${s.id}: says "${s.desc}" but grants a ${pet.name}`);
  assert.equal(byId.get(s.id).description.includes('mythical'), true);
}
// ---- Mysterious Pet Treats are not for sale anywhere else, Hired Hauler stays $1,500 ----
assert.equal(D.upgCost(D.UPGRADES.find((u) => u.id === 'hauler'), 0), 1500);
console.log('catalogue OK');
