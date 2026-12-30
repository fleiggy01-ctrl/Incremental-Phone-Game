// Usage: node tools/check-lang.mjs es   (or no argument for every language)
// Checks js/lang_<code>.js against tools/i18n-keys.json: every key translated, placeholders kept,
// and the farm-name builder (_adj, _noun, _map) works for every combination.
import { readFileSync } from 'node:fs';
const code = process.argv[2];
const root = new URL('../js/', import.meta.url).href;
const mod = await import(root + `lang_${code}.js?t=${Date.now()}`);
const T = mod[`LANG_${code.toUpperCase()}`];
if (!T) { console.log(`FAIL: js/lang_${code}.js must export const LANG_${code.toUpperCase()}`); process.exit(1); }
const keys = JSON.parse(readFileSync(new URL('i18n-keys.json', import.meta.url), 'utf8'));
const { ADJ, NOUN } = await import(root + 'data.js');
const marks = (s) => (s.match(/\{\d+\}|\[i\d+\]|<\/?\d+>/g) || []).sort().join(' ');
let bad = 0;
const missing = keys.filter((k) => typeof T[k] !== 'string' || !T[k].trim());
if (missing.length) { bad++; console.log(`MISSING ${missing.length} keys:`); for (const k of missing.slice(0, 60)) console.log('  ' + JSON.stringify(k)); if (missing.length > 60) console.log('  …'); }
for (const k of keys) {
  if (typeof T[k] !== 'string') continue;
  if (marks(k) !== marks(T[k])) { bad++; console.log(`PLACEHOLDERS differ: ${JSON.stringify(k)} -> ${JSON.stringify(T[k])}`); }
  const tags = T[k].match(/<(\d+)>[\s\S]*?<\/\1>/g) || [];
  if ((T[k].match(/<\d+>/g) || []).length !== tags.length) { bad++; console.log(`TAG pairs broken: ${JSON.stringify(T[k])}`); }
}
const extra = Object.keys(T).filter((k) => !k.startsWith('_') && !keys.includes(k));
if (extra.length) console.log(`note: ${extra.length} extra keys (not an error)`);
if (typeof T._map !== 'function' || !T._adj || !T._noun) { bad++; console.log('FAIL: needs _adj, _noun and _map'); }
else {
  for (const a of ADJ) for (const n of NOUN) {
    const r = T._map(T._adj[a] || a, T._noun[n] || n);
    if (typeof r !== 'string' || !r.trim() || /undefined|\[object/.test(r)) { bad++; console.log(`_map bad for ${a} ${n}: ${r}`); }
  }
  const miss = [...ADJ.filter((a) => !T._adj[a]), ...NOUN.filter((n) => !T._noun[n])];
  if (miss.length) { bad++; console.log('_adj/_noun missing: ' + miss.join(', ')); }
  console.log('sample farm names: ' + [['Mossy', 'Hollow'], ['Golden', 'Acres'], ['Starlit', 'Glen'], ['Thunder', 'Steppe']].map(([a, n]) => T._map(T._adj[a], T._noun[n])).join(' | '));
}
console.log(bad ? `FAILED (${bad} problems)` : `OK: ${keys.length} keys`);
process.exit(bad ? 1 : 0);
