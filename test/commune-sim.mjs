// Commune week bots: each player farms their own farm for PREP days (for skills), then joins a Commune and
// plays its farm for the 6 farming days of a week (Sunday is collection day). Prints potatoes picked on the Commune farm by day and the farm reached.
// Usage: node test/commune-sim.mjs [prepDays=10] [profile] [hybridPicks=0]
// (based on the playtest bots), over simulated days with real offline time.
// Usage: node test/playtest.mjs [days=14] [profile]
// Prints, per profile: when key moments happen, progress by day, and "stalls" (time in a
// session with nothing affordable to buy, which is where players get bored).
const RealDate = Date;
let simNow = new RealDate(2027, 0, 10, 8, 0, 0).getTime();
globalThis.Date = class extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(simNow); }
  static now() { return simNow; }
};

const V = '?v=88';
const D = await import('../js/data.js' + V);
const S = await import('../js/state.js' + V);
const C = await import('../js/commune.js' + V);
const { G } = S;

const PREP = Number(process.argv[2] || 10), DAYS = PREP + D.CO.playDays, PICKS = Number(process.argv[4] || 0);
const only = process.argv[3];

// sessions: [hour of day, minutes]; tapsPerSec; haulDelay (s to notice a full basket);
// shop: 'random' | 'cheapest' | 'smart'; shopEvery (s between shop visits)
const PROFILES = {
  casual:   { sessions: [[8, 3], [13, 4], [20, 5]], tapsPerSec: 2, haulDelay: 3, shop: 'random', shopEvery: 45, skills: true, dailies: true },
  regular:  { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true },
  hardcore: { sessions: [[7, 30], [10, 3], [12, 20], [15, 3], [19, 90], [23, 3]], tapsPerSec: 6, haulDelay: 0.3, shop: 'smart', shopEvery: 5, skills: true, dailies: true, replant: true },
  'hardcore-no-replant': { sessions: [[7, 30], [10, 3], [12, 20], [15, 3], [19, 90], [23, 3]], tapsPerSec: 6, haulDelay: 0.3, shop: 'smart', shopEvery: 5, skills: true, dailies: true },
  'regular-reads-hints': { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true, heedsHints: true, replant: true },
  'casual-reads-hints': { sessions: [[8, 3], [13, 4], [20, 5]], tapsPerSec: 2, haulDelay: 3, shop: 'cheapest', shopEvery: 45, skills: true, dailies: true, heedsHints: true, replant: true },
  'regular-pro': { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true, heedsHints: true, replant: true, pro: true },
  'regular-buys-boosts': { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true, heedsHints: true, replant: true, boosts: true },
  'idler-pro': { sessions: [[8, 2], [20, 2]], tapsPerSec: 0.5, haulDelay: 10, shop: 'cheapest', shopEvery: 30, skills: true, dailies: false, heedsHints: true, replant: true, pro: true },
  idler:    { sessions: [[8, 2], [20, 2]], tapsPerSec: 0.5, haulDelay: 10, shop: 'cheapest', shopEvery: 30, skills: true, dailies: false },
  'idler-reads-hints': { sessions: [[8, 2], [20, 2]], tapsPerSec: 0.5, haulDelay: 10, shop: 'cheapest', shopEvery: 30, skills: true, dailies: false, heedsHints: true, replant: true },
};

const fmt = (n) => (n >= 1e6 ? n.toExponential(2) : Math.round(n).toLocaleString('en'));
const unlockedLooks = () => D.UNLOCKS.filter((u) => G.s.total >= u.at).length;

function shopOptions() {
  const s = G.s, out = [];
  for (const u of D.UPGRADES) {
    const lvl = s.upg[u.id] || 0;
    if (lvl >= u.max) continue;
    out.push({ kind: 'upg', id: u.id, cost: D.upgCost(u, lvl) });
  }
  for (const t of D.TOOLS) {
    out.push({ kind: 'tool', id: t.id, cost: D.toolCost(t, s.tools[t.id] || 0) });
    if ((s.tools[t.id] || 0) > 0 && (s.tune[t.id] || 0) < D.TUNE_MAX) out.push({ kind: 'tune', id: t.id, cost: D.tuneCost(t, s.tune[t.id] || 0) });
  }
  return out;
}
const buyOne = (o) => (o.kind === 'upg' ? S.buyUpgrade(o.id) : o.kind === 'tool' ? S.buyTool(o.id) : S.tuneTool(o.id));

