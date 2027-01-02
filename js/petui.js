// The Pets menu (the paw button at the right of the farm bar drops it down over the farm, like the Commune menu)
// and the pet mini games (Vole Patrol, Sorting Shed, Tractor Dash) drawn over the potato field.
// Rules live in state.js (levels, XP, pet skills, names) and petgame.js, shedgame.js and tractorgame.js (the games themselves);
// minigames.js draws each game, and the runner below (HUD, countdown, results) is the same for all three.
import { MINI, MINIS, MINI_IDS, PET_RARITY, PET_SKILLS, PET_SKILL_MAX, PET_VALS, LEGEND_PETS, GRID, W, petInfo, nextRarity, petXpFor, SHOP, PREMIUM, lookKey, unlockAt, prestigeFor, productAvailable, FARM_PETS } from './data.js?v=90';
import {
  G, save, recalc, isUnlocked, ownsProduct, petRecord, petLevel, petPoints, wornPet, buyPetSkill, upgradePet, treatsLeft, petUpgradeCost, petMaxed, petIsMaxed, namePet, petShownName, petGamesLeft, xpForResult, awardPetXp, legendProgress, petBestOf,
} from './state.js?v=90';
import { SESSIONS, HOWTO, FIELD } from './minigames.js?v=90';
import { drawPet } from './sprites.js?v=90';
import { toast, choice, closeSheet, holdForMiniGame, openShop, openTab, updateMeIcon, petHooks, nameDialog, coHooks } from './ui.js?v=90';
import { drawPixelText } from './pixelfont.js?v=90';
import { teamPetBonus, inCommune } from './commune.js?v=90';
import { priceOf, shopNow } from './shop.js?v=90';
import { t } from './i18n.js?v=90';
import { px } from './icons.js?v=90';
import { sfx, unlockAudio } from './audio.js?v=90';
import { buzz } from './native.js?v=90';
import { fmt } from './util.js?v=90';
import { celebrate } from './fx.js?v=90';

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
  cv.width = 20 * scale; cv.height = 18 * scale; cv.className = cls + (petInfo(val).rarity === 'mythical' ? ' mythic' : '');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false; c.scale(scale, scale);
  drawPet(c, val, 10, 16, 0, 1, true);
  return cv;
}
// how a mythical pet is earned, with how far along the player is
function earnText(lp) {
  const [have, need] = legendProgress(lp), e = lp.earn;
  if (e.farm) return `Reach farm ${need} (best so far: farm ${have})`;
  if (e.total) return `Pick ${fmt(need)} potatoes in total (so far: ${fmt(have)})`;
  if (e.replants) return `Replant ${need} times (so far: ${have})`;
  if (e.coWins) return `Win ${need} Commune weeks (so far: ${have})`;
  return `Get any pet to level ${need} (best so far: level ${have})`;
}
export const ownedPets = () => PET_VALS.filter((v) => isUnlocked('pet', v));

