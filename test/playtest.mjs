// Playtest bots for different kinds of players, over simulated days with real offline time.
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
const F = await import('../js/fair.js' + V);
const H = await import('../js/heirloom.js' + V);
const O = await import('../js/orders.js' + V);
const { G } = S;
// EXTRAS=0 plays as before the Harvest Fair (no daily gift, no pet games, no Fair claims): the same numbers as the old bots.
const EXTRAS = process.env.EXTRAS !== '0';
const START = Number(process.env.START || 10);   // January day the sim starts on (4 = a Monday, the first day of Fair season 1)

if (process.env.HEIRRATE) D.HEIR.starterRate = Number(process.env.HEIRRATE);   // (to tune the starter set's chance)
const DAYS = Number(process.argv[2] || 14);
const only = process.argv[3];

// sessions: [hour of day, minutes]; tapsPerSec; haulDelay (s to notice a full basket);
// shop: 'random' | 'cheapest' | 'smart'; shopEvery (s between shop visits)
const PROFILES = {
  // casual follows the guided first Replant (the game's popup, once a Replant clearly pays off), then the hints; casual-unguided never Replants (the old bot)
  casual:   { sessions: [[8, 3], [13, 4], [20, 5]], tapsPerSec: 2, haulDelay: 3, shop: 'random', shopEvery: 45, skills: true, dailies: true, guided: true, replant: true, nudge: 300 },
  'casual-unguided': { sessions: [[8, 3], [13, 4], [20, 5]], tapsPerSec: 2, haulDelay: 3, shop: 'random', shopEvery: 45, skills: true, dailies: true, nudge: 300 },
  // the same casual player, buying the cheapest useful thing instead of at random: without and with the guided first Replant
  'casual-sensible': { sessions: [[8, 3], [13, 4], [20, 5]], tapsPerSec: 2, haulDelay: 3, shop: 'cheapest', shopEvery: 45, skills: true, dailies: true, nudge: Infinity },
  'casual-sensible-guided': { sessions: [[8, 3], [13, 4], [20, 5]], tapsPerSec: 2, haulDelay: 3, shop: 'cheapest', shopEvery: 45, skills: true, dailies: true, guided: true, replant: true, nudge: Infinity },
  regular:  { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true },
  hardcore: { sessions: [[7, 30], [10, 3], [12, 20], [15, 3], [19, 90], [23, 3]], tapsPerSec: 6, haulDelay: 0.3, shop: 'smart', shopEvery: 5, skills: true, dailies: true, replant: true },
  // regular never Replants (stalls at farm 24); regular-guided follows the guided first Replant and then the hints
  'regular-guided': { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true, guided: true, replant: true, heedsHints: true },
  'hardcore-no-replant': { sessions: [[7, 30], [10, 3], [12, 20], [15, 3], [19, 90], [23, 3]], tapsPerSec: 6, haulDelay: 0.3, shop: 'smart', shopEvery: 5, skills: true, dailies: true },
  'regular-reads-hints': { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true, heedsHints: true, replant: true },
  'casual-reads-hints': { sessions: [[8, 3], [13, 4], [20, 5]], tapsPerSec: 2, haulDelay: 3, shop: 'cheapest', shopEvery: 45, skills: true, dailies: true, heedsHints: true, replant: true, nudge: Infinity },
  'regular-pro': { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true, heedsHints: true, replant: true, pro: true },
  'regular-buys-boosts': { sessions: [[7, 10], [12, 15], [18, 10], [21, 20]], tapsPerSec: 3.5, haulDelay: 1.5, shop: 'cheapest', shopEvery: 20, skills: true, dailies: true, heedsHints: true, replant: true, boosts: true },
  'idler-pro': { sessions: [[8, 2], [20, 2]], tapsPerSec: 0.5, haulDelay: 10, shop: 'cheapest', shopEvery: 30, skills: true, dailies: false, heedsHints: true, replant: true, pro: true },
  idler:    { sessions: [[8, 2], [20, 2]], tapsPerSec: 0.5, haulDelay: 10, shop: 'cheapest', shopEvery: 30, skills: true, dailies: false },
  'idler-reads-hints': { sessions: [[8, 2], [20, 2]], tapsPerSec: 0.5, haulDelay: 10, shop: 'cheapest', shopEvery: 30, skills: true, dailies: false, heedsHints: true, replant: true },
};

