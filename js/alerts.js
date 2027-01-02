// Red "!" alerts on tabs whose selection changed since the player last looked.
// Each tab has a fingerprint of what it currently offers; the tab alerts while that fingerprint
// differs from the one saved when the player last had the tab open (G.s.seen).
import { LOOK_OPTS, PRESTIGE_SLOTS, SHOP, DATED_THEMES, productAvailable, dailyTheme, dailyItems } from './data.js?v=88';
import { G, isUnlocked, achState, calReady, ownsProduct, today, homeUnlocked } from './state.js?v=88';
import { houseTier } from './sprites.js?v=88';
import { shopNow } from './shop.js?v=88';
import { fairSig } from './fair.js?v=88';
import { ordersSig } from './orders.js?v=88';

// Me tab groups: which look slots each sub-tab holds.
export const ME_GROUPS = {
  farmer: ['body', 'skin', 'hair', 'hairColor'],
  clothes: ['hat', 'hatColor', 'shirt', 'pattern', 'overalls', 'length'],
  extras: ['extra', 'held', ...PRESTIGE_SLOTS.filter((s) => s !== 'pet')],   // pets are picked in the Pets menu
  costumes: ['outfit'],
  themes: ['theme'],
};
export const SHOP_TABS = ['coins', 'items', 'costumes', 'themes'];

// Short stable hash so the save stays small.
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
// Me: the options the player can wear in that group.
function meSig(group) {
  const out = [];
  for (const slot of ME_GROUPS[group]) {
    const opts = LOOK_OPTS[slot] || [];
    opts.forEach((o, i) => { const val = typeof o === 'string' && !o.startsWith('#') ? o : i; if (isUnlocked(slot, val)) out.push(`${slot}:${val}`); });
  }
  return hash(out.join(','));
}
// Shop: the timed offers on sale right now (everything else never changes).
function shopSig(tab, now) {
  if (tab === 'themes') return hash([(dailyTheme(now, ownsProduct) || {}).id, ...[...SHOP.seasons, ...DATED_THEMES].filter((p) => productAvailable(p.id, now)).map((p) => p.id)].join(','));
  if (tab === 'items') return hash(dailyItems(now, ownsProduct).map((p) => p.id).join(','));
  return 'fixed';
}
// Daily: a new set of challenges, or a reward ready to claim.
function dailySig() {
  const d = G.s.daily;
  return hash(`${d.day}|${d.tasks.map((t, i) => (!t.claimed && t.prog >= t.target ? i : '')).join('')}`);
}
export function signature(key) {
  const [area, tab] = key.split(':');
  if (area === 'me') return tab === 'house' ? `h${houseTier(homeUnlocked())}` : meSig(tab); // House: a new farmhouse upgrade
  if (area === 'shop') return shopSig(tab, shopNow());
  if (area === 'daily') return tab === 'ach' ? achSig() : tab === 'fair' ? hash(fairSig()) : tab === 'orders' ? hash(ordersSig()) : tab === 'gift' ? (calReady() ? 'gift' + today() : 'done') : dailySig();
  return '';
}
export const ALL_KEYS = [...Object.keys(ME_GROUPS).map((g) => `me:${g}`), 'me:house', ...SHOP_TABS.map((t) => `shop:${t}`), 'daily:today', 'daily:ach', 'daily:fair', 'daily:orders', 'daily:gift'];
// achievements: which ones are ready to claim
const achSig = () => hash(achState().filter((r) => r.done && !r.claimed).map((r) => r.a.id).join(','));

// First run with alerts (new players and older saves): treat everything as already seen.
export function initAlerts() {
  if (!G.s.seen || typeof G.s.seen !== 'object') G.s.seen = {};
  if (typeof G.s.seen.daily === 'string') { G.s.seen['daily:today'] = G.s.seen.daily; delete G.s.seen.daily; } // older saves
  for (const k of ALL_KEYS) if (typeof G.s.seen[k] !== 'string') G.s.seen[k] = signature(k);
}
export const hasAlert = (key) => !!G.s.seen && signature(key) !== G.s.seen[key];
export const anyAlert = (prefix) => ALL_KEYS.some((k) => k.startsWith(prefix) && hasAlert(k));
export function markSeen(key) { if (G.s.seen) G.s.seen[key] = signature(key); }
