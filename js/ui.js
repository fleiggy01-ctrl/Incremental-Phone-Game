// DOM side: HUD, tabs, panels, character creator, modals.
import {
  GAME, TOOLS, UPGRADES, SKILLS, BRANCHES, LOOK_OPTS as O, TUNE_MAX, COIN_CHANCE,
  mapDef, upgCost, toolCost, tuneCost, unlockAt, unlockName, coinValue, UNLOCKS,
} from './data.js';
import {
  G, BUY_MODES, bulkCost, buyUpgrade, buyTool, tuneTool, buySkill, skillState, setMap, mapState, mapProgress,
  claimDaily, dailyReward, resetSave, save, valuePerPotato, isUnlocked, setBody, nextUnlock, unlockedCount,
} from './state.js';
import { fmt, fmtTime } from './util.js';
import { drawPlayer, drawIcon, HOUSE_STEPS, houseTier } from './sprites.js';
import { loadBoard } from './leaderboard.js';
import { sfx, applyVolumes, unlockAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

let buyMode = 1;
let current = null;   // { tab, panel }
let tickHandle = 0;

// ---------- toasts / modal ----------
export function toast(msg) {
  const t = el('div', 'toast');
  t.textContent = msg;
  $('toasts').appendChild(t);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => t.remove(), 2600);
}
export function modal(html, buttonText = 'OK', onClose) {
  const card = $('modalcard');
  card.innerHTML = html;
  const b = el('button', 'big', buttonText);
  b.onclick = () => { $('modal').hidden = true; if (onClose) onClose(); };
  card.appendChild(b);
  $('modal').hidden = false;
}

// ---------- HUD ----------
let lastHud = '';
export function updateHud() {
  const s = G.s, st = G.st;
  const def = mapDef(s.map), pct = Math.min(100, mapProgress(s.map) * 100);
  const key = [Math.floor(s.cash), s.coins, Math.floor(s.total), s.map, pct.toFixed(1), Math.floor(s.carried), st.capacity, !!G.haul].join('|');
  if (key === lastHud && !G.haul) return;
  lastHud = key;
  $('cash').textContent = fmt(s.cash);
  $('coins').textContent = fmt(s.coins);
  $('total').textContent = fmt(Math.floor(s.total));
  $('mapname').textContent = def.name;
  $('mapfill').style.width = pct + '%';
  const clears = mapState(s.map).clears;
  $('mappct').textContent = `${pct.toFixed(1)}%${clears ? ` · cleared ${clears}x` : ''}`;
  const h = $('haul'), carried = Math.floor(s.carried);
  h.classList.toggle('busy', !!G.haul);
  h.classList.toggle('ready', !G.haul && s.carried >= st.capacity - 1e-6);
  if (G.haul) {
    $('haulfill').style.width = (G.haul.t / G.haul.dur) * 100 + '%';
    $('haultext').textContent = G.haul.t < G.haul.dur / 2 ? '🚶 Walking to the storehouse…' : '🚶 Heading back…';
  } else {
    $('haulfill').style.width = Math.min(100, (s.carried / st.capacity) * 100) + '%';
    $('haultext').textContent = s.carried <= 0 ? `🧺 Basket empty (0/${st.capacity})`
      : `🧺 Haul to storehouse  ${carried}/${st.capacity}  (+${fmt(s.carriedCash)})`;
  }
}

// ---------- panels ----------
const TITLES = { upgrades: 'Upgrades', items: 'Items', maps: 'Maps', skills: 'Skill Tree', daily: 'Daily Challenges', ranks: 'Top 100 Pickers', me: 'My Farmer' };

