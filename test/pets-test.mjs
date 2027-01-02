// Pets: rarities, XP from the pet games, levels and skill points, pet skills, names, mythical pets,
// the Commune pet bonus, reporting names, and saves. Usage: node test/pets-test.mjs   (prints "pets OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate(2027, 0, 12, 9, 0, 0).getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const V = '?v=87';
const { rng: seeded } = await import('../js/util.js' + V);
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
// cats and dogs are normal, the Shop's exotic pets rare, dragons, phoenixes, pegasi and unicorns (and the last Replant pet) mythical
for (const v of ['pet10', 'pet11', 'pet12', 'pet13', 'pet1', 'pet2']) assert.equal(D.petInfo(v).rarity, 'normal', v);
for (const p of D.EXTRA_PETS.filter((x) => x.shop)) assert.equal(D.petInfo(p.val).rarity, 'rare', p.name);
for (const p of D.LEGEND_PETS) assert.equal(D.petInfo(p.val).rarity, 'mythical', p.name);
assert.equal(D.petInfo('pet9').rarity, 'mythical', 'the last Replant pet was legendary too');
assert.deepEqual(D.LEGEND_PETS.map((p) => p.name), ['Dragon', 'Phoenix', 'Pegasus', 'Unicorn']);
// prices: mythical pets A$2.99 alone and in every seasonal pack (A$8.99); themes A$7.49
for (const p of D.SHOP.pets) assert.equal(p.price, 'A$2.99');
for (const p of D.SHOP.seasons) { assert.equal(p.price, 'A$8.99'); assert.ok(p.grants.some((g) => g.startsWith('pet:pet2')), `${p.id} has a mythical pet`); }
for (const p of D.SHOP.themes) assert.equal(p.price, 'A$7.49');
assert.equal(new Set(D.SHOP.seasons.map((p) => p.grants.find((g) => g.startsWith('pet:')))).size, 4, 'a different pet in each pack');