// ---------- Mysterious Pet Treats: the worn pet's upgrade ----------
const UP_TEXT = { rare: 'Upgrade to Rare', legendary: 'Upgrade to Legendary', mythical: 'Upgrade to Mythical' };
const UP_BANNER = { rare: 'Rare pet!', legendary: 'Legendary pet!', mythical: 'Mythical pet!' };
function treatBlock(val, draw) {
  const info = petInfo(val), next = nextRarity(info.rarity), have = treatsLeft(), box = el('div', 'treatbox');
  box.appendChild(el('div', 'branch', `${px('treat')} Mysterious Pet Treats: ${have}`));
  if (!next) { box.appendChild(el('div', 'note', 'Mythical is the highest rarity. Spend Treats on its skills past level 10.')); return box; }
  const cost = petUpgradeCost(val), R = PET_RARITY[next], maxed = petIsMaxed(val), [atMax, nSk] = petMaxed(val), enough = have >= cost && maxed;
  const row = el('div', 'row treatrow');
  const gain = next === 'mythical'
    ? `A permanent upgrade: ${R.skills} skills, ${pct(R.team)} to everyone's Commune farm, ${pct(R.own)} more from your own farm while worn, and skills with no level limit.`
    : `A permanent upgrade: ${R.skills} skills, and ${pct(R.team)} to everyone's Commune farm.`;
  const inf = el('div', 'info', `<b>${UP_TEXT[next]}</b><small>${gain}</small>`);
  if (!maxed) inf.appendChild(el('small', 'treathow', `Max every skill first: ${atMax} of ${nSk} at level ${PET_SKILL_MAX}.`));
  else if (!enough) {
    const how = el('small', 'treathow', 'From the Fair Pass');
    const link = el('button', 'linkbtn', 'See the Fair Pass');
    link.type = 'button';
    link.onclick = () => { togglePets(false); openTab('daily', { tab: 'fair' }); };
    how.append(' · ', link);
    inf.appendChild(how);
  }
  row.appendChild(inf);
  const b = el('button', 'buy', `Upgrade<small>${cost} Treats</small>`);
  b.disabled = !enough;
  b.onclick = () => {
    if (!enough) return;
    const fresh = R.skills - info.skills.length;
    choice(`<h3>${px('treat')} ${UP_TEXT[next]}?</h3><p>${fresh > 0 ? `It keeps its level and skills, learns ${fresh} new skill and uses ${cost} Treats.` : `It keeps its level and skills and uses ${cost} Treats.`} This cannot be undone.</p>`, [
      { text: 'Upgrade', onClick: () => {
        if (!upgradePet(val)) { sfx.denied(); return; }
        save(); sfx.sparkle(); buzz('heavy'); celebrate('small', UP_BANNER[next]); draw();
      } },
      { text: 'Not now', alt: true, cancel: true, onClick: () => {} },
    ]);
  };
  row.appendChild(b);
  box.appendChild(row);
  return box;
}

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
      card.appendChild(el('div', 'note', 'No pet yet. Pick one to wear below: dogs and cats come from picking potatoes, Replants bring more, and rare and mythical pets are in the Shop.'));
    }
    root.appendChild(card);
    if (val) root.appendChild(treatBlock(val, draw));
    // the pet games
    const left = petGamesLeft();
    root.appendChild(el('div', 'branch', `${px('paw')} Pet games`));
    root.appendChild(el('div', 'note', left > 0
      ? `XP from ${left} more pet games today, shared by all three games: ${xpForResult('done')} XP for finishing, half if you run out of lives, ${xpForResult('great')} XP for a great score, and ${xpForResult('perfect')} XP for a perfect game (no lives lost).`
      : `You have had today's ${MINI.perDay} games with XP, shared by all three games. Play for fun, or come back tomorrow for more XP.`));
    for (const id of MINI_IDS) {
      const m = MINIS[id], row = el('div', 'row minirow');
      row.appendChild(el('div', 'info', `<b>${m.name}</b><small>${HOWTO[id]}</small><small>Best score: ${fmt(petBestOf(id))} · x1.5 XP at ${fmt(m.greatScore)}</small>`));
      const play = el('button', 'buy', 'Play');
      play.onclick = () => { if (!wornPet()) { toast('Wear a pet first: it helps you in the pet games and gets the XP.', 'paw'); return; } startMini(id); };
      row.appendChild(play);
      root.appendChild(row);
    }
    if (val) {
      const info = petInfo(val), p = petRecord(val), pts = petPoints(val);
      root.appendChild(el('div', 'branch', `${px('star')} Pet skills: ${pts} point${pts === 1 ? '' : 's'} to spend`));
      // a maxed pet keeps its points: they wait for its next rarity (Mysterious Pet Treat), when new skills open up
      if (pts > 0 && petIsMaxed(val) && nextRarity(petInfo(val).rarity)) root.appendChild(el('div', 'note', `Every skill is maxed. This pet saves its ${pts} point${pts === 1 ? '' : 's'} for the new skills its next rarity brings.`));
      root.appendChild(el('div', 'note', `${rarityName(val)} pets learn ${PET_RARITY[info.rarity].skills} skills. Every level gives 1 skill point. The skills work while your farmer wears this pet.`));
      if (info.rarity === 'mythical') root.appendChild(el('div', 'note', `Mythical skills have no level limit: past level ${PET_SKILL_MAX}, each level costs 1 Treat instead of a skill point.`));
      for (const id of info.skills) {
        const k = skillOf(id), lv = p.sk[id] || 0, myth = info.rarity === 'mythical', past = lv >= PET_SKILL_MAX;   // past the usual cap: Treats
        const row = el('div', 'row');
        row.innerHTML = `<div class="info"><b>${k.name}<span class="lvl"> ${myth && past ? lv : `${lv}/${PET_SKILL_MAX}`}</span></b><small>${k.desc}</small>${myth && past ? `<small class="nexttreat">Level ${lv} · next: 1 Treat</small>` : ''}</div>`;
        const b = el('button', 'buy', past ? (myth ? `Learn<small>1 Treat</small>` : 'MAX') : 'Learn<small>1 point</small>');
        b.disabled = past && !myth;
        b.classList.toggle('poor', past ? myth && treatsLeft() < 1 : pts < 1);
        b.onclick = () => {
          if (buyPetSkill(val, id)) { sfx.buy(); buzz('light'); save(); draw(); return; }
          sfx.denied();
          if (past) toast('No Mysterious Pet Treats left. They come from the Fair Pass.', 'treat');
          else toast('No pet skill points yet. Play the pet games to level your pet up.', 'paw');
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
    // mythical pets still to get
    const todo = LEGEND_PETS.filter((lp) => !isUnlocked('pet', lp.val));
    if (todo.length) {
      root.appendChild(el('div', 'branch', `${px('star')} Mythical pets`));
      root.appendChild(el('div', 'note', `Mythical pets learn ${PET_RARITY.mythical.skills} skills, add ${pct(PET_RARITY.mythical.own)} to your own farm and have no skill level limit. Earn them late in the game, or get one in the Shop on its own or in a seasonal pack.`));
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
    root.appendChild(el('div', 'note', `Normal pets learn ${PET_RARITY.normal.skills} skills, rare pets ${PET_RARITY.rare.skills}, and legendary and mythical pets ${PET_RARITY.mythical.skills}. Every pet adds to your Commune: ${pct(PET_RARITY.normal.team)} for a normal pet, ${pct(PET_RARITY.rare.team)} for a rare one, ${pct(PET_RARITY.legendary.team)} for a legendary one and ${pct(PET_RARITY.mythical.team)} for a mythical one. Mysterious Pet Treats from the Fair Pass upgrade a pet to the next rarity.`));
  };
  // rebuilt only when something shown changes
  const look = () => [JSON.stringify(G.s.treats), wornPet(), petGamesLeft(), JSON.stringify(G.s.pets), ownedPets().join(','), G.s.look.pet, inCommune() && teamPetBonus()].join('|');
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
  const b = $('petbtn'), val = wornPet(), on = !!val && petPoints(val) > 0 && !petIsMaxed(val) && !open;   // saved points on a maxed pet are not a reminder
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

// ---------- the pet games (the part all three share) ----------
let game = null, kind = '', count = 0, hud = null;   // game: the running session (see minigames.js)
export const miniActive = () => !!game;
// Android Back during the game presses Stop (first press asks, second stops with no XP)
export function backMini() { if (!game) return false; $('miniquit').click(); return true; }
// Returns true when a game started. Popups stay held from here until the results are closed.
export function startMini(id = 'voles') {
  if (game || !wornPet() || !SESSIONS[id]) return false;
  if (G.visit) { toast('Go back to your own farm to play.', 'paw'); return false; }
  unlockAudio();
  holdForMiniGame(true);   // before anything closes, so no waiting popup slips in
  panelHold = false;   // the game's own hold takes over from the panel's
  closeSheet(); coHooks.close(); if (open) togglePets(false);
  game = SESSIONS[id](); kind = id;
  count = 3.4;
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
const timeLeft = (g) => Math.max(0, MINI.secs - g.t);
function updateHudText() {
  if (!hud || !game) return;
  const g = game.g, set = (id, txt) => { const e = $(id); if (e._t !== txt) { e._t = txt; e.textContent = txt; } };
  set('minitime', `${Math.ceil(timeLeft(g))}s`);
  set('miniscore', `Score ${fmt(g.score)}`);
  set('minilives', `${g.lives}`);
}
export function stepMini(dt) {
  if (!game) return;
  if (count > 0) { count -= dt; if (Math.ceil(count) !== Math.ceil(count + dt) && count > 0.4) sfx.tab(); return; }
  game.step(dt);
  updateHudText();
  if (game.g.over) endMini(false);
}
// pointer down, move and up on the field (game pixels). Tapping does nothing during the countdown.
export function tapMini(p) { if (!game || count > 0) return; game.press(p); updateHudText(); }
export function moveMini(p) { if (!game || count > 0) return; game.move(p); }
// (p is null when the touch was cancelled)
export function releaseMini(p) { if (!game) return; game.release(p); updateHudText(); }
export function drawMini(c, time) {
  if (!game) return;
  game.draw(c, time);
  if (count > 0) {
    const n = Math.ceil(count - 0.4), mid = FIELD.y + FIELD.h / 2;
    drawPixelText(c, n > 0 ? String(n) : t('GO!'), W / 2, mid, '#ffe07a');
    if (count > 0.4) game.hint.forEach((line, i) => drawPixelText(c, t(line), W / 2, mid - 20 - 10 * (game.hint.length - 1 - i), i ? '#ffffff' : '#ffe07a'));
  }
}
function endMini(quit) {
  const s = game, id = kind;
  game = null;
  document.body.classList.remove('minigame');
  if (hud) hud.hidden = true;
  if (quit || !s) { holdForMiniGame(false); return; }
  const g = s.g, T = s.text, m = MINIS[id];
  const val = wornPet(), before = val ? petLevel(val) : 1;
  const a = awardPetXp(g.result, g.score, id);
  save();
  const name = val ? petShownName(val) : '', id0 = val;
  const head = g.result === 'fail' ? `${px('potato')} ${T.fail.replace('{lives}', m.lives)}` : g.result === 'perfect' ? `${px('star')} ${T.perfect}` : g.result === 'great' ? `${px('star')} ${T.great}` : `${px('check')} ${T.done}`;
  const lines = [`<p>${T.stats(g.score, fmt)}</p>`];
  if (a.xp > 0) lines.push(`${G.s.pets[id0] && G.s.pets[id0].name ? `<p class="who" data-noi18n>${escapeHtml(name)}</p>` : ''}<p>${g.result === 'fail' ? `+${a.xp} XP for your pet. ${T.failXp}` : g.result === 'perfect' ? `+${a.xp} XP for your pet: x2 for a perfect game!` : g.result === 'great' ? `+${a.xp} XP for your pet: x1.5 for a great score!` : `+${a.xp} XP for your pet.`}</p>`);
  else lines.push(`<p class="note">No XP for this game: ${val ? `you have had today's ${MINI.perDay} games with XP.` : 'wear a pet to earn XP.'}</p>`);
  if (a.levels > 0) lines.push(`<p>${px('star')} Your pet reached level <b>${before + a.levels}</b>! +${a.levels} pet skill point${a.levels === 1 ? '' : 's'}.</p>`);
  if (g.result === 'done' || g.result === 'fail') lines.push(`<p class="note">Score ${fmt(m.greatScore)} or more for x1.5 XP.</p>`);
  if (g.result !== 'perfect') lines.push(`<p class="note">${T.tip}</p>`);
  const btns = [{ text: 'Pet skills', hold: true, onClick: () => { panelHold = true; togglePets(true); } }, { text: 'Play again', hold: true, onClick: () => { if (!startMini(id)) holdForMiniGame(false); } }, { text: 'Done', alt: true, cancel: true, onClick: () => {} }];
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
