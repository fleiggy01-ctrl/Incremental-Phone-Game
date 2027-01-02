// Save integrity: crash windows between writes, damaged saves, odd values, migrations, a newer save in an older build, size.
// Node only (a fake localStorage that can die or run out of room). Run: node test/save-test.mjs
import assert from 'node:assert/strict';
import { rng } from '../js/util.js?v=91';

// ---- a localStorage that can "lose the process" after N writes, or run out of room ----
const mem = new Map();
let writes = 0, dieAfter = Infinity, quota = Infinity;
const used = () => { let n = 0; for (const [k, v] of mem) n += k.length + v.length; return n; };
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem(k, v) {
    if (writes >= dieAfter) throw new Error('process died');           // nothing after this point reaches the disk
    v = String(v);
    if (used() - (mem.has(k) ? k.length + mem.get(k).length : 0) + k.length + v.length > quota) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
    writes++; mem.set(k, v);
  },
  removeItem(k) { mem.delete(k); },
};
const dieAt = (n) => { writes = 0; dieAfter = n; };
const live = () => { dieAfter = Infinity; quota = Infinity; };

const S = await import('../js/state.js?v=91');
const { G, newState, save, load, recalc, tick, autosaves, SAVE_KEY, IAP_KEY, exportCode, readCode, replaceSave, resetSave } = S;
const AUTO = SAVE_KEY + '_auto', BAK = SAVE_KEY + '_bak', NEWER = SAVE_KEY + '_newer';
const reset = () => { live(); mem.clear(); G.ready = false; G.restoredFrom = undefined; G.saveLost = undefined; G.newerSave = undefined; G.saveFails = 0; };
const boot = (build = 89) => { const had = load(build); return had; };
const stored = () => JSON.parse(mem.get(SAVE_KEY));

// a farm with something in most places
function richFarm(total = 5e6) {
  reset(); boot(); const s = G.s;
  s.name = 'Tester'; s.tut = 99; s.seenIntro = true; s.total = total; s.runTotal = total; s.cash = 12345; s.coins = 77; s.unlockedMax = 8; s.bestMap = 8; s.map = 3;
  s.upg.basket = 4; s.tools.vacuum = 3; s.skills.f3 = 2; s.seeds = 5; s.replants = 1; s.playTime = 9999;
  s.maps[0] = { picked: 100, clears: 3 }; s.pets.cat = { xp: 500, lvl: 6, sk: {}, name: 'Tom', renames: 0 };
  recalc(); return s;
}

// ---- 1. a write that dies leaves the last good save ----
{
  const s = richFarm(1000); save();                      // good save #1 (also the first autosave)
  const before = mem.get(SAVE_KEY);
  s.total = 2000; s.runTotal = 2000;
  dieAt(0); save();                                      // dies before the main write
  assert.equal(mem.get(SAVE_KEY), before, 'a failed write changes nothing');
  live(); boot(); assert.equal(G.s.total, 1000, 'restart loads the last good save');
  assert.equal(G.saveLost, undefined); assert.equal(G.restoredFrom, undefined);
  // dies between the main write and the autosave: the main save is the new one, autosaves the older good one
  G.s.total = 3000; G.s.runTotal = 3000; G.s.lastSeen = Date.now();
  dieAt(1); save(); live();
  assert.equal(stored().total, 3000, 'main write landed');
  boot(); assert.equal(G.s.total, 3000);
  // three failed saves in a row tell the player once
  let told = 0; G.listeners.push((t) => { if (t === 'savefail') told++; });
  dieAt(0); for (let i = 0; i < 6; i++) save(); live();
  assert.equal(told, 1, 'save failure is announced once');
  G.listeners.pop();
}

