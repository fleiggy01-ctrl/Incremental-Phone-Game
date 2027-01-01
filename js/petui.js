// The Pets menu (the paw button at the right of the farm bar drops it down over the farm, like the Commune menu)
// and Vole Patrol, the pet mini game drawn over the potato field.
// Rules live in state.js (levels, XP, pet skills, names) and petgame.js (the game itself).
import { MINI, PET_RARITY, PET_SKILLS, PET_SKILL_MAX, PET_VALS, LEGEND_PETS, GRID, W, petInfo, petXpFor, SHOP, PREMIUM, lookKey, unlockAt, prestigeFor, productAvailable, FARM_PETS } from './data.js?v=80';
import {
  G, save, recalc, isUnlocked, ownsProduct, petRecord, petLevel, petPoints, wornPet, buyPetSkill, namePet, petShownName, petGamesLeft, xpForResult, awardPetXp, legendProgress,
} from './state.js?v=80';
import { newGame, step, tapAt, holeAt, timeLeft, RISE } from './petgame.js?v=80';
import { drawPet, drawVole, drawHole } from './sprites.js?v=80';
import { toast, choice, closeSheet, holdForMiniGame, openShop, updateMeIcon, petHooks, nameDialog, coHooks } from './ui.js?v=80';
import { drawPixelText } from './pixelfont.js?v=80';
import { teamPetBonus, inCommune } from './commune.js?v=80';
import { priceOf, shopNow } from './shop.js?v=80';
import { t } from './i18n.js?v=80';
import { px } from './icons.js?v=80';
import { sfx, unlockAudio } from './audio.js?v=80';
import { buzz } from './native.js?v=80';
import { fmt } from './util.js?v=80';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const plain = (tag, cls, txt) => { const e = el(tag, cls); e.textContent = txt; e.setAttribute('data-noi18n', ''); return e; };   // a name the player typed
// a pet's name: the one the player gave it (kept as typed), or its kind (translated)
const petNameEl = (val) => { const rec = G.s.pets[val]; if (rec && rec.name) return plain('span', 'who', rec.name); const e = el('span', 'who'); e.textContent = petShownName(val); return e; };
const pct = (x) => `${+(x * 100).toFixed(1)}%`;
const skillOf = (id) => PET_SKILLS.find((k) => k.id === id);
const rarityName = (val) => PET_RARITY[petInfo(val).rarity].name;
// a pet on a little canvas, scale x its pixel size
function petCanvas(val, scale = 3, cls = 'pv') {
  const cv = document.createElement('canvas');
  cv.width = 20 * scale; cv.height = 18 * scale; cv.className = cls;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false; c.scale(scale, scale);
  drawPet(c, val, 10, 16, 0, 1, true);
  return cv;
}
// how a legendary pet is earned, with how far along the player is
function earnText(lp) {
  const [have, need] = legendProgress(lp), e = lp.earn;
  if (e.farm) return `Reach farm ${need} (best so far: farm ${have})`;
  if (e.replants) return `Replant ${need} times (so far: ${have})`;
  if (e.coWins) return `Win ${need} Commune weeks (so far: ${have})`;
  return `Get any pet to level ${need} (best so far: level ${have})`;
}
export const ownedPets = () => PET_VALS.filter((v) => isUnlocked('pet', v));