export function initTabs() {
  document.querySelectorAll('#tabs button').forEach((b) => { b.onclick = () => openTab(b.dataset.tab); });
  $('sheetclose').onclick = closeSheet;
}
export function closeSheet() {
  $('sheet').hidden = true;
  current = null;
  clearInterval(tickHandle);
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.remove('on'));
}
export function openTab(tab) {
  if (current && current.tab === tab) { closeSheet(); return; }
  const builders = { upgrades: panelUpgrades, items: panelItems, maps: panelMaps, skills: panelSkills, daily: panelDaily, ranks: panelRanks, me: panelMe };
  const panel = builders[tab]();
  current = { tab, panel };
  $('sheettitle').textContent = TITLES[tab];
  const body = $('sheetbody');
  body.innerHTML = '';
  body.appendChild(panel.el);
  body.scrollTop = 0;
  $('sheet').hidden = false;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  clearInterval(tickHandle);
  if (panel.update) { panel.update(); tickHandle = setInterval(panel.update, 250); }
}

function buyModeBar(onChange) {
  const bar = el('div', 'seg');
  const btns = BUY_MODES.map((m) => {
    const b = el('button', m === buyMode ? 'on' : '', m === 'max' ? 'Max' : 'x' + m);
    b.onclick = () => { buyMode = m; btns.forEach((x, i) => x.classList.toggle('on', BUY_MODES[i] === m)); onChange(); };
    bar.appendChild(b);
    return b;
  });
  return bar;
}

function panelUpgrades() {
  const root = el('div');
  const rows = [];
  const effect = (id) => {
    const st = G.st, s = G.s;
    switch (id) {
      case 'grip': return `${fmt(st.handPower)} potatoes per dig`;
      case 'lucky': return `${Math.round(st.critChance * 100)}% lucky dig chance, pays x${st.critMult}`;
      case 'value': return `x${st.valueMult.toFixed(2)} cash per potato`;
      case 'basket': return `Basket holds ${st.capacity}`;
      case 'boots': case 'conveyor': return `Round trip ${st.trip.toFixed(2)}s`;
      case 'hauler': return s.upg.hauler ? 'Active' : 'Not hired';
      default: return '';
    }
  };
  const mk = (u) => {
    const row = el('div', 'row');
    const icons = { grip: '✊', lucky: '🍀', value: '📈', basket: '🧺', boots: '👢', conveyor: '🛝', hauler: '🧑‍🌾' };
    row.innerHTML = `<div class="ic">${icons[u.id]}</div><div class="info"><b>${u.name}<span class="lvl"></span></b><small>${u.desc}</small><small class="eff"></small></div>`;
    const btn = el('button', 'buy', '');
    row.appendChild(btn);
    btn.onclick = () => { if (buyUpgrade(u.id, buyMode)) { sfx.buy(); update(); } };
    rows.push(() => {
      const owned = G.s.upg[u.id] || 0;
      const maxed = owned >= u.max;
      row.querySelector('.lvl').textContent = u.max === 1 ? '' : ` Lv ${owned}`;
      row.querySelector('.eff').textContent = effect(u.id);
      const b = bulkCost((l) => upgCost(u, l), owned, u.max, G.s.cash, buyMode);
      btn.innerHTML = maxed ? 'MAX' : `Buy${b.n > 1 ? ' x' + b.n : ''}<small>💵 ${fmt(b.total)}</small>`;
      btn.classList.toggle('no', maxed || b.total > G.s.cash);
    });
    return row;
  };
  root.appendChild(buyModeBar(() => update()));
  root.appendChild(el('div', 'branch', 'Hands'));
  UPGRADES.filter((u) => u.kind === 'hand').forEach((u) => root.appendChild(mk(u)));
  root.appendChild(el('div', 'branch', 'Hauling'));
  UPGRADES.filter((u) => u.kind === 'haul').forEach((u) => root.appendChild(mk(u)));
  const update = () => rows.forEach((f) => f());
  return { el: root, update };
}

