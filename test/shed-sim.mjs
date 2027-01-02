// Plays Sorting Shed with bots to find a casual player's usual score. MINIS.sort.casual in data.js is set from the "casual" line;
// MINIS.sort.greatScore (half of 1.5x casual) gives 1.5x XP and a game with no life lost 2x. Usage: node test/shed-sim.mjs [games per bot]
import { MINIS } from '../js/data.js?v=85';
import { newGame, step, sortTo, front, onBelt, SMALL, BIG } from '../js/shedgame.js?v=85';
import { rng } from '../js/util.js?v=85';

// react: seconds to read a potato once it is in the sorting window; move: seconds to get a finger to the screen;
// err: share of sorts to the wrong bin; rot: share of rotten potatoes sorted by mistake;
// lapse: chance, each second, of looking away for a moment
export const BOTS = {
  casual: { react: 0.5, move: 0.3, err: 0.04, rot: 0.05, lapse: 0.08 },
  good: { react: 0.36, move: 0.24, err: 0.02, rot: 0.02, lapse: 0.04 },
  expert: { react: 0.26, move: 0.17, err: 0.008, rot: 0.008, lapse: 0.02 },
};
export function playBot(bot, seed) {
  const r = rng('shed' + seed), g = newGame(r), dt = 1 / 60;
  let busy = 0;
  const seen = new Map();
  while (!g.over) {
    step(g, dt);
    if (r() < bot.lapse * dt) busy = Math.max(busy, g.t + 0.6 + r() * 0.6);
    for (const s of onBelt(g)) if (s.y >= MINIS.sort.win && !seen.has(s.id)) seen.set(s.id, g.t + Math.max(0.12, bot.react * (0.7 + 0.6 * r())));
    if (g.t < busy) continue;
    const s = front(g);
    if (!s || seen.get(s.id) > g.t) continue;
    // the decision is made once; a rotten potato is left alone unless the bot misjudges it
    if (s.kind === 'rotten' && r() >= bot.rot) { seen.set(s.id, Infinity); continue; }
    const want = s.size, side = r() < bot.err ? 1 - want : want;
    busy = g.t + bot.move * (0.7 + 0.6 * r());
    let left = busy - g.t;
    while (left > 0 && !g.over) { step(g, Math.min(dt, left)); left -= dt; }
    if (g.over) break;
    // the potato may have moved on (fallen off the belt) while the finger was on its way
    const f = front(g);
    if (f && f.id === s.id) sortTo(g, side);
  }
  return g;
}
export function report(name, play, bots, cfg, n) {
  const res = {};
  for (const [b, bot] of Object.entries(bots)) {
    const games = Array.from({ length: n }, (_, i) => play(bot, b + i));
    const rate = (f) => `${(games.filter(f).length / n * 100).toFixed(0)}%`;
    res[b] = games.reduce((a, g) => a + g.score, 0) / n;
    console.log(`${name} ${b.padEnd(7)} mean ${res[b].toFixed(0).padStart(5)}  x1.5+ ${rate((g) => g.result === 'great' || g.result === 'perfect').padStart(4)}  x2 ${rate((g) => g.result === 'perfect').padStart(4)}  failed ${rate((g) => g.result === 'fail').padStart(4)}  lives lost ${(games.reduce((a, g) => a + g.hurt, 0) / n).toFixed(1)}`);
  }
  console.log(`casual score: ${Math.round(res.casual)} (casual is ${cfg.casual}, greatScore ${cfg.greatScore}, half of 1.5x casual is ${Math.round(res.casual * 0.75)})`);
  return res;
}
if (import.meta.url === `file://${process.argv[1]}`) report("sort", playBot, BOTS, MINIS.sort, +(process.argv[2] || 300));
