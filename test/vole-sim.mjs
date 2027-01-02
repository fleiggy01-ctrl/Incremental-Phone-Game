// Plays Vole Patrol with bots to find a casual player's usual score. MINI.casual in data.js is set from the
// "casual" line; MINIS.voles.greatScore (half of 1.5x casual) gives 1.5x XP and a perfect game 2x. Usage: node test/vole-sim.mjs [games per bot]
import { MINIS } from '../js/data.js?v=85';
import { newGame, step, tapAt, holeAt, upVoles, RISE } from '../js/petgame.js?v=85';
import { rng } from '../js/util.js?v=85';

// react: seconds to notice a vole; move: seconds to get a finger there; aim: share of taps that land;
// lapse: chance, each second, of looking away for a moment
export const BOTS = {
  casual: { react: 0.5, move: 0.32, aim: 0.85, lapse: 0.08 },
  good: { react: 0.36, move: 0.25, aim: 0.92, lapse: 0.04 },
  expert: { react: 0.26, move: 0.18, aim: 0.96, lapse: 0.02 },
};
export function playBot(bot, seed) {
  const r = rng('vole' + seed), g = newGame(r), dt = 1 / 60;
  let busy = 0;
  const seen = new Map();
  while (!g.over) {
    step(g, dt);
    if (r() < bot.lapse * dt) busy = Math.max(busy, g.t + 0.6 + r() * 0.6);
    if (g.t < busy) continue;
    for (const v of upVoles(g)) if (!seen.has(v.id)) seen.set(v.id, g.t + Math.max(0.12, bot.react * (0.7 + 0.6 * r())));
    // the oldest vole the bot has noticed
    const v = upVoles(g).filter((x) => seen.get(x.id) <= g.t && g.t - x.born >= RISE).sort((a, b) => a.born - b.born)[0];
    if (!v) continue;
    const h = holeAt(v.hole), move = bot.move * (0.7 + 0.6 * r());
    busy = g.t + move;
    // the tap lands after the move: simulate by stepping there first
    let left = move;
    while (left > 0 && !g.over) { step(g, Math.min(dt, left)); left -= dt; }
    if (g.over) break;
    const off = r() < bot.aim ? 4 : 18;
    tapAt(g, h.x + (r() - 0.5) * off, h.y - 6 + (r() - 0.5) * off);
  }
  return g;
}
const n = +(process.argv[2] || 300);
if (import.meta.url === `file://${process.argv[1]}`) {
  const res = {};
  for (const [name, bot] of Object.entries(BOTS)) {
    const games = Array.from({ length: n }, (_, i) => playBot(bot, name + i));
    const mean = games.reduce((a, g) => a + g.score, 0) / n;
    const fails = games.filter((g) => g.result === 'fail').length / n;
    const hits = games.reduce((a, g) => a + g.hits, 0) / n, esc = games.reduce((a, g) => a + g.escaped, 0) / n;
    res[name] = mean;
    console.log(`${name.padEnd(7)} score ${mean.toFixed(0).padStart(5)}  hits ${hits.toFixed(1)}  escaped ${esc.toFixed(1)}  failed ${(fails * 100).toFixed(0)}%`);
  }
  const great = MINIS.voles.greatScore;
  for (const name of Object.keys(BOTS)) {
    const games = Array.from({ length: n }, (_, i) => playBot(BOTS[name], 'g' + name + i));
    console.log(`${name.padEnd(7)} x1.5 XP (${great} points) in ${(games.filter((g) => g.result === 'great' || g.result === 'perfect').length / n * 100).toFixed(0)}% of games, x2 XP (perfect) in ${(games.filter((g) => g.result === 'perfect').length / n * 100).toFixed(0)}%, failed ${(games.filter((g) => g.result === 'fail').length / n * 100).toFixed(0)}%`);
  }
  console.log(`casual score: ${Math.round(res.casual)} (MINIS.voles.casual is ${MINIS.voles.casual})`);
}
