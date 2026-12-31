// Creates (or updates) Spudillion's in-app products in Google Play and puts them on sale, using the
// Google Play Developer API. Play Console stopped importing products from CSV files in May 2025, so this replaces that.
//
//   node tools/play-products.mjs                         show what would be created (no account needed)
//   node tools/play-products.mjs --only starter_pack,spud_jar
//   node tools/play-products.mjs --apply                 create or update them for real
//
// --apply needs a Google Cloud service account that has access to the app in Play Console, as JSON, in
// PLAY_SERVICE_ACCOUNT_JSON (or a file path in PLAY_SERVICE_ACCOUNT_FILE). See MONETIZATION.md > Setup.
// Prices: the list price in AUD (tax included, as the game shows it) is used for Australia; Google Play converts it
// to every other country with its own local pricing patterns. Running it again updates titles and prices.
import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';
const priceText = (c) => `A$${(c / 100).toFixed(2)}`;
import { catalogue } from './catalogue.mjs';

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const onlyArg = args.find((a) => a.startsWith('--only'));
const only = onlyArg ? (onlyArg.includes('=') ? onlyArg.split('=')[1] : args[args.indexOf(onlyArg) + 1] || '').split(',').map((s) => s.trim()).filter(Boolean) : null;
const LANG = process.env.PLAY_LANGUAGE || 'en-AU';   // the app's default store language in Play Console
const GST = 1.1;                                      // Australian prices include 10% GST
const PKG = JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8')).appId;
const API = process.env.PLAY_API_BASE || 'https://androidpublisher.googleapis.com/androidpublisher/v3';   // PLAY_API_BASE: for testing against a mock

let list = catalogue();
if (only) {
  const unknown = only.filter((id) => !list.some((p) => p.id === id));
  if (unknown.length) { console.error(`Unknown product id: ${unknown.join(', ')}`); process.exit(1); }
  list = list.filter((p) => only.includes(p.id));
}

const money = (currencyCode, amount) => { const units = Math.floor(amount), nanos = Math.round((amount - units) * 1e9); return { currencyCode, units: String(units), nanos }; };

if (!apply) {
  console.log(`Dry run for ${PKG} (${LANG}). Nothing is sent. Add --apply to create or update these in Google Play:\n`);
  for (const p of list) console.log(`  ${p.id.padEnd(24)} ${p.type.padEnd(15)} ${priceText(p.cents).padEnd(9)} ${p.title}\n  ${' '.repeat(24)} ${p.description}`);
  console.log(`\n${list.length} product${list.length === 1 ? '' : 's'}.`);
  process.exit(0);
}

// ---- Google sign-in with the service account (a signed JWT swapped for an access token) ----
function serviceAccount() {
  const raw = process.env.PLAY_SERVICE_ACCOUNT_JSON || (process.env.PLAY_SERVICE_ACCOUNT_FILE && readFileSync(process.env.PLAY_SERVICE_ACCOUNT_FILE, 'utf8'));
  if (!raw) { console.error('Set PLAY_SERVICE_ACCOUNT_JSON (or PLAY_SERVICE_ACCOUNT_FILE) to the service account key. See MONETIZATION.md.'); process.exit(1); }
  const sa = JSON.parse(raw);
  if (!sa.client_email || !sa.private_key) { console.error('That is not a service account key (no client_email / private_key).'); process.exit(1); }
  return sa;
}
async function accessToken(sa) {
  const b64u = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
  const now = Math.floor(Date.now() / 1000), aud = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const body = `${b64u({ alg: 'RS256', typ: 'JWT' })}.${b64u({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud, iat: now, exp: now + 3600 })}`;
  const jwt = `${body}.${createSign('RSA-SHA256').update(body).sign(sa.private_key, 'base64url')}`;
  const r = await fetch(aud, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const j = await r.json();
  if (!r.ok) throw new Error(`Google sign-in failed: ${j.error_description || j.error || r.status}`);
  return j.access_token;
}

const token = await accessToken(serviceAccount());
async function call(method, path, body) {
  const r = await fetch(`${API}${path}`, { method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  const j = text ? JSON.parse(text) : {};
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${(j.error && j.error.message) || text}`);
  return j;
}

// Local prices for every country from the AUD price (Google's converter takes the price before tax). Cached per price.
const converted = new Map();
async function prices(cents) {
  if (!converted.has(cents)) converted.set(cents, await call('POST', `/applications/${PKG}/pricing:convertRegionPrices`, { price: money('AUD', cents / 100 / GST) }));
  return converted.get(cents);
}

let ok = 0;
for (const p of list) {
  try {
    const c = await prices(p.cents);
    const regional = Object.values(c.convertedRegionPrices || {}).map((r) => ({ regionCode: r.regionCode, price: r.regionCode === 'AU' ? money('AUD', p.cents / 100) : r.price, availability: 'AVAILABLE' }));
    if (!regional.some((r) => r.regionCode === 'AU')) regional.push({ regionCode: 'AU', price: money('AUD', p.cents / 100), availability: 'AVAILABLE' });
    const product = {
      packageName: PKG, productId: p.id,
      listings: [{ languageCode: LANG, title: p.title, description: p.description }],
      purchaseOptions: [{
        purchaseOptionId: 'default',
        buyOption: { legacyCompatible: true, multiQuantityEnabled: false },
        regionalPricingAndAvailabilityConfigs: regional,
        newRegionsConfig: { usdPrice: c.convertedOtherRegionsPrice.usdPrice, eurPrice: c.convertedOtherRegionsPrice.eurPrice, availability: 'AVAILABLE' },
      }],
    };
    const q = new URLSearchParams({ allowMissing: 'true', updateMask: 'listings,purchaseOptions', 'regionsVersion.version': c.regionVersion.version });
    await call('PATCH', `/applications/${PKG}/onetimeproducts/${p.id}?${q}`, product);
    await call('POST', `/applications/${PKG}/oneTimeProducts/${p.id}/purchaseOptions:batchUpdateStates`,
      { requests: [{ activatePurchaseOptionRequest: { packageName: PKG, productId: p.id, purchaseOptionId: 'default' } }] });
    console.log(`  ✓ ${p.id} (${priceText(p.cents)}, ${regional.length} countries) is on sale`);
    ok++;
  } catch (e) {
    console.log(`  ✗ ${p.id}: ${e.message}`);
  }
}
console.log(`\n${ok} of ${list.length} products created or updated in Google Play.`);
if (ok < list.length) process.exit(1);