// ---------- the Pets screen ----------
function panelPets() {
  const root = el('div', 'petpanel');
  let sig = '';
  const draw = () => {
    root.innerHTML = '';
    const val = wornPet();
    const card = el('div', 'petcard');
    if (val) {
      const info = petInfo(val), p = petRecord(val);
      card.appendChild(petCanvas(val, 4, 'petbig'));
      const meta = el('div', 'info');
      const nm = el('b', '');
      nm.appendChild(petNameEl(val));
      const rn = el('button', 'iconbtn', px('pencil'));
      rn.type = 'button'; rn.setAttribute('aria-label', 'Name your pet');
      rn.onclick = () => renameDialog(val);
      nm.appendChild(rn);
      meta.appendChild(nm);
      meta.appendChild(el('small', `rarity ${info.rarity}`, `${p.name ? `${info.name} · ` : ''}${rarityName(val)} · Level ${p.lvl}`));
      const need = petXpFor(p.lvl);
      meta.appendChild(el('div', 'bar', `<i style="width:${Math.min(100, (p.xp / need) * 100).toFixed(1)}%"></i><em>${fmt(Math.floor(p.xp))} / ${fmt(need)} XP</em>`));
      card.appendChild(meta);
    } else {
      card.appendChild(el('div', 'note', 'No pet yet. Pick one to wear below: dogs and cats come from picking potatoes, Replants bring more, and rare and legendary pets are in the Shop.'));
    }
    root.appendChild(card);
    // Vole Patrol
    const left = petGamesLeft();
    const play = el('button', 'big wide', `${px('paw')} Play Vole Patrol`);
    play.onclick = () => { if (!wornPet()) { toast('Wear a pet first: it helps you chase the voles and gets the XP.', 'paw'); return; } startMini(); };
    root.appendChild(play);
    root.appendChild(el('div', 'note', left > 0
      ? `Voles are digging up your potatoes! Tap them on the head for ${MINI.secs} seconds. XP from ${left} more games today: ${xpForResult('done')} XP for finishing, half if the voles get away with ${MINI.lives} potatoes, ${xpForResult('great')} XP for ${fmt(MINI.greatScore)} points or more, and ${xpForResult('perfect')} XP for a perfect game (no voles get away).`
      : `You have had today's ${MINI.perDay} games with XP. Play for fun, or come back tomorrow for more XP.`));
    if (G.s.petBest) root.appendChild(el('div', 'note', `Your best score: ${fmt(G.s.petBest)}`));
    if (val) {
      const info = petInfo(val), p = petRecord(val), pts = petPoints(val);
      root.appendChild(el('div', 'branch', `${px('star')} Pet skills: ${pts} point${pts === 1 ? '' : 's'} to spend`));
      root.appendChild(el('div', 'note', `${rarityName(val)} pets learn ${PET_RARITY[info.rarity].skills} skills. Every level gives 1 skill point. The skills work while your farmer wears this pet.`));
      for (const id of info.skills) {
        const k = skillOf(id), lv = p.sk[id] || 0;
        const row = el('div', 'row');
        row.innerHTML = `<div class="info"><b>${k.name}<span class="lvl"> ${lv}/${PET_SKILL_MAX}</span></b><small>${k.desc}</small></div>`;
        const b = el('button', 'buy', lv >= PET_SKILL_MAX ? 'MAX' : 'Learn<small>1 point</small>');
        b.disabled = lv >= PET_SKILL_MAX;
        b.classList.toggle('poor', pts < 1 && lv < PET_SKILL_MAX);
        b.onclick = () => {
          if (buyPetSkill(val, id)) { sfx.buy(); buzz('light'); save(); draw(); return; }
          sfx.denied(); toast('No pet skill points yet. Play Vole Patrol to level your pet up.', 'paw');
        };
        row.appendChild(b);
        root.appendChild(row);
      }
      const team = PET_RARITY[info.rarity].team;
      root.appendChild(el('div', 'note', inCommune()
        ? `Commune bonus: your pet adds ${pct(team)} to everyone's Commune farm. All the group's pets together: +${pct(teamPetBonus())}.`
        : `In a Commune, your pet adds ${pct(team)} to everyone's Commune farm.`));
    }
    // the pets the player has
    root.appendChild(el('div', 'branch', `${px('paw')} Your pets`));
    const have = ownedPets();
    if (!have.length) root.appendChild(el('div', 'note', 'None yet.'));
    for (const v of have) {
      const info = petInfo(v), row = el('div', 'row petrow');
      row.appendChild(petCanvas(v, 2));
      const inf = el('div', 'info');
      const b1 = el('b', '');
      b1.appendChild(petNameEl(v));
      inf.appendChild(b1);
      inf.appendChild(el('small', `rarity ${info.rarity}`, `${G.s.pets[v] && G.s.pets[v].name ? `${info.name} · ` : ''}${rarityName(v)} · Level ${petLevel(v)}`));
      row.appendChild(inf);
      const on = G.s.look.pet === v;
      const b = el('button', on ? 'buy alt' : 'buy', on ? 'Wearing' : 'Wear');
      b.onclick = () => { G.s.look.pet = on ? 'none' : v; recalc(); updateMeIcon(); save(); sfx.tab(); draw(); };
      row.appendChild(b);
      root.appendChild(row);
    }
    // legendary pets still to get
    const todo = LEGEND_PETS.filter((lp) => !isUnlocked('pet', lp.val));
    if (todo.length) {
      root.appendChild(el('div', 'branch', `${px('star')} Legendary pets`));
      root.appendChild(el('div', 'note', 'Legendary pets learn 4 skills. Earn them late in the game, or get one in the Shop on its own or in a seasonal pack.'));
      for (const lp of todo) {
        const row = el('div', 'row petrow notyet');
        row.appendChild(petCanvas(lp.val, 2));
        row.appendChild(el('div', 'info', `<b>${lp.name}</b><small>${earnText(lp)}</small>`));
        const b = el('button', 'buy', priceOf(lp.id, SHOP.pets.find((x) => x.id === lp.id).price));
        b.onclick = () => { togglePets(false); openShop(lp.id, 'items'); };
        row.appendChild(b);
        root.appendChild(row);
      }
    }
    // the other pets, and how to get them
    const more = PET_VALS.filter((v) => !isUnlocked('pet', v) && !LEGEND_PETS.some((lp) => lp.val === v));
    if (more.length) {
      root.appendChild(el('div', 'branch', `${px('lock')} More pets`));
      for (const v of more) {
        const info = petInfo(v), row = el('div', 'row petrow notyet'), product = PREMIUM.get(lookKey('pet', v)), pr = prestigeFor('pet', v);
        row.appendChild(petCanvas(v, 2));
        const fp = FARM_PETS.find((x) => x.val === v);
        const how = fp ? earnText(fp) : product ? 'In the Shop' : pr ? `Tier ${pr.tier}: Replant` : `Unlocks at ${fmt(unlockAt('pet', v))} potatoes picked`;
        row.appendChild(el('div', 'info', `<b>${info.name}</b><small class="rarity ${info.rarity}">${rarityName(v)}</small><small>${how}</small>`));
        if (product && productAvailable(product, shopNow(), ownsProduct)) {
          const it = SHOP.items.find((x) => x.id === product);
          const b = el('button', 'buy', priceOf(product, it ? it.price : 'A$1.49'));
          b.onclick = () => { togglePets(false); openShop(product, 'items'); };
          row.appendChild(b);
        }
        root.appendChild(row);
      }
    }
    root.appendChild(el('div', 'note', 'Normal pets learn 2 skills, rare pets 3 and legendary pets 4. Every pet adds to your Commune: 1% for a normal pet, 2% for a rare one and 3% for a legendary one.'));
  };
  // rebuilt only when something shown changes
  const look = () => [wornPet(), petGamesLeft(), JSON.stringify(G.s.pets), ownedPets().join(','), G.s.look.pet, inCommune() && teamPetBonus()].join('|');
  const update = () => { const k = look(); if (k !== sig) { sig = k; draw(); } };
  update();
  return { el: root, update };
}

