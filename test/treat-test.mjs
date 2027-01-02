// Mysterious Pet Treats and the Mythical rarity: costs, where Treats come from, new skill slots, the Mythical bonuses,
// skills past level 10, saves, the cloud merge, and what Reset and Replant keep. Usage: node test/treat-test.mjs   (prints "treats OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate('2027-01-13T10:00:00+10:00').getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.location = { reload() {} }; const ss = {}; globalThis.sessionStorage = { getItem: (k) => ss[k] ?? null, setItem: (k, v) => { ss[k] = String(v); }, removeItem: (k) => { delete ss[k]; } };
const AEST = (s) => new RealDate(`${s}+10:00`).getTime();

const V = '?v=87';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const F = await import('../js/fair.js' + V);
const C = await import('../js/commune.js' + V);
const T = await import('../js/treatsave.js' + V);
const Cl = await import('../js/cloud.js' + V);
const { G } = S;
const fresh = () => { G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } }; G.haul = null; S.recalc(); S.mapState(0); G.ready = false; };
const at = (s) => { now = AEST(s); };
const reload = () => { store[S.SAVE_KEY] = JSON.stringify(G.s); S.load(); };
const give = (n) => { S.addTreats(n, 1); S.syncTreats(); };   // Treats for the tests that are not about where they come from
// the owner's rule (2 Jan): a pet must be at its max level (every skill at level 10) before a Treat can lift its rarity.
// Most tests here are about Treats, so up() maxes the pet's skills first; the rule itself is tested just below.
const maxAll = (id) => { const r = S.petRecord(id); if (r) for (const k of D.petInfo(id).skills) { const add = Math.max(0, 10 - (r.sk[k] || 0)); r.sk[k] = (r.sk[k] || 0) + add; r.lvl += add; } };   // levels rise with the skills, so free points stay the same
const up = (id) => { maxAll(id); return S.upgradePet(id); };
const own = (val) => { G.s.pets[val] = G.s.pets[val] || { xp: 0, lvl: 1, sk: {}, name: '', renames: 0 }; G.s.petsKept = G.s.petsKept || []; };
const wear = (val) => { G.s.look.pet = val; S.recalc(); };

// ---------- the rarities and the cost of each step ----------
assert.deepEqual(D.RARITY_ORDER, ['normal', 'rare', 'legendary', 'mythical']);
assert.deepEqual(['rare', 'legendary', 'mythical'].map((r) => D.PET_RARITY[r].cost), [2, 5, 10], 'Normal to Rare 2, Rare to Legendary 5, Legendary to Mythical 10');
assert.deepEqual(D.RARITY_ORDER.map((r) => D.PET_RARITY[r].skills), [2, 3, 4, 4]);
assert.deepEqual(D.RARITY_ORDER.map((r) => D.PET_RARITY[r].team), [0.01, 0.02, 0.03, 0.05]);
assert.deepEqual(D.RARITY_ORDER.map((r) => D.PET_RARITY[r].own), [0, 0, 0, 0.05], 'only Mythical adds to the own farm');
assert.equal(D.nextRarity('mythical'), null, 'nothing above Mythical');
// every pet that was legendary is Mythical now (its data says mythical; none is legendary)
for (const v of ['pet9', 'pet20', 'pet21', 'pet22', 'pet23']) assert.equal(D.petInfo(v).rarity, 'mythical', v);
assert.ok(D.PET_VALS.every((v) => D.basePetInfo(v).rarity !== 'legendary'), 'Legendary is reached only with Treats');
assert.deepEqual(D.LEGEND_PETS.map((p) => p.name), ['Dragon', 'Phoenix', 'Pegasus', 'Unicorn']);
assert.equal(D.SHOP.pets.length, 4); assert.ok(D.SHOP.pets.every((p) => p.price === 'A$2.99'), 'the price stays');
assert.ok(D.SHOP.seasons.every((p) => p.price === 'A$8.99' && /mythical/.test(p.desc) && !/legendary/.test(p.desc)), 'packs say Mythical');