function panelItems() {
  const root = el('div');
  const rows = [];
  root.appendChild(buyModeBar(() => update()));
  root.appendChild(el('div', 'note', 'Items dig on their own. Every 10, 25, 50, 100… owned doubles that item. Tune-ups double it too.'));
  TOOLS.forEach((t) => {
    const row = el('div', 'row');
    const ic = el('canvas', 'ic');
    ic.width = 30; ic.height = 30;
    const c = ic.getContext('2d');
    c.imageSmoothingEnabled = false;
    drawIcon(c, t.id, 0, 0, 3);
    row.appendChild(ic);
    const info = el('div', 'info', `<b>${t.name}<span class="lvl"></span></b><small>${t.desc}</small><small class="eff"></small>`);
    row.appendChild(info);
    const col = el('div', 'col');
    const btn = el('button', 'buy', '');
    const tune = el('button', 'buy alt', '');
    col.append(btn, tune);
    row.appendChild(col);
    btn.onclick = () => { if (buyTool(t.id, buyMode)) { sfx.buy(); update(); } };
    tune.onclick = () => { if (tuneTool(t.id)) { sfx.buy(); update(); } };
    rows.push(() => {
      const n = G.s.tools[t.id] || 0, tl = G.s.tune[t.id] || 0;
      row.querySelector('.lvl').textContent = ` x${n}`;
      const next = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500].find((m) => m > n);
      row.querySelector('.eff').textContent = `${fmt(G.st.toolRates[t.id])}/s total${next ? ` · x2 at ${next}` : ''}`;
      const b = bulkCost((l) => toolCost(t, l), n, Infinity, G.s.cash, buyMode);
      btn.innerHTML = `Buy${b.n > 1 ? ' x' + b.n : ''}<small>💵 ${fmt(b.total)}</small>`;
      btn.classList.toggle('no', b.total > G.s.cash);
      const tc = tuneCost(t, tl);
      tune.innerHTML = tl >= TUNE_MAX ? 'Tuned MAX' : `Tune-up ${tl}/${TUNE_MAX} 💵${fmt(tc)}`;
      tune.classList.toggle('no', tl >= TUNE_MAX || !n || G.s.cash < tc);
    });
    root.appendChild(row);
  });
  const update = () => rows.forEach((f) => f());
  return { el: root, update };
}

function panelMaps() {
  const root = el('div');
  const s = G.s;
  const list = [];
  const top = s.unlockedMax;
  const mkRow = (i) => {
    const def = mapDef(i), locked = i > s.unlockedMax;
    const row = el('div', 'row' + (locked ? ' locked' : ''));
    const m = locked ? null : mapState(i);
    const pct = locked ? 0 : Math.min(100, mapProgress(i) * 100);
    row.innerHTML = `<div class="ic">${locked ? '🔒' : '🗺️'}</div><div class="info"><b>${def.name}<span class="lvl"> #${i + 1}</span></b>` +
      (locked ? `<small>Pick 98% of the previous map to unlock</small><small>${fmt(def.target)} potatoes · cash x${fmt(def.value)}</small>`
        : `<small>${pct.toFixed(1)}% picked of ${fmt(def.target)}${m.clears ? ` · cleared ${m.clears}x` : ''}</small><small>Cash x${fmt(def.value)} · 🏠 ${HOUSE_STEPS[houseTier(i)]}</small>`) + '</div>';
    if (!locked) {
      const b = el('button', 'buy', i === s.map ? 'Here' : 'Go');
      b.classList.toggle('no', i === s.map);
      b.onclick = () => { if (i !== s.map) { if (setMap(i)) { toast(`Now picking at ${def.name}`); closeSheet(); } else toast('Finish hauling first'); } };
      row.appendChild(b);
    }
    return row;
  };
  root.appendChild(el('div', 'note', 'Maps never run out. Each one pays more per potato, and your farmhouse gets a little nicer on every new farm.'));
  list.push(mkRow(top + 1));
  for (let i = top, n = 0; i >= 0 && n < 40; i--, n++) list.push(mkRow(i));
  list.forEach((r) => root.appendChild(r));
  return { el: root };
}

