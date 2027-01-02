// Harvest Fair, Heirloom Potatoes, the Fair Pass and the guided first Replant.
// Usage: node test/fair-test.mjs   (prints "fair OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate('2027-01-13T10:00:00+10:00').getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const AEST = (s) => new RealDate(`${s}+10:00`).getTime();

const V = '?v=89';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const F = await import('../js/fair.js' + V);
const H = await import('../js/heirloom.js' + V);
const FS = await import('../js/fairsave.js' + V);
const Cl = await import('../js/cloud.js' + V);
const { G } = S;
const fresh = () => { G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } }; G.haul = null; S.recalc(); S.mapState(0); G.ready = false; };
const at = (s) => { now = AEST(s); };

// ---------- season and week maths ----------
assert.equal(D.FAIR.firstWeek, D.weekOf(AEST('2027-01-04T00:00:00')), 'season 1 starts in the week of Monday 4 Jan 2027');
assert.equal(D.weekStart(D.FAIR.firstWeek), AEST('2027-01-04T00:00:00'), 'that week starts Monday 00:00 AEST');
assert.equal(D.fairSeasonStart(1), AEST('2027-01-04T00:00:00'));
assert.equal(D.fairSeasonEnd(1), AEST('2027-02-01T00:00:00'), 'a season is 4 weeks');
assert.equal(D.fairOpen(AEST('2027-01-03T23:59:59')), false, 'closed the second before the first Monday');
assert.equal(D.fairOpen(AEST('2027-01-04T00:00:00')), true, 'open at Monday 00:00 AEST');
assert.equal(D.fairSeason(AEST('2027-01-31T23:59:59')), 1, 'the last second of season 1');
assert.equal(D.fairSeason(AEST('2027-02-01T00:00:00')), 2, 'Monday 00:00 AEST starts season 2');
assert.equal(D.fairSeason(AEST('2027-01-31T23:59:59') - 1), 1);
assert.equal(D.weekOf(AEST('2027-01-10T23:59:59')) + 1, D.weekOf(AEST('2027-01-11T00:00:00')), 'the week turns at Monday midnight AEST, the same as the Commune week');
assert.equal(D.fairWeekIndex(AEST('2027-01-17T23:59:59')), 1);
assert.equal(D.fairWeekIndex(AEST('2027-01-25T00:00:00')), 3);
// the year boundary: seasons keep counting (13 seasons are 52 weeks), and the set comes round after 13
assert.equal(D.fairSeason(AEST('2027-12-27T00:00:00')), 13, 'Monday 27 Dec 2027 is the last week of season 13');
assert.equal(D.fairSeason(AEST('2028-01-02T23:59:59')), 13, 'the 1 Jan 2028 week is still season 13');
assert.equal(D.fairSeason(AEST('2028-01-03T00:00:00')), 14, 'season 14 starts Monday 3 Jan 2028 (13 seasons are 52 weeks)');
assert.equal(D.fairWeekIndex(AEST('2028-01-01T12:00:00')), 3, 'the year-boundary week is the 4th of its season');
assert.equal(D.fairSet(14).name, D.fairSet(1).name, 'the set of season 1 returns in season 14');
assert.equal(new Set(D.FAIR_SET_LIST.map((s) => s.name)).size, 13, '13 different season sets');
assert.equal(D.fairSet(27).name, D.fairSet(1).name); assert.notEqual(D.fairSet(2).name, D.fairSet(1).name);
assert.equal(D.fairTheme(D.weekOf(AEST('2027-01-13T12:00:00'))).id, D.fairTheme(D.weekOf(AEST('2027-01-13T12:00:00')) + 10).id, 'themes rotate through the list');
assert.ok(D.FAIR_THEMES.length >= 8 && D.FAIR_THEMES.every((t) => t.tasks.length === 3), 'at least 8 themes with 3 tasks each');
assert.ok(D.FAIR_THEMES.flatMap((t) => t.tasks).every((k) => k.pts >= 150 && k.pts <= 300), 'each task pays 150-300 Ribbons');
assert.equal(D.FAIR_FREE.length, D.FAIR.tiers, 'every tier has a free reward');
assert.ok(D.FAIR_FREE.every(Boolean));
assert.equal(D.fairTier(0), 0); assert.equal(D.fairTier(D.FAIR.tierPts - 1), 0); assert.equal(D.fairTier(D.FAIR.tierPts), 1); assert.equal(D.fairTier(1e9), D.FAIR.tiers, 'tiers stop at 30');

