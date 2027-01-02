// Build 87, P1 and P2 of the retention roadmap: time away before the Hired Hauler and the Welcome-back result, the saving nudge's rules,
// the first pet as a goal, the farming story (journey log), the tier-5 season look and the heirloom starter set.
// Usage: node test/retention-test.mjs   (prints "retention OK")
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
const { G } = S;
const fresh = () => { G.s = S.newState(); G.iap = { owned: [], credited: [], firstUsed: [], passes: [], ads: { day: '', count: 0 } }; G.haul = null; G.rushUntil = 0; G.weather = null; G.merchantUntil = 0; S.recalc(); S.mapState(0); G.ready = false; };
// a farm with tools, no Hired Hauler, as the casual-sensible bot has it at minute 10
const early = (hauler = false) => { fresh(); G.s.tools = { pitchfork: 16 }; G.s.upg = hauler ? { hauler: 1 } : {}; G.s.total = 3000; S.recalc(); };
const away = (secs, since = null) => { G.s.lastSeen = now - secs * 1000; return S.applyOffline(now, since); };

// ---------- P1-1: time away before the Hired Hauler ----------
{
  early(); assert.equal(G.st.hauler, false); assert.ok(G.st.toolRate > 0);
  const off = away(3600);
  assert.ok(off && off.amt > 0 && off.cash > 0 && off.hauled === true && off.half === true, 'before the Hauler, time away pays potatoes and cash');
  early(true); assert.equal(G.st.hauler, true);
  const full = away(3600);
  assert.ok(Math.abs(off.amt / full.amt - 0.5) < 1e-9, `half of the Hauler's away rate (${off.amt / full.amt})`);
  assert.ok(Math.abs(off.cash / full.cash - 0.5) < 0.02, 'and half the cash');
  assert.equal(full.half, false);
  // up to 2 hours: 8 hours away pays the same as 2, with the Hauler it keeps growing
  early(); const two = away(2 * 3600); early(); const eight = away(8 * 3600);
  assert.ok(Math.abs(eight.amt / two.amt - 1) < 1e-9, '8 h away before the Hauler pays the same as 2 h');
  assert.equal(eight.elapsed, 8 * 3600, 'the popup still says how long you were away');
  early(true); const h2 = away(2 * 3600); early(true); const h8 = away(8 * 3600);
  assert.ok(Math.abs(h8.amt / h2.amt - 4) < 1e-6, 'with the Hauler, 8 h pays 4 x 2 h');
  // the acceptance case: 2 h away at minute 10 pays at least $20k for the casual-sensible bot (the casual-sensible bot's save at minute 10: farm 1, 16 Pitchforks, $833, the upgrades and skills it had)
  early(); G.s.upg = { grip: 8, basket: 4, boots: 3, lucky: 2, value: 1 }; G.s.skills = { h1: 2, t1: 2, c1: 2, f1: 1, h2: 1, t3: 1 }; G.s.total = 3452; G.s.cash = 833; S.recalc(); const a = away(2 * 3600);
  assert.ok(a.cash >= 20000, `2 h at minute 10 pays $${Math.round(a.cash)}`);
  assert.ok(Math.abs(G.s.cash - (833 + a.cash)) < 1e-6, 'it is in the wallet');
  // the basket is left alone (it is not emptied, and not topped up)
  early(); G.s.carried = 7; G.s.carriedCash = 7; away(3600); assert.equal(G.s.carried, 7);
  // Pro Farmer still doubles it, the Long Nap skill still raises it
  early(); const base = away(3600).amt; early(); G.s.skills.f3 = 2; S.recalc(); const nap = away(3600).amt; assert.ok(nap > base * 1.5, 'Night-shift skills still count');
}
// the Welcome-back popup: any absence over 5 minutes returns a result, even when nothing was earned
{
  fresh(); assert.equal(G.st.toolRate, 0);
  const none = away(10 * 60);
  assert.ok(none && none.none === true && none.amt === 0 && none.cash === 0 && none.elapsed === 600, 'nothing earned after 10 minutes: a result with none');
  fresh(); assert.equal(away(4 * 60), null, 'under 5 minutes with nothing earned: no popup');
  fresh(); assert.equal(away(30), null, 'under a minute: nothing');
  fresh(); assert.equal(away(5 * 60 + 1).none, true, 'just over 5 minutes shows');
  early(); const paid = away(4 * 60); assert.ok(paid && paid.amt > 0 && !paid.none, 'something earned always shows, as before');
  early(); assert.equal(away(0), null, 'paid once'); 
  // the same popup is never made twice for one absence
  early(); const one = away(3600); assert.ok(one); assert.equal(S.applyOffline(now), null, 'a second wake-up right after finds nothing to pay');
}
// 2 h at minute 10 with a full basket: the old rule paid nothing and showed nothing
{ early(); G.s.carried = G.st.capacity; G.s.carriedCash = 1; const full = away(2 * 3600); assert.ok(full && full.cash > 0, 'a full basket no longer means an empty return'); }

