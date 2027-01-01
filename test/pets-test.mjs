// Pets: rarities, XP from Vole Patrol, levels and skill points, pet skills, names, legendary pets,
// the Commune pet bonus, reporting names, and saves. Usage: node test/pets-test.mjs   (prints "pets OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate(2027, 0, 12, 9, 0, 0).getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const V = '?v=82';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const C = await import('../js/commune.js' + V);
const P = await import('../js/petgame.js' + V);
const { G } = S;

// every pet has a rarity with the right number of skills, all of them real and different
for (const v of D.LOOK_OPTS.pet.filter((x) => x !== 'none')) {
  const i = D.petInfo(v);
  assert.ok(i, `${v} has pet info`);
  assert.equal(i.skills.length, D.PET_RARITY[i.rarity].skills, `${v} skills for ${i.rarity}`);
  assert.equal(new Set(i.skills).size, i.skills.length, `${v} skills differ`);
  for (const k of i.skills) assert.ok(D.PET_SKILLS.some((x) => x.id === k), `${v}: ${k}`);
}
// cats and dogs are normal, the Shop's exotic pets rare, dragons, phoenixes and pegasi legendary
for (const v of ['pet10', 'pet11', 'pet12', 'pet13', 'pet1', 'pet2']) assert.equal(D.petInfo(v).rarity, 'normal', v);
for (const p of D.EXTRA_PETS.filter((x) => x.shop)) assert.equal(D.petInfo(p.val).rarity, 'rare', p.name);
for (const p of D.LEGEND_PETS) assert.equal(D.petInfo(p.val).rarity, 'legendary', p.name);
assert.deepEqual(D.LEGEND_PETS.map((p) => p.name), ['Dragon', 'Phoenix', 'Pegasus', 'Unicorn']);
// prices: legendary pets A$2.99 alone and in every seasonal pack (A$8.99); themes A$7.49
for (const p of D.SHOP.pets) assert.equal(p.price, 'A$2.99');
for (const p of D.SHOP.seasons) { assert.equal(p.price, 'A$8.99'); assert.ok(p.grants.some((g) => g.startsWith('pet:pet2')), `${p.id} has a legendary pet`); }
for (const p of D.SHOP.themes) assert.equal(p.price, 'A$7.49');
assert.equal(new Set(D.SHOP.seasons.map((p) => p.grants.find((g) => g.startsWith('pet:')))).size, 4, 'a different pet in each pack');