// ---------- the season track: points and caps ----------
fresh(); at('2027-01-13T10:00:00'); F.ensureFair();
assert.equal(G.s.fair.season, 1); assert.equal(G.s.fair.week, D.weekOf(now));
assert.equal(Object.keys(G.s.fair.tasks).length, 3, 'three weekly tasks');
// before the Fair opens nothing counts
{ fresh(); at('2027-01-01T10:00:00'); F.ensureFair(); F.fairEvent('gift'); assert.equal(G.s.fair.points, 0, 'no Ribbons before season 1'); assert.equal(G.s.fair.season, 0); at('2027-01-13T10:00:00'); }
fresh(); F.ensureFair();
S.ensureDaily();
G.s.daily.tasks.forEach((t) => { t.prog = t.target; });
const p0 = G.s.fair.points;
S.claimDaily(0); assert.equal(G.s.fair.points, p0 + D.FAIR.pts.daily, 'a claimed daily challenge gives Ribbons');
S.claimCal(); assert.equal(G.s.fair.points, p0 + D.FAIR.pts.daily + D.FAIR.pts.gift, 'the daily gift gives Ribbons');
{ G.s.look.pet = 'pet10'; G.s.pets = {}; const before = G.s.fair.points;
  for (let i = 0; i < 7; i++) S.awardPetXp('done', 900, D.MINI_IDS[i % 3]);
  assert.equal(G.s.fair.points, before + 5 * D.FAIR.pts.mini, 'only the 5 pet games a day with XP give Ribbons');
  assert.equal(G.s.petGames.n, D.MINI.perDay); }
// play time: capped each day, and a new day starts again
{ fresh(); F.ensureFair(); const cap = D.FAIR.pts.minuteCap;
  for (let i = 0; i < 400; i++) F.fairEvent('play', 30);   // 200 minutes in one day
  assert.ok(Math.abs(G.s.fair.points - cap) < 1e-6, `play time is capped at ${cap} Ribbons a day, got ${G.s.fair.points}`);
  now += 86400e3; G.s.maxNow = now;
  for (let i = 0; i < 400; i++) F.fairEvent('play', 30);
  assert.ok(Math.abs(G.s.fair.points - 2 * cap) < 1e-6, 'the cap starts again the next day');
  at('2027-01-13T10:00:00'); }
// rewarded ads give no Ribbons
{ fresh(); F.ensureFair(); G.iap.ads = { day: '', count: 0 }; const before = G.s.fair.points; S.creditAdReward(); S.addBoost(); assert.equal(G.s.fair.points, before, 'ads give no Ribbons'); }
// weekly tasks: progress, paid once, reset each week, points stay
{ fresh(); F.ensureFair(); const theme = D.fairTheme(G.s.fair.week), k = theme.tasks[0], t = G.s.fair.tasks[k.id];
  const before = G.s.fair.points;
  F.fairEvent(k.id, t.t / 2); assert.equal(G.s.fair.points, before, 'half a task pays nothing');
  F.fairEvent(k.id, t.t * 5); assert.equal(G.s.fair.points, before + k.pts, 'finished: the task pays its Ribbons');
  F.fairEvent(k.id, t.t * 5); assert.equal(G.s.fair.points, before + k.pts, 'and only once');
  assert.equal(G.s.fair.tasks[k.id].p, t.t, 'progress stops at the goal');
  const pts = G.s.fair.points, wk = G.s.fair.week;
  now += 7 * 86400e3; G.s.maxNow = now; F.ensureFair();
  assert.equal(G.s.fair.week, wk + 1, 'a new week'); assert.equal(G.s.fair.points, pts, 'Ribbons carry over within the season');
  assert.ok(Object.values(G.s.fair.tasks).every((x) => x.p === 0 && !x.d), 'tasks start again'); at('2027-01-13T10:00:00'); }
// potato tasks are sized for the farm the week began on
{ const sz = D.FAIR_THEMES.find((t) => t.id === 'basket').tasks[0]; assert.ok(sz.n(20) > sz.n(10) * 1000 && sz.n(0) >= 40, 'potato goals follow the farm'); }
// hooks from play: taps, crits, buys count
{ fresh(); F.ensureFair(); S.dailyAdd('taps', 5); assert.equal(F.fairStats['n:taps'] >= 5, true); }

