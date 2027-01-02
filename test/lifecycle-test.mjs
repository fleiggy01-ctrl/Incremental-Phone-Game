// Lifecycle rules that need no device: a fresh player through the guided start, reload and normal progression (brief -RET-001);
// time away for 1 min .. 30 days against an independent formula (-RET-002); pause/resume, clock set back and forward, midnight,
// a cold launch with a pending payout, and an interrupted first payout (-012). What only a phone can show (Android pause/resume
// events, doze, notifications) is in DEVICE-TEST.md. Run: node test/lifecycle-test.mjs   (prints "lifecycle OK")
import assert from 'node:assert/strict';
const RealDate = Date;
let now = new RealDate('2027-01-13T10:00:00+10:00').getTime();
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.location = { reload() {} }; const ss = {}; globalThis.sessionStorage = { getItem: (k) => ss[k] ?? null, setItem: (k, v) => { ss[k] = String(v); }, removeItem: (k) => { delete ss[k]; } };
globalThis.document = { getElementById: () => ({ classList: { contains: () => true }, hidden: false }) };   // the title screen is "up": the tutorial just waits
const V = '?v=89';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const T = await import('../js/tutorial.js' + V);
const { G } = S;
const HOUR = 3600e3, DAY = 86400e3;
const wipe = () => { for (const k of Object.keys(store)) delete store[k]; };
const boot = () => { G.ready = false; const had = S.load(89); S.ensureDaily(); return had; };

// ---- RET-001: a fresh player finishes the guided start, closes the game, comes back, and plays on ----
wipe(); assert.equal(boot(), false, 'no save: a new player');
assert.equal(G.s.tut, 0); assert.equal(T.tutorialActive(), true);
G.s.seenIntro = true;
G.s.taps = 5; T.tickTutorial(null); G.s.trips = 1; T.tickTutorial(null); T.tickTutorial('upgrades'); G.s.upg.grip = 1; T.tickTutorial(null); T.tickTutorial('items'); G.s.tools.pitchfork = 1; T.tickTutorial(null);
assert.equal(G.s.tut, S.TUT_DONE, 'finished the normal way is 99'); assert.equal(T.tutorialActive(), false);
G.s.playTime = 200; S.storyCheck(); assert.equal(G.s.story.t.tut, 200, 'the tutorial is logged');
S.recalc(); S.save();
assert.equal(JSON.parse(store[S.SAVE_KEY]).tut, 99, 'the finished guided start is in the save');
for (let reload = 0; reload < 3; reload++) { assert.equal(boot(), true); assert.equal(G.s.tut, 99, `reload ${reload}: still finished`); assert.equal(T.tutorialActive(), false); }
{ // normal progression afterwards: the goal bar shows the first goal, picking potatoes unlocks the first pet, the tutorial never returns
  const g = S.nextGoal(); assert.equal(g.a.id, 'pick0', 'the first Next goal after the tutorial');
  G.s.total = D.FIRST_PET_AT - 1; S.keepPets(); assert.equal(S.isUnlocked('pet', 'pet10'), false);
  G.s.total = D.FIRST_PET_AT; const got = S.keepPets(); assert.ok(got.includes('pet10'), 'the first pet at FIRST_PET_AT potatoes'); S.save();
  boot(); assert.equal(S.isUnlocked('pet', 'pet10'), true, 'and it is still there after a reload'); assert.equal(G.s.tut, 99);
  // buying and picking still work on the reloaded farm
  G.s.cash = 1e6; const c0 = G.s.cash; assert.ok(S.buyUpgrade('basket') !== false); assert.ok(G.s.cash < c0);
  const picked = S.pick(10); assert.ok(picked > 0);
}
// a player who skipped the tutorial, and one who quit in the middle of it
wipe(); boot(); G.s.tut = 99; S.save(); boot(); assert.equal(G.s.tut, 99);
wipe(); boot(); G.s.taps = 5; T.tickTutorial(null); assert.equal(G.s.tut, 1); S.save(); boot(); assert.equal(G.s.tut, 1, 'quit mid-tutorial: resumes at the same step'); assert.equal(T.tutorialActive(), true);

