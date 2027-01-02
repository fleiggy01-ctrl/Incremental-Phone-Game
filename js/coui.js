// The Commune menu: a button at the left of the farm bar slides a panel down over the whole
// farm (the farm keeps its size); a dot on the button and a popup say when it opens. Join, the week's goal, members (visit, send a
// boost, vote), boosts the group sent you, Hybridisations and the outfits for 25 and 50 wins.
import { CO, CO_BOOSTS, HYBRID, HYBRID_MAX, CO_OUTFITS } from './data.js?v=91';
import { G, save, onCoFarm, mainFarms } from './state.js?v=91';
import {
  coUnlocked, inCommune, joinCommune, coSwap, leaveCommune, members, memberPots, groupTotal, counted, weekLeft, nextWeekIn, collecting, votesOpen,
  freeLeft, paidLeft, sendBoost, useGift, frenzyLeft, vote, hybridChoices, pickHybrid, visitState, publicName, coCheck,
  myName, memberName, memberPetName, reportName, isReported,
} from './commune.js?v=91';
import { toast, choice, customModal, modal, closeSheet, updateHud, coHooks, petHooks, nameDialog } from './ui.js?v=91';
import { setName, customName } from './state.js?v=91';
import { fmt, fmtTime } from './util.js?v=91';
// "3d 4h" for the time left in the week
const daysLeft = (sec) => { const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600); return d ? `${d}d ${h}h` : fmtTime(sec); };
import { drawPlayer } from './sprites.js?v=91';
import { px } from './icons.js?v=91';
import { sfx, unlockAudio } from './audio.js?v=91';
const ico = (n) => px(n);
// the farmer in a small box, for the member list
function farmerCanvas(look) { const cv = document.createElement('canvas'); cv.width = 22; cv.height = 33; drawPlayer(cv.getContext('2d'), look, 3, 6, {}); cv.className = 'pv'; return cv; }

const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const name = (txt) => { const s = el('span', 'who', ''); s.textContent = txt; s.setAttribute('data-noi18n', ''); return s; };
let open = false, built = '', touching = false, sig = '';

export function initCommune() {
  updateBadge();
  coHooks.close = () => { if (open) toggle(false); };
  coHooks.isOpen = () => open;
  const b = $('cobtn');
  b.innerHTML = ico('commune');
  b.onclick = () => { unlockAudio(); toggle(); };
  const p = $('copanel');
  // never rebuild under a finger: a tap that starts on a button must land on the same button
  p.addEventListener('pointerdown', () => { touching = true; }, true);
  window.addEventListener('pointerup', () => { setTimeout(() => { touching = false; }, 60); }, true);
  window.addEventListener('pointercancel', () => { touching = false; }, true);
  setInterval(() => { if (open && !touching) render(false); }, 1000);
}
export function toggle(force) {
  open = force === undefined ? !open : force;
  const p = $('copanel');
  p.classList.toggle('open', open);
  $('cobtn').classList.toggle('on', open);
  p.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (open && !G.s.coSeen) { G.s.coSeen = true; save(); }
  updateBadge();
  if (open) { closeSheet(); petHooks.close(); sfx.open(); render(true); } else sfx.close();
}
export const coPanelOpen = () => open;