// "smart": value = gain in potatoes/sec per dollar, estimated by trying the purchase on a copy of the stats
function score(o) {
  const before = G.st.toolRate + G.st.handPower * 6 * (1 + G.st.critChance * (G.st.critMult - 1));
  const snap = JSON.stringify(G.s);
  if (!buyOne(o)) return -1;
  S.recalc();
  const after = G.st.toolRate + G.st.handPower * 6 * (1 + G.st.critChance * (G.st.critMult - 1));
  let gain = after - before;
  if (o.id === 'hauler') gain += before * 0.6;                       // automation is worth a lot
  if (o.kind === 'upg' && ['basket', 'boots', 'conveyor'].includes(o.id)) gain += before * 0.08;
  if (o.id === 'value') gain += before * 0.25;
  G.s = JSON.parse(snap); S.recalc();
  return gain / o.cost;
}

function shopVisit(p, rnd) {
  let bought = 0;
  for (let k = 0; k < 200; k++) {
    const opts = shopOptions().filter((o) => o.cost <= G.s.cash);
    if (!opts.length) break;
    let pick;
    if (p.shop === 'random') { if (rnd() < 0.3) break; pick = opts[Math.floor(rnd() * opts.length)]; }
    else if (p.shop === 'cheapest') {
      // players who read the in-game "basket is the bottleneck" warning buy Bigger Basket first
      // players who follow the in-game Suggested upgrade buy it first (and save up for it)
      const sug = p.heedsHints && S.suggestedUpgrade();
      const sugOpt = sug && opts.find((o) => o.kind === 'upg' && o.id === sug.id);
      if (sug && !sugOpt) break;
      pick = sugOpt || opts.sort((a, b) => a.cost - b.cost)[0];
    }
    else { const sc = opts.map((o) => [score(o), o]).sort((a, b) => b[0] - a[0]); if (!(sc[0][0] > 0)) break; pick = sc[0][1]; }
    if (!buyOne(pick)) break;
    bought++;
  }
  if (p.skills) for (let k = 0; k < 50; k++) {
    const avail = D.SKILLS.map((sk) => ({ sk, st: S.skillState(sk.id) })).filter((x) => x.st.unlocked && !x.st.maxed && x.st.cost <= G.s.coins);
    if (!avail.length) break;
    avail.sort((a, b) => a.st.cost - b.st.cost);
    if (!avail.some((x) => S.buySkill(x.sk.id))) break; // some skills refuse (e.g. trip time already at its limit)
    bought++;
  }
  return bought;
}