// ---- RET-002: time away against the formula (1 min to 30 days), with and without the Hired Hauler ----
const farm = (hauler, f5 = 0) => {
  wipe(); boot(); const s = G.s; s.tut = 99; s.tools = { pitchfork: 4 }; s.upg = hauler ? { hauler: 1 } : {}; s.skills = f5 ? { f5 } : {}; s.total = 5000; s.seenIntro = true;
  G.rushUntil = 0; G.weather = null; G.merchantUntil = 0; S.recalc(); S.mapState(0).clears = S.CLEAR_BONUS_MAX;   // regrow bonus maxed: one price for everything
  return G.st;
};
const expected = (st, secs, hauler, f5) => {
  const perSec = st.dual ? Math.min(st.toolRate, st.capacity / (st.trip / 2)) : st.capacity / (st.capacity / st.toolRate + st.trip);
  const cap = 8 * 3600 + 3600 * f5;
  const full = Math.min(secs, cap);
  const eff = 0.5 + 0.15 * (G.s.skills.f3 || 0);
  return hauler ? perSec * full * eff : perSec * Math.min(full, 2 * 3600) * eff * 0.5;
};
for (const hauler of [true, false]) for (const f5 of [0, 3]) {
  for (const [label, secs] of [['59 s', 59], ['1 min', 60], ['5 min', 300], ['1 h', HOUR / 1e3], ['2 h', 2 * 3600], ['8 h', 8 * 3600], ['11 h', 11 * 3600], ['7 days', 7 * DAY / 1e3], ['30 days', 30 * DAY / 1e3]]) {
    const st = farm(hauler, f5); G.s.lastSeen = now - secs * 1000; G.s.maxNow = G.s.lastSeen;
    const total0 = G.s.total, cash0 = G.s.cash, off = S.applyOffline(now);
    const want = expected(st, secs, hauler, f5), name = `${hauler ? 'Hauler' : 'no Hauler'}, Long Shift ${f5}, ${label}`;
    if (secs < 60) { assert.equal(off, null, `${name}: under a minute pays nothing`); continue; }
    assert.ok(off && Math.abs(off.amt / want - 1) < 1e-9, `${name}: paid ${off && off.amt} want ${want}`);
    assert.ok(Math.abs(G.s.total - total0 - off.amt) <= off.amt * 1e-9 + 1e-6, `${name}: total matches`);
    assert.ok(off.cash > 0 && Math.abs(G.s.cash - cash0 - off.cash) <= off.cash * 1e-9, `${name}: cash matches`);
    assert.ok(off.elapsed <= (8 + f5) * 3600 + 1 && off.elapsed >= Math.min(secs, (8 + f5) * 3600) - 1, `${name}: elapsed ${off.elapsed}`);
    assert.equal(S.applyOffline(now), null, `${name}: paid once`);
  }
}
{ // longer away never pays more than the cap, whatever the length
  const st = farm(true); G.s.lastSeen = now - 8 * 3600e3; G.s.maxNow = G.s.lastSeen; const a = S.applyOffline(now).amt;
  farm(true); G.s.lastSeen = now - 90 * DAY; G.s.maxNow = G.s.lastSeen; const b = S.applyOffline(now).amt; assert.ok(Math.abs(a / b - 1) < 1e-9, '90 days pays the same as 8 hours');
}

// ---- -012: pause and resume ----
{
  farm(true); G.rushUntil = now + 60e3; G.weather = { until: now + 90e3, id: 'rain' }; G.merchantUntil = now + 120e3;
  S.pauseTimers(now); S.pauseTimers(now + 5e3);                           // a second pause event must not move the mark
  S.resumeTimers(now + 30e3); assert.equal(G.rushUntil, now + 90e3, 'a 30 s pause moves the rush by 30 s'); assert.equal(G.merchantUntil, now + 150e3);
  S.resumeTimers(now + 60e3); assert.equal(G.rushUntil, now + 90e3, 'a resume without a pause moves nothing (Android fires both visibility and app events)');
  G.rushUntil = now - 1; S.pauseTimers(now); S.resumeTimers(now + 1e3); assert.equal(G.rushUntil, now - 1, 'an ended rush is not revived');
}

// ---- -012: clock set back, clock set forward, midnight ----
{
  farm(true); const t0 = now; G.s.lastSeen = t0 - 3600e3; G.s.maxNow = t0 - 3600e3; S.applyOffline(now); S.seenNow(); S.ensureDaily();
  const day0 = G.s.daily.day, m0 = G.s.maxNow;
  now = t0 - 2 * DAY;                                                   // the player sets the phone back 2 days
  assert.equal(S.seenNow(), m0, 'the game clock never goes backwards'); assert.equal(S.today(), day0, 'and the day stays');
  G.s.lastSeen = now; assert.equal(S.applyOffline(now), null, 'nothing is paid for the set-back time');
  const snapshot = G.s.daily; S.ensureDaily(); assert.equal(G.s.daily, snapshot, 'daily challenges are not re-rolled');
  now = t0 - 40 * DAY; G.s.maxNow = t0; assert.equal(S.seenNow(), now, 'a clock set back by more than 30 days is believed (the record is thrown away)');
  now = t0;
  // forward by 40 days: paid once, capped at the limit; the day changes once
  farm(true); const s0 = G.s.total; G.s.lastSeen = now; G.s.maxNow = now; S.ensureDaily(); const d0 = G.s.daily.day;
  now = t0 + 40 * DAY; const fw = S.applyOffline(now); assert.ok(fw && fw.elapsed <= 8 * 3600 + 1, 'forward 40 days pays at most the cap');
  assert.equal(S.applyOffline(now), null); S.seenNow(); assert.equal(S.ensureDaily(), true); assert.notEqual(G.s.daily.day, d0); assert.equal(S.ensureDaily(), false, 'rolled once');
  now = t0;
}
{ // midnight while playing: a new day rolls the challenges once, and the streak counts only after a claim
  farm(true); now = new RealDate(2027, 0, 13, 23, 59, 30).getTime();   // (local time: the game's day is the phone's day) G.s.maxNow = now; G.s.daily = { day: '', tasks: [], streak: 0, streakCounted: false }; S.ensureDaily();
  const d1 = G.s.daily.day; G.s.daily.tasks[0].claimed = true; G.s.daily.streak = 3;
  now += 60e3; G.s.maxNow = now; assert.equal(S.ensureDaily(), true); assert.notEqual(G.s.daily.day, d1); assert.equal(G.s.daily.streak, 3, 'yesterday had a claim: the streak continues');
  now += DAY * 2; G.s.maxNow = now; S.ensureDaily(); assert.equal(G.s.daily.streak, 0, 'a missed day ends the streak');
  now = new RealDate('2027-01-13T10:00:00+10:00').getTime();
}