// ---------- claims, the pass ----------
fresh(); F.ensureFair(); G.s.fair.points = D.FAIR.tierPts * 12.5;
assert.equal(F.fairInfo().tier, 12);
assert.deepEqual(F.fairInfo().claimable.free.length, 12); assert.equal(F.fairInfo().claimable.paid.length, 0, 'no pass row without the pass');
assert.equal(F.claimTier('paid', 3).ok, false, 'the pass row needs the pass'); assert.equal(F.claimTier('free', 13).ok, false, 'not reached');
{ const c0 = G.s.coins; const r = F.claimTier('free', 2); assert.ok(r.ok && r.coins === 5 && G.s.coins === c0 + 5, 'tier 2 gives 5 coins'); assert.equal(F.claimTier('free', 2).ok, false, 'claimed once'); }
// pass bought mid-season: every paid tier reached can be claimed
assert.equal(S.creditPass(1, 'GPA.1'), true); assert.equal(S.creditPass(1, 'GPA.1'), false, 'an order is credited once');
assert.equal(S.passOwned(1), true); assert.equal(S.passOwned(2), false, 'a pass is for one season');
assert.equal(F.fairInfo().claimable.paid.length, 12, 'buying mid-season unlocks every tier already reached');
{ const c0 = G.s.coins; const all = F.claimAll(); assert.equal(all.n, 11 + 12, 'claim all'); assert.equal(G.s.coins - c0, all.coins);
  assert.equal(G.s.fair.claimedPaid.length, 12); assert.equal(F.fairInfo().claimable.free.length + F.fairInfo().claimable.paid.length, 0);
  // the paid row: 5 coins on every tier (3x the free row's coins), and the first paid look comes at tier 10
  const free = D.FAIR_FREE.filter((r) => r.k === 'coins').reduce((a, r) => a + r.n, 0), paid = [...Array(D.FAIR.tiers)].reduce((a, _, i) => a + D.fairPaidReward(i + 1).filter((r) => r.k === 'coins').reduce((b, r) => b + r.n, 0), 0);
  assert.equal(paid, 3 * free, `the pass pays 3x the free coins (${paid} vs ${free})`);
  assert.ok(G.s.fair.own.includes('01:hat'), 'tier 10 of the pass gave the hat'); assert.ok(!G.s.fair.own.includes('01:hair'), 'tier 15 not reached yet'); }
// looks: owned ones unlock, others don't
assert.equal(S.isUnlocked('hat', 'fhat01'), true); assert.equal(S.isUnlocked('hat', 'fhat02'), false); assert.equal(S.isUnlocked('hairColor', D.fairLookFor(1, 'hair').val), false);
// a season look earned a second time (its season comes round again) is coins, not a second copy
{ const c0 = G.s.coins; G.s.fair.claimedPaid = G.s.fair.claimedPaid.filter((t) => t !== 10); const r = F.claimTier('paid', 10); assert.ok(r.ok && r.looks.length === 0 && G.s.coins === c0 + 5 + 10, 'duplicate look: coins'); assert.equal(G.s.fair.own.filter((x) => x === '01:hat').length, 1); }
// a pass from an earlier season does not help in the next one
fresh(); F.ensureFair(); S.creditPass(1, 'GPA.old'); now += 28 * 86400e3; G.s.maxNow = now; F.ensureFair(); assert.equal(F.fairInfo().pass, false, 'the season-1 pass is not a season-2 pass'); at('2027-01-13T10:00:00');
// rewards that change the farm
{ fresh(); F.ensureFair(); G.s.look.pet = 'pet10'; G.s.fair.points = D.FAIR.tierPts * 30;
  const all = F.claimAll(); assert.equal(all.n, 30, 'all 30 free tiers'); assert.ok(G.s.boostInv.market >= 2 && G.s.boostInv.warp >= 1, 'market rush and time warp kept for later'); assert.ok(G.s.pets.pet10.xp > 0 || G.s.pets.pet10.lvl > 1, 'pet XP went to the worn pet');
  assert.equal(G.s.petGames.n, 0, 'pet XP from the Fair is not one of the 5 games a day');
  assert.ok(G.s.fair.own.includes('01:flag') && G.s.fair.own.includes('01:hair') && G.s.fair.own.includes('01:dye'), 'the three free looks, at tiers 5, 15 and 30'); assert.equal(G.s.fair.own.length, 3); }

