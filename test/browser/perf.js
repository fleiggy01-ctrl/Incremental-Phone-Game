// Performance in HEADLESS CHROMIUM (software rendering, desktop CPU). These numbers are NOT phone numbers: they show regressions and
// leaks, not how the game feels on a device. Device, battery, thermal, crash and ANR rows stay MANUAL VERIFICATION REQUIRED (DEVICE-TEST.md).
//
//   PLAYWRIGHT_BROWSERS_PATH=/inner_container/opt/playwright node /projects/sandbox/qa/run-pw.cjs test/browser/perf.js
//   (serve the repository first:  python3 -m http.server 8123)
//   PERF_PARTS=start,frames,heap,long,offline   which parts to run (default all)
//   PERF_HEAP_MIN=10   minutes of real time for the heap part     PERF_SIM_MIN=30   minutes of simulated time for the long part
// Needs test/browser/midgame-save.json (a farm 15 save written by js/state.js: node test/browser/make-midgame.mjs).
async (page) => {
  const fs = require('fs');
  const browser = page.context().browser();
  const BASE = process.env.BASE || 'http://localhost:8123/index.html';
  const parts = (process.env.PERF_PARTS || 'start,frames,heap,long,offline').split(',');
  const saveText = JSON.parse(fs.readFileSync('test/browser/midgame-save.json', 'utf8')).save;
  const out = { note: 'headless Chromium, software rendering; not a device', chromium: browser.version(), node: process.version, date: new Date().toISOString(), build: null };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : null; };
  const r1 = (n) => (n === null ? null : Math.round(n * 10) / 10);

  async function open(ctxOpts = {}, withSave = true) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...ctxOpts });
    if (withSave) await ctx.addInitScript((s) => { if (!localStorage.getItem('spudillion_save_v1')) localStorage.setItem('spudillion_save_v1', s); }, saveText);
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
    return { ctx, pg, errs };
  }
  const dismiss = async (pg) => {   // welcome back, what's new, daily gift ...
    for (let i = 0; i < 8; i++) {
      if (!(await pg.evaluate(() => !document.getElementById('modal').hidden))) return;
      await pg.click('#modalcard button.big').catch(() => {}); await pg.waitForTimeout(300);
    }
  };
  const box = async (pg, sel) => pg.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }, sel);
  // rAF recorder: frame intervals in ms
  const startFrames = async (pg) => { await beginMetrics(pg); return pg.evaluate(() => {
    window.__f = { t: [], long: [] }; let last = performance.now();
    const loop = (n) => { window.__f.t.push(n - last); last = n; if (!window.__f.stop) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__f.long.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* not supported */ }
  }); };
  // Main-thread busy time from Chromium's own counters: rAF is pinned to the display rate in headless mode, so frame intervals alone
  // cannot show how much work a frame takes. busyPct = task time / wall time.
  let cdpM = null, m0 = null;
  const metrics = async () => Object.fromEntries((await cdpM.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const beginMetrics = async (pg) => { cdpM = await pg.context().newCDPSession(pg); await cdpM.send('Performance.enable'); m0 = { ...(await metrics()), wall: Date.now() }; };
  const endMetrics = async () => { const m = await metrics(), wall = (Date.now() - m0.wall) / 1000; return { busyPct: r1(100 * (m.TaskDuration - m0.TaskDuration) / wall), scriptPct: r1(100 * (m.ScriptDuration - m0.ScriptDuration) / wall), layoutPct: r1(100 * (m.LayoutDuration - m0.LayoutDuration) / wall) }; };
  const stopFrames = async (pg) => {
    const f = await pg.evaluate(() => { window.__f.stop = true; return window.__f; });
    const t = f.t.slice(2), busy = await endMetrics();
    return { ...busy, frames: t.length, meanMs: r1(t.reduce((a, b) => a + b, 0) / t.length), p50: r1(pct(t, 0.5)), p95: r1(pct(t, 0.95)), p99: r1(pct(t, 0.99)), maxMs: r1(Math.max(...t)), over20ms: `${r1(100 * t.filter((x) => x > 20).length / t.length)}%`, over33ms: `${r1(100 * t.filter((x) => x > 33.4).length / t.length)}%`, longTasks: f.long.length, longestTaskMs: f.long.length ? Math.max(...f.long) : 0 };
  };
  async function play(pg, ms, every = 300) {   // tap the field like a player
    const b = await box(pg, '#game'); const end = Date.now() + ms; let i = 0;
    while (Date.now() < end) { await pg.mouse.click(b.x + ((i * 37) % 120) - 60, b.y + ((i * 53) % 100) - 50); i++; await sleep(every); }
    return i;
  }

  // ---------- 1. cold start to interactive ----------
  if (parts.includes('start')) {
    const runs = [], warm = [];
    for (let i = 0; i < 5; i++) {
      const { ctx, pg, errs } = await open();
      await pg.goto(BASE, { waitUntil: 'commit' });
      await pg.waitForFunction(() => { const i = document.getElementById('play-img'); return i && i.getAttribute('src'); }, null, { polling: 'raf', timeout: 60000 });
      const t = await pg.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { titleReadyMs: performance.now(), dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd }; });
      const t1 = await pg.evaluate(() => new Promise((res) => { const s = performance.now(); document.getElementById('play').click(); const chk = () => (document.getElementById('title').classList.contains('hide') ? res(performance.now() - s) : setTimeout(chk, 10)); chk(); }));
      // the farm is interactive when a tap digs: wait for the modal queue and count a dig
      await sleep(500); out.build = await pg.evaluate(() => window.SPUD_BUILD);
      runs.push({ titleReadyMs: r1(t.titleReadyMs), domContentLoadedMs: r1(t.dcl), loadMs: r1(t.load), playToFarmMs: r1(t1), errors: errs.length });
      if (i === 0) {   // warm: same browser profile, files now in the HTTP cache
        for (let k = 0; k < 4; k++) {
          await pg.reload({ waitUntil: 'commit' });
          await pg.waitForFunction(() => { const i = document.getElementById('play-img'); return i && i.getAttribute('src'); }, null, { polling: 'raf', timeout: 60000 });
          warm.push(r1(await pg.evaluate(() => performance.now())));
        }
      }
      await ctx.close();
    }
    const med = (k) => r1(pct(runs.map((r) => r[k]), 0.5));
    out.coldStart = { runs, medianTitleReadyMs: med('titleReadyMs'), medianLoadMs: med('loadMs'), medianPlayToFarmMs: med('playToFarmMs'), warmReloadTitleReadyMs: warm, definition: 'title screen drawn (navigation start to #play-img src set); Play tap to farm visible. Local server, no network latency.' };
  }

  // ---------- 2. frame time: normal play, and the three pet games ----------
  if (parts.includes('frames')) {
    const { ctx, pg, errs } = await open();
    await pg.goto(BASE); await pg.waitForSelector('#play', { state: 'visible' }); await pg.click('#play'); await pg.waitForTimeout(1200); await dismiss(pg);
    await startFrames(pg); const taps = await play(pg, 20000); const normal = await stopFrames(pg);
    out.framesNormalPlay = { seconds: 20, taps, ...normal };
    await pg.click('#petbtn'); await pg.waitForTimeout(600);
    const n = await pg.evaluate(() => [...document.querySelectorAll('#petpanel button.buy')].filter((b) => b.offsetParent && b.textContent.trim() === 'Play').length);
    out.framesPetGames = [];
    for (let g = 0; g < Math.min(n, 3); g++) {
      if (!(await pg.evaluate(() => document.getElementById('petpanel').offsetParent !== null))) { await pg.click('#petbtn'); await pg.waitForTimeout(500); }
      await pg.evaluate((i) => [...document.querySelectorAll('#petpanel button.buy')].filter((b) => b.offsetParent && b.textContent.trim() === 'Play')[i].click(), g);
      await pg.waitForTimeout(1500); await dismiss(pg);
      await startFrames(pg);
      const b = await box(pg, '#game'); const end = Date.now() + 12000; let i = 0;
      while (Date.now() < end) { await pg.mouse.click(b.x + ((i * 61) % 200) - 100, b.y + ((i * 43) % 240) - 120); i++; await sleep(150); }
      const fr = await stopFrames(pg); out.framesPetGames.push({ game: g + 1, seconds: 12, ...fr });
      await pg.click('#miniquit').catch(() => {}); await pg.waitForTimeout(800); await dismiss(pg);
    }
    out.framesErrors = errs; await ctx.close();
  }

  // ---------- 3. JS heap over real time (with a forced GC before every reading, so growth is real retention) ----------
  if (parts.includes('heap')) {
    const mins = Number(process.env.PERF_HEAP_MIN || 10);
    const { ctx, pg, errs } = await open();
    await pg.goto(BASE); await pg.waitForSelector('#play', { state: 'visible' }); await pg.click('#play'); await pg.waitForTimeout(1200); await dismiss(pg);
    const cdp = await ctx.newCDPSession(pg); await cdp.send('HeapProfiler.enable');
    const reading = async (label) => { await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); const d = await cdp.send('Memory.getDOMCounters'); return { at: label, usedMB: r1(h.usedSize / 1048576), totalMB: r1(h.totalSize / 1048576), domNodes: d.nodes, listeners: d.jsEventListeners }; };
    const series = [await reading('0 min')];
    const marks = [1, 2, 5, 10, 15, 20].filter((m) => m <= mins);
    let elapsed = 0;
    for (const m of marks) {
      const target = m * 60000; const end = Date.now() + (target - elapsed);
      while (Date.now() < end) {
        await play(pg, Math.min(15000, end - Date.now()));
        // open and close a tab now and then, like a player
        const tab = ['upgrades', 'items', 'skills', 'maps', 'daily', 'me'][Math.floor(Math.random() * 6)];
        await pg.evaluate((t) => { const b = document.querySelector(`#tabs [data-tab="${t}"]`); if (b) b.click(); }, tab); await pg.waitForTimeout(400);
        await pg.evaluate(() => { const c = document.getElementById('sheetclose'); if (c && c.offsetParent) c.click(); }); await dismiss(pg);
      }
      elapsed = target; series.push(await reading(`${m} min`));
    }
    out.heap = { minutesRun: mins, series, growthMBFrom1To10min: series.length > 2 ? r1(series.at(-1).usedMB - series[1].usedMB) : null, errors: errs };
    await ctx.close();
  }

  // ---------- 4. long session on a fake clock: 30+ minutes of game time in a few minutes of real time ----------
  if (parts.includes('long')) {
    const mins = Number(process.env.PERF_SIM_MIN || 30);
    const { ctx, pg, errs } = await open({}, true);
    await pg.clock.install({ time: new Date('2027-01-12T08:00:00Z') });
    await pg.goto(BASE); await pg.clock.runFor(2000); await pg.waitForSelector('#play', { state: 'visible' }); await pg.click('#play'); await pg.clock.runFor(1500); await dismiss(pg);
    const cdp = await ctx.newCDPSession(pg); await cdp.send('HeapProfiler.enable');
    const reading = async (label) => { await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); const d = await cdp.send('Memory.getDOMCounters'); return { at: label, usedMB: r1(h.usedSize / 1048576), domNodes: d.nodes, listeners: d.jsEventListeners }; };
    const stat = () => pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('spudillion_save_v1') || '{}'); return { total: s.total, cash: s.cash, playTime: s.playTime, map: s.unlockedMax }; });
    const series = [{ ...(await reading('0 min')), ...(await stat()) }];
    const b = await box(pg, '#game'); const t0 = Date.now();
    for (let m = 1; m <= mins; m++) {
      for (let k = 0; k < 20; k++) { await pg.mouse.click(b.x + ((k * 37) % 120) - 60, b.y + ((k * 53) % 100) - 50); await pg.clock.runFor(3000); }   // 1 minute of game time, a tap every 3 s
      if (m % 5 === 0) { await dismiss(pg); series.push({ ...(await reading(`${m} min`)), ...(await stat()) }); }
    }
    const end = await pg.evaluate(() => JSON.parse(localStorage.getItem('spudillion_save_v1') || 'null'));
    out.longSession = { simulatedMinutes: mins, realSeconds: Math.round((Date.now() - t0) / 1000), series, saveStillReadable: !!(end && typeof end.total === 'number'), errors: errs, heapGrowthMB: r1(series.at(-1).usedMB - series[1].usedMB) };
    await ctx.close();
  }

  // ---------- 5. applyOffline speed for 7 and 30 days away (the game caps what it pays at 8 h + the Long Shift skill; the loop still runs) ----------
  if (parts.includes('offline')) {
    const { ctx, pg, errs } = await open();
    await pg.goto(BASE); await pg.waitForSelector('#play', { state: 'visible' }); await pg.click('#play'); await pg.waitForTimeout(1200); await dismiss(pg);
    out.offline = await pg.evaluate(async (v) => {
      const S = await import(`/js/state.js?v=${v}`); const res = {};
      for (const days of [1, 7, 30, 90]) {
        const times = [];
        for (let i = 0; i < 20; i++) { const now = Date.now(); S.G.s.lastSeen = now - days * 86400e3; S.G.s.maxNow = S.G.s.lastSeen; const t = performance.now(); const o = S.applyOffline(now); times.push(performance.now() - t); res[days] = o ? { paidSeconds: Math.round(o.elapsed), potatoes: o.amt } : null; }
        times.sort((a, b) => a - b); res[`${days}d ms (median of 20)`] = Math.round(times[10] * 100) / 100;
      }
      return res;
    }, await pg.evaluate(() => window.SPUD_BUILD));
    out.offlineErrors = errs; await ctx.close();
  }
  return JSON.stringify(out, null, 1);
}