G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], ads: { day: '', count: 0 } }; S.recalc(); S.mapState(0); G.ready = true;
// no pet worn: no XP, nothing changes
assert.equal(S.wornPet(), null);
assert.equal(S.awardPetXp('done', 900).xp, 0);
assert.equal(G.s.petBest.voles, 900, 'best score kept anyway');
// earn the brown dog (picking), wear it
assert.equal(S.isUnlocked('pet', 'pet10'), false);
G.s.total = D.FIRST_PET_AT - 1; assert.equal(S.isUnlocked('pet', 'pet10'), false, 'not yet: the goal is picking 1,000 potatoes');
G.s.unlockedMax = 1; assert.equal(S.isUnlocked('pet', 'pet10'), false, 'farm 2 no longer brings the brown dog (build 87)');
G.s.total = D.FIRST_PET_AT; assert.ok(S.isUnlocked('pet', 'pet10'), 'picking 1,000 potatoes in total brings the brown dog');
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
// all three games share the 5 a day, and each keeps its own best score
{
  const best0 = { ...G.s.petBest };
  S.awardPetXp('done', 700, 'sort'); S.awardPetXp('done', 50, 'sort');
  assert.equal(G.s.petBest.sort, 700, 'best Sorting Shed score');
  assert.equal(G.s.petBest.voles, best0.voles, 'the other games are untouched');
  S.awardPetXp('great', 1500, 'tractor');
  assert.equal(G.s.petBest.tractor, 1500); assert.equal(S.petBestOf('tractor'), 1500); assert.equal(S.petBestOf('sort'), 700);
  assert.equal(S.petGamesLeft(), D.MINI.perDay - 3 - 0, 'games of every kind count towards the same 5');
  assert.equal(S.awardPetXp('done', 10, 'nonsense').xp, 100, 'an unknown game counts as Vole Patrol');
  S.awardPetXp('done', 1, 'sort');
  assert.equal(S.petGamesLeft(), 0);
  assert.equal(S.awardPetXp('perfect', 9999, 'tractor').xp, 0, 'no XP for any game after the 5');
  assert.equal(G.s.petBest.tractor, 9999, 'but the best score is still kept');
  now += 86400e3; G.s.maxNow = 0; S.ensureDaily();
}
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
// mythical pets: earned late, or bought (alone or in a seasonal pack)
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
assert.ok(Math.abs(mine - (0.05 + bots)) < 1e-9, 'a mythical pet adds 5%, plus the members\' pets');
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
raw.petBest = 1234;   // an old save: one number, the Vole Patrol best
store[S.SAVE_KEY] = JSON.stringify(raw);
S.load();
assert.deepEqual(G.s.petBest, { voles: 1234 }, 'the old best score moves to Vole Patrol');
raw.petBest = { voles: 5.7, sort: -3, tractor: 'x', bogus: 9 };
store[S.SAVE_KEY] = JSON.stringify(raw);
S.load();
assert.deepEqual(G.s.petBest, { voles: 5 }, 'odd best scores are cleaned');
S.resetSave(); assert.deepEqual(G.s.petBest, { voles: 5 }, 'Reset all progress keeps the best scores');
raw.petBest = { voles: 20, sort: 30, tractor: 40 };
store[S.SAVE_KEY] = JSON.stringify(raw);
S.load();
assert.deepEqual(G.s.petBest, { voles: 20, sort: 30, tractor: 40 });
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
  assert.ok(hits > 30 && g.score >= D.MINIS.voles.greatScore, `a perfect player scores high (${g.score})`);
  assert.equal(g.result, g.escaped === 0 ? 'perfect' : 'great', 'no voles getting away is a perfect game');
  const g2 = P.newGame(() => 0.3);
  while (!g2.over) P.step(g2, 1 / 30);
  assert.equal(g2.result, 'fail', 'voles left alone run off with the potatoes');
  assert.equal(g2.lives, 0);
  assert.ok(g2.t < D.MINI.secs);
  const g3 = P.newGame(() => 0.5);
  assert.ok(P.tapAt(g3, 0, 0).miss);
}
// Sorting Shed: sorting by size, rotten potatoes, lives, the speed-up and the end at 40 seconds
{
  const SH = await import('../js/shedgame.js' + V), C = D.MINIS.sort;
  assert.ok(C.greatScore > 0 && C.casual > C.greatScore && C.lives >= 3);
  // a perfect player: the right bin for every good potato, rotten ones left alone
  const g = SH.newGame(seeded('shed'));
  let sorted = 0;
  while (!g.over) {
    SH.step(g, 1 / 60);
    const f = SH.front(g);
    if (f && f.kind !== 'rotten' && g.t - 0 > 0) { if (SH.sortTo(g, f.size).points) sorted++; }
  }
  assert.equal(g.result, 'perfect', 'no life lost is a perfect game'); assert.equal(g.hurt, 0); assert.equal(g.lives, C.lives);
  assert.ok(g.t >= D.MINI.secs && g.t < D.MINI.secs + 0.1, 'the game ends at 40 seconds');
  assert.ok(g.score >= C.greatScore, `a perfect player scores high (${g.score})`); assert.equal(g.sorted, sorted); assert.ok(g.composted > 0, 'rotten ones fell in the compost');
  assert.equal(g.lost + g.wrong, 0);
  // a player who does nothing: good potatoes reach the end and the lives run out, before the time does
  const idle = SH.newGame(seeded('idle'));
  while (!idle.over) SH.step(idle, 1 / 30);
  assert.equal(idle.result, 'fail'); assert.equal(idle.lives, 0); assert.ok(idle.t < D.MINI.secs); assert.equal(idle.lost, C.lives);
  // single potatoes: wrong bin, rotten, right bin, gold
  const one = (kind, size, y = 0.6) => { const h = SH.newGame(() => 0.5); h.next = 99; h.spuds.push({ id: 1, y, size, kind, state: 'belt', side: 0, at: 0 }); return h; };
  let h = one('good', SH.BIG);
  assert.ok(SH.sortTo(h, SH.SMALL).wrong); assert.equal(h.lives, C.lives - 1); assert.equal(h.score, 0); assert.equal(h.hurt, 1);
  assert.ok(SH.sortTo(h, SH.SMALL).none, 'nothing left to sort');
  h = one('rotten', SH.SMALL); assert.ok(SH.sortTo(h, SH.SMALL).wrong, 'a rotten potato goes in neither bin'); assert.equal(h.lives, C.lives - 1);
  h = one('good', SH.SMALL); let r = SH.sortTo(h, SH.SMALL); assert.equal(r.points, C.pts); assert.equal(h.combo, 1);
  h = one('gold', SH.BIG); r = SH.sortTo(h, SH.BIG); assert.equal(r.points, C.pts * 3, 'golden potatoes give x3');
  h = one('good', SH.SMALL); h.combo = 10; assert.equal(SH.sortTo(h, SH.SMALL).points, Math.round(C.pts * 1.5), 'a combo adds 5% a sort');
  h = one('good', SH.SMALL); h.combo = 50; assert.equal(SH.sortTo(h, SH.SMALL).points, C.pts * 2, 'the combo tops out at x2');
  h = one('good', SH.BIG); h.combo = 7; SH.sortTo(h, SH.SMALL); assert.equal(h.combo, 0, 'a wrong sort ends the combo');
  h = one('good', SH.SMALL, 0.1); assert.ok(SH.sortTo(h, SH.SMALL).none, 'too early: not on the belt far enough yet');
  // the front potato is the one furthest along; a potato that gets to the end costs a life, a rotten one does not
  h = one('good', SH.SMALL, 0.5); h.spuds.push({ id: 2, y: 0.8, size: SH.BIG, kind: 'good', state: 'belt', side: 0, at: 0 });
  assert.equal(SH.front(h).id, 2);
  h = one('good', SH.SMALL, 0.999); let out = SH.step(h, 0.1); assert.equal(out.lost.length, 1); assert.equal(h.lives, C.lives - 1);
  h = one('rotten', SH.SMALL, 0.999); out = SH.step(h, 0.1); assert.equal(out.composted.length, 1); assert.equal(h.lives, C.lives);
  // the last life ends the game as a fail, with half XP
  h = one('good', SH.BIG); h.lives = 1; SH.sortTo(h, SH.SMALL); assert.ok(h.over); assert.equal(h.result, 'fail'); assert.equal(S.xpForResult(h.result), 50);
  // it speeds up: the belt runs faster and potatoes come closer together
  assert.ok(SH.pace(D.MINI.secs).trav < SH.pace(0).trav && SH.pace(D.MINI.secs).every < SH.pace(0).every);
  assert.ok(SH.pace(20).trav < SH.pace(0).trav && SH.pace(20).trav > SH.pace(40).trav);
  // a game with a life lost can still be great (a high score) or only done
  h = SH.newGame(() => 0.5); h.hurt = 1; h.score = C.greatScore; h.t = D.MINI.secs - 0.01; h.next = 99; SH.step(h, 0.02); assert.equal(h.result, 'great');
  h = SH.newGame(() => 0.5); h.hurt = 1; h.score = C.greatScore - 1; h.t = D.MINI.secs - 0.01; h.next = 99; SH.step(h, 0.02); assert.equal(h.result, 'done');
}
// Tractor Dash: lanes, piles, rocks and logs, lives, the speed-up and the end at 40 seconds
{
  const TR = await import('../js/tractorgame.js' + V), C = D.MINIS.tractor;
  assert.ok(C.greatScore > 0 && C.casual > C.greatScore && C.lives >= 3);
  // a perfect player follows the piles
  const g = TR.newGame(seeded('tractor'));
  while (!g.over) {
    TR.step(g, 1 / 60);
    const row = g.rows.filter((x) => !x.done).sort((a, b) => b.y - a.y)[0];
    if (row && row.y < TR.TRACTOR_Y - 30 && row.y > TR.TRACTOR_Y - 60) { if (row.pile !== g.lane) TR.steer(g, Math.sign(row.pile - g.lane)); }
  }
  assert.equal(g.result, 'perfect'); assert.equal(g.hurt, 0); assert.equal(g.crashes, 0); assert.ok(g.t >= D.MINI.secs && g.t < D.MINI.secs + 0.1);
  assert.ok(g.score >= C.greatScore, `a perfect player scores high (${g.score})`); assert.ok(g.piles > 30 && g.best > 10, 'a run of piles builds a combo');
  // the piles are never more than one lane apart, and every row leaves a way through
  const h0 = TR.newGame(seeded('rows')); h0.lives = 1e9; let prev = 1, rows = 0, hazards = 0;
  while (!h0.over) { TR.step(h0, 1 / 30); for (const r of h0.rows) if (!r.seen) { r.seen = true; rows++; assert.ok(Math.abs(r.pile - prev) <= 1, 'the next pile is one lane away at most'); prev = r.pile; assert.ok(/pile|gold/.test(r.items[r.pile])); hazards += r.items.filter((x) => x === 'rock' || x === 'log').length; } }
  assert.ok(rows > 30 && hazards > 5);
  // a tractor that stays in the middle lane hits things until the lives run out, before the time does
  const idle = TR.newGame(seeded('idle2'));
  while (!idle.over) TR.step(idle, 1 / 30);
  assert.equal(idle.result, 'fail'); assert.equal(idle.lives, 0); assert.ok(idle.t < D.MINI.secs);
  // one row at a time
  const row = (items, pile = 1) => ({ id: 1, y: TR.TRACTOR_Y - 0.5, pile, items, done: false, took: -1 });
  const set = (items, pile, lane = 1) => { const h = TR.newGame(() => 0.5); h.dist = -1e9; h.lane = lane; h.rows.push(row(items, pile)); return h; };
  let h = set([null, 'pile', null], 1); let o = TR.step(h, 0.1);
  assert.equal(h.score, C.pts); assert.equal(h.combo, 1); assert.equal(o.events[0].type, 'pile');
  h = set([null, 'gold', null], 1); TR.step(h, 0.1); assert.equal(h.score, C.pts * 3, 'golden piles give x3');
  h = set(['rock', 'pile', 'log'], 1); h.combo = 10; TR.step(h, 0.1); assert.equal(h.score, Math.round(C.pts * 1.5), 'a combo adds 5% a pile');
  h = set(['pile', 'rock', null], 0); h.combo = 4; o = TR.step(h, 0.1);
  assert.equal(h.lives, C.lives - 1); assert.equal(h.hurt, 1); assert.equal(h.combo, 0); assert.equal(h.score, 0); assert.ok(o.events.some((e) => e.type === 'crash')); assert.ok(o.events.some((e) => e.type === 'missed'));
  h = set(['pile', null, null], 0); h.combo = 4; o = TR.step(h, 0.1);
  assert.equal(h.lives, C.lives); assert.equal(h.combo, 0, 'a missed pile ends the combo but costs no life'); assert.equal(h.missed, 1);
  h = set([null, null, 'log'], 0, 2); TR.step(h, 0.1); assert.equal(h.lives, C.lives - 1, 'a log costs a life');
  h = set(['rock', null, null], 1, 1); TR.step(h, 0.1); assert.equal(h.lives, C.lives, 'a rock in another lane is not a problem');
  h.lives = 1; h.rows.push(row([null, 'rock', null])); TR.step(h, 0.1); assert.equal(h.result, 'fail'); assert.equal(S.xpForResult(h.result), 50);
  // steering stops at the edges
  h = TR.newGame(() => 0.5); assert.ok(TR.steer(h, -1)); assert.equal(h.lane, 0); assert.equal(TR.steer(h, -1), false); assert.equal(h.lane, 0);
  assert.ok(TR.steer(h, 1) && TR.steer(h, 1)); assert.equal(TR.steer(h, 1), false); assert.equal(h.lane, 2);
  // it speeds up: the field goes by faster and there are more rocks and logs
  assert.ok(TR.speed(D.MINI.secs) > TR.speed(0) && TR.speed(20) > TR.speed(0) && TR.speed(20) < TR.speed(40));
  assert.ok(TR.hazardChance(D.MINI.secs) > TR.hazardChance(0));
  h = TR.newGame(() => 0.5); h.hurt = 1; h.score = C.greatScore; h.t = D.MINI.secs - 0.01; h.dist = -1e9; TR.step(h, 0.02); assert.equal(h.result, 'great');
  h = TR.newGame(() => 0.5); h.hurt = 1; h.score = C.greatScore - 1; h.t = D.MINI.secs - 0.01; h.dist = -1e9; TR.step(h, 0.02); assert.equal(h.result, 'done');
}
// the result of every game gives the same XP rules
for (const id of D.MINI_IDS) {
  const cfg = D.MINIS[id];
  assert.ok(cfg.name && cfg.lives >= 3 && cfg.greatScore > 0 && cfg.casual >= cfg.greatScore, id);
  assert.ok(Math.abs(cfg.greatScore - cfg.casual * 0.75) <= cfg.casual * 0.02, `${id}: greatScore is half of 1.5x the casual score`);
}
console.log('pets OK');