// ---------- the drop-down menu ----------
let open = false, touching = false, body = null, panelHold = false;   // panelHold: popups wait while the panel opened from the results is up
export const petPanelOpen = () => open;
export function togglePets(force) {
  open = force === undefined ? !open : force;
  const p = $('petpanel');
  p.classList.toggle('open', open);
  $('petbtn').classList.toggle('on', open);
  p.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (open) {
    closeSheet(); coHooks.close(); sfx.open();
    p.innerHTML = '';
    const h = el('div', 'cohead');
    h.append(el('b', '', 'Pets'));
    const x = el('button', 'cox', px('close'));
    x.setAttribute('aria-label', 'Close');
    x.onclick = () => togglePets(false);
    h.append(x);
    body = panelPets();
    p.append(h, body.el);
    p.scrollTop = 0;
  } else { sfx.close(); body = null; if (panelHold && !game) { panelHold = false; holdForMiniGame(false); } }
  updatePetBadge();
}
// the button shows a dot when the worn pet has skill points to spend
function updatePetBadge() {
  const b = $('petbtn'), val = wornPet(), on = !!val && petPoints(val) > 0 && !open;
  let a = b.querySelector('.alert');
  if (on && !a) { a = el('span', 'alert', '!'); b.appendChild(a); } else if (!on && a) a.remove();
  b.setAttribute('aria-label', on ? 'Pets (skill points to spend)' : 'Pets');
}
function renameDialog(val) {
  const p = petRecord(val), first = !p.name;
  nameDialog({
    title: first ? 'Name your pet' : 'Rename your pet',
    value: p.name || '',
    note: first ? 'Other players in your Commune can see it. The first name is free.' : `Changing the name costs 1 pet skill point (you have ${petPoints(val)}).`,
    save: (v) => { const r = namePet(val, v); if (r.r === 'ok') { save(); sfx.buy(); toast('Your pet has a new name!', 'paw'); } return r.r === 'same' ? { r: 'ok' } : r; },
  });
}

