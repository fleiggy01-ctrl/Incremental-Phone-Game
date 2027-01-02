// Cloud saves through Google Play Games (Android app only).
// The save is kept in the player's own Play Games account; it never reaches the studio.
// Everything here is a no-op in a browser or until Play Games is set up in the app.
import { PET_SKILL_MAX } from './data.js?v=91';
import { G, save, stopSaving, SAVE_KEY, IAP_KEY, LEDGER_MAX, recalc, sanitizePets } from './state.js?v=91';
import { isNative, platform } from './native.js?v=91';
import { mergeFair } from './fairsave.js?v=91';
import { mergeOrders } from './orderssave.js?v=91';
import { mergeTreats, mergePets } from './treatsave.js?v=91';

const C = typeof window !== 'undefined' ? window.Capacitor : null;
// Play Games is Android only: on iOS there is no cloud save (nothing offers it, nothing is called).
const plugin = () => (isNative && platform() === 'android' && C.Plugins && C.Plugins.PlayGamesSaves) || null;

const UPLOAD_EVERY_MS = 3 * 60 * 1000;
const RESTORED_FLAG = 'spudillion_cloud_restored';

export const cloud = {
  available: false,  // Play Games is set up in this build
  signedIn: false,
  busy: false,
  lastUpload: 0,     // ms timestamp of the last successful upload this session
  error: '',
  pending: false,    // waiting for the player to pick a save: nothing is uploaded meanwhile
};
let lastSent = '';
let ask = null;       // ui hook: ask(info, onCloud, onDevice)
let notify = null;    // ui hook: notify(message)
const listeners = [];
export const onCloudChange = (fn) => listeners.push(fn);
const changed = () => { for (const fn of listeners) fn(); };

// ---------- payload ----------
export function cloudPayload() {
  return JSON.stringify({ v: 1, at: Date.now(), save: G.s, iap: G.iap });
}
// Same content apart from timestamps: no need to upload again.
const fingerprint = () => JSON.stringify({ ...G.s, lastSeen: 0 }) + JSON.stringify(G.iap);

// How far along a save is, for "which save is further" (here and in Play Games' conflict rule, which
// keeps the save with the highest progress): Replants first, then the best farm, then potatoes picked
// since the last Replant. Commune potatoes don't count. Stays below 2^53, so the whole number Play Games
// stores (a long) can always tell two saves apart.
export function progressOf(s) {
  const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);
  if (!s || typeof s !== 'object') return 0;
  const home = s.co && s.co.active && s.co.other ? s.co.other : s;
  const farm = Math.min(999, Math.max(n(s.bestMap), n(home.unlockedMax)));
  return Math.floor(Math.min(1e6, n(s.replants)) * 1e9 + farm * 1e6 + Math.min(999999, Math.log10(1 + n(s.runTotal)) * 3000));
}