// a cold start: load, then ensureDaily (which moves maxNow up to now), then applyOffline, as main.js boot() does. Before build 87 this paid nothing.
{
  early(true); const t0 = now - 2 * 3600e3; G.s.lastSeen = t0; G.s.maxNow = t0; G.ready = true; store[S.SAVE_KEY] = JSON.stringify(G.s);
  S.load(); S.ensureDaily();
  const off = S.applyOffline();
  assert.ok(off && off.amt > 0 && off.elapsed >= 2 * 3600 - 1, 'a cold start pays the time away');
  assert.equal(S.applyOffline(), null, 'and only once');
  // a phone clock set back is still not paid: maxNow is ahead of the clock, so nothing is earned
  early(true); G.s.lastSeen = now + 5 * 3600e3; G.s.maxNow = now + 5 * 3600e3; G.ready = true; store[S.SAVE_KEY] = JSON.stringify(G.s); S.load(); S.ensureDaily();
  assert.equal(S.applyOffline(), null, 'the clock set back earns nothing');
}

// ---------- P1-2: the saving nudge ----------
{
  early(); assert.equal(S.suggestedUpgrade().id, 'hauler', 'the first tool and 200 potatoes: the Hired Hauler is the suggestion');
  const hauler = D.UPGRADES.find((u) => u.id === 'hauler'); assert.equal(D.upgCost(hauler, 0), 1500, 'the Hauler stays $1,500');
  fresh(); assert.equal(S.suggestedUpgrade(), null, 'no tool yet: no nudge');
}

// ---------- P1-4: the first pet is a goal ----------
{
  assert.equal(D.FARM_PETS[0].val, 'pet10'); assert.deepEqual(D.FARM_PETS[0].earn, { total: D.FIRST_PET_AT });
  fresh(); G.s.tut = 99;
  let g = S.nextGoal(); assert.equal(g.a.id, 'pick0', 'the first Next goal after the tutorial'); assert.equal(g.a.reward, 'Reward: your first pet!'); assert.equal(g.goal, D.FIRST_PET_AT);
  assert.equal(g.a.desc, 'Pick 1,000 potatoes in total'); assert.equal(D.FIRST_PET_AT, D.ACHIEVEMENTS[0].prog({ total: 0 })[1], 'the pet goal is the first achievement');
  G.s.coinsFound = 9; assert.equal(S.nextGoal().a.id, 'pick0', 'a nearly done coin goal does not push it down');
  G.s.coinsFound = 0; G.s.total = D.FIRST_PET_AT - 1; assert.equal(S.isUnlocked('pet', 'pet10'), false); assert.equal(S.nextGoal().a.id, 'pick0');
  G.s.total = D.FIRST_PET_AT; assert.equal(S.isUnlocked('pet', 'pet10'), true, 'pick 1,000 potatoes and the Brown dog is yours');
  g = S.nextGoal(); assert.ok(g.a.id !== 'pick0' && !g.a.reward, 'then the nearest of the others');
  assert.ok(S.achState().find((r) => r.a.id === 'pick0').done); assert.ok(S.claimAch('pick0') > 0, 'the goal also pays Skill Coins');
  // farm 2 on its own no longer brings the pet
  fresh(); G.s.unlockedMax = 1; G.s.bestMap = 1; G.s.total = 10; assert.equal(S.isUnlocked('pet', 'pet10'), false, 'farm 2 does not give the pet');
  // a player who already has it keeps it
  fresh(); G.s.petsKept = ['pet10']; assert.equal(S.isUnlocked('pet', 'pet10'), true);
  // a save from before (farm 2 reached, total far past 500): the pet is there
  fresh(); G.s.unlockedMax = 4; G.s.total = 1e6; assert.equal(S.isUnlocked('pet', 'pet10'), true);
  assert.ok(S.legendProgress(D.FARM_PETS[0])[0] <= D.FIRST_PET_AT);
}

