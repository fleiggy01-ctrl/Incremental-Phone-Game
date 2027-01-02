// Commune rules: joining, the Commune farm, the week, boosts, votes, Hybridisations and outfits.
// Usage: node test/commune-test.mjs   (prints "commune OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate(2027, 0, 12, 9, 0, 0).getTime();   // a Tuesday
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };

const V = '?v=89';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const C = await import('../js/commune.js' + V);
const { G } = S;

G.s = S.newState(); S.recalc(); S.mapState(0); G.ready = true;
assert.equal(C.joinCommune(now), false, 'closed before farm 5');
G.s.unlockedMax = 6; G.s.bestMap = 6; G.s.map = 6; G.s.cash = 123; G.s.skills = { h1: 3 }; G.s.seeds = 50; G.s.tools = { pitchfork: 10 }; S.recalc();
const homeHand = G.st.handPower;
assert.ok(C.coUnlocked());
assert.ok(C.joinCommune(now));
assert.equal(C.members(now).length, 3, 'starts with four players');
assert.equal(C.members(now + 6 * 86400e3 - 1).length, 5, 'fills to six during the week');

// the Commune farm starts at farm 1 and the own farm is kept aside
C.coSwap(now); S.mapState(0);
assert.ok(S.onCoFarm());
assert.equal(G.s.unlockedMax, 0); assert.equal(G.s.cash, 0); assert.equal(S.mainFarms(), 6);
assert.equal(G.s.skills.h1, 3, 'skills work on the Commune farm');
assert.ok(G.st.handPower < homeHand, 'Seed Potatoes stay on the home farm');
// potatoes picked there count for the week, not for Replant
const run = G.s.runTotal;
S.pick(10);
assert.ok(G.s.co.pots >= 10); assert.equal(G.s.runTotal, run);
assert.equal(S.replantReady(), false, 'no Replant on the Commune farm');
// the Commune farm tops out at farm 100
G.s.unlockedMax = D.CO.maxLevel; G.s.map = D.CO.maxLevel; S.mapState(G.s.map); G.s.maps[G.s.map].picked = D.mapDef(G.s.map).target; G.s.carried = 0; S.recalc(); S.pick(1);
assert.equal(G.s.unlockedMax, D.CO.maxLevel, 'farm 100 is the top');
G.s.unlockedMax = 2; G.s.map = 2; G.s.maps = { 0: { picked: 0, clears: 0 }, 2: { picked: 0, clears: 0 } };
// back home: own farm as it was
const back = C.coSwap(now + 60e3);
assert.ok(back && back.amt > 0 && back.cash > 0, 'the home farm pays its time away, even without the Hired Hauler (build 87)');
assert.ok(!S.onCoFarm()); assert.equal(G.s.unlockedMax, 6); assert.ok(Math.abs(G.s.cash - (123 + back.cash)) < 1e-6); assert.equal(G.s.co.other.unlockedMax, 2);
// achievements look at the home farm
assert.equal(G.s.bestMap, 6);

// boosts: one free a day, paid ones cost Skill Coins, a few a day
const m = C.members(now)[0];
assert.equal(C.sendBoost(m.id, 'frenzy', true, now).r, 'ok');
assert.equal(C.sendBoost(m.id, 'frenzy', true, now).r, 'nofree');
G.s.coins = 15;
assert.equal(C.sendBoost(m.id, 'sack', false, now).r, 'coins');
assert.equal(C.sendBoost(m.id, 'frenzy', false, now).r, 'ok'); assert.equal(G.s.coins, 5);
G.s.coins = 1000;
for (let i = 0; i < 4; i++) C.sendBoost(m.id, 'frenzy', false, now);
assert.equal(C.sendBoost(m.id, 'frenzy', false, now).r, 'limit');
assert.equal(C.freeLeft(now + 86400e3), 1, 'a new day, a new free boost');
// gifts wait to be used on the Commune farm
G.s.co.gifts.frenzy = 1;
assert.equal(C.useGift('frenzy', now), 0, 'only on the Commune farm');
C.coSwap(now);
G.s.tools = { pitchfork: 5 }; S.recalc(); const rate = G.st.toolRate;
assert.ok(C.useGift('frenzy', now) > 0); assert.ok(Math.abs(G.st.toolRate / rate - 2) < 1e-9, 'Dig Frenzy doubles tools');
C.coSwap(now);

