// The three pet mini games as petui.js runs them: Vole Patrol, Sorting Shed and Tractor Dash. Each one makes a "session":
//   { g, step(dt), press(p), move(p), release(p), draw(c, time), hint: [countdown lines], text: { ... results wording } }
// g is the game's own state (petgame.js, shedgame.js, tractorgame.js: rules, no DOM). A session does the drawing, sounds and
// floating numbers. petui.js adds the Pets menu, the HUD, the 3-2-1 countdown and the results popup that all three share.
import { GRID, W, MINIS, mapDef } from './data.js?v=82';
import { G } from './state.js?v=82';
import { newGame as newVoles, step as stepVoles, tapAt, holeAt, RISE } from './petgame.js?v=82';
import { newGame as newShed, step as stepShed, sortTo, front, pace, SMALL, BIG } from './shedgame.js?v=82';
import { newGame as newTractor, step as stepTractor, steer, LANES, TRACTOR_Y } from './tractorgame.js?v=82';
import { drawPet, drawHole, drawVole, drawSpud, drawBelt, drawBin, drawCompost, drawRock, drawLog, drawPile, drawTractor } from './sprites.js?v=82';
import { drawPixelText } from './pixelfont.js?v=82';
import { sfx } from './audio.js?v=82';
import { buzz } from './native.js?v=82';
import { t } from './i18n.js?v=82';

export const FIELD = { x: GRID.x, y: GRID.y, w: GRID.cols * GRID.tile, h: GRID.rows * GRID.tile };
const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const ease = (k) => 1 - (1 - k) * (1 - k);

// Floating numbers and the pet, which hops to wherever it is needed
function stage(x, y, box) {
  const st = { floats: [], pet: { x, y, fx: 0, fy: 0, tx: 0, ty: 0, jump: 0, face: 1 } };
  st.float = (fx, fy, text, col, life = 0.8) => st.floats.push({ x: fx, y: fy, text, col, life });
  st.hop = (tx, ty) => {
    const p = st.pet;
    p.fx = p.x; p.fy = p.y; p.tx = Math.max(box.x0, Math.min(box.x1, tx)); p.ty = Math.max(box.y0, Math.min(box.y1, ty)); p.jump = 1; p.face = p.tx >= p.fx ? 1 : -1;
  };
  st.step = (dt) => {
    for (const f of st.floats) { f.life -= dt; f.y -= 12 * dt; }
    st.floats = st.floats.filter((f) => f.life > 0);
    const p = st.pet;
    if (p.jump > 0) { p.jump = Math.max(0, p.jump - dt / 0.24); const k = 1 - p.jump; p.x = p.fx + (p.tx - p.fx) * k; p.y = p.fy + (p.ty - p.fy) * k; }
  };
  st.drawPet = (c, time, yOff = 0) => {
    const p = st.pet, hop = p.jump > 0 ? Math.sin(p.jump * Math.PI) * 10 : 0;
    drawPet(c, G.s.look.pet, p.x, p.y - hop + yOff, p.jump > 0 ? 0 : time, p.face);
  };
  st.drawFloats = (c) => { for (const f of st.floats) { c.globalAlpha = Math.min(1, f.life * 2); drawPixelText(c, f.text, f.x, f.y, f.col); c.globalAlpha = 1; } };
  return st;
}
const fieldBox = { x0: FIELD.x + 2, x1: FIELD.x + FIELD.w - 2, y0: FIELD.y + 4, y1: FIELD.y + FIELD.h + 4 };