// ---------- Treats come only from paid Fair Pass tiers, 10 a season ----------
assert.equal(D.treatsPerSeason(), 10);
const paidTreats = [];
for (let t = 1; t <= D.FAIR.tiers; t++) { assert.ok(!D.fairFreeReward(t).some((r) => r.k === 'treat'), `free tier ${t} gives no Treat`); if (D.fairPaidReward(t).some((r) => r.k === 'treat')) paidTreats.push(t); }
assert.deepEqual(paidTreats, [3, 6, 9, 12, 15, 18, 21, 24, 27, 30], 'every 3rd paid tier');
assert.ok(D.fairPaidReward(30).some((r) => r.k === 'look') && D.fairPaidReward(30).some((r) => r.k === 'coins'), 'the tiers still give what they gave');
assert.ok(D.ALL_PRODUCT_IDS.every((id) => !/treat/i.test(id)), 'not sold on its own');
at('2027-01-13T10:00:00'); fresh(); F.ensureFair();
G.s.fair.points = D.FAIR.tierPts * 30;
F.claimAll();
assert.equal(G.s.treats.got, 0, 'the free row gives no Treats');
assert.equal(F.claimTier('paid', 3).ok, false, 'no pass, no paid tier');
S.creditPass(1, 'GPA.t');   // the pass bought in the middle of the season: every tier already reached can be claimed
const r3 = F.claimTier('paid', 3); assert.ok(r3.ok && r3.treats === 1 && r3.icons.includes('treat'));
assert.equal(G.s.treats.got, 1); assert.equal(S.treatsLeft(), 1);
assert.ok(F.claimTier('paid', 4).ok); assert.equal(G.s.treats.got, 1, 'a tier without a Treat gives none');
assert.equal(F.claimTier('paid', 3).ok, false); assert.equal(G.s.treats.got, 1, 'claimed once');
const all = F.claimAll(); assert.equal(all.treats, 9); assert.equal(G.s.treats.got, 10, '10 in a season');
assert.equal(F.rewardText({ k: 'treat', n: 1 }), '1 Mysterious Pet Treat');
// the season-end grant: unclaimed paid tiers' Treats are given with everything else
fresh(); F.ensureFair(); S.creditPass(1, 'GPA.e'); G.s.fair.points = D.FAIR.tierPts * 12;
now += 28 * 86400e3; G.s.maxNow = now; F.ensureFair();
assert.equal(G.s.treats.got, 4, 'tiers 3, 6, 9 and 12'); assert.equal(G.s.fairSummary.treats, 4, 'the summary tells');
assert.equal(G.s.treats.by[1], 4);
// without the pass, nothing at the end of the season
fresh(); at('2027-01-13T10:00:00'); F.ensureFair(); G.s.fair.points = D.FAIR.tierPts * 30; now += 28 * 86400e3; G.s.maxNow = now; F.ensureFair();
assert.equal(G.s.treats.got, 0, 'no pass, no Treats'); at('2027-01-13T10:00:00');
// two seasons add up
fresh(); F.ensureFair(); S.creditPass(1, 'GPA.1'); G.s.fair.points = D.FAIR.tierPts * 30; F.claimAll();
now += 28 * 86400e3; G.s.maxNow = now; F.ensureFair(); S.creditPass(2, 'GPA.2'); G.s.fair.points = D.FAIR.tierPts * 30; F.claimAll();
assert.equal(G.s.treats.got, 20, 'two seasons of the pass'); assert.deepEqual(G.s.treats.by, { 1: 10, 2: 10 }); at('2027-01-13T10:00:00');