// ---------- the end of a season ----------
{ fresh(); F.ensureFair(); G.s.fair.points = D.FAIR.tierPts * 17 + 5; G.s.fair.claimedFree = [1, 2, 3];
  const c0 = G.s.coins;
  now += 28 * 86400e3; G.s.maxNow = now; assert.equal(F.ensureFair(), true);
  assert.equal(G.s.fair.season, 2); assert.equal(G.s.fair.points, 0); assert.deepEqual(G.s.fair.claimedFree, []);
  const sum = G.s.fairSummary; assert.ok(sum && sum.season === 1 && sum.free === 14 && sum.paid === 0, 'the free tiers reached and not claimed are given, with one summary');
  assert.ok(G.s.coins > c0, 'coins arrived'); assert.ok(sum.looks.includes('01:hair'), 'tier 15 look given');
  assert.equal(S.isUnlocked('hairColor', D.fairLookFor(1, 'hair').val), true, 'and kept for good');
  assert.equal(F.ensureFair(), false, 'nothing more to do'); at('2027-01-13T10:00:00'); }
{ fresh(); F.ensureFair(); S.creditPass(1, 'GPA.p'); G.s.fair.points = D.FAIR.tierPts * 30;
  now += 28 * 86400e3; G.s.maxNow = now; F.ensureFair();
  assert.equal(G.s.fairSummary.free, 30); assert.equal(G.s.fairSummary.paid, 30, 'with the pass, the paid row too');
  assert.equal(G.s.fair.own.length, 6, 'all six looks of the set (pennant at tier 5, hair colour, dye, hat, scarf, farm)'); assert.ok(G.s.fairSummary.coins >= 50 + 150, 'coins from both rows');
  assert.equal(S.isUnlocked('theme', 'fair01'), true); at('2027-01-13T10:00:00'); }
// several seasons missed: the last one played is settled, the rest had nothing
{ fresh(); F.ensureFair(); G.s.fair.points = D.FAIR.tierPts * 3; now += 5 * 28 * 86400e3; G.s.maxNow = now; F.ensureFair(); assert.equal(G.s.fair.season, 6); assert.equal(G.s.fairSummary.free, 3); at('2027-01-13T10:00:00'); }

// ---------- saves: sanitising, Reset, Replant, merge ----------
{ const f = FS.cleanFair({ season: -5, points: 'x', claimedFree: [1, 1, 2, 99, 'a', 0, 5.7], claimedPaid: 'no', week: 1e12, tasks: { taps: { t: 10, p: 99, d: 1 }, bogus: { t: 5, p: 1 }, crit: { t: -3, p: 1 }, coin: 'x' }, own: ['01:hat', 'nope', 7], day: 5, mins: -4 });
  assert.equal(f.season, 0); assert.equal(f.points, 0); assert.deepEqual(f.claimedFree, [1, 2, 5]); assert.deepEqual(f.claimedPaid, []); assert.equal(f.week, 99999);
  assert.deepEqual(f.tasks, { taps: { t: 10, p: 10, d: 1 } }, 'odd tasks dropped, progress limited to the goal'); assert.deepEqual(f.own, ['01:hat']); assert.equal(f.day, ''); assert.equal(f.mins, 0);
  assert.deepEqual(FS.cleanFair(null), FS.newFair()); assert.deepEqual(FS.cleanFair([1, 2]), FS.newFair());
  const h = FS.cleanHeir({ have: { h01: 3, h99: 2, h02: -1, h03: 'x' }, today: 5000, found: 1 }, D.HEIRLOOMS.map((x) => x.id));
  assert.deepEqual(h.have, { h01: 3 }); assert.equal(h.today, 999); assert.equal(h.found, 3, 'found is at least what is held'); assert.deepEqual(FS.cleanHeir('zz', ['h01']), FS.newHeir()); }