// ---------- Vole Patrol ----------
function vole() {
  const g = newVoles(), st = stage(W / 2, FIELD.y + FIELD.h + 4, fieldBox);
  return {
    g, hint: ['TAP THE VOLES!'],
    step(dt) {
      const out = stepVoles(g, dt);
      st.step(dt);
      for (const v of out.escaped) { const h = holeAt(v.hole); st.float(h.x, h.y - 12, '-1', '#ff6a5a', 0.9); sfx.full(); buzz('light'); }
    },
    press(p) {
      const r = tapAt(g, p.x, p.y);
      // the pet jumps to wherever the player tapped
      st.hop(p.x, p.y + 6);
      if (r.hit) {
        const h = holeAt(r.hit.hole);
        st.float(h.x, h.y - 14, `+${r.points}`, r.hit.gold ? '#ffd84a' : '#ffffff');
        r.hit.gold ? sfx.crit() : sfx.dig();
        buzz(r.hit.gold ? 'medium' : 'light');
      } else sfx.denied();
    },
    move() {}, release() {},
    draw(c, time) {
      c.fillStyle = 'rgba(30,18,8,.55)';
      c.fillRect(FIELD.x - 2, FIELD.y - 2, FIELD.w + 4, FIELD.h + 4);
      for (const v of g.voles) {
        const h = holeAt(v.hole);
        let up;
        if (v.hit) up = Math.max(0, 1 - Math.max(0, g.t - v.hitAt - 0.2) / RISE);
        else if (v.gone) up = Math.max(0, 1 - (g.t - v.goneAt) / RISE);
        else up = Math.min(1, (g.t - v.born) / RISE);
        if (up <= 0) { drawHole(c, h.x, h.y); continue; }
        drawVole(c, h.x, h.y, up, { gold: v.gold, dazed: v.hit, t: time });
      }
      st.drawPet(c, time);
      st.drawFloats(c);
    },
    text: {
      fail: 'The voles got away with {lives} potatoes!', perfect: 'Perfect patrol!', great: 'Amazing patrol!', done: 'Voles chased off!',
      stats: (n, fmt) => `Score <b>${fmt(g.score)}</b> · ${g.hits} voles bonked · best run ${g.best}`,
      failXp: 'Half XP: next time, bonk the voles before they run off.', tip: 'Let no voles get away for x2 XP.',
    },
  };
}