// ---- 2. a torn (truncated) save: every cut point loads without throwing, from the newest readable copy ----
{
  const s = richFarm(1000); save();                      // autosave A (total 1000)
  s.total = 4000; s.runTotal = 4000; save();             // main = 4000 (autosave unchanged: 10 min rule)
  const full = mem.get(SAVE_KEY);
  let fromAuto = 0, parsedAsSave = 0;
  for (let cut = 0; cut < full.length; cut += 97) {
    mem.set(SAVE_KEY, full.slice(0, cut)); G.restoredFrom = undefined; G.saveLost = undefined;
    assert.doesNotThrow(() => load(89), `cut ${cut}`);
    if (G.restoredFrom) { fromAuto++; assert.equal(G.s.total, 1000, 'the autosave is used'); }
    else if (G.s.total === 4000) parsedAsSave++;
    if (cut > 0) assert.equal(mem.get(BAK), full.slice(0, cut), 'the damaged save is kept');
    else assert.ok(G.restoredFrom, 'a save cut down to nothing is restored from the autosave, not treated as a first launch');
    assert.ok(Number.isFinite(G.s.cash) && G.s.unlockedMax >= 0);
  }
  assert.ok(fromAuto > 10 && parsedAsSave === 0, `torn saves are restored (${fromAuto}), none passes as good (${parsedAsSave})`);
  // the torn save plus unreadable autosaves: a new farm, but the torn text is still there
  mem.set(SAVE_KEY, full.slice(0, 50)); mem.set(AUTO, '[{"t":1,"s":"{nope"},{"t":2,"s":"{"}]'); G.restoredFrom = undefined;
  load(89); assert.equal(G.saveLost, true); assert.equal(G.s.total, 0); assert.equal(mem.get(BAK), full.slice(0, 50));
  // garbage in the autosave list itself
  for (const bad of ['not json', '{"a":1}', 'null', '[1,2,"x",{"t":"x","s":5}]']) { mem.set(AUTO, bad); mem.set(SAVE_KEY, '{'); G.saveLost = undefined; assert.doesNotThrow(() => load(89), bad); assert.equal(G.saveLost, true); }
}

// a main key that went missing while the autosaves are still there
{
  richFarm(1000); save(); mem.delete(SAVE_KEY); mem.delete(BAK);
  assert.equal(load(89), true); assert.ok(G.restoredFrom); assert.equal(G.s.total, 1000);
  resetSave(); assert.equal(mem.has(AUTO), false, 'Reset all progress clears the autosaves, so a reset farm is not "restored"');
  G.ready = false; mem.delete(SAVE_KEY); G.restoredFrom = undefined; assert.equal(load(89), false, 'after a reset there is nothing to restore');
}

// ---- 3. crash windows of the other writers: replaceSave, cloud-style replace, Reset ----
{
  const s = richFarm(1000); save();
  const code = exportCode(); const other = readCode(code); other.total = 9e9; other.runTotal = 9e9;
  dieAt(0); assert.equal(replaceSave(other), false, 'a failed replace says so'); live();
  boot(); assert.equal(G.s.total, 1000, 'the old farm is untouched');
  boot(); assert.ok(replaceSave(other)); assert.equal(G.ready, false, 'nothing overwrites the new save before reload');
  assert.ok(autosaves().some((a) => JSON.parse(a.s).total === 1000), 'the farm that was replaced is in the autosaves (undo)');
  dieAt(1); boot(); replaceSave(other); live();            // dies after the undo copy, before the replacement
  boot(); assert.ok(G.s.total === 1000 || G.s.total === 9e9, 'either farm, never a mix');
  assert.equal(readCode('SPUD1:@@@'), null); assert.equal(readCode('hello'), null); assert.equal(readCode('SPUD1:' + Buffer.from('[1]').toString('base64')), null);
}