// ---- -012: the game in the background: its timers (the 10 s save, the daily check) must not swallow the time away ----
{
  // (a) returning to a game that stayed alive in the background, with timers that ran meanwhile
  farm(true); const t0 = now; G.s.maxNow = t0; G.s.lastSeen = t0; G.ready = true;
  S.save(); S.markAway(); S.pauseTimers(t0);                           // visibilitychange hidden / Android onPause
  for (let m = 1; m <= 180; m += 1) { now = t0 + m * 60e3; S.ensureDaily(); if (m % 1 === 0) S.save(); }   // three hours of 10 s saves and daily checks (1/min here)
  assert.equal(G.s.lastSeen, t0, 'saves in the background keep lastSeen at the moment the game left'); assert.equal(G.s.maxNow, t0, 'and the game clock stands still');
  assert.equal(JSON.parse(store[S.SAVE_KEY]).lastSeen, t0);
  S.resumeTimers(now); const off = S.applyOffline();
  assert.ok(off && Math.abs(off.elapsed - 3 * 3600) < 2, `3 h in the background is paid (elapsed ${off && off.elapsed})`);
  assert.equal(S.applyOffline(), null, 'once'); assert.equal(G.seenAtAway, undefined, 'and the game clock runs again');
  S.save(); assert.ok(G.s.lastSeen >= now - 1);
  // (b) the background game is killed by the phone: the next cold start pays from the moment it left
  farm(true); const t1 = now; G.s.maxNow = t1; G.s.lastSeen = t1; G.ready = true; S.save(); S.markAway();
  now = t1 + 2 * HOUR; S.save(); S.ensureDaily();                        // a timer still ran, then the process died
  boot(); const cold = S.applyOffline(); assert.ok(cold && Math.abs(cold.elapsed - 2 * 3600) < 2, `cold start after a background kill pays from when it left (elapsed ${cold && cold.elapsed})`);
  // (c) visibility and Android's own event both mark it: the first mark wins
  farm(true); G.ready = true; G.s.maxNow = now; G.s.lastSeen = now; S.markAway(); const first = G.seenAtAway; now += HOUR; S.markAway(); assert.equal(G.seenAtAway, first);
  G.seenAtAway = undefined; now = new RealDate('2027-01-13T10:00:00+10:00').getTime();
  // (d) the clock set back while in the background does not make the absence longer or negative
  farm(true); G.ready = true; G.s.maxNow = now; G.s.lastSeen = now; S.markAway(); const t2 = now; now = t2 - DAY; assert.equal(S.applyOffline(), null, 'set back: nothing'); now = t2;
}

// ---- -012: cold launch with a payout pending, and a launch that dies before the first save ----
{
  farm(true); const t0 = now - 3 * HOUR; G.s.lastSeen = t0; G.s.maxNow = t0; G.s.total = 5000; G.ready = true; S.save();
  store[S.SAVE_KEY] = JSON.stringify({ ...JSON.parse(store[S.SAVE_KEY]), lastSeen: t0, maxNow: t0 });   // (save() stamps the time: write it as it was 3 hours ago)
  const saved = store[S.SAVE_KEY]; const total0 = JSON.parse(saved).total;
  boot(); const a = S.applyOffline(); assert.ok(a && a.amt > 0, 'cold launch pays the time away');
  // the process dies before the next save: the stored save is unchanged, so the next launch pays the same time again, once, not twice
  store[S.SAVE_KEY] = saved; boot(); const b = S.applyOffline(); assert.ok(b && Math.abs(b.amt / a.amt - 1) < 1e-9, 'a launch that died unsaved pays again on the next start, once');
  assert.equal(S.applyOffline(), null, 'and only once'); S.save(); boot(); assert.equal(S.applyOffline(), null, 'after a save there is nothing left to pay');
  assert.ok(G.s.total > total0);
  // the welcome-back popup needs more than 5 minutes; a shorter absence that earned nothing shows nothing
  farm(false); G.s.tools = {}; S.recalc(); G.s.lastSeen = now - 6 * 60e3; G.s.maxNow = G.s.lastSeen; const none = S.applyOffline(now); assert.ok(none && none.none === true, 'no tools: the popup explains why nothing was earned');
  farm(false); G.s.tools = {}; S.recalc(); G.s.lastSeen = now - 4 * 60e3; G.s.maxNow = G.s.lastSeen; assert.equal(S.applyOffline(now), null, 'under 5 minutes and nothing earned: no popup');
}
console.log('lifecycle OK');