function panelSkills() {
  const root = el('div');
  const rows = [];
  root.appendChild(el('div', 'note', `Spend coins here. Every hand dig has a ${COIN_CHANCE * 100}% chance to turn up a hidden coin (worth ${coinValue(G.s.map)} on this map). Daily challenges pay coins too.`));
  BRANCHES.forEach((br) => {
    root.appendChild(el('div', 'branch', `${br.icon} ${br.name}`));
    SKILLS.filter((s) => s.b === br.id).forEach((sk) => {
      const row = el('div', 'row');
      const indent = sk.req ? '↳ ' : '';
      row.innerHTML = `<div class="info"><b>${indent}${sk.name}<span class="lvl"></span></b><small>${sk.desc}</small><small class="req"></small></div>`;
      const btn = el('button', 'buy coin', '');
      row.appendChild(btn);
      btn.onclick = () => { if (buySkill(sk.id)) { sfx.buy(); update(); } };
      rows.push(() => {
        const st = skillState(sk.id);
        row.classList.toggle('locked', !st.unlocked);
        row.querySelector('.lvl').textContent = ` ${st.l}/${sk.max}`;
        row.querySelector('.req').textContent = st.unlocked ? '' : `Needs ${SKILLS.find((x) => x.id === sk.req).name}`;
        btn.innerHTML = st.maxed ? 'MAX' : `Learn<small>🪙 ${fmt(st.cost)}</small>`;
        btn.classList.toggle('no', st.maxed || !st.unlocked || G.s.coins < st.cost);
      });
      root.appendChild(row);
    });
  });
  const update = () => rows.forEach((f) => f());
  return { el: root, update };
}

function panelDaily() {
  const root = el('div');
  const head = el('div', 'note');
  root.appendChild(head);
  const rows = G.s.daily.tasks.map((t, i) => {
    const row = el('div', 'row task');
    row.innerHTML = `<div class="ic">📋</div><div class="info"><b></b><div class="bar"><i></i><em></em></div></div>`;
    const btn = el('button', 'buy coin', '');
    row.appendChild(btn);
    btn.onclick = () => { const r = claimDaily(i); if (r) { sfx.coin(); toast(`+${r} coins`); save(); update(); } };
    root.appendChild(row);
    return () => {
      const tk = G.s.daily.tasks[i];
      row.querySelector('b').textContent = tk.text;
      row.querySelector('i').style.width = (tk.prog / tk.target) * 100 + '%';
      row.querySelector('em').textContent = `${fmt(Math.floor(tk.prog))} / ${fmt(tk.target)}`;
      const done = tk.prog >= tk.target;
      btn.innerHTML = tk.claimed ? 'Done ✔' : `Claim<small>🪙 ${dailyReward(tk)}</small>`;
      btn.classList.toggle('no', tk.claimed || !done);
    };
  });
  const update = () => {
    const now = new Date(), end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    head.textContent = `New challenges in ${fmtTime((end - now) / 1000)}. Streak: ${G.s.daily.streak} day${G.s.daily.streak === 1 ? '' : 's'} (bonus coins on every claim).`;
    rows.forEach((f) => f());
  };
  return { el: root, update };
}

function panelRanks() {
  const root = el('div', '', '<div class="note">Loading…</div>');
  loadBoard(G.s, Date.now()).then((b) => {
    root.innerHTML = '';
    root.appendChild(el('div', 'note', `You are ranked #${b.rank} with ${fmt(Math.floor(G.s.total))} potatoes picked.` +
      (b.simulated ? ' This board uses simulated rivals until an online server is configured.' : '')));
    const mkRow = (r) => el('div', 'rank' + (r.me ? ' me' : ''), `<span class="n">#${r.rank}</span><span class="nm"></span><b>${fmt(r.total)}</b>`);
    b.top.forEach((r) => { const row = mkRow(r); row.querySelector('.nm').textContent = r.name; root.appendChild(row); });
    if (b.rank > 100) { const row = mkRow({ ...b.me, rank: b.rank }); row.querySelector('.nm').textContent = b.me.name; root.appendChild(row); }
  });
  return { el: root };
}