// ---- 4. odd values: random damage never throws, stays finite, and one more save/load changes nothing ----
{
  const s = richFarm(8e9); save();
  const base = JSON.parse(mem.get(SAVE_KEY));
  const junk = [null, 'abc', '', -5, 1e400, NaN, {}, [], [1, 2], true, 'NaN', '1e999', -1e308, 9e99, { x: 1 }, '__proto__'];
  const paths = (o, p = []) => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? [[...p, k], ...paths(v, [...p, k])] : [[...p, k]]));
  const all = paths(base);
  const r = rng(12345);
  let runs = 0;
  for (let i = 0; i < 400; i++) {
    const p = JSON.parse(JSON.stringify(base));
    for (let m = 0; m < 1 + Math.floor(r() * 4); m++) {
      const path = all[Math.floor(r() * all.length)]; let o = p;
      for (const k of path.slice(0, -1)) { if (!o[k] || typeof o[k] !== 'object') break; o = o[k]; }
      if (o && typeof o === 'object') { const v = junk[Math.floor(r() * junk.length)]; o[path.at(-1)] = v; }
    }
    mem.set(SAVE_KEY, JSON.stringify(p).replace(/1e400/g, '1e400')); reset2(); 
    try { load(89); for (let t = 0; t < 30; t++) tick(0.25); save(); } catch (e) { assert.fail(`damaged save #${i} threw: ${e.stack}`); }
    for (const k of ['cash', 'coins', 'total', 'runTotal', 'unlockedMax', 'map', 'playTime']) assert.ok(Number.isFinite(G.s[k]) && G.s[k] >= 0, `#${i}: ${k} = ${G.s[k]}`);
    assert.ok(Number.isFinite(G.st.toolRate) && Number.isFinite(G.st.capacity), `#${i}: stats finite`);
    // loading what was just written gives the same farm (validate and migrate are idempotent)
    load(89); save(); const a = mem.get(SAVE_KEY); load(89); save(); const b = mem.get(SAVE_KEY);   // (the first load settles values the game derives later, like bestMap)
    const strip = (t) => { const o = JSON.parse(t); o.lastSeen = 0; o.maxNow = 0; return o; };
    const A = strip(a), B = strip(b), diff = Object.keys({ ...A, ...B }).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k]));
    assert.deepEqual(diff, [], `#${i}: save/load/save is stable (changed: ${diff.map((k) => `${k} ${JSON.stringify(A[k])} -> ${JSON.stringify(B[k])}`).join('; ').slice(0, 300)})`);
    runs++;
  }
  function reset2() { live(); G.restoredFrom = undefined; G.saveLost = undefined; G.ready = false; }
  console.log(`  ${runs} randomly damaged saves loaded and ran`);
}

// ---- 5. migrations from older saves ----
{
  reset();
  // a save from before Replant, the guided start and the story log
  mem.set(SAVE_KEY, JSON.stringify({ look: { skin: 1 }, total: 5000, taps: 40, unlockedMax: 2, cash: 10, settings: { sound: false }, daily: {} }));
  load(89);
  assert.equal(G.s.runTotal, 5000, 'first run total'); assert.equal(G.s.tut, 99, 'existing players skip the guided start');
  assert.equal(G.s.settings.muted, true, 'old sound off becomes muted'); assert.equal(G.s.settings.sound, undefined);
  assert.ok(G.s.story && typeof G.s.story === 'object', 'the story log exists');
  // a brand new player's empty save
  mem.set(SAVE_KEY, JSON.stringify({ look: {} })); load(89); assert.equal(G.s.tut, 0, 'no taps: the guided start still runs');
  // the oldest thing we could see: only a name
  mem.set(SAVE_KEY, JSON.stringify({ look: {}, name: 'Old' })); assert.doesNotThrow(() => load(89));
}