// ---------- Sorting Shed ----------
// Layout (game pixels): the belt runs down the middle, the bins are at the bottom and the compost pit is under the end of the belt
const BELT = { x: 82, w: 28, y: 80, h: 158 };
const BIN = { y: 250, w: 56, h: 38, x: [16, 120] };
const binX = (side) => BIN.x[side] + BIN.w / 2;
const beltPos = (y) => BELT.y + y * BELT.h;
function sorting() {
  const g = newShed(), st = stage(binX(0), BIN.y, { x0: 20, x1: 172, y0: 0, y1: 400 });
  let off = 0, flash = [0, 0], bump = [0, 0];
  return {
    g, hint: ['SORT THE SPUDS!', 'LEFT: SMALL', 'RIGHT: BIG', 'LEAVE THE ROTTEN ONES'],
    step(dt) {
      off += dt * (BELT.h / pace(g.t).trav);
      const out = stepShed(g, dt);
      st.step(dt);
      flash = flash.map((x) => Math.max(0, x - dt)); bump = bump.map((x) => Math.max(0, x - dt));
      for (const s of out.lost) { st.float(96, BELT.y + BELT.h - 6, '-1', '#ff6a5a', 0.9); sfx.full(); buzz('light'); }
    },
    press(p) {
      const side = p.x < W / 2 ? SMALL : BIG;
      flash[side] = 0.12;
      st.hop(binX(side), BIN.y);
      const r = sortTo(g, side);
      if (r.none) { sfx.denied(); return; }
      bump[side] = 0.15;
      if (r.wrong) { st.float(binX(side), BIN.y - 30, '-1', '#ff6a5a', 0.9); sfx.denied(); sfx.full(); buzz('light'); return; }
      st.float(binX(side), BIN.y - 30, `+${r.points}`, r.spud.kind === 'gold' ? '#ffd84a' : '#ffffff');
      r.spud.kind === 'gold' ? sfx.crit() : sfx.dig();
      buzz(r.spud.kind === 'gold' ? 'medium' : 'light');
    },
    move() {}, release() {},
    draw(c, time) {
      const X = FIELD.x - 2, Y = FIELD.y - 2, Wd = FIELD.w + 4, Ht = FIELD.h + 4;
      // the shed: a wooden floor with planks
      rect(c, '#2a1a10', X - 1, Y - 1, Wd + 2, Ht + 2);
      rect(c, '#6a4a2a', X, Y, Wd, Ht);
      for (let yy = Y + 7; yy < Y + Ht; yy += 14) rect(c, '#5a3c20', X, yy, Wd, 1);
      for (let k = 0; k < 9; k++) rect(c, '#5a3c20', X + ((k * 53 + 17) % (Wd - 4)), Y + 14 * (k % 16) + 8 + (k % 3), 1, 6);
      // the two halves that can be tapped, and what they are for
      rect(c, flash[0] > 0 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.08)', X, Y, Wd / 2, Ht);
      rect(c, flash[1] > 0 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.04)', X + Wd / 2, Y, Wd / 2, Ht);
      drawPixelText(c, t('SMALL'), 46, Y + 15, '#ffe9b0');
      drawPixelText(c, t('BIG'), 146, Y + 15, '#ffe9b0');
      drawCompost(c, 80, 244, 32, 38, time);
      drawBelt(c, BELT.x, BELT.y, BELT.w, BELT.h, off);
      // the line where a potato can be sorted
      const wy = Math.round(beltPos(MINIS.sort.win));
      for (let xx = BELT.x - 2; xx < BELT.x + BELT.w + 2; xx += 4) rect(c, 'rgba(255,224,122,.85)', xx, wy, 2, 1);
      // the potato at the front gets a marker
      const f = front(g);
      for (const s of g.spuds) {
        const age = g.t - s.at;
        if (s.state === 'belt') {
          const y = beltPos(s.y) - 2;
          if (s === f) { rect(c, 'rgba(255,255,255,.28)', BELT.x, Math.round(y - (s.size ? 8 : 6)), BELT.w, s.size ? 16 : 12); }
          drawSpud(c, 96, y, s.size, s.kind, time);
        } else if (s.state === 'sorted') {
          const k = Math.min(1, age / 0.22);
          if (k >= 1) continue;
          const x0 = 96, y0 = beltPos(s.y) - 2, x1 = binX(s.side), y1 = BIN.y + 6;
          drawSpud(c, x0 + (x1 - x0) * ease(k), y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 8, s.size, s.kind, time);
        } else if (s.kind === 'rotten') {
          // a rotten potato drops into the compost
          const y = BELT.y + BELT.h + age * 50;
          if (y < 262) drawSpud(c, 96, y - 2, s.size, 'rotten', time);
        } else {
          // a good potato that got away bounces off the end onto the floor
          const dir = s.id % 2 ? 1 : -1, x = 96 + dir * age * 60, y = BELT.y + BELT.h - 2 + age * 20 + Math.abs(Math.sin(age * 9)) * -6 + age * age * 90;
          c.globalAlpha = Math.max(0, 1 - age / 0.6);
          drawSpud(c, x, y, s.size, s.kind, time);
          c.globalAlpha = 1;
        }
      }
      for (let side = 0; side < 2; side++) drawBin(c, BIN.x[side], BIN.y - (bump[side] > 0 ? 1 : 0), BIN.w, BIN.h, side === 1);
      st.drawPet(c, time, -1);
      st.drawFloats(c);
    },
    text: {
      fail: 'Too many mix-ups!', perfect: 'Perfect shift!', great: 'Amazing sorting!', done: 'Sorted!',
      stats: (n, fmt) => `Score <b>${fmt(g.score)}</b> · ${g.sorted} potatoes sorted · best run ${g.best}`,
      failXp: 'Half XP: next time, watch the bins and leave the rotten ones.', tip: 'Lose no lives for x2 XP.',
    },
  };
}

