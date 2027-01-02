// Plays Tractor Dash with bots to find a casual player's usual score. MINIS.tractor.casual in data.js is set from the "casual" line;
// MINIS.tractor.greatScore (half of 1.5x casual) gives 1.5x XP and a game with no life lost 2x. Usage: node test/tractor-sim.mjs [games per bot]
import { MINIS } from '../js/data.js?v=90';
import { newGame, step, steer } from '../js/tractorgame.js?v=90';
import { rng } from '../js/util.js?v=90';
import { report } from './shed-sim.mjs?v=90';

// A bot follows the piles. After a row has gone by it changes lane for the next one. time: seconds after the row passes that
// it taps (on average) and jitter: how much that varies (a tap before the row has passed changes lane too early; a tap after
// the next row has arrived is too late); err: share of taps in the wrong direction; skip: share of taps that never happen;
// lapse: chance, each second, of looking away for a moment
export const BOTS = {
  casual: { time: 0.2, jitter: 0.1, err: 0.04, skip: 0.04, lapse: 0.06 },
  good: { time: 0.16, jitter: 0.06, err: 0.02, skip: 0.02, lapse: 0.03 },
  expert: { time: 0.12, jitter: 0.035, err: 0.008, skip: 0.008, lapse: 0.01 },
};
export function playBot(bot, seed) {
  const r = rng('tractor' + seed), g = newGame(r), dt = 1 / 120;
  let plan = null, away = 0;
  const gauss = () => (r() + r() + r() - 1.5) * 2;
  const aim = () => {   // plan the tap for the nearest row that has not been reached yet
    const row = g.rows.filter((x) => !x.done).sort((a, b) => b.y - a.y)[0];
    if (!row) return;
    const d = row.pile - g.lane;
    if (!d) { plan = null; return; }
    const late = Math.max(0, g.t < away ? away - g.t : 0);
    plan = { at: g.t + Math.max(0, bot.time + gauss() * bot.jitter) + late, dir: r() < bot.err ? -Math.sign(d) : Math.sign(d), skip: r() < bot.skip };
  };
  aim();
  let last = 0;
  while (!g.over) {
    const out = step(g, dt);
    if (r() < bot.lapse * dt) away = g.t + 0.4 + r() * 0.5;
    if (out.events.length && g.t - last > 0.05) { last = g.t; aim(); }
    if (plan && g.t >= plan.at) { if (!plan.skip) steer(g, plan.dir); plan = null; if (g.lane !== 0 && g.lane !== 2) {/* keeps going */} }
  }
  return g;
}
if (import.meta.url === `file://${process.argv[1]}`) report('tractor', playBot, BOTS, MINIS.tractor, +(process.argv[2] || 300));
