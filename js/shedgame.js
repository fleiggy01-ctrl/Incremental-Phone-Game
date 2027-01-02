// Sorting Shed: a pet mini game. Potatoes ride a conveyor belt down the middle of the shed. Tap the left half of the
// screen to send the front potato into the small bin, the right half for the big bin. Rotten potatoes go in neither:
// leave them and they drop into the compost. A wrong sort, or a good potato that reaches the end of the belt, costs a life.
// No DOM here: petui.js draws it and test/shed-sim.mjs plays it with bots to find a casual player's usual score.
import { MINI, MINIS } from './data.js?v=91';

const C = MINIS.sort;
const lerp = (a, b, f) => a + (b - a) * f;
export const SMALL = 0;   // the two bins: the left half of the screen is SMALL, the right half BIG
export const BIG = 1;
// A new game. rnd: a random number function (the tests pass a seeded one).
export function newGame(rnd = Math.random) {
  return { t: 0, rnd, spuds: [], next: 0.5, score: 0, sorted: 0, wrong: 0, lost: 0, composted: 0, combo: 0, best: 0, lives: C.lives, hurt: 0, over: false, result: null, seq: 0 };
}
// How hard it is at time t: the belt runs faster and potatoes come more often as the game goes on.
export function pace(t) {
  const f = Math.min(1, t / MINI.secs);
  return { trav: lerp(C.trav[0], C.trav[1], f), every: lerp(C.every[0], C.every[1], f) };
}
// Potatoes on the belt that can still be sorted, and the one at the front (furthest along the belt and inside the sorting window)
export const onBelt = (g) => g.spuds.filter((s) => s.state === 'belt');
export const front = (g) => onBelt(g).filter((s) => s.y >= C.win).sort((a, b) => b.y - a.y)[0] || null;
const lose = (g) => { g.lives--; g.hurt++; g.combo = 0; };
// Move the game on by dt seconds. Returns what happened, for sounds and effects: { lost: [potatoes that reached the end],
// composted: [rotten potatoes that fell in the compost] }.
export function step(g, dt) {
  const out = { lost: [], composted: [] };
  if (g.over) return out;
  g.t += dt;
  const p = pace(g.t);
  g.next -= dt;
  if (g.next <= 0 && g.t < MINI.secs - 1) {
    g.next = p.every * (0.75 + 0.5 * g.rnd());
    const rotten = g.rnd() < C.rotten, gold = !rotten && g.rnd() < C.gold;
    g.spuds.push({ id: ++g.seq, y: 0, size: g.rnd() < C.big ? BIG : SMALL, kind: rotten ? 'rotten' : gold ? 'gold' : 'good', state: 'belt', side: 0, at: 0 });
  }
  for (const s of g.spuds) {
    if (s.state !== 'belt') continue;
    s.y += dt / p.trav;
    if (s.y < 1) continue;
    s.y = 1; s.state = 'gone'; s.at = g.t;
    if (s.kind === 'rotten') { g.composted++; out.composted.push(s); }
    else { g.lost++; lose(g); out.lost.push(s); }
  }
  // tidy up potatoes that have finished their drop
  g.spuds = g.spuds.filter((s) => s.state === 'belt' || g.t - s.at < 0.6);
  if (g.lives <= 0) { g.lives = 0; g.over = true; g.result = 'fail'; }
  else if (g.t >= MINI.secs) { g.over = true; g.result = g.hurt === 0 ? 'perfect' : g.score >= C.greatScore ? 'great' : 'done'; }
  return out;
}
// A tap on a side (SMALL or BIG). Returns { spud, points } for a right sort, { spud, wrong: true } for a wrong one
// (rotten potato, or the wrong bin), or { none: true } when no potato is ready.
export function sortTo(g, side) {
  if (g.over) return { none: true };
  const s = front(g);
  if (!s) return { none: true };
  s.state = 'sorted'; s.side = side; s.at = g.t;
  if (s.kind === 'rotten' || s.size !== side) { g.wrong++; lose(g); if (g.lives <= 0) { g.lives = 0; g.over = true; g.result = 'fail'; } return { spud: s, wrong: true }; }
  const points = Math.round(C.pts * (1 + Math.min(g.combo, 20) * 0.05)) * (s.kind === 'gold' ? 3 : 1);
  g.combo++; g.best = Math.max(g.best, g.combo); g.sorted++; g.score += points;
  return { spud: s, points };
}
export const timeLeft = (g) => Math.max(0, MINI.secs - g.t);