// ---- 6. an older build opening a newer save (cloud restore, save code, sideload) ----
{
  richFarm(1000); save();
  const future = { ...stored(), seenBuild: 200, futureThing: { keep: 'me' }, fair: { ...stored().fair, futureField: 7 } };
  mem.set(SAVE_KEY, JSON.stringify(future));
  load(89);
  assert.equal(G.newerSave, 200, 'noticed');
  assert.equal(mem.get(NEWER), JSON.stringify(future), 'the newer save is copied before this build can rewrite it');
  assert.deepEqual(G.s.futureThing, { keep: 'me' }, 'unknown top-level data survives a save');
  assert.equal(G.s.seenBuild, 200, 'the newer build number is not lowered');
  save(); assert.equal(stored().futureThing.keep, 'me');
  // a second start does not replace the copy with the already-rewritten save
  load(89); assert.equal(mem.get(NEWER), JSON.stringify(future), 'the first copy is kept');
  // a build that is not older never makes a copy
  mem.delete(NEWER); mem.set(SAVE_KEY, JSON.stringify({ ...future, seenBuild: 88 })); load(89); assert.equal(mem.has(NEWER), false); assert.equal(G.newerSave, undefined);
  mem.set(SAVE_KEY, JSON.stringify({ ...future, seenBuild: 87 })); load(89); assert.equal(mem.has(NEWER), false);
  // no build passed (tests, old callers): never treated as newer
  mem.set(SAVE_KEY, JSON.stringify(future)); mem.delete(NEWER); load(); assert.equal(mem.has(NEWER), false);
}

// ---- 7. size: the whole save is small, and running out of room never loses the save that is there ----
{
  const s = richFarm(1e60); s.unlockedMax = 299; s.bestMap = 299; s.map = 299;
  for (let i = 0; i <= 299; i++) s.maps[i] = { picked: 1e9, clears: 50 };
  for (const v of ['cat', 'dog']) s.pets[v] = { xp: 1e9, lvl: 999, sk: {}, name: 'Aaaaaaaaaaaaaaaa', renames: 3 };
  G.ready = true; live(); mem.clear(); save(); save();
  const size = mem.get(SAVE_KEY).length;
  assert.ok(size < 60000, `a farm at farm 300 is ${size} characters`);
  // localStorage is about 5,000,000 characters per origin; the save, 3 autosaves and the damaged-save copy together use:
  const all = size * 5 + 2000;
  assert.ok(all < 5e6 * 0.1, `all copies use ${all} characters (under 10% of the room)`);
  console.log(`  farm 300 save: ${size} characters; with 3 autosaves and the damaged-save copy about ${all}`);
  // when storage is nearly full the main save fails to write but the old one stays readable
  // (the autosave copies and the backup give way first, so "nearly full" means: not even the save alone fits next to the other keys)
  const before = mem.get(SAVE_KEY); mem.delete(AUTO); mem.delete(BAK); quota = used() - 50; G.s.total += 1; save(); live();
  assert.equal(mem.get(SAVE_KEY), before); boot();
}

// ---- 8. storage full of autosave copies and the backup: the copies give way, the main save is written (PL-SPUD-009b, from Eggstillion F6) ----
{
  const s = richFarm(); G.ready = true; live(); mem.clear();
  save(); const json = JSON.stringify(G.s);
  mem.set(AUTO, JSON.stringify([1, 2, 3].map((t) => ({ t, s: json })))); mem.set(BAK, json);
  assert.ok(mem.has(AUTO) && mem.has(BAK), 'the copies exist');
  // room for the main save alone, not for the save plus its copies: a growing farm no longer fits next to them
  G.s.total += 5; G.s.coins = 99999;
  const need = JSON.stringify(G.s).length + SAVE_KEY.length;
  const others = () => { let n = 0; for (const [k, v] of mem) if (k !== SAVE_KEY) n += k.length + v.length; return n; };
  quota = others() + need - 5000;   // the main save only fits if the copies give way
  assert.equal(save(), true, 'the main save is written after the copies are dropped');
  assert.equal(stored().coins, 99999, 'the new save is what is stored');
  assert.equal(G.saveFails, 0, 'no failure is counted');
  assert.equal(mem.has(BAK), false, 'the backup gave way');
  // with no room even then, the old save stays and the failure is reported
  quota = 100; G.s.total += 1; assert.equal(save(), false); assert.equal(stored().coins, 99999); live();
}
console.log('save OK');