// ---------- P1-5: the farming story ----------
{
  fresh(); assert.deepEqual(G.s.story, { t: {}, returns: 0, claims: 0 });
  G.s.playTime = 100; S.storyCheck(); assert.deepEqual(G.s.story.t, {}, 'nothing has happened yet');
  G.s.tut = 99; G.s.playTime = 120; S.storyCheck(); assert.equal(G.s.story.t.tut, 120, 'the tutorial');
  G.s.upg.grip = 1; G.s.playTime = 150; S.storyCheck(); assert.equal(G.s.story.t.upg, 150);
  G.s.tools.pitchfork = 1; G.s.playTime = 200; S.storyCheck(); assert.equal(G.s.story.t.tool, 200);
  G.s.playTime = 999; S.storyCheck(); assert.equal(G.s.story.t.tut, 120, 'written once, never moved');
  G.s.upg.hauler = 1; G.s.unlockedMax = 1; G.s.bestMap = 1; G.s.total = 1000; G.s.playTime = 300; S.storyCheck();
  assert.equal(G.s.story.t.hauler, 300); assert.equal(G.s.story.t.farm2, 300); assert.equal(G.s.story.t.pet, 300); assert.equal(G.s.story.t.farm5, undefined);
  G.s.unlockedMax = 4; G.s.replants = 1; G.s.petBest = { voles: 5 }; G.s.playTime = 400; S.storyCheck();
  assert.equal(G.s.story.t.farm5, 400); assert.equal(G.s.story.t.replant, 400); assert.equal(G.s.story.t.mini, 400); assert.equal(G.s.story.t.season, undefined);
  G.s.fair.claimedFree = [1]; G.s.playTime = 500; S.storyCheck(); assert.equal(G.s.story.t.season, 500);
  assert.equal(Object.keys(G.s.story.t).length, D.STORY.length, 'every first is recorded');
  // returns and collected rewards: counted for real returns, not for the Commune swap
  early(); away(3600); assert.deepEqual([G.s.story.returns, G.s.story.claims], [1, 1]);
  fresh(); away(900); assert.deepEqual([G.s.story.returns, G.s.story.claims], [1, 0], 'a return that paid nothing is a return, not a collected reward');
  early(); away(3600, now - 3600e3); assert.deepEqual([G.s.story.returns, G.s.story.claims], [0, 0], 'the Commune swap is not a return');
  // saved, loaded, cleaned
  early(); away(3600); G.s.story.t.tool = 42; const json = JSON.stringify(G.s); store[S.SAVE_KEY] = json; S.load();
  assert.equal(G.s.story.t.tool, 42); assert.equal(G.s.story.returns, 1);
  store[S.SAVE_KEY] = JSON.stringify({ ...JSON.parse(json), story: { t: { tool: 'x', hauler: -5, upg: 1e99, farm2: 12.7, evil: 1 }, returns: -3, claims: 99 } }); S.load();
  assert.deepEqual(G.s.story, { t: { upg: 1e9, farm2: 12 }, returns: 0, claims: 0 }, 'junk is dropped or clamped; claims never exceed returns');
  store[S.SAVE_KEY] = JSON.stringify({ ...JSON.parse(json), story: 'no' }); S.load(); assert.deepEqual(G.s.story, S.newStory());
  // a save from before the log: what it had already done is marked -1 ("earlier"), not given a false time
  { const old = JSON.parse(json); delete old.story; old.tut = 99; old.upg = { grip: 3 }; old.tools = { pitchfork: 2 }; old.unlockedMax = 1; old.playTime = 5000; store[S.SAVE_KEY] = JSON.stringify(old); S.load();
    assert.equal(G.s.story.t.tut, -1); assert.equal(G.s.story.t.upg, -1); assert.equal(G.s.story.t.tool, -1); assert.equal(G.s.story.t.farm2, -1); assert.equal(G.s.story.t.hauler, undefined);
    G.s.upg.hauler = 1; G.s.playTime = 6000; S.storyCheck(); assert.equal(G.s.story.t.hauler, 6000, 'new firsts get their time'); }
  // Reset all progress keeps the story (its times are in play time, which is kept too)
  G.s.story.t.tool = 77; S.resetSave(); assert.equal(G.s.story.t.tool, 77);
}