// votes open on day 3
assert.equal(C.votesOpen(new RealDate(2027, 0, 11, 9).getTime()), false); assert.ok(C.votesOpen(new RealDate(2027, 0, 13, 9).getTime()));
const thu = new RealDate(2027, 0, 14, 9).getTime();
const other = C.members(thu).find((x) => x.id !== m.id); other.prof = 'idle';
const v = C.vote(other.id, thu);
assert.ok(['out', 'stays'].includes(v.r));

// the week ends: a win gives a Hybridisation to pick; the Commune farm starts over
G.s.co.pots = D.CO.target;
assert.equal(C.counted(G.s.co.pots), D.CO.target * D.CO.shareCap);
for (const x of G.s.co.group.members) x.bonus = D.CO.target;
// a phone clock set back to the week before settles nothing
assert.equal(C.coCheck(new RealDate(2027, 0, 3, 9).getTime()).settled, null, 'a clock set back does not settle a week');
// the player has to farm on the Commune farm to share the prize
// ...and pick at least some potatoes there: a team that wins without you gives you nothing
G.s.co.playT = D.CO.minPlay;
{ const snap = JSON.stringify(G.s.co), w0 = G.s.coWins;
  G.s.co.pots = 0;
  const r0 = C.coCheck(new RealDate(2027, 0, 18, 9).getTime());
  assert.ok(r0.settled.won && !r0.settled.helped && !r0.settled.picked && G.s.coWins === w0 && G.s.co.picks === 0, 'no prize with 0 potatoes picked, even with enough play time');
  G.s.co = JSON.parse(snap); }
G.s.co.playT = D.CO.minPlay - 1;
{ const snap = JSON.stringify(G.s.co), w0 = G.s.coWins;
  const r0 = C.coCheck(new RealDate(2027, 0, 18, 9).getTime());
  assert.ok(r0.settled.won && !r0.settled.helped && G.s.coWins === w0 && G.s.co.picks === 0, 'no prize without farming on the Commune farm');
  G.s.co = JSON.parse(snap); }
G.s.co.playT = D.CO.minPlay;
now = new RealDate(2027, 0, 18, 9).getTime();
const r = C.coCheck(now);
assert.ok(r.settled && r.settled.won);
assert.equal(G.s.co.playT, 0, 'play time starts over each week');
assert.equal(G.s.coWins, 1); assert.equal(G.s.co.picks, 1); assert.equal(G.s.co.pots, 0); assert.equal(G.s.co.other.unlockedMax, 0);
const val = G.st.valueMult;
assert.ok(C.pickHybrid('value')); assert.ok(Math.abs(G.st.valueMult / val - 1.025) < 1e-9, 'potato value +2.5%');
assert.equal(C.pickHybrid('tools'), false, 'one pick per win');
// a pick not used yet survives leaving and comes back with the next Commune
{ const snap = JSON.stringify(G.s.co); G.s.co.picks = 2; C.leaveCommune(); assert.equal(G.s.coPicks, 2); C.joinCommune(now); assert.equal(G.s.co.picks, 2); assert.equal(G.s.coPicks, 0); G.s.co = JSON.parse(snap); G.s.co.picks = 0; S.recalc(); }
assert.ok(D.HYBRID.length >= 5 && D.HYBRID.every((d) => !/coin/i.test(d.id + d.desc)), 'five or more, none about Skill Coins');
// Thrifty farmer lowers prices
const cost0 = D.upgCost(D.UPGRADES[0], 3);
G.s.hybrid.price = 2; S.recalc(); assert.ok(Math.abs(D.upgCost(D.UPGRADES[0], 3) / cost0 - 0.95) < 0.01);
G.s.hybrid.price = 0; S.recalc();
G.s.hybrid.value = 50; S.recalc(); assert.ok(Math.abs(G.st.valueMult / val - 1.25) < 1e-9, 'each tops out at 10 picks');
G.s.hybrid.value = 1; S.recalc();
// outfits at 25 and 50 wins
assert.equal(S.isUnlocked('outfit', 'champion'), false);
G.s.coWins = 25; assert.ok(S.isUnlocked('outfit', 'champion')); assert.equal(S.isUnlocked('outfit', 'legend'), false);
G.s.coWins = 50; assert.ok(S.isUnlocked('outfit', 'legend'));