G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], ads: { day: '', count: 0 } }; S.recalc(); S.mapState(0); G.ready = true;
// no pet worn: no XP, nothing changes
assert.equal(S.wornPet(), null);
assert.equal(S.awardPetXp('done', 900).xp, 0);
assert.equal(G.s.petBest, 900, 'best score kept anyway');
// earn the brown dog (picking), wear it
assert.equal(S.isUnlocked('pet', 'pet10'), false);
G.s.total = 1e15; assert.equal(S.isUnlocked('pet', 'pet10'), false, 'the brown dog comes with farm 2, not with potatoes');
G.s.unlockedMax = 1; assert.ok(S.isUnlocked('pet', 'pet10'), 'farm 2 brings the brown dog');
// pets stay unlocked: the first check only records, later ones announce new pets
assert.deepEqual(S.keepPets(), []);
assert.ok(G.s.petsKept.includes('pet10'));
G.s.unlockedMax = 0; G.s.total = 0; assert.ok(S.isUnlocked('pet', 'pet10'), 'still unlocked after losing the farm');
G.s.unlockedMax = 1;
G.s.look.pet = 'pet10'; G.s.upg.basket = 12; S.recalc();
const hand0 = G.st.handPower, cap0 = G.st.capacity;
// XP: 100 a game, half for a fail, 1.5x for a great score; only MINI.perDay games a day
assert.equal(S.xpForResult('done'), 100); assert.equal(S.xpForResult('fail'), 50); assert.equal(S.xpForResult('great'), 150); assert.equal(S.xpForResult('perfect'), 200);
let r = S.awardPetXp('done', 1000);
assert.equal(r.xp, 100); assert.equal(r.levels, 1); assert.equal(S.petLevel('pet10'), 2); assert.equal(S.petPoints('pet10'), 1);
for (let k = 1; k < D.MINI.perDay; k++) S.awardPetXp('great', 1700);
assert.equal(S.petGamesLeft(), 0);
const lv = S.petLevel('pet10');
assert.equal(S.awardPetXp('great', 1700).xp, 0, 'no XP after the daily games');
assert.equal(S.petLevel('pet10'), lv);
now += 86400e3; G.s.maxNow = 0;
assert.equal(S.petGamesLeft(), D.MINI.perDay, 'new day, new games');
// XP for each level: 100, 150, 200...
assert.equal(D.petXpFor(1), 100); assert.equal(D.petXpFor(3), 200);
// pet skills: only the pet's own, one point a level, up to 10
assert.equal(S.buyPetSkill('pet10', 'charm'), false, 'not a brown dog skill');
const pts = S.petPoints('pet10');
assert.ok(pts >= 1);
assert.ok(S.buyPetSkill('pet10', 'digger'));
assert.ok(S.buyPetSkill('pet10', 'farmhand') || pts < 2);
assert.ok(G.st.handPower > hand0, 'Digger: more hand power');
if (pts >= 2) assert.ok(G.st.capacity > cap0, 'Farmhand: bigger basket');
while (S.petPoints('pet10') > 0) S.buyPetSkill('pet10', 'digger');
assert.equal(S.petPoints('pet10'), 0);
assert.equal(S.buyPetSkill('pet10', 'digger'), false, 'no points left');
// skills only work while the pet is worn
G.s.look.pet = 'none'; S.recalc(); assert.equal(G.st.handPower, hand0); G.s.look.pet = 'pet10'; S.recalc();
// names: the first is free, changing it costs a point; unkind names are refused
assert.equal(S.namePet('pet10', 'f u c k').r, 'bad');
assert.equal(S.namePet('pet10', 'Rusty').r, 'ok');
assert.equal(S.petShownName('pet10'), 'Rusty');
assert.equal(S.namePet('pet10', 'Biscuit').r, 'points', 'renaming needs a point');
G.s.pets.pet10.lvl++; assert.equal(S.petPoints('pet10'), 1);
assert.equal(S.namePet('pet10', 'Biscuit').r, 'ok');
assert.equal(S.petPoints('pet10'), 0, 'the rename used the point');
assert.equal(S.namePet('pet10', 'BISCUIT').r, 'ok', 'a change of capitals only is free');
assert.equal(S.petShownName('pet10'), 'BISCUIT'); assert.equal(S.petPoints('pet10'), 0); assert.equal(G.s.pets.pet10.renames, 1, 'and is not counted as a rename');
assert.equal(S.namePet('pet11', 'Spot').r, 'none', 'not owned');
// the player's name: filtered; until one is picked, the made-up name is used
assert.equal(S.setName('sh1t head').r, 'bad');
assert.equal(C.myName(), C.publicName());
assert.equal(S.setName('Tater Tot').r, 'ok');
assert.equal(C.myName(), 'Tater Tot');
// legendary pets: earned late, or bought (alone or in a seasonal pack)
const dragon = D.LEGEND_PETS[0], uni = D.LEGEND_PETS[3];
assert.equal(S.isUnlocked('pet', dragon.val), false);
G.s.bestMap = 49; assert.ok(S.isUnlocked('pet', dragon.val), 'farm 50 earns the Dragon');
assert.deepEqual(S.keepPets(), [dragon.val], 'a new pet is announced once');
assert.deepEqual(S.keepPets(), []);
assert.equal(S.isUnlocked('pet', uni.val), false);
S.grantProducts(['season_easter']); assert.ok(S.isUnlocked('pet', uni.val), 'the Easter pack has the Unicorn');
assert.equal(S.isUnlocked('pet', 'pet21'), false);
S.grantProducts(['pet_phoenix']); assert.ok(S.isUnlocked('pet', 'pet21'), 'bought on its own');
G.s.pets.pet10.lvl = 25; assert.ok(S.legendEarned(uni), 'a level 25 pet earns the Unicorn');
// Rarer pets help the Commune more
G.s.unlockedMax = 6; G.s.map = 6; S.recalc();
assert.ok(C.joinCommune(now));
G.s.look.pet = 'pet20'; S.recalc();
const mine = C.teamPetBonus(now), bots = C.members(now).reduce((a, m) => a + (D.petInfo(m.look.pet) ? D.PET_RARITY[D.petInfo(m.look.pet).rarity].team : 0), 0);
assert.ok(Math.abs(mine - (0.03 + bots)) < 1e-9, 'a legendary pet adds 3%, plus the members\' pets');
C.coCheck(now);
assert.ok(Math.abs(G.s.co.petBonus - mine) < 1e-3);
C.coSwap(now);
const withPets = G.st.handPower;
G.s.co.petBonus = 0; S.recalc();
assert.ok(withPets > G.st.handPower, 'the pet bonus works on the Commune farm');
C.coCheck(now); C.coSwap(now);
// reporting a member's name hides it on this phone
const m = C.members(now)[0];
const before = C.memberName(m);
assert.ok(C.reportName(m));
assert.notEqual(C.memberName(m), before);
assert.equal(C.reportName(m), false, 'once is enough');
// saves: odd pet data is cleaned up and points can't be spent twice
S.save();
const raw = JSON.parse(store[S.SAVE_KEY]);
raw.pets.pet10 = { xp: -5, lvl: 3, sk: { digger: 50, charm: 4 }, name: 'b1tch', renames: 0 };
raw.pets.bogus = { lvl: 99 };
if (raw.co) raw.co.petBonus = 'lots';
raw.name = 'fuuuck';
store[S.SAVE_KEY] = JSON.stringify(raw);
S.load();
const p10 = G.s.pets.pet10;
assert.equal(p10.name, '', 'unkind pet name dropped');
assert.equal(p10.xp, 0);
assert.ok(!p10.sk.charm, 'only its own skills');
assert.ok(p10.sk.digger <= 2, 'no more points than levels');
assert.ok(!G.s.pets.bogus);
if (G.s.co) assert.ok(Number.isFinite(G.s.co.petBonus) && G.s.co.petBonus >= 0 && G.s.co.petBonus <= 1, 'damaged pet bonus is cleaned');
assert.equal(G.s.name, 'Farmer', 'unkind farmer name dropped');
assert.ok(G.s.petsKept.includes('pet10'), 'kept pets survive a reload');
S.resetSave(); assert.ok(S.isUnlocked('pet', 'pet10'), 'and Reset all progress');
assert.ok(G.s.reported.includes(m.id), 'reports kept');

// Vole Patrol: a game that ends on time, bonks, misses and voles that get away
{
  const g = P.newGame(() => 0.5);
  let hits = 0;
  for (let k = 0; k < 60 * 45 && !g.over; k++) {
    P.step(g, 1 / 60);
    const v = P.upVoles(g).find((x) => g.t - x.born > 0.3);
    if (v) { const h = P.holeAt(v.hole); if (P.tapAt(g, h.x, h.y - 6).hit) hits++; }
  }
  assert.ok(g.over && g.result !== 'fail', 'a perfect player finishes');
  assert.ok(hits > 30 && g.score >= D.MINI.greatScore, `a perfect player scores high (${g.score})`);
  assert.equal(g.result, g.escaped === 0 ? 'perfect' : 'great', 'no voles getting away is a perfect game');
  const g2 = P.newGame(() => 0.3);
  while (!g2.over) P.step(g2, 1 / 30);
  assert.equal(g2.result, 'fail', 'voles left alone run off with the potatoes');
  assert.equal(g2.lives, 0);
  assert.ok(g2.t < D.MINI.secs);
  const g3 = P.newGame(() => 0.5);
  assert.ok(P.tapAt(g3, 0, 0).miss);
}
console.log('pets OK');
