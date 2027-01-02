// Heirloom Potatoes on screen: the card in the Maps tab, the collection (a popup with the 6 sets), and the sparkle and
// message when one turns up. The rules are in heirloom.js.
import { HEIRLOOMS, HEIRLOOM_SETS, HEIR, heirloomsOf } from './data.js?v=89';
import { G, on, save } from './state.js?v=89';
import { heirOn, starterOn, heirHave, heirCount, heirSetDone } from './heirloom.js?v=89';
import { customModal, toast, fairHooks, modal } from './ui.js?v=89';
import { px } from './icons.js?v=89';
import { celebrate } from './fx.js?v=89';
import { sfx } from './audio.js?v=89';
import { buzz } from './native.js?v=89';
import { fmt } from './util.js?v=89';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pct = (x) => `${+(x * 100).toFixed(1)}%`;

// The collection: each set with its 4 potatoes (found ones in colour with how many, the rest dark) and its bonus.
export function openCollection() {
  customModal((card, close) => {
    const fx = G.s.heir;
    card.appendChild(el('h3', '', `${px('potato')} Heirloom Potatoes`));
    card.appendChild(el('p', 'note', `Rare old varieties turn up while you dig, by hand and with tools. Each one adds ${pct(HEIR.per)} to the value of every potato, and a whole set adds a bonus of its own. They stay through Replant.`));
    card.appendChild(el('p', '', `<b>${heirCount()} of ${HEIRLOOMS.length}</b> found · ${HEIRLOOM_SETS.filter((_, i) => heirSetDone(i)).length} of ${HEIRLOOM_SETS.length} sets complete`));
    HEIRLOOM_SETS.forEach((set, i) => {
      const list = heirloomsOf(i), done = heirSetDone(i), have = list.filter((h) => heirHave(h.id)).length;
      const box = el('div', `heirset${done ? ' done' : ''}`);
      box.appendChild(el('div', 'heirhead', `<b>${set.name}</b> <span class="lvl">${have}/${list.length}</span>`));
      if (i === HEIR.starterSet) box.appendChild(el('div', 'note heirbonus', `Starter set: found from farm ${HEIR.starterFromFarm}`));
      box.appendChild(el('div', 'note heirbonus', `${done ? px('check') : px('lock')} ${set.desc}`));
      const grid = el('div', 'heirgrid');
      for (const h of list) {
        const n = fx.have[h.id] || 0, cell = el('div', `heircell${n ? ' got' : ''}`);
        cell.innerHTML = `${px(n ? `heir:${h.id}` : `heirx:${h.id}`, 'lg')}<span class="hn">${n ? h.name : '???'}</span>${n > 1 ? `<small>x${n}</small>` : ''}`;
        grid.appendChild(cell);
      }
      box.appendChild(grid);
      card.appendChild(box);
    });
    const ok = el('button', 'big', 'Close');
    ok.onclick = close;
    card.appendChild(ok);
  });
}

// The card in the Maps tab, under the Replant card.
function heirCard() {
  const box = el('div', 'row heircard');
  box.innerHTML = `<div class="ic">${px('potato', 'lg')}</div><div class="info"><b>Heirloom Potatoes<span class="lvl"></span></b><small class="what"></small></div>`;
  const btn = el('button', 'buy', 'Collection');
  btn.onclick = () => openCollection();
  box.appendChild(btn);
  let last = '';
  const update = () => {
    const k = `${heirOn()}|${starterOn()}|${heirCount()}|${G.s.replants}|${G.s.unlockedMax}`;
    if (k === last) return;
    last = k;
    const on = heirOn() || starterOn() || heirCount();
    box.querySelector('.lvl').textContent = on ? ` · ${heirCount()}/${HEIRLOOMS.length}` : '';
    box.querySelector('.what').textContent = heirOn()
      ? 'Rare old varieties turn up while you dig. Collect them all for lasting bonuses.'
      : starterOn() ? `Your starter set of old varieties is turning up while you dig. The rest start from farm ${HEIR.fromFarm}, or once you have Replanted.`
      : heirCount() ? `You found the whole starter set! The rest of the old varieties start from farm ${HEIR.fromFarm}, or once you have Replanted.`
      : `A starter set of old varieties turns up from farm ${HEIR.starterFromFarm}. The rest start from farm ${HEIR.fromFarm}, or once you have Replanted.`;
  };
  update();
  return { el: box, update };
}

// A find: sparkle, a sound and a message (held while a panel is open or a mini game is on, and never shown twice)
export function initHeirlooms() {
  fairHooks.heir = heirCard;
  on((type, d) => {
    if (type !== 'heirloom') return;
    const h = d.heirloom;
    save();
    sfx.sparkle(); buzz('medium'); celebrate('small', d.dupe ? 'Heirloom again!' : 'Heirloom Potato!');
    if (d.dupe) toast(d.seeds ? `${h.name} again! Seed Potatoes +${fmt(d.seeds)}` : `${h.name} again! +${d.coins} Skill Coins`, `heir:${h.id}`, { tip: true });
    else toast(`You found an heirloom potato: ${h.name}! See the Maps tab.`, `heir:${h.id}`);
    if (d.completed) modal(`<h3>${px('star')} ${d.completed.name} complete!</h3><p>You found all four!</p><p>${d.completed.desc}</p>`, 'Great!');
  });
}
