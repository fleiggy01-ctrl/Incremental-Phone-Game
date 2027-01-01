// Guided first Replant (Spudillion): for a player who has never Replanted and for whom a Replant would clearly pay off.
//   1. a friendly popup says what a Replant does and how many Seed Potatoes it would give now ("Show me" or "Not now")
//   2. the Maps tab pulses, then the Replant button once Maps is open
//   3. after the first Replant, a tip says what the Seed Potatoes do and where to see them
// It shows once, can be skipped, and its popups wait like all the others (during mini games and while a popup is up).
import { GUIDE } from './data.js?v=80';
import { G, save, guideDue, seedsFor, replantMult, SEED_BONUS } from './state.js?v=80';
import { choice, modal, toast, openTabName } from './ui.js?v=80';
import { px } from './icons.js?v=80';
import { fmt } from './util.js?v=80';
import { tutorialActive } from './tutorial.js?v=80';

const $ = (id) => document.getElementById(id);
const seedX = (n) => fmt(1 + n * SEED_BONUS);

function clearPulse() { document.querySelectorAll('.guidepulse').forEach((e) => e.classList.remove('guidepulse')); }
function pulse(selector) {
  clearPulse();
  const t = document.querySelector(selector);
  if (t && t.offsetParent) t.classList.add('guidepulse');
}

// Called every second or so from the game loop.
export function guideTick(now = Date.now()) {
  const g = G.s.guide;
  if (g.step === 9) { if (document.querySelector('.guidepulse')) clearPulse(); return; }
  if (!$('title').classList.contains('hide') || tutorialActive()) return;
  if (g.step === 0) {
    if (!guideDue() || !$('modal').hidden || document.body.classList.contains('minigame')) return;
    const gain = seedsFor(G.s.runTotal) * replantMult(), after = G.s.seeds + gain;
    g.step = 9;   // it shows once, whichever button is pressed
    save();
    choice(`<h3>${px('potato')} Ready for your first Replant?</h3>`
      + `<p>Replanting starts your farms over, but you <b>keep</b> Seed Potatoes. They make every dig, tool and basket stronger, forever, so you come back faster and go further.</p>`
      + `<p>A Replant right now gives <b>+${fmt(gain)} Seed Potatoes</b>: everything becomes <b>x${seedX(after)}</b> as strong.</p>`
      + `<p class="note">You keep Skill Coins, skills, looks and purchases. You can skip this and Replant any time in the Maps tab.</p>`,
    [{ text: 'Show me', onClick: () => { g.step = 1; g.until = Date.now() + GUIDE.pulseMin * 60e3; save(); toast('Tap the Maps tab, then Replant.', 'potato', { tip: true }); } },
      { text: 'Not now', alt: true, cancel: true, onClick: () => {} }]);
    return;
  }
  if (g.step === 3) {
    if (!$('modal').hidden || document.body.classList.contains('minigame')) return;
    g.step = 9; save(); clearPulse();
    modal(`<h3>${px('potato')} Your Seed Potatoes are at work</h3>`
      + `<p>You have <b>${fmt(G.s.seeds)} Seed Potatoes</b>, so hands, tools and baskets are now <b>x${seedX(G.s.seeds)}</b> as strong. You do not spend them: they work by themselves, and every Replant adds more.</p>`
      + `<p>See them on the Replant card in the <b>Maps</b> tab. Each Replant also brings a new reward for your farmer, in the Me tab.</p>`, 'Got it!');
    return;
  }
  // step 1 or 2: point at the way to Replant
  if (G.s.replants > 0) { g.step = 3; save(); clearPulse(); return; }
  if (now > g.until) { g.step = 9; save(); clearPulse(); return; }
  const open = openTabName();
  if (open === 'maps') { if (g.step === 1) { g.step = 2; save(); } pulse('.replant .buy'); }
  else pulse('#tabs [data-tab="maps"]');
}