// saving and loading on the Commune farm keeps both farms apart
C.coSwap(now); G.s.cash = 77; S.save(); S.load();
assert.ok(S.onCoFarm()); assert.equal(G.s.cash, 77); assert.equal(G.s.co.other.unlockedMax, 6);
S.resetSave(); assert.ok(!S.onCoFarm()); assert.equal(G.s.hybrid.value, 1); assert.equal(G.s.coWins, 50);

// visiting: a member's farm with their look, read-only
G.s.hybrid.price = 4; S.recalc(); const thrifty = D.upgCost(D.UPGRADES[0], 3);
const vs = C.visitState(C.members(now)[0]);
assert.equal(D.upgCost(D.UPGRADES[0], 3), thrifty, 'visiting keeps the player\'s own prices');
G.s.hybrid.price = 0; S.recalc();
assert.deepEqual(vs.s.look, C.members(now)[0].look); assert.ok(vs.st.capacity > 0);
assert.ok(C.publicName().split(' ').length === 2);
assert.ok(C.deleteAccount()); assert.equal(G.s.co, null); assert.equal(G.s.coWins, 50);
// collection day: farming runs Monday to Saturday (AEST); Sunday shows the result and lets players collect
{
  const mon = D.weekStart(D.weekOf(new RealDate(2027, 1, 1, 12).getTime()));
  if (G.s.co) C.leaveCommune();
  G.s.unlockedMax = Math.max(G.s.unlockedMax, D.CO.unlockMap); G.s.bestMap = Math.max(G.s.bestMap, D.CO.unlockMap); S.recalc();
  assert.ok(C.joinCommune(mon + 3600e3));
  const c = G.s.co, sat = mon + 5 * 86400e3 + 12 * 3600e3, sun = mon + 6 * 86400e3 + 3600e3, nextMon = mon + 7 * 86400e3 + 3600e3;
  assert.equal(C.coCheck(sat).settled, null, 'Saturday: still farming');
  const m0 = C.members(sat)[0];
  assert.equal(C.memberPots(m0, sun), C.memberPots(m0, D.farmEnd(c.week) + 5 * 3600e3), 'members stop at Saturday midnight');
  C.coSwap(sat); assert.ok(S.onCoFarm()); c.playT = D.CO.minPlay;
  const r = C.coCheck(sun);
  assert.ok(r.settled && r.settled.sentHome && !S.onCoFarm() && C.collecting(), 'Sunday: settles, player goes home');
  assert.equal(C.coSwap(sun), null, 'the Commune farm is closed on collection day');
  assert.equal(C.sendBoost(m0.id, 'frenzy', true, sun).r, 'closed'); assert.equal(C.votesOpen(sun), false);
  assert.equal(C.coCheck(sun + 3600e3).settled, null, 'settles once');
  const w0 = c.week; C.coCheck(nextMon);
  assert.equal(G.s.co.week, w0 + 1); assert.ok(!C.collecting()); assert.equal(G.s.co.pots, 0);
  C.coSwap(nextMon); assert.ok(S.onCoFarm(), 'the farm opens again'); C.coSwap(nextMon);
  C.leaveCommune();
}
console.log('commune OK');