// a damaged save loads with the Fair cleaned
{ fresh(); const s = JSON.stringify({ ...S.newState(), fair: { season: 3, points: 'lots', own: ['03:hat', 'x'] }, heir: { have: { h05: 2, zz: 1 } }, fairSummary: { season: 2, free: 'a', paid: -1, coins: 5, looks: ['01:hat', 4] }, guide: { step: 'x' } });
  store.spudillion_save_v1 = s; S.load(); assert.equal(G.s.fair.points, 0); assert.deepEqual(G.s.fair.own, ['03:hat']); assert.deepEqual(G.s.heir.have, { h05: 2 }); assert.equal(G.s.fairSummary.free, 0); assert.deepEqual(G.s.fairSummary.looks, ['01:hat']); assert.equal(G.s.guide.step, 0);
  store.spudillion_save_v1 = '{"total": 5}'; S.load(); assert.equal(G.s.fair.season, 0, 'an older save with no Fair'); assert.equal(G.s.heir.found, 0); }
// purchases: passes load from the ledger, odd ones dropped
{ store.spudillion_iap_v1 = JSON.stringify({ owned: [], credited: [], firstUsed: [], passes: ['2:GPA.a', 'bad', 7, '3:'] }); S.loadIap(); assert.deepEqual(G.iap.passes, ['2:GPA.a']); assert.equal(S.passOwned(2), true); }
// Reset all progress keeps the Fair and the pass, clears heirlooms and farm progress; Replant keeps heirlooms
{ fresh(); F.ensureFair(); G.s.fair.points = 999; G.s.fair.own = ['01:hat']; G.s.fairSummary = { season: 1, free: 1, paid: 0, coins: 5, looks: [] }; G.s.fairIntro = true; G.s.heir.have = { h01: 2 }; G.s.heir.found = 2; G.s.guide.step = 9; G.s.cash = 1e6; G.s.replants = 2; S.creditPass(1, 'GPA.k');
  S.resetSave();
  assert.equal(G.s.fair.points, 999, 'Reset keeps this season\'s Ribbons'); assert.deepEqual(G.s.fair.own, ['01:hat'], 'and the looks earned'); assert.equal(S.passOwned(1), true, 'and the pass');
  assert.deepEqual(G.s.heir.have, {}, 'Reset clears the heirlooms'); assert.equal(G.s.cash, 0); assert.equal(G.s.guide.step, 9); assert.equal(G.s.fairIntro, true); assert.ok(G.s.fairSummary); assert.equal(S.isUnlocked('hat', 'fhat01'), true);
  // Replant keeps them
  fresh(); G.s.heir.have = { h01: 2 }; G.s.unlockedMax = 13; G.s.runTotal = 5e13; G.s.total = 5e13; G.s.fair.own = ['01:hat']; G.s.fair.points = 77; assert.ok(S.replantReady()); S.replant();
  assert.deepEqual(G.s.heir.have, { h01: 2 }, 'Replant keeps heirlooms'); assert.equal(G.s.fair.points, 77); assert.deepEqual(G.s.fair.own, ['01:hat']); }
// cloud merge
{ const a = { season: 2, points: 500, claimedFree: [1, 2], claimedPaid: [1], week: 60, tasks: { taps: { t: 10, p: 4, d: 0 }, crit: { t: 5, p: 5, d: 1 } }, own: ['01:hat'], day: '2027-02-02', mins: 10 };
  const b = { season: 2, points: 800, claimedFree: [2, 3], claimedPaid: [], week: 60, tasks: { taps: { t: 10, p: 9, d: 0 } }, own: ['02:hat'], day: '2027-02-03', mins: 3 };
  const m = FS.mergeFair(a, b);
  assert.equal(m.points, 800, 'the higher Ribbons'); assert.deepEqual(m.claimedFree, [1, 2, 3], 'the union of claims'); assert.deepEqual(m.claimedPaid, [1]); assert.deepEqual(m.own.sort(), ['01:hat', '02:hat']);
  assert.equal(m.tasks.taps.p, 9); assert.equal(m.tasks.crit.d, 1, 'the further along each task'); assert.equal(m.day, '2027-02-03'); assert.equal(m.mins, 3);
  const later = FS.mergeFair(a, { ...b, season: 3, points: 5, claimedFree: [9], own: ['03:hat'] });
  assert.equal(later.season, 3, 'the later season wins'); assert.equal(later.points, 5); assert.deepEqual(later.own.sort(), ['01:hat', '03:hat'], 'but earned looks are kept from both');
  assert.deepEqual(FS.mergeFair(a, null).points, 500); assert.equal(FS.mergeFair(undefined, undefined).season, 0);
  const i = Cl.mergeIap({ owned: [], credited: ['a'], firstUsed: [], passes: ['1:a'], ads: { day: '', count: 0 } }, { owned: [], credited: ['b'], firstUsed: [], passes: ['1:a', '2:b'], ads: { day: '', count: 0 } });
  assert.deepEqual(i.passes, ['1:a', '2:b'], 'passes from both sides, each once'); assert.deepEqual(Cl.mergeIap(null, null).passes, []); }