// ---------- P2-1: a free season look at tier 5 ----------
{
  assert.deepEqual(D.fairFreeReward(5).map((r) => r.k), ['coins', 'look']); assert.equal(D.fairFreeReward(5)[1].kind, 'flag');
  assert.equal(D.fairFreeReward(15)[0].kind, 'hair', 'the look at tier 15 stays'); assert.equal(D.fairFreeReward(30)[0].kind, 'dye', 'and the one at tier 30');
  assert.equal(D.fairFreeReward(4).length, 1); assert.equal(D.fairFreeReward(6).length, 1);
  assert.equal(D.FAIR_LOOKS.filter((e) => e.kind === 'flag').length, 13, 'one pennant in each of the 13 season sets');
  for (const e of D.FAIR_LOOKS.filter((x) => x.kind === 'flag')) { assert.equal(e.slot, 'held'); assert.ok(D.LOOK_OPTS.held.includes(e.val)); assert.ok(D.FAIR_HELD[e.val].main && D.FAIR_HELD[e.val].trim); assert.ok(e.name.endsWith('pennant')); }
  // the held list only grew at the end (saves store the values)
  assert.deepEqual(D.LOOK_OPTS.held.slice(0, 7), ['none', 'pitchfork', 'shovel', 'rake', 'wateringcan', 'lantern', 'sunflower']);
  now = AEST('2027-01-13T10:00:00'); fresh(); F.ensureFair(now);
  assert.equal(S.isUnlocked('held', 'fflag01'), false);
  G.s.fair.points = D.FAIR.tierPts * 5; const r = F.claimTier('free', 5, now);
  assert.ok(r.ok && r.looks.includes('01:flag') && r.coins === 5, 'tier 5 gives the season pennant and the 5 coins');
  assert.equal(S.isUnlocked('held', 'fflag01'), true); assert.equal(S.isUnlocked('held', 'fflag02'), false);
  G.s.look.held = 'fflag01'; G.ready = true; S.save(); assert.equal(JSON.parse(store[S.SAVE_KEY]).look.held, 'fflag01'); S.load(); assert.equal(G.s.look.held, 'fflag01', 'it can be worn, and stays worn after a reload');
  G.s.fair.own = []; S.save(); S.load(); // (a look not earned is taken off again)
  assert.equal(G.s.look.held, 'none', 'not earned: taken off');
  // casual players reach tier 5 in the first week (Ribbons: 140 a tier; a casual earns about 50 a day from dailies and the gift and minutes of play, see the playtest)
  assert.equal(D.FAIR.tierPts * 5, 700);
}

// ---------- P2-2: the heirloom starter set ----------
{
  const starter = D.heirloomsOf(D.HEIR.starterSet).map((h) => h.id); assert.equal(starter.length, 4); assert.equal(D.HEIR.starterFromFarm, 8);
  const farm = (n) => { G.s.unlockedMax = n - 1; G.s.bestMap = n - 1; };
  now = AEST('2027-01-13T10:00:00');
  fresh(); farm(7); assert.equal(H.starterOn(), false, 'not before farm 8'); assert.equal(H.heirOn(), false);
  farm(8); assert.equal(H.starterOn(), true, 'farm 8'); assert.equal(H.heirOn(), false, 'the whole collection still waits for farm 20 or a Replant');
  assert.equal(H.findChance('hand'), D.HEIR.hand * D.HEIR.starterRate, 'the starter chance'); assert.equal(H.findChance('tool', 1), D.HEIR.tool * D.HEIR.starterRate);
  // only the 4 starter potatoes turn up, each new
  const seen = new Set(); for (let i = 0; i < 40; i++) { G.s.heir.found = i; seen.add(H.pickHeirloom(() => Math.random())); } assert.deepEqual([...seen].sort(), starter.slice().sort());
  for (const id of starter.slice(0, 3)) H.addHeirloom(id); G.s.heir.day = ''; for (let i = 0; i < 20; i++) assert.equal(H.pickHeirloom(() => Math.random()), starter[3], 'never a duplicate while one is missing');
  assert.equal(H.starterOn(), true); H.addHeirloom(starter[3]); assert.equal(H.starterOn(), false, 'all 4 found: the starter set is done'); assert.ok(H.heirSetDone(D.HEIR.starterSet));
  G.s.heir.day = ''; G.s.heir.today = 0; assert.equal(H.heirOn(), false);
  // finds work through the game's own roll, in the starter phase
  fresh(); farm(8); G.s.look.held = 'none'; let told = null; const off = S.on((type, d) => { if (type === 'heirloom') told = d; }); globalThis.__SPUD_DICE = () => 0; S.tap();
  assert.ok(told && starter.includes(told.id) && !told.dupe, 'a dig on farm 8 found a starter potato'); assert.equal(H.heirCount(), 1); if (typeof off === 'function') off(); globalThis.__SPUD_DICE = undefined;
  fresh(); farm(7); let n = 0; const off2 = S.on((type) => { if (type === 'heirloom') n++; }); globalThis.__SPUD_DICE = () => 0; S.tap(); assert.equal(n, 0, 'nothing on farm 7'); globalThis.__SPUD_DICE = undefined; if (typeof off2 === 'function') off2();
  // a Replant before farm 8 turns the whole collection on at once; farm 20 too
  fresh(); farm(3); G.s.replants = 1; assert.equal(H.heirOn(), true); assert.equal(H.findChance('hand'), D.HEIR.hand, 'the normal chance from the first Replant');
  fresh(); farm(20); assert.equal(H.heirOn(), true); assert.equal(H.starterOn(), false);
  // on the Commune farm nothing turns up
  fresh(); farm(10); G.s.co = { active: true, other: S.freshCoFarm(), group: { members: [] } }; assert.equal(H.starterOn(), false); G.s.co = null;
}

console.log('retention OK');