// ---------- the weekly check (called from the game loop) ----------
// The menu button shows a dot from the moment Communes open until the player has looked
function updateBadge() {
  const b = $('cobtn'), on = coUnlocked() && !G.s.co && !G.s.coSeen;
  // the same red "!" badge the tabs use
  let badge = b.querySelector('.alert');
  if (on && !badge) { badge = el('span', 'alert', '!'); b.appendChild(badge); } else if (!on && badge) badge.remove();
  b.setAttribute('aria-label', on ? 'Commune (new)' : 'Commune');
}
// Reaching farm ${CO.unlockMap + 1}: a popup says Communes are open, once
function unlockedPopup() {
  if (G.s.coIntro || G.s.co || !coUnlocked()) return;
  G.s.coIntro = true;
  save();
  choice(`<h3>${ico('star')} Congratulations!</h3><p>You reached farm ${CO.unlockMap + 1}, so you can now join a <b>Commune</b>: team up with other farmers for a weekly potato goal and win lasting bonuses for your farms.</p><p>Tap the button at the left of the bar above your farm to join.</p>`,
    [{ text: 'Show me', onClick: () => toggle(true) }, { text: 'Later', alt: true, cancel: true, onClick: () => {} }]);
}
export function coTick(now = Date.now()) {
  unlockedPopup();
  updateBadge();
  if (!G.s.co) return;
  const r = coCheck(now);
  if (!r) return;
  if (r.settled) {
    save();
    const s = r.settled;
    modal(s.won && !s.helped && !s.picked
      ? `<h3>Your Commune did it!</h3><p>Together you picked ${ico('potato')} <b>${fmt(s.total)}</b> of ${fmt(CO.target)} potatoes last week.</p><p>You did not pick any potatoes on the Commune farm, so there is no Hybridisation for you this time. Pick some this week to share the next one!</p>`
      : s.won && !s.helped
      ? `<h3>Your Commune did it!</h3><p>Together you picked ${ico('potato')} <b>${fmt(s.total)}</b> of ${fmt(CO.target)} potatoes last week.</p><p>You farmed on the Commune farm for less than ${CO.minPlay / 60} minutes, so there is no Hybridisation for you this time. Help out this week to share the next one!</p>`
      : s.won
      ? `<h3>Your Commune did it!</h3><p>Together you picked ${ico('potato')} <b>${fmt(s.total)}</b> of ${fmt(CO.target)} potatoes last week.</p><p>You won a Hybridisation: pick a lasting bonus for your own farms. You have won ${G.s.coWins} weeks.</p>`
      : `<h3>The Commune week is over</h3><p>The Commune picked ${ico('potato')} <b>${fmt(s.total)}</b> of ${fmt(CO.target)} potatoes, not quite enough.</p><p>Sunday is collection day. A fresh Commune farm opens on Monday. Good luck next week!</p>`,
    s.won && s.helped ? 'Pick my Hybridisation' : 'OK', () => { if (G.s.co && G.s.co.picks > 0) pickModal(); });
    for (const o of r.outfits || []) toast(`You earned the ${o.name}!`, 'star');
    if (s.sentHome) { toast('Farming is over for this week, so you are back on your own farm.', 'commune'); updateHud(); }
    if (open) render(true);
  }
  for (const g of r.gifts) toast(`${g.from} sent you a Dig Frenzy! Use it on the Commune farm.`, 'commune');
  for (const m of r.joinedNew) toast(`${memberName(m)} joined your Commune.`, 'commune');
  if (r.gifts.length || r.joinedNew.length) { save(); if (open) render(true); }
}

