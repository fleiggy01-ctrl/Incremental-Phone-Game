// Writes every in-app product to store/play-products.csv for the Play Console's bulk import
// (Monetize > Products > In-app products > Import), and prints the RevenueCat entitlements to create.
// Usage: node tools/products.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
const D = await import('../js/data.js?v=' + Date.now());
const clean = (t) => String(t).replace(/[,;"\n]/g, ' ').replace(/\s+/g, ' ').trim();
const micros = (price) => Math.round(parseFloat(price.replace(/[^0-9.]/g, '')) * 1e6);
const rows = [];
const add = (id, title, desc, price) => rows.push([id, 'published', 'managed_by_android', 'false', `en_AU; ${clean(title).slice(0, 55)}; ${clean(desc).slice(0, 200)}`, 'true', micros(price), ''].join(','));
for (const p of D.SHOP.coinPacks) {
  add(p.id, `${p.coins} Skill Coins`, 'Skill Coins for the Skill Tree', p.price);
  add(D.firstId(p.id), `${p.coins} Skill Coins (first purchase)`, 'Skill Coins for the Skill Tree. 10% off your first purchase of this pack', p.firstPrice);
}
add(D.SHOP.jar.id, 'Spud Jar', 'Open the Spud Jar and keep the Skill Coins it has collected', D.SHOP.jar.price);
for (const p of D.COSMETIC_PRODUCTS) add(p.id, p.name, p.desc || `Cosmetic for your farmer: ${p.name}`, p.price);
const header = 'Product ID,Published State,Purchase Type,Auto Translate,Locale; Title; Description,Auto Fill Prices,Price,Pricing Template ID';
mkdirSync(new URL('../store/', import.meta.url), { recursive: true });
writeFileSync(new URL('../store/play-products.csv', import.meta.url), [header, ...rows].join('\n') + '\n');
console.log(`wrote store/play-products.csv: ${rows.length} products`);
console.log(`RevenueCat entitlements to create (same id as the product): ${D.COSMETIC_PRODUCTS.length}`);
