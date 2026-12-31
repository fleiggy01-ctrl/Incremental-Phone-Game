// Lists every in-app product with its type and price. Usage: node tools/products.mjs
// To create them in Google Play, use tools/play-products.mjs (or the "Play products" GitHub Action).
import { catalogue } from './catalogue.mjs';
const list = catalogue();
for (const p of list) console.log(`${p.id.padEnd(26)} ${p.type.padEnd(15)} A$${(p.cents / 100).toFixed(2).padEnd(6)} ${p.title}`);
console.log(`\n${list.length} products. RevenueCat entitlements to create (same id as the product): ${list.filter((p) => p.type === 'non-consumable').length}`);
