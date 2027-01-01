// Every in-app product, in one list: used by tools/products.mjs (summary) and tools/play-products.mjs (creates the
// products in Google Play). type: 'consumable' (coin packs, Spud Jar) or 'non-consumable' (kept forever).
// title is at most 55 characters and description at most 200 (Google Play's limits).
import { SHOP, firstId, COSMETIC_PRODUCTS, FAIR, treatsPerSeason } from '../js/data.js';

const cents = (price) => Math.round(parseFloat(String(price).replace(/[^0-9.]/g, '')) * 100);
const clip = (t, n) => (t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…');

export function catalogue() {
  const out = [];
  for (const p of SHOP.coinPacks) {
    const name = `${p.coins} Skill Coins`;
    out.push({ id: p.id, type: 'consumable', cents: cents(p.price), title: name, description: `${name}${p.bonus ? ` (+${p.bonus}% bonus)` : ''} for the Skill Tree.` });
    out.push({ id: firstId(p.id), type: 'consumable', cents: cents(p.firstPrice), title: `${name} (first purchase)`, description: `${name} for the Skill Tree, 10% off the first time you buy this pack.` });
  }
  out.push({ id: SHOP.jar.id, type: 'consumable', cents: cents(SHOP.jar.price), title: 'Spud Jar',
    description: `Opens the jar of Skill Coins you saved up while playing (it opens at ${SHOP.jar.min}). Each new jar holds more.` });
  out.push({ id: FAIR.passId, type: 'consumable', cents: cents(FAIR.price), title: `${FAIR.passName} (one season)`,
    description: `Unlocks the ${FAIR.passName} row of the ${FAIR.name} for the 4-week season: extra Skill Coins on every tier, 3 exclusive season looks and ${treatsPerSeason()} Mysterious Pet Treats. Buy it any time in the season.` });
  for (const p of COSMETIC_PRODUCTS) out.push({ id: p.id, type: 'non-consumable', cents: cents(p.price), title: clip(p.name, 55), description: clip(p.desc || `Cosmetic for your farmer: ${p.name}.`, 200) });
  for (const p of out) {
    if (!/^[a-z0-9][a-z0-9_.]*$/.test(p.id)) throw new Error(`bad product id ${p.id}`);
    if (!(p.cents > 0)) throw new Error(`${p.id}: no price`);
  }
  if (new Set(out.map((p) => p.id)).size !== out.length) throw new Error('duplicate product ids');
  return out;
}
