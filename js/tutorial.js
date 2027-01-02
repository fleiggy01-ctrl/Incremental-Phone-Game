// Guided first five minutes: a bouncing arrow and a short tip for each step.
// Steps advance on their own when the player does the thing. G.s.tut: 0..5, then 99 when done (finished or skipped).
import { G, save, TUT_DONE } from './state.js?v=87';
import { UPGRADES, upgCost } from './data.js?v=87';

const $ = (id) => document.getElementById(id);
// target: CSS selector, or 'field' for the potato field. done(): has the player done it?
// wait(): while the step can't be done yet (not enough cash), a different tip and target.
const gripCost = () => upgCost(UPGRADES.find((u) => u.id === 'grip'), 0);
const STEPS = [
  { text: 'Tap the field to dig potatoes!', target: 'field', done: (s) => s.taps >= 5 },
  { text: 'Tap Haul to carry your basket to the storehouse and sell it.', target: '#haul', done: (s) => s.trips >= 1 },
  { text: 'You earned cash! Open Upgrades.', target: '#tabs [data-tab="upgrades"]', done: (s, open) => open === 'upgrades' || (s.upg.grip || 0) > 0 },
  { text: 'Buy Strong Grip to dig more potatoes with every tap.', target: '[data-upg="grip"] .buy', done: (s) => (s.upg.grip || 0) > 0,
    // the first haul is often a few dollars short: say how much is needed, and point back at the field
    wait: (s, open) => (s.cash >= gripCost() ? null : { text: `Dig and haul until you have $${gripCost()}, then buy Strong Grip.`, target: open ? '#sheetclose' : G.s.carried > 0 ? '#haul' : 'field' }) },
  { text: 'Dig and haul until you have $25, then open Tools.', target: '#tabs [data-tab="items"]', done: (s, open) => open === 'items' || (s.tools.pitchfork || 0) > 0 },
  { text: 'Buy a Pitchfork. Tools dig for you, even while you rest!', target: '[data-tool="pitchfork"] .buy:not(.alt)', done: (s) => (s.tools.pitchfork || 0) > 0 },
];
export const tutorialSteps = STEPS.length;   // the state code keeps its own copy (TUT_STEPS): a test checks they match
export const tutorialActive = () => G.s.tut < STEPS.length;
let el = null, finished = null;
export function onTutorialDone(fn) { finished = fn; }

// openTab: the tab whose panel is open (or null). Call a few times a second.
export function tickTutorial(openTab) {
  if (!tutorialActive()) { if (el) { el.remove(); el = null; } return; }
  const step = STEPS[G.s.tut];
  if (step.done(G.s, openTab)) {
    G.s.tut++;
    if (G.s.tut >= STEPS.length) G.s.tut = TUT_DONE;   // done the normal way is the same as skipped: the goal bar and What's new need 99
    save();
    if (!tutorialActive()) { if (el) el.remove(); el = null; if (finished) finished(); return; }
    return tickTutorial(openTab);
  }
  if (!$('title').classList.contains('hide') || !$('modal').hidden) { if (el) el.hidden = true; return; }
  const now = (step.wait && step.wait(G.s, openTab)) || step;
  let r;
  if (now.target === 'field') {
    const c = $('game').getBoundingClientRect();
    r = { left: c.left + c.width * 0.35, top: c.top + c.height * 0.5, width: c.width * 0.3, height: 10 };
  } else {
    const t = document.querySelector(now.target);
    // a target inside a closed panel: point at nothing until it's visible
    if (!t || !t.offsetParent) { if (el) el.hidden = true; return; }
    r = t.getBoundingClientRect();
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'tut';
    el.innerHTML = '<div class="tutbubble"><span></span><button type="button" class="tutskip">Skip</button></div><div class="tutarrow"></div>';
    el.querySelector('.tutskip').onclick = () => { G.s.tut = 99; save(); el.remove(); el = null; };
    document.getElementById('app').appendChild(el);
  }
  el.hidden = false;
  el.querySelector('span').textContent = now.text;
  const app = $('app').getBoundingClientRect();
  const cx = r.left + r.width / 2 - app.left, top = r.top - app.top;
  const arrow = el.querySelector('.tutarrow'), bubble = el.querySelector('.tutbubble');
  // the arrow points down at the target; the tip sits above it, or below if there's no room
  arrow.style.left = `${cx - 12}px`;
  arrow.style.top = `${top - 30}px`;
  const above = top > 140;
  bubble.style.top = above ? `${top - 30 - bubble.offsetHeight - 6}px` : `${r.bottom - app.top + 34}px`;
  arrow.classList.toggle('up', !above);
  if (!above) arrow.style.top = `${r.bottom - app.top + 4}px`;
}
