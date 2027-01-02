// The Harvest Fair screen: a section (the "Fair" tab) of the Daily tab, next to Gift, Challenges and Achievements.
// It fits there better than a drop-down like the Commune and Pets menus: the farm bar already holds two buttons and the
// farm name (and at 320 px wide a third would squeeze the name), the weekly tasks sit beside the daily ones that feed
// them, and the Daily tab already has an alert dot, sub-tab dots and a scrolling sheet.
// Rules are in fair.js; this file only shows them and handles taps.
import { FAIR, FAIR_PAID_COINS, FAIR_LOOKS, TREAT, treatsPerSeason, fairOpen, fairFreeReward, fairPaidReward } from './data.js?v=88';
import { G, save, on } from './state.js?v=88';
import { ensureFair, fairInfo, claimTier, claimAll, rewardText, fairLook, fairNow } from './fair.js?v=88';
import { toast, modal, fairHooks, updateAlerts } from './ui.js?v=88';
import { buy, shop, priceOf } from './shop.js?v=88';
import { drawThemeSample } from './themes.js?v=88';
import { portraitURL, px } from './icons.js?v=88';
import { isNative, buzz } from './native.js?v=88';
import { sfx, unlockAudio } from './audio.js?v=88';
import { fmt, fmtTime } from './util.js?v=88';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const setHTML = (e, html) => { if (e._html !== html) { e._html = html; e.innerHTML = html; } };
const setText = (e, txt) => { if (e._txt !== txt) { e._txt = txt; e.textContent = txt; } };
const daysLeft = (sec) => { const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600); return d ? `${d}d ${h}h` : fmtTime(Math.max(0, sec)); };
const ICON = { coins: 'coin', cash: 'cash', boost: 'cash', rush: 'star', market: 'star', warp: 'star', petxp: 'paw', look: 'star', treat: 'treat' };
const rewardHTML = (list, season) => list.map((r) => `${px(ICON[r.k] || 'star')} <span>${rewardText(r, season)}</span>`).join('<br>');

// a small picture of one of the season's looks: the farmer wearing it, or the farm theme
function lookPic(e) {
  const box = el('div', 'fairlook');
  if (e.kind === 'theme') {
    const cv = el('canvas'); cv.width = 28; cv.height = 36;
    drawThemeSample(cv.getContext('2d'), e.val, 28, 36);
    box.appendChild(cv);
  } else {
    const look = { ...G.s.look, outfit: 'none', back: 'none', aura: 'none', halo: 'none', noHat: false };
    if (e.kind === 'hair') { look.hairColor = e.val; look.hat = 'none'; }
    else if (e.kind === 'dye') { look.shirt = e.val; look.outfit = 'none'; }
    else if (e.kind === 'hat') look.hat = e.val;
    else if (e.kind === 'scarf') look.extra = e.val;
    else if (e.kind === 'flag') look.held = e.val;
    box.innerHTML = `<img class="px" src="${portraitURL(look)}" alt="">`;
  }
  return box;
}