// ---------- upgrading a pet ----------
fresh(); S.recalc();
G.s.total = 1e30; own('pet11'); assert.ok(S.isUnlocked('pet', 'pet11'), 'the test pet is owned');
assert.equal(D.petInfo('pet11').rarity, 'normal');
assert.equal(up('pet11'), false, 'no Treats');
give(1); assert.equal(up('pet11'), false, '1 is not 2');
give(0); S.addTreats(1, 2); S.syncTreats(); assert.equal(S.treatsLeft(), 2);
assert.equal(up('pet11'), true); assert.equal(D.petInfo('pet11').rarity, 'rare', 'Normal to Rare');
assert.equal(S.treatsLeft(), 0); assert.equal(G.s.pets.pet11.rarity, 'rare');
assert.equal(D.petInfo('pet11').skills.length, 3, 'a Rare pet has 3 skills');
S.addTreats(4, 3); S.syncTreats(); assert.equal(up('pet11'), false, '4 is not 5'); S.addTreats(1, 4); S.syncTreats();
assert.equal(up('pet11'), true); assert.equal(D.petInfo('pet11').rarity, 'legendary', 'Rare to Legendary');
assert.equal(D.petInfo('pet11').skills.length, 4);
S.addTreats(9, 5); S.syncTreats(); assert.equal(up('pet11'), false, '9 is not 10'); S.addTreats(1, 6); S.syncTreats();
assert.equal(up('pet11'), true); assert.equal(D.petInfo('pet11').rarity, 'mythical', 'Legendary to Mythical');
assert.equal(S.treatsLeft(), 0); assert.equal(G.s.treats.used, 17, '2 + 5 + 10 = 17 Treats to take a Normal pet to Mythical');
S.addTreats(50, 7); S.syncTreats(); assert.equal(up('pet11'), false, 'no upgrade past Mythical'); assert.equal(S.treatsLeft(), 50, 'and nothing is spent');
assert.equal(D.petInfo('pet12').rarity, 'normal', 'the other pets are untouched');
assert.equal(up('pet13'), false, 'a pet you do not have');
// the cost is for the next step only; a Rare pet starts at the Legendary step
fresh(); G.s.total = 1e30; own('pet14'); G.s.pets.pet14.xp = 0;
S.grantProducts(['item_pet_parrot']);
assert.equal(D.petInfo('pet14').rarity, 'rare'); give(5); assert.equal(S.petUpgradeCost('pet14'), 5); assert.equal(up('pet14'), true); assert.equal(D.petInfo('pet14').rarity, 'legendary');
assert.equal(S.treatsLeft(), 0);
// a Mythical pet from the start has no upgrade
assert.equal(S.petUpgradeCost('pet20'), 0);

// ---------- new skill slots: fixed, pet-specific, start at level 0 ----------
fresh(); G.s.total = 1e30; own('pet11'); give(17);
const skills0 = D.petInfo('pet11').skills.slice();
G.s.pets.pet11.lvl = 20; G.s.pets.pet11.sk = { [skills0[0]]: 4 };
up('pet11');
const sk1 = D.petInfo('pet11').skills;
assert.deepEqual(sk1.slice(0, 2), skills0, 'the pet keeps its own skills, in order');
assert.equal(sk1.length, 3); assert.ok(!skills0.includes(sk1[2]), 'the new one is one it did not have');
assert.equal(G.s.pets.pet11.sk[skills0[0]], 10, 'levels stay (maxed before the upgrade)'); assert.equal(G.s.pets.pet11.sk[sk1[2]] || 0, 0, 'the new skill starts at level 0');
up('pet11'); up('pet11');
const sk3 = D.petInfo('pet11').skills; assert.equal(sk3.length, 4); assert.deepEqual(sk3.slice(0, 3), sk1); assert.equal(new Set(sk3).size, 4);
// deterministic: the same on every phone, whatever order things happen in, and different pets learn in different orders
assert.deepEqual(D.petSkillsAt('pet11', 'mythical'), sk3); assert.deepEqual(D.petSkillsAt('pet11', 'mythical'), D.petSkillsAt('pet11', 'mythical'));
assert.deepEqual(D.petSkillsAt('pet11', 'rare'), sk1); assert.deepEqual(D.petSkillsAt('pet11', 'normal'), skills0);
const orders = new Set(D.PET_VALS.filter((v) => D.basePetInfo(v).rarity === 'normal').map((v) => D.petSkillsAt(v, 'mythical').join()));
assert.ok(orders.size > 3, 'the order depends on the pet');
for (const v of D.PET_VALS) for (const r of D.RARITY_ORDER) { const k = D.petSkillsAt(v, r); assert.ok(k.length >= D.basePetInfo(v).skills.length && new Set(k).size === k.length, `${v} ${r}`); }
// points still come from levels (the new skill is learned with a point)
// (every skill had to be maxed before each upgrade, so all 4 are at 10 now; the next level of one costs a Treat)
wear('pet11'); assert.ok(S.petPoints('pet11') > 0); assert.equal(G.s.pets.pet11.sk[sk3[3]], 10); give(1); assert.ok(S.buyPetSkill('pet11', sk3[3]), 'a maxed Mythical skill goes on for a Treat'); assert.equal(G.s.pets.pet11.sk[sk3[3]], 11);