// ---------- character creator ----------
// first: only body (male/female), skin tone and name. Otherwise every option is shown, with locked ones greyed out.
export function buildCreator({ onDone, doneText, first = false } = {}) {
  const root = el('div', 'creator');
  const prev = el('canvas', 'preview');
  prev.width = 110; prev.height = 165;
  const pc = prev.getContext('2d');
  const redraw = () => {
    pc.imageSmoothingEnabled = false;
    pc.fillStyle = '#5fa341'; pc.fillRect(0, 0, prev.width, prev.height);
    pc.save(); pc.scale(5, 5);
    drawPlayer(pc, G.s.look, 3, 6, { frame: 0 });
    pc.restore();
  };
  root.appendChild(prev);

  const nameLbl = el('label', '', 'Name');
  const name = el('input');
  name.type = 'text'; name.maxLength = 16; name.value = G.s.name;
  name.oninput = () => { G.s.name = name.value.trim().slice(0, 16) || 'Farmer'; };
  root.append(nameLbl, name);

  const groups = [
    ['Farmer', 'body', O.body, 'chip'], ['Skin tone', 'skin', O.skin, 'sw'], ['Hair style', 'hair', O.hair, 'chip'],
    ['Hair colour', 'hairColor', O.hairColor, 'sw'], ['Hat', 'hat', O.hat, 'chip'], ['Hat, scarf & braid ties', 'hatColor', O.hatColor, 'sw'],
    ['Shirt', 'shirt', O.shirt, 'sw'], ['Shirt pattern', 'pattern', O.pattern, 'chip'], ['Overalls', 'overalls', O.overalls, 'sw'],
    ['Overalls length', 'length', O.length, 'chip'], ['Extras', 'extra', O.extra, 'chip'],
  ];
  const refreshers = [];
  for (const [label, key, opts, kind] of groups) {
    if (first && key !== 'body' && key !== 'skin') continue;
    root.appendChild(el('label', '', label));
    const wrap = el('div', 'opts');
    const btns = opts.map((o, i) => {
      const val = kind === 'sw' ? i : o;
      const b = el('button', kind, '');
      if (kind === 'sw') b.style.background = o;
      b.onclick = () => {
        if (!isUnlocked(key, val)) { toast(`🔒 Unlocks at ${fmt(unlockAt(key, val))} potatoes picked`); return; }
        if (key === 'body') setBody(val); else G.s.look[key] = val;
        refresh(); redraw(); save();
      };
      wrap.appendChild(b);
      return { b, val, o };
    });
    const refresh = () => btns.forEach(({ b, val, o }) => {
      const locked = !isUnlocked(key, val);
      b.classList.toggle('on', G.s.look[key] === val);
      b.classList.toggle('locked', locked);
      if (kind === 'chip') b.innerHTML = `${locked ? '🔒 ' : ''}${o}${locked ? `<small>${fmt(unlockAt(key, val))} 🥔</small>` : ''}`;
    });
    refreshers.push(refresh);
    refresh();
    root.appendChild(wrap);
  }
  if (first) root.appendChild(el('div', 'note', 'More hair styles, hats, colours and clothes unlock as you pick more potatoes.'));
  else {
    const nx = nextUnlock();
    root.appendChild(el('div', 'note', `Look unlocks: ${unlockedCount()} of ${UNLOCKS.length}.` +
      (nx ? ` Next: ${unlockName(nx.key)} at ${fmt(nx.at)} potatoes picked.` : ' You have unlocked everything!')));
  }
  if (onDone) {
    const d = el('button', 'big', doneText || 'Done');
    d.style.marginTop = '12px';
    d.onclick = () => { save(); onDone(); };
    root.appendChild(d);
  }
  redraw();
  return root;
}