// ---------- Tractor Dash ----------
const laneX = (l) => FIELD.x + FIELD.w * (l * 2 + 1) / (LANES * 2);
function tractorDash() {
  const g = newTractor(), st = stage(laneX(1), 0, { x0: 0, x1: 999, y0: 0, y1: 999 });
  let down = null, shake = 0;
  const tx = (time) => { const k = Math.min(1, (g.t - g.laneAt) / 0.09); return laneX(g.laneFrom) + (laneX(g.lane) - laneX(g.laneFrom)) * ease(k); };
  const ty = FIELD.y + TRACTOR_Y;
  const go = (dir) => { if (steer(g, dir)) sfx.tab(); };
  return {
    g, hint: ['TRACTOR DASH!', 'TAP LEFT OR RIGHT', 'OF THE TRACTOR', 'CATCH PILES, DODGE ROCKS'],
    step(dt) {
      const out = stepTractor(g, dt);
      st.step(dt); shake = Math.max(0, shake - dt);
      for (const e of out.events) {
        const x = laneX(e.lane);
        if (e.type === 'pile' || e.type === 'gold') { st.float(x, ty - 16, `+${e.points}`, e.type === 'gold' ? '#ffd84a' : '#ffffff'); e.type === 'gold' ? sfx.crit() : sfx.dig(); buzz(e.type === 'gold' ? 'medium' : 'light'); }
        else if (e.type === 'crash') { st.float(x, ty - 16, '-1', '#ff6a5a', 0.9); shake = 0.3; sfx.full(); sfx.denied(); buzz('medium'); }
      }
    },
    press(p) { down = { x: p.x, done: false }; },
    move(p) { if (down && !down.done && Math.abs(p.x - down.x) >= 12) { down.done = true; go(p.x > down.x ? 1 : -1); } },
    release(p) {
      if (!down) return;
      if (p && !down.done) { const dx = p.x - tx(); if (Math.abs(dx) > 1) go(dx > 0 ? 1 : -1); }
      down = null;
    },
    draw(c, time) {
      const X = FIELD.x - 2, Y = FIELD.y - 2, Wd = FIELD.w + 4, Ht = FIELD.h + 4;
      const pal = mapDef(G.s.map).pal;
      c.save();
      c.beginPath(); c.rect(X, Y, Wd, Ht); c.clip();
      rect(c, '#2a1a10', X - 1, Y - 1, Wd + 2, Ht + 2);
      rect(c, pal.soil, X, Y, Wd, Ht);
      // furrows between the lanes, running down as the tractor drives up the field
      const run = Math.floor(g.run);
      for (let l = 0; l < 3; l++) {
        const cx = laneX(l);
        rect(c, pal.soil2, cx - 20, Y, 2, Ht); rect(c, pal.soil2, cx + 18, Y, 2, Ht);
        for (let yy = -16 + (run % 16); yy < Ht; yy += 16) { rect(c, pal.soil2, cx - 7 + ((yy * 7 + l * 5) % 11), Y + yy, 3, 1); rect(c, pal.g2, cx + 6 - ((yy * 5 + l) % 9), Y + yy + 8, 1, 1); }
      }
      rect(c, 'rgba(0,0,0,.18)', X, Y, 4, Ht); rect(c, 'rgba(0,0,0,.18)', X + Wd - 4, Y, 4, Ht);
      for (const r of g.rows) {
        for (let l = 0; l < 3; l++) {
          const it = r.items[l];
          if (!it || r.took === l) continue;
          const x = laneX(l), y = FIELD.y + r.y;
          if (it === 'pile' || it === 'gold') drawPile(c, x, y, it === 'gold', time);
          else if (it === 'rock') drawRock(c, x, y);
          else drawLog(c, x, y);
        }
      }
      // the tractor, with the pet at the wheel
      const x = tx(time) + (shake > 0 ? Math.round(Math.sin(shake * 60) * 2) : 0);
      rect(c, 'rgba(0,0,0,.22)', Math.round(x) - 10, ty + 12, 20, 3);
      drawTractor(c, x, ty + 13, Math.floor(g.run / 6) % 2, shake > 0 && Math.floor(shake * 20) % 2 === 0);
      drawPet(c, G.s.look.pet, x, ty + 8, 0, 1, true);
      st.drawFloats(c);
      c.restore();
    },
    text: {
      fail: 'The tractor is wrecked!', perfect: 'Perfect run!', great: 'Amazing run!', done: 'Field finished!',
      stats: (n, fmt) => `Score <b>${fmt(g.score)}</b> · ${g.piles} piles collected · best run ${g.best}`,
      failXp: 'Half XP: next time, steer around the rocks and logs.', tip: 'Lose no lives for x2 XP.',
    },
  };
}

export const SESSIONS = { voles: vole, sort: sorting, tractor: tractorDash };
// how each game is explained in the Pets menu
export const HOWTO = {
  voles: 'Tap the voles on the head before they run off.',
  sort: 'Tap left for small, right for big. Leave the rotten ones.',
  tractor: 'Tap left or right of the tractor to change lane. Catch piles, dodge rocks and logs.',
};