// ---------- Heirloom Potatoes ----------
assert.equal(D.HEIRLOOMS.length, 24); assert.equal(D.HEIRLOOM_SETS.length, 6);
for (let i = 0; i < 6; i++) assert.equal(D.heirloomsOf(i).length, 4, `set ${i} has 4`);
assert.equal(new Set(D.HEIRLOOMS.map((h) => h.name)).size, 24);
fresh();
assert.equal(H.heirOn(), false, 'not before the first Replant or farm 20');
G.s.unlockedMax = 18; assert.equal(H.heirOn(), false); G.s.unlockedMax = 19; assert.equal(H.heirOn(), true, 'farm 20');
G.s.unlockedMax = 3; G.s.replants = 1; assert.equal(H.heirOn(), true, 'the first Replant'); G.s.replants = 0; G.s.unlockedMax = 19;
{ // finds: chance falls through the day, a find is recorded; duplicates pay coins before the first Replant, Seed Potatoes after
  const c1 = H.findChance('hand'); const r = H.addHeirloom('h01'); assert.equal(r.dupe, false); assert.equal(G.s.heir.have.h01, 1);
  assert.ok(c1 > 0 && H.findChance('hand') === 0, 'no more finds today (one a day)');
  const c0 = G.s.coins; const r2 = H.addHeirloom('h01'); assert.equal(r2.dupe, true); assert.equal(G.s.coins, c0 + D.HEIR.dupeCoins, 'duplicate before the first Replant: coins'); assert.equal(G.s.seeds, 0);
  G.s.replants = 1; G.s.seeds = 500; const r3 = H.addHeirloom('h01'); assert.equal(r3.seeds, 5, 'duplicate after a Replant: a share of the Seed Potatoes'); assert.equal(G.s.seeds, 505);
  G.s.seeds = 3; assert.equal(H.addHeirloom('h01').seeds, 1, 'at least 1'); G.s.replants = 0;
  now += 86400e3; G.s.maxNow = now; assert.equal(H.findChance('hand'), D.HEIR.hand, 'a new day starts again'); at('2027-01-13T10:00:00'); }
{ // the pick favours new ones, and can come up with a duplicate
  G.s.heir.have = Object.fromEntries(D.HEIRLOOMS.slice(0, 23).map((h) => [h.id, 1])); let miss = 0, n = 2000;
  for (let i = 0; i < n; i++) { G.s.heir.found = i; if (H.pickHeirloom() === 'h24') miss++; }
  const p = D.HEIR.fresh + (1 - D.HEIR.fresh) / 24; assert.ok(Math.abs(miss / n - p) < 0.04, `the last one turns up with chance about ${p.toFixed(2)}, saw ${(miss / n).toFixed(2)}`); }