// ---------- the Mythical bonuses ----------
fresh(); G.s.total = 1e30; G.s.unlockedMax = 6; G.s.map = 6; own('pet11'); S.grantProducts(['pet_dragon']); S.recalc();
S.mapState(6);
const basePower = G.st.valueMult; assert.equal(G.st.mythic, 1);
wear('pet11'); assert.equal(G.st.valueMult, basePower, 'a normal pet adds nothing to the farm');
wear('pet20');
assert.ok(Math.abs(G.st.valueMult / basePower - 1.05) < 1e-9, 'a worn Mythical pet: +5% to everything the farm earns');
wear('none'); assert.equal(G.st.valueMult, basePower, 'not worn, no bonus');
G.s.look.pet = 'pet20'; S.recalc();
// the team bonus: 5% for a Mythical pet instead of 3%
assert.ok(C.joinCommune(now), 'joined a Commune');
const bots = C.members(now).reduce((a, m) => a + (D.basePetInfo(m.look.pet) ? D.PET_RARITY[D.basePetInfo(m.look.pet).rarity].team : 0), 0);
assert.ok(Math.abs(C.teamPetBonus(now) - (0.05 + bots)) < 1e-9, 'Mythical adds 5% to the team farm');
// upgraded pets count the same way as pets that were Mythical to begin with
G.s.look.pet = 'pet11'; S.recalc(); assert.ok(Math.abs(C.teamPetBonus(now) - (0.01 + bots)) < 1e-9);
give(17); up('pet11'); up('pet11'); maxAll('pet11'); S.recalc(); const legendPower = G.st.valueMult; up('pet11');
assert.ok(Math.abs(C.teamPetBonus(now) - (0.05 + bots)) < 1e-9, 'an upgraded pet adds what its new rarity adds'); assert.ok(Math.abs(G.st.valueMult / legendPower - 1.05) < 1e-9, 'and its own-farm bonus');
// a made-up member's pet is not changed by the player's upgrades
assert.equal(D.basePetInfo('pet11').rarity, 'normal');
// on the Commune farm the own-farm bonus is off (the team bonus is the Commune's)
C.coCheck(now); C.coSwap(now);
assert.equal(G.st.mythic, 1, 'no own-farm bonus on the Commune farm'); C.coSwap(now); assert.equal(G.st.mythic, 1.05);