// pet games a day (they give Fair Ribbons), and whether the bot buys the Fair Pass
const MINIS = { casual: 1, 'casual-unguided': 1, 'casual-sensible': 1, 'casual-sensible-guided': 1, 'casual-reads-hints': 1, regular: 3, 'regular-guided': 3, 'regular-reads-hints': 3, 'regular-pro': 3, 'regular-buys-boosts': 3, hardcore: 5, 'hardcore-no-replant': 5, idler: 0, 'idler-pro': 0, 'idler-reads-hints': 0 };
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

// p.nudge: how many seconds of play, from the first tool, the player saves for the Hired Hauler when the Upgrades tab says so (build 87:
// "Saving for the Hired Hauler: $620 / $1,500"). Careful buyers follow it all the way (Infinity); the random buyer notices it for a short while.
function shopVisit(p, rnd, nudged) {
  let bought = 0;
  for (let k = 0; k < 200; k++) {
    const opts = shopOptions().filter((o) => o.cost <= G.s.cash && (!nudged || (o.kind === 'upg' && o.id === 'hauler')));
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

const session0 = (hour, p) => hour === p.sessions[0][0];
// the Greengrocer's orders: bring the board up to date and claim every order that is ready (the bots that do their daily challenges do this too)
function claimOrders(ord) {
  const before = new Set(G.s.orders.list.map((x) => x.id));
  const nb = G.s.orders.seq;
  O.ensureOrders(simNow);
  ord.made += G.s.orders.seq - nb;
  for (const x of G.s.orders.list.slice()) {
    if (x.gone) { if (!x.seen) { x.seen = 1; ord.lapsed++; } O.clearOrder(x.id, simNow); continue; }
    if (!O.orderReady(x)) continue;
    const r = O.claimOrder(x.id, simNow);
    if (r.ok) { ord.claimed++; ord.coins += r.rew.k === 'coins' ? r.coins : 0; ord.cashMin += r.rew.k === 'cash' ? r.rew.n : 0; ord.boostMin += r.rew.k === 'boost' ? r.rew.n : 0; ord.ribbons += r.ribbons; }
  }
}
function play(name, p) {
  let seed = Number(process.env.SEED || 12345);
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  Math.random = rnd;
  simNow = new RealDate(2027, 0, START, 0, 0, 0).getTime();
  G.s = S.newState(); G.haul = null; G.iap.owned = []; G.iap.passes = []; G.iap.credited = []; S.recalc(); S.mapState(0);
  const seasonPts = {}, heirDays = {}, tierDay = []; let guideAt = '';
  const minis = p.minis ?? MINIS[name] ?? 0;
  if (p.pass) S.creditPass(D.fairSeason(simNow), 'order-1');
  G.s.lastSeen = simNow;
  if (p.pro) S.grantProducts(['pro_farmer']);
  let boostsUsed = 0;
  const ev = {}; const mark = (k, played) => { if (!(k in ev)) ev[k] = played; };
  const daily = [];
  const ord = { claimed: 0, coins: 0, cashMin: 0, boostMin: 0, lapsed: 0, made: 0, ribbons: 0, minutes: [] };   // Greengrocer's orders (build 88)
  let tapTry = 0, tapOk = 0, tapFail = {};
  const replants = []; let bestRun = 0; const taskStat = {}; let goldenT = 0, rushes = 0, stallAt = '';
  let farmT = 0, farmAt = -1; // play time on the current best farm (the game's Replant nudge fires at 20 min)
  const snaps = {};   // where the player is after 5 and 30 minutes of play
  let nudgeAt = null, petAt = 0, played = 0, stall = 0, maxStall = 0, stallTotal = 0, coinsDaily = 0, coinsDug = 0, offlineCash = 0;
  const dt = 0.1;
  for (let day = 0; day < DAYS; day++) {
    tapTry = 0; tapOk = 0; tapFail = {};
    if (day > 0) for (const t of G.s.daily.tasks) { const k = t.id; taskStat[k] = taskStat[k] || [0, 0]; taskStat[k][1]++; if (t.prog >= t.target) taskStat[k][0]++; }
    for (const [hour, mins] of p.sessions) {
      const start = new RealDate(2027, 0, START + day, hour, 0, 0).getTime();
      simNow = start;
      const off = S.applyOffline(simNow);
      if (off) offlineCash += off.cash;
      S.ensureDaily();
      if (EXTRAS && p.dailies) claimOrders(ord);   // (the board is brought up to date, and what is ready is claimed, when the player opens the Daily tab)
      if (EXTRAS) {
        F.ensureFair(simNow);
        if (G.s.fair.season >= 1 && session0(hour, p)) { if (S.calReady()) S.claimCal(); if (G.s.look.pet !== 'none') for (let g = 0; g < minis; g++) S.awardPetXp('done', 900, D.MINI_IDS[g % D.MINI_IDS.length]); }
      }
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
          if (p.guided && S.guideDue()) { G.s.guide.step = 9; const got = S.replant(); replants.push(`day ${day + 1}: +${got} (farm ${bestRun}, guided)`); guideAt = `day ${day + 1}, farm ${bestRun}, +${got} seeds`; bestRun = 0; lastBuyT = t; }
          else if (p.replant && (!p.guided || replants.length > 0) && S.replantReady() && (t - lastBuyT >= 600 || farmT >= 1200) && S.seedsFor(G.s.runTotal) >= Math.max(1, G.s.seeds / 2)) {
            const got = S.replant(); replants.push(`day ${day + 1}: +${got} (farm ${bestRun})`); bestRun = 0; lastBuyT = t;
          }
          bestRun = Math.max(bestRun, G.s.unlockedMax + 1);
          if (p.nudge && G.st.toolRate > 0 && !G.st.hauler && nudgeAt === null) nudgeAt = played;
          const nudged = process.env.NUDGE !== '0' && !!p.nudge && G.st.toolRate > 0 && !G.st.hauler && played - nudgeAt < p.nudge;
          if (shopVisit(p, rnd, nudged) > 0) { lastBuyT = t; stall = 0; }
          else { stall = t - lastBuyT; if (stall > maxStall) { maxStall = stall; stallAt = `day ${day + 1}, ${hour}:00 session, farm ${G.s.unlockedMax + 1}`; } }
        }
        if (EXTRAS && t % 60 < dt) { const fi = F.fairInfo(simNow); if (fi.open) { seasonPts[fi.season] = Math.max(seasonPts[fi.season] || 0, fi.tier); if (process.env.NOCLAIM !== '1') F.claimAll(simNow); } }
        if (p.dailies) G.s.daily.tasks.forEach((_, i) => { const r = S.claimDaily(i); if (r) coinsDaily += r; });
        if (EXTRAS && p.dailies && t % 30 < dt) claimOrders(ord);   // the player glances at the orders about twice a minute
        played += dt; G.s.playTime += dt;
        for (const c of [300, 1800]) if (!snaps[c] && played >= c) snaps[c] = `farm ${G.s.unlockedMax + 1}, ${fmt(G.s.total)} potatoes picked, ${Object.values(G.s.upg).reduce((a, b) => a + b, 0)} upgrades`;
        // the first pet comes from the goal (pick 500 potatoes in total): the bot wears it as soon as the game announces it
        if (EXTRAS && G.s.look.pet === 'none' && t % 1 < dt) { S.keepPets(); if (S.isUnlocked('pet', 'pet10')) { G.s.look.pet = 'pet10'; S.recalc(); mark('first pet', played); } }
        if ((G.s.tools.pitchfork || 0) > 0) mark('first tool', played);
        if (G.st.hauler) mark('Hired Hauler', played);
        for (let m = 1; m <= G.s.unlockedMax; m++) mark(`map ${m + 1}`, played);
        if (Object.keys(G.s.skills).length) mark('first skill', played);
      }
      stallTotal += maxStall > 180 ? 1 : 0;
      G.s.lastSeen = simNow;
    }
    
    if (process.env.DBG) console.log('day', day + 1, 'finds', G.s.heir.found, 'today', G.s.heir.today, G.s.heir.day, 'uniq', H.heirCount(), 'replants', G.s.replants, 'farm', G.s.unlockedMax + 1);
    if (EXTRAS) tierDay.push(F.fairInfo(simNow).tier);
    { const hc = H.heirCount(); if (hc >= 1 && !heirDays.first) heirDays.first = day + 1; if (hc >= 4 && !heirDays.four) heirDays.four = day + 1; if (hc >= 12 && !heirDays.half) heirDays.half = day + 1; if (hc >= 24 && !heirDays.all) heirDays.all = day + 1; }
    daily.push({ tapPct: tapTry ? Math.round(100 * tapOk / tapTry) : 0, fails: JSON.stringify(tapFail), day: day + 1, map: G.s.unlockedMax + 1, total: G.s.total, looks: unlockedLooks(), coins: G.s.coins, skills: Object.values(G.s.skills).reduce((a, b) => a + b, 0), played: played / 60 });
  }
  const hrs = (s) => (s < 3600 ? `${(s / 60).toFixed(1)} min` : `${(s / 3600).toFixed(1)} h`) + ' played';
  console.log(`\n=== ${name}: ${p.sessions.length} sessions/day, ${p.sessions.reduce((a, s) => a + s[1], 0)} min/day, ${p.tapsPerSec} taps/s, ${p.shop} buyer ===`);
  for (const [k, v] of Object.entries(ev)) if (!k.startsWith('map ') || ['map 2', 'map 3', 'map 4', 'map 6', 'map 8', 'map 10', 'map 15', 'map 20', 'map 30'].includes(k)) console.log(`  ${k.padEnd(14)} ${hrs(v)}`);
  console.log(`  after 5 min of play: ${snaps[300] || '-'}; after 30 min: ${snaps[1800] || '-'}`);
  console.log('  story (min of play): ' + D.STORY.map(([id, , c]) => `${c} ${G.s.story.t[id] === undefined ? '-' : (G.s.story.t[id] / 60).toFixed(1)}`).join(', ') + `; returns ${G.s.story.returns}, paid ${G.s.story.claims}`);
  console.log('  taps that dug, by day: ' + daily.map((d) => d.tapPct + '%').join(' '));
  console.log('  day 5 failed taps: ' + (daily[4] && daily[4].fails) + `; end: basket ${fmt(G.st.capacity)}, tools ${fmt(G.st.toolRate)}/s, trip ${G.st.trip.toFixed(2)} s, hand ${fmt(G.st.handPower)}/dig, upgrades ${JSON.stringify(G.s.upg)}`);
  console.log('  day  map  total picked   looks  skill pts  coins  hours played');
  for (const d of daily) if ([1, 2, 3, 5, 7, 10, 14, 21, 30].includes(d.day) || d.day === DAYS)
    console.log(`  ${String(d.day).padStart(3)}  ${String(d.map).padStart(3)}  ${fmt(d.total).padStart(12)}  ${String(d.looks).padStart(3)}/${D.UNLOCKS.length}  ${String(d.skills).padStart(6)}  ${String(Math.round(d.coins)).padStart(6)}  ${(d.played / 60).toFixed(1).padStart(5)}`);
  const maps = Object.entries(ev).filter(([k]) => k.startsWith('map ')).map(([k, v]) => [+k.slice(4), v]).sort((a, b) => a[0] - b[0]);
  console.log('  minutes played on each map: ' + maps.map(([m, v], i) => `${m - 1}:${((v - (i ? maps[i - 1][1] : 0)) / 60).toFixed(0)}`).join(' ') + ` ${G.s.unlockedMax + 1}:(still on it)`);
  const maxed = D.SKILLS.every((sk) => (G.s.skills[sk.id] || 0) >= sk.max || (sk.id === 'c2' || sk.id === 'c1'));
  console.log(`  skill tree: ${Object.values(G.s.skills).reduce((a, b) => a + b, 0)}/${D.SKILLS.filter((s) => isFinite(s.max)).reduce((a, s) => a + s.max, 0)} capped levels${maxed ? ' (everything buyable is maxed)' : ''}; trip time ${G.st.trip.toFixed(2)} s`);
  console.log(`  golden rushes: ${rushes}; Legend skill levels: ${['L1', 'L2', 'L3', 'L4'].map((k) => G.s.skills[k] || 0).join('/')}; master skills M1/M2: ${G.s.skills.M1 || 0}/${G.s.skills.M2 || 0}; Market Rushes used: ${boostsUsed}; Pro: ${p.pro ? 'yes' : 'no'}`);
  console.log('  daily challenges done/offered: ' + Object.entries(taskStat).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', '));
  if (replants.length) console.log(`  replants (${replants.length}): ${replants.join(', ')}; seeds ${fmt(G.s.seeds)}, best farm ever ${Math.max(G.s.bestMap, G.s.unlockedMax) + 1}`);
  console.log(`  Skill Coins: ${coinsDug} from digging, ${coinsDaily} from dailies. Longest wait with nothing to buy: ${(maxStall / 60).toFixed(1)} min (${stallAt}). Offline cash: $${fmt(offlineCash)}`);
  if (EXTRAS) console.log(`  Orders: ${p.dailies ? `claimed ${ord.claimed} in ${DAYS} days (${(ord.claimed / DAYS).toFixed(1)} a day), ${ord.lapsed} ran out, ${ord.made} made; paid ${ord.coins} Skill Coins, ${ord.cashMin} min of earnings, ${ord.boostMin} min of x2 cash, ${ord.ribbons} Ribbons` : 'not claimed by this profile'}`);
  if (EXTRAS) console.log(`  Season pennant (tier 5) reached on day ${tierDay.findIndex((x) => x >= 5) + 1 || '-'} (tier by day: ${tierDay.slice(0, 14).join(',')})`);
  if (EXTRAS) console.log(`  Fair: tier on day 7/14/21/28 ${[7, 14, 21, 28].map((d) => tierDay[d - 1] ?? '-').join('/')}; best tier per season ${Object.entries(seasonPts).map(([k, v]) => `S${k}:${v}`).join(' ')}; free coins claimed ${G.s.fair.claimedFree.length} tiers now; heirlooms ${H.heirCount()}/24 (${G.s.heir.found} finds; first on day ${heirDays.first || '-'}, four on day ${heirDays.four || '-'}; half on day ${heirDays.half || '-'}, all on day ${heirDays.all || '-'}); Ribbons by source ${JSON.stringify(Object.fromEntries(Object.entries(F.fairStats).filter(([k]) => !k.startsWith('n:')).map(([k, v]) => [k, Math.round(v)])))}; counted per week ${JSON.stringify(Object.fromEntries(Object.entries(F.fairStats).filter(([k]) => k.startsWith('n:')).map(([k, v]) => [k.slice(2), +(v / Math.max(1, DAYS / 7)).toPrecision(2)])))}; sets ${D.HEIRLOOM_SETS.filter((_, i) => H.heirSetDone(i)).length}/6${guideAt ? `; guided Replant: ${guideAt}` : ''}`);
  return { name, ev, daily, maxStall };
}

for (const [name, p] of Object.entries(PROFILES)) if (!only || only === name) play(name, p);
