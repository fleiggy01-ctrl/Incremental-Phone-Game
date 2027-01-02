// Tractor Dash: a pet mini game. The tractor drives up a field with 3 lanes. Tap left or right of the tractor (or swipe)
// to change lane. Potato piles give points (a run of piles in a row multiplies them), rocks and logs cost a life.
// Rows of the field come down the screen; each row has one pile, and the other lanes may hold a rock or a log. The next
// row's pile is never more than one lane from this one, so a player who follows the piles never has to hurry across.
// No DOM here: petui.js draws it and test/tractor-sim.mjs plays it with bots to find a casual player's usual score.
import { MINI, MINIS } from './data.js?v=90';

const C = MINIS.tractor;
const lerp = (a, b, f) => a + (b - a) * f;
export const LANES = 3;
export const FIELD_H = 224;     // the height of the field, in game pixels
export const TRACTOR_Y = 184;   // where the tractor sits (the row that reaches this line is resolved)
export function newGame(rnd = Math.random) {
  return { t: 0, rnd, lane: 1, laneFrom: 1, laneAt: -9, rows: [], dist: C.gap - 40, prev: 1, score: 0, piles: 0, crashes: 0, missed: 0, combo: 0, best: 0, lives: C.lives, hurt: 0, over: false, result: null, seq: 0, hitAt: -9, run: 0 };
}
export const speed = (t) => lerp(C.speed[0], C.speed[1], Math.min(1, t / MINI.secs));
export const hazardChance = (t) => lerp(C.hazard[0], C.hazard[1], Math.min(1, t / MINI.secs));
function makeRow(g) {
  const pile = Math.max(0, Math.min(LANES - 1, g.prev + Math.floor(g.rnd() * 3) - 1));
  g.prev = pile;
  const items = [];
  for (let l = 0; l < LANES; l++) items.push(l === pile ? (g.rnd() < C.gold ? 'gold' : 'pile') : g.rnd() < hazardChance(g.t) ? (g.rnd() < 0.5 ? 'rock' : 'log') : null);
  return { id: ++g.seq, y: -10, pile, items, done: false, took: -1 };
}
// Move the game on by dt seconds. Returns what happened, for sounds and effects:
// { events: [{ type: 'pile' | 'gold' | 'crash' | 'missed', lane, y, points }] }
export function step(g, dt) {
  const out = { events: [] };
  if (g.over) return out;
  g.t += dt;
  const v = speed(g.t);
  g.dist += v * dt; g.run += v * dt;
  while (g.dist >= C.gap && g.t < MINI.secs - 1.5) { g.dist -= C.gap; const r = makeRow(g); r.y = -10 + g.dist; g.rows.push(r); }
  for (const r of g.rows) {
    r.y += v * dt;
    if (r.done || r.y < TRACTOR_Y) continue;
    r.done = true; r.took = g.lane;
    const mine = r.items[g.lane];
    if (mine === 'pile' || mine === 'gold') {
      const points = Math.round(C.pts * (1 + Math.min(g.combo, 20) * 0.05)) * (mine === 'gold' ? 3 : 1);
      g.combo++; g.best = Math.max(g.best, g.combo); g.piles++; g.score += points;
      out.events.push({ type: mine, lane: g.lane, y: TRACTOR_Y, points });
    } else {
      if (r.items[r.pile] && g.lane !== r.pile) { g.missed++; g.combo = 0; out.events.push({ type: 'missed', lane: r.pile, y: TRACTOR_Y }); }
      if (mine === 'rock' || mine === 'log') { g.crashes++; g.hurt++; g.lives--; g.combo = 0; g.hitAt = g.t; out.events.push({ type: 'crash', lane: g.lane, y: TRACTOR_Y, what: mine }); }
    }
  }
  g.rows = g.rows.filter((r) => r.y < FIELD_H + 12);
  if (g.lives <= 0) { g.lives = 0; g.over = true; g.result = 'fail'; }
  else if (g.t >= MINI.secs) { g.over = true; g.result = g.hurt === 0 ? 'perfect' : g.score >= C.greatScore ? 'great' : 'done'; }
  return out;
}
// Change lane by dir (-1 left, +1 right). Returns true when the tractor moved.
export function steer(g, dir) {
  if (g.over) return false;
  const to = Math.max(0, Math.min(LANES - 1, g.lane + dir));
  if (to === g.lane) return false;
  g.laneFrom = g.lane; g.lane = to; g.laneAt = g.t;
  return true;
}
export const timeLeft = (g) => Math.max(0, MINI.secs - g.t);
