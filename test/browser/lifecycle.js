// Lifecycle in HEADLESS CHROMIUM on a fake clock (brief -012): the browser half of what can be automated. Background and foreground are
// simulated with the page's visibilitychange event; Android's own pause/resume events, doze and notifications need a phone (DEVICE-TEST.md).
//   python3 -m http.server 8123 &   PLAYWRIGHT_BROWSERS_PATH=/inner_container/opt/playwright node /projects/sandbox/qa/run-pw.cjs test/browser/lifecycle.js
// Prints one line per check, PASS or FAIL, and throws at the end if any failed. Needs test/browser/midgame-save.json.
async (page) => {
  const fs = require('fs');
  const browser = page.context().browser();
  const BASE = process.env.BASE || 'http://localhost:8123/index.html';
  const base = JSON.parse(fs.readFileSync('test/browser/midgame-save.json', 'utf8')).save;
  const results = [];
  const check = (name, ok, detail = '') => { results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };
  const START = new Date(2027, 0, 13, 10, 0, 0);   // local time

  async function open(saveOverride, time = START) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript((s) => { if (!localStorage.getItem('spudillion_save_v1')) localStorage.setItem('spudillion_save_v1', s); }, saveOverride || base);
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    await pg.clock.install({ time });
    await pg.goto(BASE); await pg.clock.runFor(1500);
    return { ctx, pg, errs };
  }
  const modalTitles = (pg) => pg.evaluate(() => { const m = document.getElementById('modal'); return m.hidden ? [] : [document.getElementById('modalcard').innerText.split('\n')[0]]; });
  const welcomeOpen = (pg) => pg.evaluate(() => !document.getElementById('modal').hidden && /Welcome back/.test(document.getElementById('modalcard').innerText));
  const welcomeText = (pg) => pg.evaluate(() => document.getElementById('modalcard').innerText.replace(/\s+/g, ' '));
  async function dismissAll(pg) { for (let i = 0; i < 10; i++) { if (!(await pg.evaluate(() => !document.getElementById('modal').hidden))) return i; await pg.click('#modalcard button.big').catch(() => {}); await pg.clock.runFor(400); } return 10; }
  // click through every popup that is open or queued; returns their texts (Welcome back popups are the ones that matter here)
  async function drain(pg) { const seen = []; for (let i = 0; i < 12; i++) { await pg.clock.runFor(500); if (!(await pg.evaluate(() => !document.getElementById('modal').hidden))) break; seen.push(await welcomeText(pg)); await pg.click('#modalcard button.big').catch(() => {}); } return seen; }
  const welcomes = (seen) => seen.filter((x) => /Welcome back/.test(x));
  const setHidden = (pg, hidden) => pg.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
  const stored = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('spudillion_save_v1') || 'null'));
  const countWelcomes = (pg) => pg.evaluate(() => { window.__w = window.__w || 0; return window.__w; });
  const watchWelcomes = (pg) => pg.evaluate(() => { window.__w = 0; new MutationObserver(() => { const m = document.getElementById('modal'); const open = !m.hidden && /Welcome back/.test(document.getElementById('modalcard').innerText); if (open && !window.__wOpen) window.__w++; window.__wOpen = open; }).observe(document.getElementById('modal'), { attributes: true, childList: true, subtree: true }); });
  const playFarm = async (pg) => { await pg.waitForSelector('#play', { state: 'visible' }); await pg.click('#play'); await pg.clock.runFor(1500); };

  // 1. cold launch with a pending offline payout: one Welcome back, paid once; a reload right after pays nothing more
  {
    const s = JSON.parse(base); s.lastSeen = START.getTime() - 3 * 3600e3; s.maxNow = s.lastSeen;
    const { ctx, pg, errs } = await open(JSON.stringify(s));
    await playFarm(pg);
    const w = welcomes(await drain(pg));
    check('cold launch with 3 h pending shows one Welcome back', w.length === 1 && /3h/.test(w[0]), w.map((x) => x.slice(0, 90)).join(' || '));
    const after = await stored(pg); check('the payout is in the save after the popup closes', after && after.total > s.total);
    await pg.clock.runFor(11000); const saved = await stored(pg);
    await pg.reload(); await pg.clock.runFor(1500); await playFarm(pg);
    check('a reload right after: no second payout popup', welcomes(await drain(pg)).length === 0);
    const reloaded = await stored(pg); check('the reload did not pay the time away again', reloaded.total - saved.total < (saved.total - s.total) / 10, `${Math.round(reloaded.total - saved.total)} vs ${Math.round(saved.total - s.total)}`);
    check('no page errors (cold launch)', errs.length === 0, errs.join('; ').slice(0, 200));
    await ctx.close();
  }
  // 2. background for 2 hours, then foreground; a duplicate resume event changes nothing
  {
    const { ctx, pg, errs } = await open();
    await playFarm(pg); await drain(pg);
    const t0 = (await stored(pg)).total;
    await setHidden(pg, true); await pg.clock.fastForward(2 * 3600e3); await setHidden(pg, false); await pg.clock.runFor(800);
    await setHidden(pg, false); await pg.clock.runFor(300); await setHidden(pg, false); await pg.clock.runFor(300);   // Android also sends its own resume event
    const seen = await drain(pg), w = welcomes(seen);
    check('2 h in the background, then three resume events: exactly one Welcome back', w.length === 1 && /2h/.test(w[0]), `${seen.length} popups: ` + seen.map((x) => x.slice(0, 60)).join(' || '));
    await pg.clock.runFor(500);
    check('after closing it nothing else opens (no duplicate modal)', (await modalTitles(pg)).length === 0);
    await pg.clock.runFor(11000); check('the farm earned while away', (await stored(pg)).total > t0);
    check('no page errors (resume)', errs.length === 0, errs.join('; ').slice(0, 200));
    await ctx.close();
  }
  // 3. two absences while the first popup is still open: one popup, times added
  {
    const { ctx, pg } = await open();
    await playFarm(pg); await drain(pg);
    // a popup that is open (the player is reading it) keeps the Welcome back waiting behind it; a second absence then joins the waiting one
    await pg.evaluate(() => { const b = document.getElementById('settings'); if (b) b.click(); });
    await setHidden(pg, true); await pg.clock.fastForward(40 * 60e3); await setHidden(pg, false); await pg.clock.runFor(500);
    await setHidden(pg, true); await pg.clock.fastForward(40 * 60e3); await setHidden(pg, false); await pg.clock.runFor(500);
    const seen = await drain(pg), w = welcomes(seen);
    check('two absences before the player looks: one Welcome back with both times', w.length === 1 && /1h 2\dm|1h 1\dm|1h 0\dm|1h 3\dm/.test(w[0]), `${seen.length} popups: ` + seen.map((x) => x.slice(0, 100)).join(' || '));
    await ctx.close();
  }
  // 4. phone clock set back 1 day while playing: nothing is paid, nothing is lost, no error
  {
    const { ctx, pg, errs } = await open();
    await playFarm(pg); await drain(pg);
    await pg.clock.runFor(11000); const t0 = (await stored(pg)).total;
    await pg.clock.setSystemTime(new Date(START.getTime() - 86400e3)); await setHidden(pg, true); await setHidden(pg, false); await pg.clock.runFor(12000);
    const t1 = (await stored(pg)).total;
    check('clock set back 1 day: no Welcome back, progress kept', welcomes(await drain(pg)).length === 0 && t1 >= t0, `${Math.round(t0)} -> ${Math.round(t1)}`);
    await pg.clock.setSystemTime(new Date(START.getTime() + 1000)); await pg.clock.runFor(1000);
    check('no page errors (clock set back)', errs.length === 0, errs.join('; ').slice(0, 200));
    await ctx.close();
  }
  // 5. midnight while playing: the daily challenges roll once
  {
    const { ctx, pg } = await open(base, new Date(2027, 0, 13, 23, 59, 20));
    await playFarm(pg); await dismissAll(pg); await pg.clock.runFor(31000);
    const a = (await stored(pg)).daily.day;
    await pg.clock.runFor(60000); await pg.clock.runFor(31000);
    const b = (await stored(pg)).daily.day;
    check('midnight: the day changes and new challenges are rolled', a !== b && !!b, `${a} -> ${b}`);
    await dismissAll(pg); await pg.clock.runFor(31000);
    check('and it stays rolled (once)', (await stored(pg)).daily.day === b);
    await ctx.close();
  }
  // 6. going to the background saves, and a hidden page keeps no timers running the game
  {
    const { ctx, pg } = await open();
    await playFarm(pg); await dismissAll(pg);
    const before = (await stored(pg)).lastSeen;
    await pg.clock.runFor(3000); await setHidden(pg, true); await pg.clock.runFor(200);
    const after = (await stored(pg)).lastSeen;
    check('hiding the page writes the save (lastSeen moves to now)', after > before, `${before} -> ${after}`);
    await ctx.close();
  }
  const fails = results.filter((r) => r.startsWith('FAIL'));
  const report = results.join('\n') + `\n${results.length - fails.length}/${results.length} passed`;
  if (fails.length) throw new Error(report);
  return report;
}