function play(name, p) {
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  Math.random = rnd;
  simNow = new RealDate(2027, 0, 10, 0, 0, 0).getTime();
  G.s = S.newState(); G.haul = null; G.iap.owned = []; S.recalc(); S.mapState(0);
  G.s.lastSeen = simNow;
  if (p.pro) S.grantProducts(['pro_farmer']);
  let boostsUsed = 0;
  const ev = {}; const mark = (k, played) => { if (!(k in ev)) ev[k] = played; };
  const daily = [];
  let tapTry = 0, tapOk = 0, tapFail = {};
  const replants = []; let bestRun = 0; const taskStat = {}; let goldenT = 0, rushes = 0, stallAt = '';
  let farmT = 0, farmAt = -1; // play time on the current best farm (the game's Replant nudge fires at 20 min)
  let played = 0, stall = 0, maxStall = 0, stallTotal = 0, coinsDaily = 0, coinsDug = 0, offlineCash = 0;
  const dt = 0.1;
  const coDays = []; let mainSkills = 0;
  for (let day = 0; day < DAYS; day++) {
    if (day === PREP) {
      if (S.mainFarms() < D.CO.unlockMap) G.s.unlockedMax = G.s.bestMap = D.CO.unlockMap;   // reach farm 5 for the test if they have not yet
      for (const k of D.HYBRID) G.s.hybrid[k.id] = Math.min(D.HYBRID_MAX, PICKS);
      simNow = new RealDate(2027, 0, 10 + day, 0, 0, 0).getTime(); G.s.lastSeen = simNow;
      C.joinCommune(simNow); C.coSwap(simNow); S.mapState(0);
      G.s.co.week = D.weekOf(simNow) + 1;   // the sim plays six whole days from here: keep the farm open for all of them
      mainSkills = Object.values(G.s.skills).reduce((a, b) => a + b, 0);
    }
    tapTry = 0; tapOk = 0; tapFail = {};
    if (day > 0) for (const t of G.s.daily.tasks) { const k = t.id; taskStat[k] = taskStat[k] || [0, 0]; taskStat[k][1]++; if (t.prog >= t.target) taskStat[k][0]++; }
    for (const [hour, mins] of p.sessions) {
      const start = new RealDate(2027, 0, 10 + day, hour, 0, 0).getTime();
      simNow = start;
      const off = S.applyOffline(simNow);
      if (off) offlineCash += off.cash;
      S.ensureDaily();
      if (p.boosts && G.s.coins >= 15 && S.buyCoinBoost('market') && S.useCoinBoost('market', simNow)) boostsUsed++;
      let tapAcc = 0, fullFor = 0, shopT = 0, lastBuyT = 0;
      for (let t = 0; t < mins * 60; t += dt) {
        simNow = start + t * 1000;
        // tapping
        tapAcc += p.tapsPerSec * dt;
        while (tapAcc >= 1) {
          tapAcc--;
          const c0 = G.s.coins; const r = S.tap(); if (r.coin) coinsDug += G.s.coins - c0; tapTry++; if (r.r === 'ok') tapOk++; else tapFail[r.r] = (tapFail[r.r] || 0) + 1;
        }
        // golden potatoes: active players tap them (one every ~3 min of play, from farm 15)
        if (S.goldenUnlocked() && S.rushLeft(simNow) <= 0) { goldenT += dt; if (goldenT >= 180) { goldenT = 0; if (rnd() < (p.tapsPerSec >= 2 ? 0.9 : 0.3)) { S.startRush(simNow); rushes++; } } }
        // hauling by hand
        if (!G.st.hauler && !G.haul && S.isFull()) { fullFor += dt; if (fullFor >= p.haulDelay) { S.startHaul(); fullFor = 0; } }
        S.tick(dt);
        if (farmAt !== G.s.unlockedMax) { farmAt = G.s.unlockedMax; farmT = 0; } else farmT += dt;
        if (G.s.map < G.s.unlockedMax) S.setMap(G.s.unlockedMax);
        shopT += dt;
        if (shopT >= p.shopEvery) {
          shopT = 0;
          // replant once progress stalls (10 min with nothing bought, or the game's "Stuck on this farm?" tip
          // after 20 min on one farm) and it adds at least half the seeds owned
          if (p.replant && S.replantReady() && (t - lastBuyT >= 600 || farmT >= 1200) && S.seedsFor(G.s.runTotal) >= Math.max(1, G.s.seeds / 2)) {
            const got = S.replant(); replants.push(`day ${day + 1}: +${got} (farm ${bestRun})`); bestRun = 0; lastBuyT = t;
          }
          bestRun = Math.max(bestRun, G.s.unlockedMax + 1);
          if (shopVisit(p, rnd) > 0) { lastBuyT = t; stall = 0; }
          else { stall = t - lastBuyT; if (stall > maxStall) { maxStall = stall; stallAt = `day ${day + 1}, ${hour}:00 session, farm ${G.s.unlockedMax + 1}`; } }
        }
        if (p.dailies) G.s.daily.tasks.forEach((_, i) => { const r = S.claimDaily(i); if (r) coinsDaily += r; });
        played += dt;
        if ((G.s.tools.pitchfork || 0) > 0) mark('first tool', played);
        if (G.st.hauler) mark('Hired Hauler', played);
        for (let m = 1; m <= G.s.unlockedMax; m++) mark(`map ${m + 1}`, played);
        if (Object.keys(G.s.skills).length) mark('first skill', played);
      }
      stallTotal += maxStall > 180 ? 1 : 0;
      G.s.lastSeen = simNow;
    }
    
    if (day >= PREP) coDays.push({ pots: G.s.co.pots, level: G.s.unlockedMax + 1 });
    daily.push({ tapPct: tapTry ? Math.round(100 * tapOk / tapTry) : 0, fails: JSON.stringify(tapFail), day: day + 1, map: G.s.unlockedMax + 1, total: G.s.total, looks: unlockedLooks(), coins: G.s.coins, skills: Object.values(G.s.skills).reduce((a, b) => a + b, 0), played: played / 60 });
  }
  const hrs = (s) => (s < 3600 ? `${(s / 60).toFixed(1)} min` : `${(s / 3600).toFixed(1)} h`) + ' played';
  console.log(`\n=== ${name}: ${p.sessions.length} sessions/day, ${p.sessions.reduce((a, s) => a + s[1], 0)} min/day, ${p.tapsPerSec} taps/s, ${p.shop} buyer ===`);
  for (const [k, v] of Object.entries(ev)) if (!k.startsWith('map ') || ['map 2', 'map 3', 'map 4', 'map 6', 'map 8', 'map 10', 'map 15', 'map 20', 'map 30'].includes(k)) console.log(`  ${k.padEnd(14)} ${hrs(v)}`);
  console.log('  taps that dug, by day: ' + daily.map((d) => d.tapPct + '%').join(' '));
  console.log('  day 5 failed taps: ' + (daily[4] && daily[4].fails) + `; end: basket ${fmt(G.st.capacity)}, tools ${fmt(G.st.toolRate)}/s, trip ${G.st.trip.toFixed(2)} s, hand ${fmt(G.st.handPower)}/dig, upgrades ${JSON.stringify(G.s.upg)}`);
  console.log('  day  map  total picked   looks  skill pts  coins  hours played');
  for (const d of daily) if ([1, 2, 3, 5, 7, 10, 14, 21, 30].includes(d.day) || d.day === DAYS)
    console.log(`  ${String(d.day).padStart(3)}  ${String(d.map).padStart(3)}  ${fmt(d.total).padStart(12)}  ${String(d.looks).padStart(3)}/${D.UNLOCKS.length}  ${String(d.skills).padStart(6)}  ${String(Math.round(d.coins)).padStart(6)}  ${(d.played / 60).toFixed(1).padStart(5)}`);
  const fin = coDays[coDays.length - 1];
  console.log(`${name.padEnd(22)} skills ${String(mainSkills).padStart(4)}  week potatoes ${fmt(fin.pots).padStart(9)}  farm ${String(fin.level).padStart(3)}  by day: ${coDays.map((d) => (d.pots / fin.pots).toFixed(3)).join(' ')}  farms: ${coDays.map((d) => d.level).join(' ')}`);
  RESULTS[name] = fin.pots;
  return { name, ev, daily, maxStall };
}

const RESULTS = {};
for (const [name, p] of Object.entries(PROFILES)) if (!only || only === name) play(name, p);
if (RESULTS.casual) console.log(`target ${fmt(D.CO.target)}: 4 casual ${(4 * RESULTS.casual / D.CO.target * 100).toFixed(0)}%, 5 casual ${(5 * RESULTS.casual / D.CO.target * 100).toFixed(0)}%, 6 casual ${(6 * RESULTS.casual / D.CO.target * 100).toFixed(0)}%`);
const sc = RESULTS['casual-reads-hints'];
if (sc) console.log(`sensible casual (reads hints): 4 players ${(4 * sc / D.CO.target * 100).toFixed(0)}%, 5 players ${(5 * sc / D.CO.target * 100).toFixed(0)}%, 6 players ${(6 * sc / D.CO.target * 100).toFixed(0)}% of the target`);