// ---------- settings ----------
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
export const fullscreenSupported = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
export function toggleFullscreen() {
  const d = document, e = d.documentElement;
  if (!fullscreenSupported()) {
    toast('This browser has no fullscreen mode. On iPhone, use Share → Add to Home Screen for fullscreen play.');
    return;
  }
  try {
    const r = fsEl() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e, { navigationUI: 'hide' });
    if (r && r.catch) r.catch(() => toast('Fullscreen was blocked by the browser.'));
  } catch (err) { toast('Fullscreen was blocked by the browser.'); }
}
export function updateMuteButton() {
  const b = $('mute');
  if (b) b.textContent = G.s.settings.muted ? '🔇' : '🔊';
}
export function toggleMute() {
  unlockAudio();
  G.s.settings.muted = !G.s.settings.muted;
  applyVolumes(); updateMuteButton(); save();
}
export function openSettings() {
  const card = $('modalcard');
  card.innerHTML = '<h3>⚙️ Settings</h3>';
  const st = G.s.settings;
  const slider = (label, key) => {
    const row = el('div', 'setting', `<span>${label}</span>`);
    const inp = el('input');
    inp.type = 'range'; inp.min = 0; inp.max = 100; inp.value = Math.round(st[key] * 100);
    const out = el('output', '', inp.value + '%');
    inp.oninput = () => { unlockAudio(); st[key] = inp.value / 100; out.textContent = inp.value + '%'; applyVolumes(); };
    inp.onchange = save;
    row.append(inp, out);
    card.appendChild(row);
  };
  slider('Master', 'master'); slider('Music', 'music'); slider('Effects', 'sfx');
  const mute = el('button', 'chip', '');
  const label = () => { mute.textContent = st.muted ? '🔇 Sound is muted (tap to unmute)' : '🔊 Mute all sound'; };
  mute.onclick = () => { toggleMute(); label(); };
  label();
  const fs = el('button', 'chip', fsEl() ? '⤡ Exit fullscreen' : '⤢ Fullscreen mode');
  fs.onclick = () => { toggleFullscreen(); setTimeout(() => { fs.textContent = fsEl() ? '⤡ Exit fullscreen' : '⤢ Fullscreen mode'; }, 300); };
  card.append(mute, fs);
  if (!fullscreenSupported()) card.appendChild(el('div', 'note', 'On iPhone, fullscreen works by adding the game to your home screen (Share → Add to Home Screen).'));
  const close = el('button', 'big', 'Close');
  close.onclick = () => { $('modal').hidden = true; save(); };
  card.appendChild(close);
  $('modal').hidden = false;
}

function panelMe() {
  const root = el('div');
  root.appendChild(buildCreator());
  const stats = el('div', 'note');
  stats.innerHTML = `Digs by hand: ${fmt(G.s.taps)} · Trips: ${fmt(G.s.trips)} · Lucky digs: ${fmt(G.s.crits)} · Hidden coins found: ${fmt(G.s.coinsFound)}<br>Cash per potato here: ${fmt(valuePerPotato())}`;
  root.appendChild(stats);
  const set = el('button', 'chip', '⚙️ Sound & fullscreen settings');
  set.onclick = openSettings;
  root.appendChild(set);
  const danger = el('div', 'danger');
  danger.style.marginTop = '12px';
  const rb = el('button', 'chip', 'Reset all progress');
  rb.onclick = () => {
    if (confirm('Delete your save and start over? This cannot be undone.')) { resetSave(); save(); location.reload(); }
  };
  danger.append(el('div', 'note', 'Danger zone'), rb);
  root.appendChild(danger);
  root.appendChild(el('div', 'note', `${GAME.name}: ${GAME.tagline}.<br>&copy; ${GAME.year} ${GAME.studio}. All rights reserved.`));
  return { el: root };
}