// ---------- the panel ----------
function render(force) {
  const p = $('copanel'), now = Date.now();
  const key = inCommune() ? 'in' : !coUnlocked() ? 'locked' : 'join';   // members always see their group (also after Reset all progress)
  // what's on screen, rounded the way it is shown: only rebuild when it would look different
  const c = G.s.co, look = key !== 'in' ? '' : [fmt(groupTotal(now)), fmt(c.pots), daysLeft(weekLeft(now)), onCoFarm(), c.gifts.frenzy, c.gifts.sack, Math.ceil(frenzyLeft(now) / 60), c.picks, G.s.coWins,
    members(now).map((m) => m.id + fmt(counted(memberPots(m, now)))).join(','), votesOpen(now), c.voted.length, onCoFarm() ? G.s.unlockedMax : c.other.unlockedMax, Math.ceil((CO.minPlay - (c.playT || 0)) / 60), collecting(), daysLeft(nextWeekIn(now)), myName(), (G.s.reported || []).length, G.s.look.pet].join('|');
  if (force || key !== built || look !== sig) {
    sig = look;
    // rebuild in place, keeping the scroll position
    const top = p.scrollTop;
    p.innerHTML = '';
    built = key;
    if (key === 'locked') lockedView(p);
    else if (key === 'join') joinView(p);
    else memberView(p, now);
    p.scrollTop = top;
  }
}
function head(p, title, sub) {
  const h = el('div', 'cohead');
  const tb = el('b', '');
  tb.textContent = title;
  if (title.startsWith('The ')) tb.setAttribute('data-noi18n', '');   // a group's name stays as it is
  h.append(tb);
  if (sub) h.append(el('small', '', sub));
  const x = el('button', 'cox', ico('close'));
  x.setAttribute('aria-label', 'Close');
  x.onclick = () => toggle(false);
  h.append(x);
  p.append(h);
}
function lockedView(p) {
  head(p, 'Communes');
  p.append(el('p', 'note', `Communes open on farm ${CO.unlockMap + 1}. Your best farm is farm ${mainFarms() + 1}.`),
    el('p', 'note', 'In a Commune, 4 to 6 farmers share a weekly potato goal. Everyone farms a fresh Commune farm, sends each other boosts, and the whole group wins a Hybridisation for their own farms.'));
}
function joinView(p) {
  head(p, 'Join a Commune');
  p.append(el('p', 'note', 'Team up with 3 to 5 other farmers for a weekly potato goal. Each of you gets a fresh Commune farm that starts at farm 1 and can grow to farm 100. Your skills and Hybridisations work there too. Seed Potatoes stay on your own farm.'),
    el('p', 'note', `When the group's potatoes reach the goal by Saturday night, everyone wins a Hybridisation: a lasting bonus for their own farms. Send each other one free boost a day, or more with Skill Coins. You also win a full outfit for your farmer at ${CO_OUTFITS[0].wins} and ${CO_OUTFITS[1].wins} wins.`));
  p.append(el('p', 'note', 'Farming runs Monday to Saturday (Australian eastern time), and Sunday is collection day.'));
  const who = el('p', 'note', 'Other players will see you as ');
  who.append(name(myName()));
  who.append('.');
  p.append(who, nameButton());
  const b = el('button', 'big', 'Join a Commune');
  b.onclick = () => {
    if (!joinCommune()) return;
    sfx.unlock(); save();
    toast(`Welcome to ${G.s.co.group.name}!`, 'commune');
    render(true);
  };
  p.append(b);
}
// The player's name in the Commune: pick one (it goes through the name filter) or keep the made-up one
function nameButton(small = false) {
  const b = el('button', small ? 'buy alt' : 'chip', small ? ico('pencil') : `${ico('pencil')} Pick your Commune name`);
  b.type = 'button';
  b.setAttribute('aria-label', 'Change my name');
  b.onclick = () => nameDialog({
    title: 'Your name',
    value: customName(),
    note: `This is your name in your Commune. Right now your team are practice farmers on this phone, so no real player sees it yet. Keep it friendly: names with unkind words are not allowed. Leave it empty to be ${publicName()}.`,
    save: (v) => {
      if (!v.trim()) { G.s.name = 'Farmer'; save(); render(true); return { r: 'ok' }; }
      const r = setName(v);
      if (r.r === 'ok') { save(); toast('Name saved.', 'check'); render(true); }
      return r;
    },
  });
  return b;
}
// Report a name that got past the filter: it's hidden on this phone at once (Stage 2 will also send it to us)
function reportMenu(m) {
  const who = el('div', ''), pn = m.pet && m.pet.name ? m.pet.name : '';
  who.append(el('p', '', pn ? "Report this player's name and their pet's name?" : "Report this player's name?"));
  const n1 = el('p', 'who', ''); n1.textContent = memberName(m); n1.setAttribute('data-noi18n', ''); who.append(n1);
  if (pn) { const n2 = el('p', 'who', ''); n2.textContent = pn; n2.setAttribute('data-noi18n', ''); who.append(n2); }
  choice(`<h3>${ico('flag')} Report a name</h3>${who.innerHTML}<p class="note">Report names that are unkind, rude or not right for players of every age. The name is hidden on this phone straight away. Reports will be checked once online teams launch.</p>`,
    [{ text: 'Report', danger: true, onClick: () => { if (reportName(m)) { save(); toast('Thanks for the report. That name is hidden for you now.', 'flag'); render(true); } } },
      { text: 'Cancel', alt: true, cancel: true, onClick: () => {} }]);
}
function memberView(p, now) {
  const c = G.s.co, g = c.group;
  const done = collecting();   // Sunday: collection day
  head(p, g.name, done ? `Collection day: the next week starts in ${daysLeft(nextWeekIn(now))}` : `Farming ends in ${daysLeft(weekLeft(now))}`);
  // the goal
  const got = groupTotal(now), pct = Math.min(100, (got / CO.target) * 100);
  const goal = el('div', 'cogoal');
  goal.append(el('div', 'bar', `<i style="width:${pct.toFixed(1)}%"></i><em>${ico('potato')} ${fmt(got)} / ${fmt(CO.target)}</em>`));
  if (done) goal.append(el('small', 'note', c.result && c.result.won ? 'The group reached the goal this week!' : 'The group did not reach the goal this week.'));
  else goal.append(el('small', 'note', got >= CO.target ? 'Goal reached! Everyone wins a Hybridisation when the week ends.' : `Each farmer's potatoes count up to ${fmt(CO.target * CO.shareCap)}, so it takes the whole group.`));
  p.append(goal);
  // the Commune farm
  const farm = el('div', 'row corow mine');
  const lvl = onCoFarm() ? G.s.unlockedMax : c.other.unlockedMax;
  farm.append(el('div', 'info', `<b>${onCoFarm() ? 'You are on the Commune farm' : 'Your Commune farm'}</b><small>Farm ${lvl + 1} of ${CO.maxLevel + 1} · your potatoes this week ${fmt(c.pots)}</small>`));
  const go = el('button', 'buy', onCoFarm() ? 'Back to my farm' : 'Go there');
  go.onclick = () => {
    const off = coSwap();
    sfx.tab(); save(); updateHud();
    toast(onCoFarm() ? 'Welcome to the Commune farm! Potatoes here count for the group.' : 'Back on your own farm.', 'commune');
    if (off && off.amt >= 1) toast(off.hauled ? `While you were away: ${fmt(off.amt)} potatoes, $${fmt(off.cash)}.` : `While you were away: ${fmt(off.amt)} potatoes in your basket.`, 'potato');
    render(true);
  };
  if (done) farm.append(el('small', 'note', 'Sunday is collection day. The Commune farm opens again on Monday.'));
  else farm.append(go);
  p.append(farm);
  const needMin = Math.ceil((CO.minPlay - (c.playT || 0)) / 60);
  if (needMin > 0 && !done) p.append(el('div', 'note', `Farm on the Commune farm for ${needMin} more minutes this week to share the prize.`));
  // boosts sent to the player
  const fl = frenzyLeft(now);
  if (c.gifts.frenzy > 0 || c.gifts.sack > 0 || fl > 0) {
    p.append(el('div', 'branch', 'Boosts from your group'));
    if (fl > 0) p.append(el('div', 'note', `Dig Frenzy on: tools dig twice as fast for ${fmtTime(fl)}.`));
    for (const b of CO_BOOSTS) {
      if (!(c.gifts[b.id] > 0)) continue;
      const row = el('div', 'row corow');
      row.append(el('div', 'info', `<b>${b.name} x${c.gifts[b.id]}</b><small>${b.id === 'frenzy' ? `Tools dig x${b.mult} for ${b.mins} minutes on the Commune farm` : `${b.hours} hour of the Commune farm's potatoes and cash, now`}</small>`));
      const u = el('button', 'buy', 'Use');
      u.onclick = () => {
        if (!onCoFarm()) { toast('Go to the Commune farm to use it.'); return; }
        const r = useGift(b.id);
        if (r) { sfx.coin(); save(); toast(b.id === 'frenzy' ? `Dig Frenzy for ${fmtTime(r / 1000)}!` : `+${fmt(r)} potatoes for the group!`, 'potato'); render(true); }
      };
      row.append(u);
      p.append(row);
    }
  }
  // Hybridisation to pick
  if (c.picks > 0) {
    const b = el('button', 'big', `Pick your Hybridisation (${c.picks})`);
    b.onclick = pickModal;
    p.append(b);
  }
  // members
  p.append(el('div', 'branch', `Members (${members(now).length + 1} of ${CO.maxMembers})`));
  const me = el('div', 'row corow');
  me.append(farmerCanvas(G.s.look));
  const mi = el('div', 'info');
  const mb = el('b', '', 'You · ');
  mb.append(name(myName()));
  mi.append(mb, el('small', '', `Farm ${mainFarms() + 1} · ${ico('potato')} ${fmt(counted(c.pots))} this week`));
  me.append(mi);
  const meBtns = el('div', 'btns');
  meBtns.append(nameButton(true));
  me.append(meBtns);
  p.append(me);
  const open3 = votesOpen(now);
  for (const m of members(now)) {
    const row = el('div', 'row corow');
    row.append(farmerCanvas(m.look));
    const info = el('div', 'info');
    const nb = el('b', '');
    nb.append(name(memberName(m)));
    // members are computer farmers run by the game (practice) until Communes are online
    info.append(nb, el('small', '', `Farm ${m.level} · ${ico('potato')} ${fmt(counted(memberPots(m, now)))} this week`));
    const pn = memberPetName(m);
    if (pn) { const ps = el('small', 'petname', `${ico('paw')} `); ps.append(m.pet && m.pet.name && !isReported(m) ? name(pn) : el('span', '', pn)); info.append(ps); }   // a typed pet name stays as it is; a pet's kind is translated
    info.append(el('small', 'ptag', 'practice'));
    row.append(info);
    const btns = el('div', 'btns');
    const v = el('button', 'buy alt', 'Visit');
    v.onclick = () => startVisit(m);
    const s = el('button', 'buy', 'Boost');
    s.onclick = () => boostMenu(m);
    btns.append(v);
    if (!done) btns.append(s);   // no boosts on collection day
    if (!isReported(m)) {
      const rp = el('button', 'buy alt report', ico('flag'));
      rp.setAttribute('aria-label', 'Report name');
      rp.onclick = () => reportMenu(m);
      btns.append(rp);
    }
    if (open3 && !c.voted.includes(m.id)) {
      const vo = el('button', 'buy alt', 'Vote');
      vo.onclick = () => voteMenu(m);
      btns.append(vo);
    }
    row.append(btns);
    p.append(row);
  }
  if (!open3) p.append(el('div', 'note', 'From Wednesday you can vote to replace a member who is far behind.'));
  // Hybridisations and outfits
  p.append(el('div', 'branch', 'Your Hybridisations'));
  const have = HYBRID.filter((d) => G.s.hybrid[d.id]);
  const dn = el('div', 'note dnalist');
  if (have.length) for (const d of have) dn.append(el('span', '', `${d.name} +${+(d.per * 100 * G.s.hybrid[d.id]).toFixed(1)}%`));
  else dn.textContent = 'None yet. Win a Commune week to pick your first.';
  p.append(dn);
  const nextO = CO_OUTFITS.find((o) => (G.s.coWins || 0) < o.wins);
  p.append(el('div', 'note', `Weeks won: ${G.s.coWins || 0}. ${nextO ? `${nextO.name} at ${nextO.wins} wins.` : 'You have both Commune outfits!'}`));
  const lv = el('button', 'chip', 'Leave this Commune');
  lv.onclick = () => choice('<h3>Leave this Commune?</h3><p>Your Commune farm and this week\'s potatoes are lost. You keep your Hybridisations, wins and outfits, and can join a new Commune any time.</p>',
    [{ text: 'Stay', cancel: true, alt: true, onClick: () => {} }, { text: 'Leave', danger: true, onClick: () => { leaveCommune(); save(); updateHud(); render(true); } }]);
  p.append(el('div', 'note', 'For now the other members are practice farmers on your phone. Online Communes with real players arrive with the full launch.'), lv);
}

// ---------- members: boosts, votes, visits ----------
function boostMenu(m) {
  const fr = CO_BOOSTS[0], cr = CO_BOOSTS[1], left = paidLeft();
  const send = (kind, free) => {
    const r = sendBoost(m.id, kind, free);
    if (r.r === 'ok') { sfx.coin(); save(); updateHud(); toast(kind === 'frenzy' ? `You sent ${memberName(m)} a Dig Frenzy!` : `You sent ${memberName(m)} a Potato Sack!`, 'commune'); render(true); }
    else toast(r.r === 'coins' ? 'Not enough Skill Coins.' : r.r === 'limit' ? `You can send ${CO.paidPerDay} bought boosts a day. More tomorrow!` : 'Your free boost for today is used.');
  };
  const buttons = [];
  if (freeLeft() > 0) buttons.push({ text: `Free ${fr.name}`, onClick: () => send('frenzy', true) });
  buttons.push({ text: `${fr.name} · ${ico('coin')} ${fr.coins}`, onClick: () => send('frenzy', false) });
  buttons.push({ text: `${cr.name} · ${ico('coin')} ${cr.coins}`, onClick: () => send(cr.id, false) });
  buttons.push({ text: 'Cancel', alt: true, cancel: true, onClick: () => {} });
  const h = `<h3>Send a boost</h3><p><b>${fr.name}:</b> their tools dig x${fr.mult} for ${fr.mins} minutes on the Commune farm.<br><b>${cr.name}:</b> ${cr.hours} hour of their Commune farm's potatoes and cash, at once.</p><p>Free boosts left today: ${Math.max(0, freeLeft())}. Bought boosts left today: ${Math.max(0, left)}.</p>`;
  choice(h, buttons);
  nameInModal(memberName(m));
}
function voteMenu(m) {
  choice(`<h3>Vote to replace this member?</h3><p>If most of the group agrees, someone new takes their place for the rest of the week. Their potatoes this week: ${fmt(counted(memberPots(m)))}.</p>`,
    [{ text: 'Cancel', alt: true, cancel: true, onClick: () => {} }, { text: 'Vote to replace', danger: true, onClick: () => {
      const r = vote(m.id);
      save();
      if (r.r === 'out') toast(`${r.yes} of ${r.of} voted yes. ${r.name} was replaced, and a new farmer joined.`, 'commune');
      else if (r.r === 'stays') toast(`${r.yes} of ${r.of} voted yes. ${r.name} stays in the group.`, 'commune');
      render(true);
    } }]);
  nameInModal(memberName(m));
}
// the member's name in a popup, kept as it is (it is not translated)
function nameInModal(n) { const h = $('modalcard') && $('modalcard').querySelector('h3'); if (h) { h.append(' '); h.append(name(n)); } }
export function pickModal() {
  const c = G.s.co;
  if (!c || c.picks < 1) return;
  const opts = hybridChoices();
  if (!opts.length) { c.picks = 0; save(); modal('<h3>Every Hybridisation is full</h3><p>You have all of them at the top level. Your wins still count toward the outfits.</p>'); return; }
  customModal((card, close) => {
    card.innerHTML = `<h3>Pick a Hybridisation</h3><p>It lasts for good and works on all your farms, the Commune farm too. Each can be picked up to ${HYBRID_MAX} times.</p>`;
    for (const d of opts) {
      const b = el('button', 'big wide alt', `${d.name} <small>${d.desc} · now +${+(d.per * 100 * (G.s.hybrid[d.id] || 0)).toFixed(1)}%</small>`);
      b.onclick = () => { if (pickHybrid(d.id)) { close(); sfx.unlock(); save(); updateHud(); toast(`${d.name} is now +${+(d.per * 100 * G.s.hybrid[d.id]).toFixed(1)}%!`, 'star'); if (G.s.co.picks > 0) pickModal(); render(true); } };
      card.appendChild(b);
    }
  });
}
// Visiting: the member's farm takes over the screen until Back
function startVisit(m) {
  G.visit = visitState(m);
  toggle(false);
  document.getElementById('app').classList.add('visiting');
  const bar = $('visitbar');
  bar.innerHTML = '';
  const t = el('span', '', 'Visiting ');
  t.append(name(memberName(m)));
  t.append(` · Farm ${m.level}`);
  const back = el('button', '', 'Back');
  back.onclick = endVisit;
  bar.append(t, back);
  bar.hidden = false;
  sfx.tab();
}
export function endVisit() {
  if (!G.visit) return false;
  G.visit = null;
  document.getElementById('app').classList.remove('visiting');
  $('visitbar').hidden = true;
  sfx.tab();
  return true;
}