// ---------- skills past level 10 ----------
fresh(); G.s.total = 1e30; S.grantProducts(['pet_dragon']); own('pet20'); wear('pet20');
const p20 = G.s.pets.pet20, k0 = D.petInfo('pet20').skills[0];
p20.lvl = 40; p20.sk = { [k0]: 10 };
assert.equal(S.buyPetSkill('pet20', k0), false, 'past 10 needs a Treat'); assert.equal(G.s.pets.pet20.sk[k0], 10);
give(3);
assert.ok(S.buyPetSkill('pet20', k0)); assert.equal(p20.sk[k0], 11); assert.equal(S.treatsLeft(), 2, 'each level costs 1 Treat');
assert.equal(S.petPoints('pet20'), 40 - 1 - 10, 'and no skill point');
assert.ok(S.buyPetSkill('pet20', k0)); assert.ok(S.buyPetSkill('pet20', k0)); assert.equal(p20.sk[k0], 13); assert.equal(S.treatsLeft(), 0);
assert.equal(S.buyPetSkill('pet20', k0), false, 'no Treats left');
assert.equal(S.petFx()[k0], 13 * D.PET_SKILLS.find((k) => k.id === k0).per, 'the effect per level stays the same, so the gain is linear');
give(200); for (let i = 0; i < 150; i++) assert.ok(S.buyPetSkill('pet20', k0)); assert.equal(p20.sk[k0], 163, 'no level limit');
// below 10 it still costs points
const k1 = D.petInfo('pet20').skills[1]; assert.ok(S.buyPetSkill('pet20', k1)); assert.equal(G.s.treats.used, 3 + 150, 'a point, not a Treat');
// other rarities stop at 10
fresh(); G.s.total = 1e30; own('pet11'); wear('pet11'); give(100);
G.s.pets.pet11.lvl = 50; const kk = D.petInfo('pet11').skills[0]; G.s.pets.pet11.sk = { [kk]: 10 };
assert.equal(S.buyPetSkill('pet11', kk), false, 'Normal pets stop at 10'); assert.equal(S.treatsLeft(), 100);
up('pet11'); up('pet11'); assert.equal(S.buyPetSkill('pet11', kk), false, 'Legendary stops at 10 too');
up('pet11'); assert.equal(S.buyPetSkill('pet11', kk), true, 'Mythical goes on'); assert.equal(G.s.pets.pet11.sk[kk], 11);

// ---------- saving: sanitizing ----------
fresh(); at('2027-01-13T10:00:00'); F.ensureFair(); G.s.total = 1e30; own('pet11'); give(0);
S.creditPass(1, 'GPA.s'); G.s.fair.points = D.FAIR.tierPts * 30; F.claimAll(); reload();
assert.equal(G.s.treats.got, 10, 'a save round trip keeps the Treats');
G.s.pets.pet11 = G.s.pets.pet11 || {}; own('pet11'); G.s.pets.pet11.lvl = 30; up('pet11'); up('pet11'); up('pet11'); reload();
assert.equal(D.petInfo('pet11').rarity, 'legendary', '2 + 5 = 7 spent of 10: Legendary; the 10 for Mythical is not there'); assert.equal(G.s.treats.used, 7); assert.equal(S.treatsLeft(), 3);
const raw = () => JSON.parse(store[S.SAVE_KEY]);
const put = (o) => { store[S.SAVE_KEY] = JSON.stringify(o); S.load(); };
{ const o = raw(); o.treats = { got: -5, used: -3, by: { 1: -4, x: 5, 2: 'lots' } }; put(o);
  assert.ok(G.s.treats.got >= 0 && G.s.treats.used >= 0 && Number.isFinite(G.s.treats.got), 'negative numbers are cleaned'); }
{ const o = raw(); o.treats = { got: Infinity, used: NaN, by: { 1: 1e99, 2: Infinity } }; put(o);
  assert.ok(G.s.treats.got <= 2 * 10 && Number.isFinite(G.s.treats.got) && Number.isFinite(G.s.treats.used), 'non-finite values are cleaned, and a season holds at most 10'); }
{ fresh(); const o = JSON.parse(JSON.stringify(G.s)); o.pets = { pet11: { xp: 0, lvl: 40, sk: { [D.petInfo('pet11').skills[0]]: 30 }, name: '', renames: 0, rarity: 'mythical' } }; o.treats = { got: 5, used: 5, by: { 1: 5 } }; put(o);
  assert.ok(G.s.treats.used <= G.s.treats.got, 'used is never more than got: Treats that were never earned are taken back');
  assert.ok(G.s.treats.used <= 5); assert.notEqual(G.s.pets.pet11.rarity, 'mythical', 'the upgrade nobody paid for is gone'); }
{ fresh(); const o = JSON.parse(JSON.stringify(G.s)); o.pets = { pet11: { xp: 0, lvl: 1, sk: {}, name: '', renames: 0, rarity: 'bogus' }, pet20: { xp: 0, lvl: 1, sk: {}, name: '', renames: 0, rarity: 'normal' }, pet12: { xp: 0, lvl: 1, sk: {}, name: '', renames: 0, rarity: 'legendary' } };
  o.treats = { got: 100, used: 0, by: { 1: 10, 2: 10 } }; put(o);
  assert.equal(G.s.pets.pet11.rarity, undefined, 'an unknown rarity is dropped'); assert.equal(G.s.pets.pet20.rarity, undefined, 'a rarity below the pet\'s own is dropped');
  assert.equal(G.s.treats.got, 20, 'got is worked out from the seasons, not trusted'); assert.equal(G.s.treats.used, 7, 'used is worked out from the pets'); }
{ fresh(); const o = JSON.parse(JSON.stringify(G.s)); o.treats = 'lots'; put(o); assert.deepEqual(G.s.treats, { got: 0, used: 0, by: {} }, 'an old save has none'); }
{ fresh(); const o = JSON.parse(JSON.stringify(G.s)); delete o.treats; put(o); assert.equal(G.s.treats.got, 0); }
// a Mythical pet's level past 10 is kept by a save with enough Treats, and points are not counted for it
{ fresh(); G.s.total = 1e30; S.grantProducts(['pet_dragon']); own('pet20'); const k = D.petInfo('pet20').skills[0]; G.s.pets.pet20.lvl = 12; G.s.pets.pet20.sk = { [k]: 25 }; S.addTreats(10, 1); S.addTreats(5, 2); S.syncTreats(); reload();
  assert.equal(G.s.pets.pet20.sk[k], 25, 'skills past 10 survive'); assert.equal(G.s.treats.used, 15); assert.equal(S.petPoints('pet20'), 1, 'only the first 10 levels used points (11 available)'); }