// ---------- Vole Patrol ----------
let game = null, count = 0, floats = [], pet = null, hud = null;
export const miniActive = () => !!game;
// Android Back during the game presses Stop (first press asks, second stops with no XP)
export function backMini() { if (!game) return false; $('miniquit').click(); return true; }
const FIELD = { x: GRID.x, y: GRID.y, w: GRID.cols * GRID.tile, h: GRID.rows * GRID.tile };
// Returns true when a game started. Popups stay held from here until the results are closed.
export function startMini() {
  if (game || !wornPet()) return false;
  if (G.visit) { toast('Go back to your own farm to play.', 'paw'); return false; }
  unlockAudio();
  holdForMiniGame(true);   // before anything closes, so no waiting popup slips in
  panelHold = false;   // the game's own hold takes over from the panel's
  closeSheet(); coHooks.close(); if (open) togglePets(false);
  game = newGame();
  count = 3.4; floats = [];
  pet = { x: W / 2, y: FIELD.y + FIELD.h + 4, fx: 0, fy: 0, tx: 0, ty: 0, jump: 0, face: 1 };
  document.body.classList.add('minigame');
  hud = $('minihud');
  hud.hidden = false;
  // Stop asks once on the button itself (popups wait until the game is over): tap again to stop, with no XP
  const quit = $('miniquit');
  quit.textContent = 'Stop'; quit._armed = 0;
  quit.onclick = () => {
    if (!game) return;
    if (performance.now() - quit._armed < 2500) { endMini(true); return; }
    quit._armed = performance.now(); quit.textContent = 'Stop? No XP';
    setTimeout(() => { if (performance.now() - quit._armed >= 2400) quit.textContent = 'Stop'; }, 2500);
  };
  updateHudText();
  sfx.open();
  return true;
}
function updateHudText() {
  if (!hud || !game) return;
  const set = (id, txt) => { const e = $(id); if (e._t !== txt) { e._t = txt; e.textContent = txt; } };
  set('minitime', `${Math.ceil(timeLeft(game))}s`);
  set('miniscore', `Score ${fmt(game.score)}`);
  set('minilives', `${game.lives}`);
}
export function stepMini(dt) {
  if (!game) return;
  for (const f of floats) { f.life -= dt; f.y -= 12 * dt; }
  floats = floats.filter((f) => f.life > 0);
  if (pet.jump > 0) { pet.jump = Math.max(0, pet.jump - dt / 0.24); const k = 1 - pet.jump; pet.x = pet.fx + (pet.tx - pet.fx) * k; pet.y = pet.fy + (pet.ty - pet.fy) * k; }
  if (count > 0) { count -= dt; if (Math.ceil(count) !== Math.ceil(count + dt) && count > 0.4) sfx.tab(); return; }
  const out = step(game, dt);
  for (const v of out.escaped) { const h = holeAt(v.hole); floats.push({ x: h.x, y: h.y - 12, text: '-1', col: '#ff6a5a', life: 0.9 }); sfx.full(); buzz('light'); }
  updateHudText();
  if (game.over) endMini(false);
}
export function tapMini(p) {
  if (!game || count > 0) return;
  const r = tapAt(game, p.x, p.y);
  // the pet jumps to wherever the player tapped
  pet.fx = pet.x; pet.fy = pet.y; pet.tx = Math.max(FIELD.x + 2, Math.min(FIELD.x + FIELD.w - 2, p.x)); pet.ty = Math.max(FIELD.y + 4, Math.min(FIELD.y + FIELD.h + 4, p.y + 6)); pet.jump = 1; pet.face = pet.tx >= pet.fx ? 1 : -1;
  if (r.hit) {
    const h = holeAt(r.hit.hole);
    floats.push({ x: h.x, y: h.y - 14, text: `+${r.points}`, col: r.hit.gold ? '#ffd84a' : '#ffffff', life: 0.8 });
    r.hit.gold ? sfx.crit() : sfx.dig();
    buzz(r.hit.gold ? 'medium' : 'light');
  } else sfx.denied();
  updateHudText();
}
export function drawMini(c, time) {
  if (!game) return;
  c.fillStyle = 'rgba(30,18,8,.55)';
  c.fillRect(FIELD.x - 2, FIELD.y - 2, FIELD.w + 4, FIELD.h + 4);
  for (const v of game.voles) {
    const h = holeAt(v.hole);
    let up;
    if (v.hit) up = Math.max(0, 1 - Math.max(0, game.t - v.hitAt - 0.2) / RISE);
    else if (v.gone) up = Math.max(0, 1 - (game.t - v.goneAt) / RISE);
    else up = Math.min(1, (game.t - v.born) / RISE);
    if (up <= 0) { drawHole(c, h.x, h.y); continue; }
    drawVole(c, h.x, h.y, up, { gold: v.gold, dazed: v.hit, t: time });
  }
  const hop = pet.jump > 0 ? Math.sin(pet.jump * Math.PI) * 10 : 0;
  drawPet(c, G.s.look.pet, pet.x, pet.y - hop, pet.jump > 0 ? 0 : time, pet.face);
  for (const f of floats) { c.globalAlpha = Math.min(1, f.life * 2); drawPixelText(c, f.text, f.x, f.y, f.col); c.globalAlpha = 1; }
  if (count > 0) {
    const n = Math.ceil(count - 0.4);
    drawPixelText(c, n > 0 ? String(n) : t('GO!'), W / 2, FIELD.y + FIELD.h / 2, '#ffe07a');
    if (count > 2.4) drawPixelText(c, t('TAP THE VOLES!'), W / 2, FIELD.y + FIELD.h / 2 - 20, '#ffffff');
  }
}
function endMini(quit) {
  const g = game;
  game = null;
  document.body.classList.remove('minigame');
  if (hud) hud.hidden = true;
  if (quit || !g) { holdForMiniGame(false); return; }
  const val = wornPet(), before = val ? petLevel(val) : 1;
  const a = awardPetXp(g.result, g.score);
  save();
  const name = val ? petShownName(val) : '', id0 = val;
  const head = g.result === 'fail' ? `${px('potato')} The voles got away with ${MINI.lives} potatoes!` : g.result === 'perfect' ? `${px('star')} Perfect patrol!` : g.result === 'great' ? `${px('star')} Amazing patrol!` : `${px('check')} Voles chased off!`;
  const lines = [`<p>Score <b>${fmt(g.score)}</b> · ${g.hits} voles bonked · best run ${g.best}</p>`];
  if (a.xp > 0) lines.push(`${G.s.pets[id0] && G.s.pets[id0].name ? `<p class="who" data-noi18n>${escapeHtml(name)}</p>` : ''}<p>${g.result === 'fail' ? `+${a.xp} XP for your pet. Half XP: next time, bonk the voles before they run off.` : g.result === 'perfect' ? `+${a.xp} XP for your pet: x2 for a perfect game!` : g.result === 'great' ? `+${a.xp} XP for your pet: x1.5 for a great score!` : `+${a.xp} XP for your pet.`}</p>`);
  else lines.push(`<p class="note">No XP for this game: ${val ? `you have had today's ${MINI.perDay} games with XP.` : 'wear a pet to earn XP.'}</p>`);
  if (a.levels > 0) lines.push(`<p>${px('star')} Your pet reached level <b>${before + a.levels}</b>! +${a.levels} pet skill point${a.levels === 1 ? '' : 's'}.</p>`);
  if (g.result === 'done' || g.result === 'fail') lines.push(`<p class="note">Score ${fmt(MINI.greatScore)} or more for x1.5 XP.</p>`);
  if (g.result !== 'perfect') lines.push(`<p class="note">Let no voles get away for x2 XP.</p>`);
  const btns = [{ text: 'Pet skills', hold: true, onClick: () => { panelHold = true; togglePets(true); } }, { text: 'Play again', hold: true, onClick: () => { if (!startMini()) holdForMiniGame(false); } }, { text: 'Done', alt: true, cancel: true, onClick: () => {} }];
  if (!(a.levels > 0)) btns.shift();
  if (g.result === 'great' || g.result === 'perfect') sfx.sparkle(); else sfx.coin();
  // the result comes first, then anything that waited during the game
  choice(`<h3>${head}</h3>${lines.join('')}`, btns, { first: true });
  holdForMiniGame(false);
}
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export function initPets() {
  petHooks.open = () => togglePets(true);
  petHooks.close = () => { if (open) togglePets(false); };
  petHooks.isOpen = () => open;
  const b = $('petbtn');
  b.innerHTML = px('paw');
  b.onclick = () => { unlockAudio(); if (game) return; togglePets(); };
  const p = $('petpanel');
  // never rebuild under a finger: a tap that starts on a button must land on the same button
  p.addEventListener('pointerdown', () => { touching = true; }, true);
  window.addEventListener('pointerup', () => { setTimeout(() => { touching = false; }, 60); }, true);
  window.addEventListener('pointercancel', () => { touching = false; }, true);
  setInterval(() => { if (open && body && !touching) body.update(); updatePetBadge(); }, 1000);
  updatePetBadge();
}