// bonuses: +2% value each, a whole set its own, and only on the home farm
{ fresh(); S.recalc(); const v0 = G.st.valueMult, hand0 = G.st.handPower, tools0 = G.st.toolRate, cap0 = G.st.capacity, crit0 = G.st.critChance;
  G.s.heir.have = { h01: 1, h02: 1 }; S.recalc(); assert.ok(Math.abs(G.st.valueMult / v0 - (1 + 2 * D.HEIR.per)) < 1e-9, '2 heirloom = +4% value'); assert.equal(G.st.handPower, hand0);
  G.s.heir.have = Object.fromEntries(D.heirloomsOf(0).map((h) => [h.id, 1])); S.recalc(); assert.ok(Math.abs(G.st.valueMult / v0 - (1 + 4 * D.HEIR.per)) < 1e-9);
  G.s.tools = { pitchfork: 5 }; G.s.heir.have = {}; S.recalc(); const t1 = G.st.toolRate; G.s.heir.have = Object.fromEntries(D.heirloomsOf(0).map((h) => [h.id, 1])); S.recalc(); assert.ok(Math.abs(G.st.toolRate / t1 - 1.1) < 1e-9, 'Purple Patch: tools +10%');
  G.s.heir.have = Object.fromEntries(D.heirloomsOf(1).map((h) => [h.id, 1])); S.recalc(); assert.ok(Math.abs(G.st.handPower / hand0 - 1.1) < 1e-9, 'Rosy Reds: hand digs +10%');
  G.s.heir.have = Object.fromEntries(D.heirloomsOf(3).map((h) => [h.id, 1])); S.recalc(); assert.ok(Math.abs(G.st.capacity / cap0 - 1.1) < 0.02, 'Good Bakers: baskets +10%');
  G.s.heir.have = Object.fromEntries(D.heirloomsOf(4).map((h) => [h.id, 1])); S.recalc(); assert.ok(Math.abs(G.st.critChance - crit0 - 0.02) < 1e-9, 'Fingerlings: lucky digs +2%');
  G.s.heir.have = Object.fromEntries(D.HEIRLOOMS.map((h) => [h.id, 1])); S.recalc(); assert.equal(S.heirFx().sets, 6); assert.equal(S.heirFx().count, 24);
  assert.ok(Math.abs(G.st.valueMult / v0 - 1.63) < 1e-9, 'everything: +48% value, +10% Butter Yellows, +5% Old Timers');
  G.s.heir.have = { h01: 1 }; G.s.co = { active: true, other: S.freshCoFarm(), group: { members: [] } }; S.recalc(); assert.equal(G.st.heir.count, 0, 'no heirloom bonus on the Commune farm'); G.s.co = null; }
// the find hook: hand digs roll, and a find announces itself
{ fresh(); G.s.unlockedMax = 25; G.s.heir = FS.newHeir(); let told = null; S.on((t, d) => { if (t === 'heirloom') told = d; });
  globalThis.__SPUD_DICE = () => 0; G.s.hauler = true; G.st.hauler = false; S.tap();
  assert.ok(told && told.heirloom && !told.dupe, 'a dig found one'); assert.equal(H.heirCount(), 1); G.s.unlockedMax = 3; const found = G.s.heir.found; S.tap(); assert.equal(G.s.heir.found, found, 'no finds before farm 20'); delete globalThis.__SPUD_DICE; }

// ---------- guided first Replant ----------
fresh(); G.s.unlockedMax = D.GUIDE.fromMap; G.s.runTotal = 1e12 * (D.GUIDE.minSeeds * D.GUIDE.minSeeds); G.s.total = G.s.runTotal;
assert.equal(S.guideDue(), true, 'due: never Replanted, far enough along, and worth at least the minimum seeds');
G.s.unlockedMax = D.GUIDE.fromMap - 1; assert.equal(S.guideDue(), false, 'too early a farm'); G.s.unlockedMax = D.GUIDE.fromMap;
G.s.runTotal = 1e12 * (D.GUIDE.minSeeds - 1) ** 2; assert.equal(S.guideDue(), false, 'would give too few seeds'); G.s.runTotal = G.s.total = 1e12 * D.GUIDE.minSeeds ** 2;
G.s.replants = 1; assert.equal(S.guideDue(), false, 'never for someone who has Replanted'); G.s.replants = 0;
G.s.guide.step = 9; assert.equal(S.guideDue(), false, 'it shows once'); G.s.guide.step = 0;
G.s.co = { active: true, other: S.freshCoFarm(), group: { members: [] } }; assert.equal(S.guideDue(), false, 'not on a Commune farm'); G.s.co = null;

// ---------- products ----------
{ const { catalogue } = await import('../tools/catalogue.mjs'); const list = catalogue(); const p = list.find((x) => x.id === 'fair_pass'); assert.ok((await import('../js/data.js')).ALL_PRODUCT_IDS.includes('fair_pass'), 'the store is asked for it');
  assert.ok(p && p.type === 'consumable' && p.cents === 499, 'fair_pass: a consumable, A$4.99'); assert.ok(p.title.length <= 55 && p.description.length <= 200); }
// season looks render and have names
for (const e of D.FAIR_LOOKS) { assert.ok(D.unlockName(e.key), e.id); assert.ok(e.name.startsWith(D.FAIR_SET_LIST[e.set].name)); }
assert.equal(D.FAIR_LOOKS.length, 78);   // 13 seasons x 6 looks (the pennant at tier 5 was added in build 87)
console.log('fair OK');