// ---------- the cloud merge ----------
{ const a = { got: 3, used: 2, by: { 1: 3 } }, b = { got: 10, used: 1, by: { 1: 5, 2: 5 } };
  const m = T.mergeTreats(a, b); assert.deepEqual(m.by, { 1: 5, 2: 5 }); assert.equal(m.got, 10); assert.equal(m.used, 2, 'the most of each');
  assert.deepEqual(T.mergeTreats(m, a).by, m.by, 'merging again changes nothing'); assert.deepEqual(T.mergeTreats(null, null), { got: 0, used: 0, by: {} }); }
{ const mine = { pet11: { xp: 5, lvl: 3, sk: { guard: 12 }, rarity: 'rare' }, pet12: { xp: 9, lvl: 9, sk: {} } };
  const cloud = { pet11: { xp: 90, lvl: 20, sk: { guard: 4 }, rarity: 'legendary' }, pet13: { xp: 1, lvl: 2, sk: {} } };
  const m = T.mergePets(cloud, mine, D.PET_SKILL_MAX);
  assert.equal(m.pet11.rarity, 'legendary', 'the higher rarity wins'); assert.equal(m.pet11.lvl, 20, 'the cloud\'s levels are used'); assert.equal(m.pet11.sk.guard, 12, 'the higher level past the cap wins');
  assert.ok(m.pet12 && m.pet13, 'pets from both sides');
  const m2 = T.mergePets(mine, cloud, D.PET_SKILL_MAX); assert.equal(m2.pet11.rarity, 'legendary'); assert.equal(m2.pet11.lvl, 3, 'the other direction uses this phone\'s levels'); assert.equal(m2.pet11.sk.guard, 12); }
// applying a cloud save keeps both phones' upgrades and Treats
{ fresh(); G.s.total = 1e30; own('pet11'); give(2); up('pet11');   // this phone: Rare, 2 Treats earned and spent
  const cloudSave = JSON.parse(JSON.stringify(G.s)); cloudSave.pets = { pet11: { xp: 0, lvl: 1, sk: {}, name: '', renames: 0 } }; cloudSave.treats = { got: 12, used: 0, by: { 1: 2, 2: 10 } };
  Cl.applyCloud({ save: cloudSave, iap: null, at: 1, total: 1, progress: 1 });   // writes the merged save, then reloads the page (mocked)
  S.load();

  assert.equal(G.s.treats.got, 12); assert.equal(D.petInfo('pet11').rarity, 'rare', 'the upgrade from this phone survives'); assert.equal(S.treatsLeft(), 10, '12 earned, 2 spent'); }