export function buildFairPane() {
  const root = el('div', 'fairpane');
  const head = root.appendChild(el('div', 'note event'));
  const themeHead = root.appendChild(el('div', 'branch'));
  const themeNote = root.appendChild(el('div', 'note'));
  const taskRows = [0, 1, 2].map(() => {
    const row = el('div', 'row task');
    row.innerHTML = `<div class="ic">${px('daily', 'lg')}</div><div class="info"><b></b><div class="bar"><i></i><em></em></div></div><div class="ribbonpts"></div>`;
    root.appendChild(row);
    return row;
  });
  const tierCard = root.appendChild(el('div', 'row fairtiercard'));
  tierCard.innerHTML = `<div class="ic">${px('ribbon', 'lg')}</div><div class="info"><b></b><div class="bar"><i></i><em></em></div><small></small></div>`;
  const claimBtn = root.appendChild(el('button', 'big wide', ''));
  claimBtn.onclick = () => {
    unlockAudio();
    const r = claimAll();
    if (!r.ok) return;
    sfx.coin(); buzz('heavy'); save();
    toast(r.coins ? `Claimed ${r.n} rewards: +${fmt(r.coins)} Skill Coins!` : `Claimed ${r.n} rewards!`, 'ribbon');
    if (r.treats) toast(rewardText({ k: 'treat', n: r.treats }), 'treat');
    for (const id of r.looks) newLookToast(id);
    update(true);
  };
  // the pass
  const passCard = root.appendChild(el('div', 'row starter fairpass'));
  passCard.innerHTML = `<div class="ic">${px('ribbon', 'lg')}</div><div class="info"><b></b><small class="d"></small><small class="when"></small></div>`;
  const passBtn = el('button', 'buy', '');
  passCard.appendChild(passBtn);
  passBtn.onclick = async () => {
    unlockAudio();
    const res = await buy(FAIR.passId);
    if (res.ok && !res.owned) { sfx.coin(); buzz('heavy'); toast('Fair Pass unlocked! Your extra rewards are waiting in the Fair.', 'ribbon'); }
    else if (res.ok) toast('You already have the Fair Pass this season.', 'check');
    else if (res.message) toast(res.message, 'lock');
    update(true);
  };
  const looksHead = root.appendChild(el('div', 'note'));
  const looks = root.appendChild(el('div', 'fairlooks'));
  const tiers = root.appendChild(el('div', 'fairtiers'));
  const foot = root.appendChild(el('div', 'note'));
  let built = '';

  const newLookToast = (id) => { const e = fairLook(id); if (e) toast(`New look unlocked: ${e.name}. Try it in the Me tab.`, 'star', { tip: true }); };
  const cell = (row, tier, info, claimed, reach, paid) => {
    const list = paid ? fairPaidReward(tier) : fairFreeReward(tier);
    const b = el('button', 'fcell');
    b.type = 'button';
    const can = reach && !claimed && (!paid || info.pass);
    b.classList.toggle('can', can);
    b.classList.toggle('got', claimed);
    b.classList.toggle('pass', paid);
    b.innerHTML = `${claimed ? px('check') : paid && !info.pass ? px('lock') : ''}${rewardHTML(list, info.season)}`;
    b.onclick = () => {
      unlockAudio();
      if (can) {
        const r = claimTier(paid ? 'paid' : 'free', tier);
        if (r.ok) { sfx.coin(); buzz('medium'); save(); r.text.forEach((t, i) => toast(t, r.icons[i])); for (const id of r.looks) newLookToast(id); update(true); updateAlerts(); }
      } else if (claimed) toast('You have claimed this one.', 'check');
      else if (paid && !info.pass) toast('The Fair Pass unlocks this row for the season.', 'lock');
      else toast(`Reach tier ${tier} to claim this. Ribbons come from daily challenges, the daily gift, the pet games, the weekly tasks and playing.`, 'lock');
    };
    row.appendChild(b);
  };

  function buildTiers(info) {
    const f = G.s.fair;
    tiers.innerHTML = '';
    const hdr = el('div', 'fairtier hdr');
    hdr.innerHTML = '<span></span><span>Free</span><span>Fair Pass</span>';
    tiers.appendChild(hdr);
    for (let t = 1; t <= FAIR.tiers; t++) {
      const row = el('div', 'fairtier' + (t === info.tier + 1 ? ' next' : ''));
      row.appendChild(el('span', 'tn', `<b>${t}</b>`));
      cell(row, t, info, f.claimedFree.includes(t), t <= info.tier, false);
      cell(row, t, info, f.claimedPaid.includes(t), t <= info.tier, true);
      tiers.appendChild(row);
    }
  }
  function buildLooks(info) {
    looks.innerHTML = '';
    for (const e of FAIR_LOOKS.filter((x) => x.set === info.set.i)) {
      const item = el('div', 'fairitem' + (G.s.fair.own.includes(e.id) ? ' got' : ''));
      item.appendChild(lookPic(e));
      const at = { flag: 5, hair: 15, dye: 30, hat: 10, scarf: 20, theme: 30 }[e.kind];
      item.appendChild(el('small', '', e.kind === 'flag' || e.kind === 'hair' || e.kind === 'dye' ? `Tier ${at}` : `Pass tier ${at}`));
      looks.appendChild(item);
    }
  }

  function update(force) {
    const now = fairNow();
    ensureFair(now);
    const info = fairInfo(now), f = G.s.fair;
    if (!fairOpen(now)) {
      const opens = `${FAIR.name}: the first season starts on Monday 4 January, in ${daysLeft(info.opensIn)}.`;
      setHTML(head, `${px('ribbon')} <b>${FAIR.name}</b>`);
      for (const e of [themeHead, themeNote, tierCard, claimBtn, passCard, looksHead, looks, tiers, ...taskRows]) e.hidden = true;
      foot.hidden = false; setText(foot, opens);
      return;
    }
    for (const e of [themeHead, themeNote, tierCard, passCard, looksHead, looks, tiers, ...taskRows]) e.hidden = false;
    foot.hidden = false;
    setHTML(head, `${px('ribbon')} <b>${FAIR.name}</b> · Season ${info.season}: <b>${info.set.name}</b>. Ends in ${daysLeft(info.seasonLeft)}.`);
    setHTML(themeHead, `${px('star')} ${info.theme.name}`);
    setText(themeNote, `New week, new tasks in ${daysLeft(info.weekLeft)}. Unfinished tasks are not missed, they just stop counting.`);
    info.tasks.forEach((t, i) => {
      const row = taskRows[i];
      setText(row.querySelector('b'), t.text);
      row.querySelector('i').style.width = `${Math.min(100, (t.prog / t.goal) * 100)}%`;
      setText(row.querySelector('em'), `${fmt(Math.floor(t.prog))} / ${fmt(t.goal)}`);
      setHTML(row.querySelector('.ribbonpts'), t.done ? `${px('check')}` : `+${t.pts}<br>${px('ribbon')}`);
      row.classList.toggle('done', t.done);
    });
    setHTML(tierCard.querySelector('b'), info.tier >= FAIR.tiers ? `All ${FAIR.tiers} tiers reached!` : `Tier ${info.tier} of ${FAIR.tiers}`);
    tierCard.querySelector('.bar i').style.width = `${info.tier >= FAIR.tiers ? 100 : (info.into / FAIR.tierPts) * 100}%`;
    setText(tierCard.querySelector('.bar em'), info.tier >= FAIR.tiers ? `${fmt(info.points)}` : `${info.into} / ${FAIR.tierPts}`);
    setHTML(tierCard.querySelector('small'), `${px('ribbon')} ${fmt(info.points)} Ribbons. ${FAIR.tierPts} Ribbons per tier.`);
    const n = info.claimable.free.length + info.claimable.paid.length;
    claimBtn.hidden = n === 0;
    setHTML(claimBtn, `Claim all (${n})`);
    // the pass
    setText(passCard.querySelector('b'), FAIR.passName);
    setText(passCard.querySelector('.d'), info.pass
      ? `You have it for this season. Every tier gives ${FAIR_PAID_COINS} extra Skill Coins, tiers 10, 20 and 30 add a hat, a scarf and a farm theme only the pass has, and it gives ${treatsPerSeason()} Mysterious Pet Treats a season.`
      : `${FAIR_PAID_COINS} extra Skill Coins on every tier, a hat, a scarf and a farm theme only the pass has, and ${treatsPerSeason()} Mysterious Pet Treats a season (they upgrade pets). It unlocks every tier you have already reached. The free row is yours either way.`);
    const st = !isNative ? 'Available in the Android app' : '';
    setText(passCard.querySelector('.when'), info.pass ? '' : st);
    passCard.classList.toggle('have', info.pass);
    setHTML(passBtn, info.pass ? `Owned ${px('check')}` : shop.busy ? '…' : `Buy<small>${priceOf(FAIR.passId, FAIR.price)}</small>`);
    passBtn.classList.toggle('no', !info.pass && (!isNative || shop.busy));
    passBtn.classList.toggle('coin', info.pass);
    setText(looksHead, `This season's looks from the ${info.set.name}: three free, three with the Fair Pass. Once earned, they are yours for good.`);
    const key = `${info.season}|${info.tier}|${f.claimedFree.join()}|${f.claimedPaid.join()}|${info.pass}|${f.own.join()}|${info.tier >= 0}`;
    if (force || key !== built) {
      built = key;
      const top = document.getElementById('sheetbody') && document.getElementById('sheetbody').scrollTop;
      buildTiers(info); buildLooks(info);
      if (top != null) document.getElementById('sheetbody').scrollTop = top;
    }
    setText(foot, 'Ribbons come from daily challenges, the daily gift, pet games (the 5 a day with XP), weekly tasks and playing. Watching ads gives none. Anything you reached and did not claim is given to you when the season ends.');
  }
  return { el: root, update };
}