// Pets and Commune wins: [wins, pet levels added up, pet XP added up]. Breaks a tie when two saves are
// equally far along in farms (progressOf), so a save with more pet levels or wins is never treated as equal.
export function extrasOf(s) {
  const n = (v) => (Number.isFinite(+v) && +v > 0 ? +v : 0);
  if (!s || typeof s !== 'object') return [0, 0, 0];
  let lv = 0, xp = 0;
  for (const r of Object.values(s.pets && typeof s.pets === 'object' ? s.pets : {})) if (r && typeof r === 'object') { lv += Math.min(999, n(r.lvl)); xp += n(r.xp); }
  return [n(s.coWins), lv, xp];
}
const extrasAhead = (a, b) => { const x = extrasOf(a), y = extrasOf(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

export function parseCloud(text) {
  let p = null;
  try { p = JSON.parse(text); } catch (e) { return null; }
  if (!p || typeof p !== 'object' || !p.save || typeof p.save !== 'object') return null;
  const total = Number(p.save.total);
  return { at: Number(p.at) || 0, save: p.save, iap: p.iap && typeof p.iap === 'object' ? p.iap : null, total: Number.isFinite(total) ? total : 0, progress: progressOf(p.save) };
}

// Purchases are never lost by picking an older save: owned items and the list of
// credited Google orders from both sides are combined.
export function mergeIap(a, b) {
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  const union = (x, y) => [...new Set([...arr(x), ...arr(y)])].slice(-LEDGER_MAX);
  const adsOf = (o) => (o && o.ads && typeof o.ads.day === 'string' ? o.ads : { day: '', count: 0 });
  const aa = adsOf(a), ba = adsOf(b);
  const ads = aa.day === ba.day ? { day: aa.day, count: Math.max(+aa.count || 0, +ba.count || 0) } : (aa.day > ba.day ? aa : ba);
  return {
    owned: union(a && a.owned, b && b.owned),
    credited: union(a && a.credited, b && b.credited),
    firstUsed: union(a && a.firstUsed, b && b.firstUsed),
    passes: union(a && a.passes, b && b.passes).filter((x) => /^\d+:.+/.test(x)),   // Fair Passes ('season:order id') from both sides
    ads,
    synced: !!((a && a.synced) || (b && b.synced)),   // the store history was already read on this phone
  };
}

// The ledger to write when the player takes the cloud save: the union of both ledgers, minus the orders this phone paid out
// (coin packs, Spud Jars) that the chosen save was never credited for. The store reports its order history again at every launch,
// so each of those orders is paid once more, into the save the player chose, and then written into that save and the ledger (no
// second payment). Without this the ledger would hide the orders and the coins would be gone for good (SPUD-009).
// Only orders in this phone's save (G.s.paid, the newest 50) can be told apart; cosmetics and passes are not coins and stay owned.
export function iapPickingCloud(deviceIap, deviceSave, cloudSave, cloudIap) {
  const merged = mergeIap(deviceIap, cloudIap);
  const strs = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  const chosenPaid = new Set(strs(cloudSave && cloudSave.paid));
  const missing = new Set(strs(deviceSave && deviceSave.paid).filter((id) => !chosenPaid.has(id)));
  merged.credited = merged.credited.filter((id) => !missing.has(id));
  return merged;
}

// What to do with a cloud save found at launch.
//  'restore' - this phone has no game yet: load the cloud save straight away
//  'ask'     - the cloud save is further along than this phone: let the player choose
//  'keep'    - this phone is up to date (or ahead): keep it and upload it later
//  After "Reset all progress" on this phone, an older cloud save is never brought back: this phone's
//  fresh farm is kept and replaces it.
export function decide(cloudSave, hadLocalSave) {
  if (!cloudSave) return 'keep';
  if (G.s.resetAt && !(cloudSave.at > G.s.resetAt)) return 'keep';
  if (!hadLocalSave || (G.s.total === 0 && !G.s.seenIntro)) return cloudSave.total > 0 ? 'restore' : 'keep';
  const cp = cloudSave.progress ?? progressOf(cloudSave.save), lp = progressOf(G.s);
  return cp > lp || (cp === lp && extrasAhead(cloudSave.save, G.s)) ? 'ask' : 'keep';   // equal farms: more pets or Commune wins count as further along
}

// Writes the cloud save over this phone's save, then restarts the game on it.
export function applyCloud(cloudSave) {
  const iap = iapPickingCloud(G.iap, G.s, cloudSave.save, cloudSave.iap);
  // the Harvest Fair is time-bound, like a purchase: the cloud's farm replaces this one, but the Fair keeps the
  // higher Ribbons and every claim and earned look from both
  // Mysterious Pet Treats come from a purchase too: the most earned from both sides, and the pet upgrades of both
  // the Greengrocer's orders: whichever board changed later wins, and the day's Ribbon and coin caps are never loosened
  const save = { ...cloudSave.save, fair: mergeFair(G.s.fair, cloudSave.save.fair), orders: mergeOrders(G.s.orders, cloudSave.save.orders), treats: mergeTreats(G.s.treats, cloudSave.save.treats), pets: mergePets(cloudSave.save.pets, G.s.pets, PET_SKILL_MAX) };
  if (G.s.fairSummary && !save.fairSummary) save.fairSummary = G.s.fairSummary;
  stopSaving();
  try {
    localStorage.setItem(SAVE_KEY + '_bak', JSON.stringify(G.s));
    // The ledger first: it only ever grows (a union), so a death before the next write leaves this phone's own farm with a ledger that
    // knows more orders, never a cloud farm with a ledger that forgot some (which would pay those orders again).
    localStorage.setItem(IAP_KEY, JSON.stringify(iap));
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    sessionStorage.setItem(RESTORED_FLAG, '1');
  } catch (e) { /* storage blocked: nothing we can do */ }
  location.reload();
}

// ---------- talking to Play Games ----------
async function refreshStatus() {
  const p = plugin();
  if (!p) return;
  try {
    const r = await p.status();
    cloud.available = !!r.available;
    cloud.signedIn = !!r.signedIn;
  } catch (e) { cloud.available = false; cloud.signedIn = false; }
  changed();
}

export async function uploadNow(force = false) {
  const p = plugin();
  if (!p || !cloud.signedIn || cloud.pending || cloud.busy || !G.ready) return false;
  const fp = fingerprint();
  if (!force && fp === lastSent) return true;
  cloud.busy = true; changed();
  try {
    save();
    await p.save({ data: cloudPayload(), description: `${G.s.name}: ${Math.floor(G.s.total).toLocaleString('en')} potatoes`, progress: progressOf(G.s) });
    lastSent = fp;
    cloud.lastUpload = Date.now();
    cloud.error = '';
    return true;
  } catch (e) {
    cloud.error = 'Could not reach Google Play Games. Will try again later.';
    return false;
  } finally { cloud.busy = false; changed(); }
}

async function checkCloud(hadLocalSave) {
  const p = plugin();
  if (!p || !cloud.signedIn) return;
  let r;
  try { r = await p.load(); } catch (e) { cloud.error = 'Could not reach Google Play Games.'; changed(); return; }
  const cs = r && r.found ? parseCloud(r.data) : null;
  const what = decide(cs, hadLocalSave);
  if (cs && what !== 'restore') {
    G.s.fair = mergeFair(G.s.fair, cs.save.fair);
    G.s.orders = mergeOrders(G.s.orders, cs.save.orders);
    G.s.treats = mergeTreats(G.s.treats, cs.save.treats);
    G.s.pets = mergePets(G.s.pets, cs.save.pets, PET_SKILL_MAX);
    sanitizePets(); recalc();
  }   // keeping this phone's farm: still take the cloud's Fair claims and looks
  if (what === 'restore') { applyCloud(cs); return; }
  if (what === 'ask' && ask) {
    cloud.pending = true; changed();
    ask({ cloudTotal: cs.total, cloudAt: cs.at || r.modified || 0, deviceTotal: G.s.total },
      () => applyCloud(cs),
      () => { cloud.pending = false; uploadNow(true); });
    return;
  }
  uploadNow();
}

// Called from the Settings button.
export async function signInCloud() {
  const p = plugin();
  if (!p) return false;
  try { const r = await p.signIn(); cloud.signedIn = !!r.signedIn; } catch (e) { cloud.signedIn = false; }
  changed();
  if (cloud.signedIn) await checkCloud(true);
  return cloud.signedIn;
}

// hooks: { ask(info, useCloud, keepDevice), notify(message) }
export async function initCloud(hadLocalSave, hooks = {}) {
  ask = hooks.ask || null;
  notify = hooks.notify || null;
  try {
    if (sessionStorage.getItem(RESTORED_FLAG)) {
      sessionStorage.removeItem(RESTORED_FLAG);
      if (notify) notify('Cloud save loaded from Google Play Games.');
    }
  } catch (e) { /* ignore */ }
  if (!plugin()) return;
  await refreshStatus();
  if (!cloud.available) return;
  setInterval(() => uploadNow(), UPLOAD_EVERY_MS);
  await checkCloud(hadLocalSave);
}