// ---------- kept through Reset and Replant ----------
{ fresh(); G.s.total = 1e30; own('pet11'); give(9); up('pet11'); up('pet11'); up('pet11'); assert.equal(D.petInfo('pet11').rarity, 'legendary'); give(10); up('pet11');
  assert.equal(D.petInfo('pet11').rarity, 'mythical');
  const before = JSON.stringify(G.s.treats), rar = G.s.pets.pet11.rarity;
  G.s.unlockedMax = 40; G.s.runTotal = 5e13; G.s.total = 5e13; S.recalc(); assert.ok(S.replantReady()); S.replant();
  assert.equal(JSON.stringify(G.s.treats), before, 'a Replant keeps the Treats'); assert.equal(G.s.pets.pet11.rarity, rar, 'and the rarity');
  S.resetSave(); assert.equal(JSON.stringify(G.s.treats), before, 'Reset all progress keeps the Treats'); assert.equal(G.s.pets.pet11.rarity, 'mythical', 'and the pet\'s rarity');
  assert.ok(S.RESET_KEEPS.includes('treats')); }
// the Reset list in the privacy policy says so
import { readFileSync } from 'node:fs';
const privacy = readFileSync(new URL('../privacy.html', import.meta.url), 'utf8');
assert.ok(/Mysterious Pet Treats/.test(privacy), 'privacy.html lists the Treats');
console.log('treats OK');

// ---- a pet must be at its max level before a Treat upgrade ----
{
  G.s.petsKept = [...new Set([...(G.s.petsKept || []), 'pet10'])];
  const r = S.petRecord('pet10'); r.rarity = undefined; r.sk = { [D.petInfo('pet10').skills[0]]: 10 };
  S.addTreats(20, 40); S.syncTreats();
  const before = S.treatsLeft();
  assert.equal(S.petIsMaxed('pet10'), false); assert.deepEqual(S.petMaxed('pet10'), [1, 2]);
  assert.equal(S.upgradePet('pet10'), false, 'one skill short of the max: no upgrade');
  assert.equal(S.treatsLeft(), before, 'no Treats used');
  r.sk[D.petInfo('pet10').skills[1]] = 10;
  assert.equal(S.petIsMaxed('pet10'), true); assert.equal(S.upgradePet('pet10'), true, 'maxed: upgrades');
  assert.equal(S.petIsMaxed('pet10'), false, 'the new skill starts at 0, so it must be maxed again');
  assert.equal(S.upgradePet('pet10'), false, 'not again until the new skill is maxed too');
  console.log('treat max-level rule OK');
}

// ---- unused points stay with the pet and are there for the new skills after an upgrade ----
{
  G.s.petsKept = [...new Set([...(G.s.petsKept || []), 'pet12'])];
  const r = S.petRecord('pet12'); r.rarity = undefined; r.renames = 0;
  const [a, b] = D.petInfo('pet12').skills; r.sk = { [a]: 10, [b]: 10 }; r.lvl = 1 + 20 + 7;   // maxed, with 7 points saved
  assert.equal(S.petPoints('pet12'), 7, 'a maxed pet keeps its points');
  S.addTreats(2, 41); S.syncTreats(); assert.equal(S.upgradePet('pet12'), true);
  const fresh = D.petInfo('pet12').skills[2];
  assert.equal(S.petPoints('pet12'), 7, 'the saved points are still there after the upgrade');
  G.s.look.pet = 'pet12'; for (let i = 0; i < 7; i++) assert.ok(S.buyPetSkill('pet12', fresh));
  assert.equal(G.s.pets.pet12.sk[fresh], 7); assert.equal(S.petPoints('pet12'), 0, 'spent on the new skill');
  console.log('treat saved points OK');
}