// ---------- messages (called from the game loop) ----------
let toldWeek = 0, toldTier = 0;
export function fairTick() {
  const now = fairNow();
  if (!fairOpen(now)) return;
  const changed = ensureFair(now), f = G.s.fair;
  if (changed) { save(); updateAlerts(); }
  if (!G.s.fairIntro) {
    G.s.fairIntro = true; save();
    modal(`<h3>${px('ribbon')} The Harvest Fair is open!</h3><p>Each week has a theme with 3 tasks, and every season has a track of 30 tiers. Play as you like: daily challenges, the daily gift, the pet games and the tasks earn <b>Ribbons</b>, and every tier has a reward for free.</p>`
      + '<p>You will find it in the <b>Daily</b> tab, under <b>Fair</b>. Ads give no Ribbons, and the optional Fair Pass is never needed.</p>', 'Nice!');
  }
  const sum = G.s.fairSummary;
  if (sum) {
    G.s.fairSummary = null; save();
    const looks = sum.looks.map((id) => fairLook(id)).filter(Boolean);
    modal(`<h3>${px('ribbon')} Fair season ${sum.season} is over</h3><p>Everything you reached and had not claimed has been added to your farm.</p>`
      + (sum.coins ? `<p>${px('coin')} +${fmt(sum.coins)} Skill Coins</p>` : '')
      + (sum.treats ? `<p>${px('treat')} ${rewardText({ k: 'treat', n: sum.treats })}</p>` : '')
      + looks.map((e) => `<p>${px('star')} <b>${e.name}</b></p>`).join('')
      + `<p class="note">A new season has started, with new tasks in the Daily tab.</p>`, 'Great!');
  }
  if (f.week && f.week !== toldWeek) {
    if (toldWeek) toast(`New week at the Harvest Fair: ${fairInfo(now).theme.name}!`, 'ribbon', { tip: true });
    toldWeek = f.week;
  }
}
export function initFair() {
  fairHooks.pane = buildFairPane;
  on((type, d) => {
    if (type === 'fairtier') {
      // a tier is no news to someone mid-session: one message now and then, and the Daily tab's dot says the rest
      if (d.tier > toldTier && performance.now() - lastTierToast > 90e3) { lastTierToast = performance.now(); toast(`Harvest Fair tier ${d.tier}! A reward is waiting in the Daily tab.`, 'ribbon', { tip: true }); }
      toldTier = d.tier;
    } else if (type === 'fairtask') toast(`Fair task done: +${d.pts} Ribbons!`, 'ribbon', { tip: true });
  });
}
let lastTierToast = -1e9;
