// Accessibility measurements in HEADLESS CHROMIUM at 390x844 (a 360 dp class phone): smallest touch targets on each screen, controls with no
// accessible name, and which accessibility features exist. Screen-reader behaviour (TalkBack) needs a phone: MANUAL VERIFICATION REQUIRED.
//   python3 -m http.server 8123 &   PLAYWRIGHT_BROWSERS_PATH=/inner_container/opt/playwright node /projects/sandbox/qa/run-pw.cjs test/browser/a11y.js
async (page) => {
  const fs = require('fs'); const browser = page.context().browser();
  const BASE = process.env.BASE || 'http://localhost:8123/index.html';
  const save = JSON.parse(fs.readFileSync('test/browser/midgame-save.json', 'utf8')).save;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript((s) => { if (!localStorage.getItem('spudillion_save_v1')) localStorage.setItem('spudillion_save_v1', s); }, save);
  const pg = await ctx.newPage();
  await pg.goto(BASE); await pg.waitForSelector('#play', { state: 'visible' });
  const out = { note: 'headless Chromium 390x844, CSS px (1 dp = 1 css px on Android)', screens: {} };
  const scan = (label) => pg.evaluate((label) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && e.offsetParent !== null; };
    const sel = 'button, a[href], input, select, textarea, [role=button], [onclick], summary, .buy, .tab, [data-tab]';
    const seen = new Set(), items = [];
    for (const e of document.querySelectorAll(sel)) {
      if (seen.has(e) || !vis(e)) continue; seen.add(e);
      // skip a control hidden behind a closed panel or under a modal that is not its own
      const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const name = (e.getAttribute('aria-label') || e.title || e.innerText || e.alt || '').trim();
      items.push({ id: e.id || '', cls: (e.className && e.className.toString ? e.className.toString() : '').slice(0, 30), text: name.slice(0, 22), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, named: !!name || !!e.querySelector('img[alt]:not([alt=""])') });
    }
    const small44 = items.filter((i) => i.w < 44 || i.h < 44), small48 = items.filter((i) => i.w < 48 || i.h < 48);
    const sorted = [...items].sort((a, b) => Math.min(a.w, a.h) - Math.min(b.w, b.h));
    return { label, controls: items.length, under44: small44.length, under48: small48.length, smallest: sorted.slice(0, 6).map((i) => `${i.id || i.cls || 'btn'} "${i.text}" ${i.w}x${i.h}`), unnamed: items.filter((i) => !i.named).map((i) => `${i.id || i.cls || 'btn'} ${i.w}x${i.h}`).slice(0, 8) };
  }, label);
  const modal = async () => { for (let i = 0; i < 8; i++) { if (!(await pg.evaluate(() => !document.getElementById('modal').hidden))) return; await pg.click('#modalcard button.big').catch(() => {}); await pg.waitForTimeout(250); } };
  out.screens.title = await scan('title');
  await pg.click('#play'); await pg.waitForTimeout(1500); await modal();
  out.screens.farm = await scan('farm');
  for (const tab of ['upgrades', 'items', 'skills', 'maps', 'daily', 'ranks', 'me']) {
    await pg.evaluate((t) => { const b = document.querySelector(`#tabs [data-tab="${t}"]`); if (b) b.click(); }, tab); await pg.waitForTimeout(500);
    out.screens['tab:' + tab] = await scan(tab);
    await pg.evaluate(() => document.getElementById('sheetclose').click()); await pg.waitForTimeout(250);
  }
  await pg.click('#settings'); await pg.waitForTimeout(500); out.screens.settings = await scan('settings'); await modal();
  await pg.evaluate(() => { const c = document.getElementById('sheetclose'); if (c && c.offsetParent) c.click(); }); await pg.waitForTimeout(250);
  await pg.click('#petbtn'); await pg.waitForTimeout(600); out.screens.pets = await scan('pets'); await pg.click('#petbtn').catch(() => {});
  // features
  out.features = await pg.evaluate(() => ({
    canvases: document.querySelectorAll('canvas').length, canvasesWithAria: [...document.querySelectorAll('canvas')].filter((c) => c.getAttribute('aria-label') || c.getAttribute('role') || c.getAttribute('aria-hidden')).map((c) => c.id || 'canvas'),   // (most are small decorative pixel icons; #game is the farm itself)
    liveRegions: document.querySelectorAll('[aria-live]').length, htmlLang: document.documentElement.lang,
    viewportMeta: (document.querySelector('meta[name=viewport]') || {}).content || null,
    modalRole: document.getElementById('modal').getAttribute('role') || null, modalAriaModal: document.getElementById('modal').getAttribute('aria-modal'),
    tapDelay: getComputedStyle(document.body).touchAction,
  }));
  const css = await (await fetch(BASE.replace('index.html', 'css/style.css'))).text();
  out.features.cssReducedMotionBlocks = (css.match(/prefers-reduced-motion/g) || []).length; out.features.cssHighContrastClass = /\.hc\b/.test(css);
  // (the text size setting, Settings > Text size: normal / large / larger, exists: js/ui.js applyTextSize sets --text to 1 / 1.15 / 1.3)
  await ctx.close();
  const all = Object.values(out.screens);
  out.summary = { screens: all.length, controlsMeasured: all.reduce((a, s) => a + s.controls, 0), under44dp: all.reduce((a, s) => a + s.under44, 0), under48dp: all.reduce((a, s) => a + s.under48, 0), unnamed: all.reduce((a, s) => a + s.unnamed.length, 0) };
  return JSON.stringify(out, null, 1);
}
