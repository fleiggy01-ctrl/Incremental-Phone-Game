// Vole Patrol: the pet mini game. Voles poke their heads out of the potato field; tap them on the head to
// send them away. A vole that stays up too long runs off with a potato. No DOM here: petui.js draws it and
// test/vole-sim.mjs plays it with bots to find a casual player's usual score (MINIS.voles.casual in data.js).
import { GRID, MINI, MINIS } from './data.js?v=89';

export const HOLES = GRID.cols * GRID.rows;
export const holeAt = (i) => ({ x: GRID.x + (i % GRID.cols) * GRID.tile + GRID.tile / 2, y: GRID.y + Math.floor(i / GRID.cols) * GRID.tile + 12 });
export const HIT_R = 13;          // how close a tap has to be to a vole's head (game pixels)
export const RISE = 0.16;         // seconds to pop up (and to duck back down)
const lerp = (a, b, f) => a + (b - a) * f;

// A new game. rnd: a random number function (the tests pass a seeded one).
export function newGame(rnd = Math.random) {
  return { t: 0, rnd, voles: [], next: 0.6, score: 0, hits: 0, misses: 0, escaped: 0, combo: 0, best: 0, lives: MINIS.voles.lives, over: false, result: null, seq: 0 };
}
// How hard it is at time t: voles come faster and duck sooner as the game goes on.
export function pace(t) {
  const f = Math.min(1, t / MINI.secs);
  return { every: lerp(0.95, 0.5, f), up: lerp(1.75, 1.05, f), most: Math.round(lerp(2, 5, f)) };
}
export const upVoles = (g) => g.voles.filter((v) => !v.hit && !v.gone);
// Move the game on by dt seconds. Returns what happened, for sounds and effects: { escaped: [voles] }.
export function step(g, dt) {
  const out = { escaped: [] };
  if (g.over) return out;
  g.t += dt;
  const p = pace(g.t);
  g.next -= dt;
  if (g.next <= 0 && g.t < MINI.secs - 0.6) {
    g.next = p.every * (0.7 + 0.6 * g.rnd());
    if (upVoles(g).length < p.most) {
      const busy = new Set(g.voles.filter((v) => !v.gone).map((v) => v.hole));
      const free = [...Array(HOLES).keys()].filter((i) => !busy.has(i));
      const hole = free[Math.floor(g.rnd() * free.length)];
      g.voles.push({ id: ++g.seq, hole, born: g.t, life: p.up * (0.85 + 0.3 * g.rnd()), gold: g.rnd() < 0.06, hit: false, gone: false, hitAt: 0 });
    }
  }
  for (const v of g.voles) {
    if (v.hit || v.gone) continue;
    if (g.t - v.born >= v.life) {
      v.gone = true; v.goneAt = g.t;
      g.escaped++; g.combo = 0; g.lives--;
      out.escaped.push(v);
    }
  }
  // tidy up voles that have finished ducking down or being bonked
  g.voles = g.voles.filter((v) => !((v.hit && g.t - v.hitAt > 0.5) || (v.gone && g.t - v.goneAt > RISE + 0.3)));
  if (g.lives <= 0) { g.lives = 0; g.over = true; g.result = 'fail'; }
  else if (g.t >= MINI.secs) { g.over = true; g.result = g.escaped === 0 ? 'perfect' : g.score >= MINIS.voles.greatScore ? 'great' : 'done'; }
  return out;
}
// A tap at game position (x, y). Returns { hit: vole, points } or { miss: true }.
export function tapAt(g, x, y) {
  if (g.over) return { miss: true };
  let best = null, bd = HIT_R * HIT_R;
  for (const v of upVoles(g)) {
    if (g.t - v.born < RISE * 0.5) continue;   // still coming up
    const h = holeAt(v.hole), d = (h.x - x) ** 2 + (h.y - 6 - y) ** 2;
    if (d <= bd) { bd = d; best = v; }
  }
  if (!best) { g.misses++; g.combo = 0; return { miss: true }; }
  best.hit = true; best.hitAt = g.t;
  // quick bonks score more, and a run of bonks without a miss multiplies the points (up to x2)
  const quick = 1 - Math.min(1, (g.t - best.born) / best.life);
  const points = Math.round((10 + 10 * quick) * (1 + Math.min(g.combo, 20) * 0.05) * (best.gold ? 3 : 1));
  g.combo++; g.best = Math.max(g.best, g.combo); g.hits++; g.score += points;
  return { hit: best, points };
}
export const timeLeft = (g) => Math.max(0, MINI.secs - g.t);
