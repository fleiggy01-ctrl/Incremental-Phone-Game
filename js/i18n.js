// Translations. The game is written in English; this module translates what's on screen.
// Every piece of visible text is turned into a key: numbers become {0}, {1}… and game names
// (farms, tools, items…) become {0}… too, so "Now picking at Sunny Meadow" and "Now picking at
// Frostbite Hills" share one key. Keys are looked up in the language's table (js/lang.js);
// anything missing stays in English, so the game never shows a blank.
// Text split by <b> and similar tags is translated as a whole, with the tags kept in place.
import { LANG_TABLES } from './lang.js?v=68';

export const LANGS = [
  ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'], ['id', 'Bahasa Indonesia'],
  ['ru', 'Русский'], ['hi', 'हिन्दी'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '简体中文'],
];
const CODES = new Set(LANGS.map(([c]) => c));
let lang = 'en', table = null;
export const currentLang = () => lang;
// 'auto' follows the phone's language
export function pickLang(setting) {
  let l = setting && setting !== 'auto' ? setting : (navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!CODES.has(l)) l = 'en';
  lang = l;
  table = l === 'en' ? null : LANG_TABLES[l] || null;
  if (table) addPlurals(table);
  document.documentElement.lang = l;
  document.documentElement.classList.toggle('nonlatin', ['ru', 'hi', 'ja', 'ko', 'zh'].includes(l));
  document.documentElement.classList.toggle('cjk', ['ja', 'ko', 'zh'].includes(l));
  return l;
}

// Keys written as "Seed Potato{2}" (an English plural ending passed in as a value) also cover the
// finished English forms "Seed Potato", "Seed Potatos"/"Seed Potatoes", which is what the screen
// shows. The translation's placeholder becomes the language's own plural ending (_pl, e.g. 's'
// in Spanish and Portuguese) or nothing.
function addPlurals(tb) {
  if (tb._plurals) return;
  tb._plurals = true;
  for (const key of Object.keys(tb)) {
    const m = key.match(/\p{L}\{(\d+)\}/u);
    if (!m || typeof tb[key] !== 'string') continue;
    const k = +m[1];
    const shift = (s) => s.replace(/\{(\d+)\}/g, (all, i) => (+i > k ? `{${i - 1}}` : all));
    for (const end of ['', 's', 'es']) {
      const nk = shift(key.replace(`{${k}}`, end));
      if (!(nk in tb)) tb[nk] = shift(tb[key].replace(`{${k}}`, end ? tb._pl || '' : '')).replace(/ {2,}/g, ' ');
    }
  }
}

// ---------- keys ----------
// numbers: 1,000  3.10K  $20  +5  x2  50%  12s  3h  4.5  #3  (with their units)
const NUM = /(?<![\p{L}\d.])[+\-−]?(?:A?\$|[vx×#])?\d+(?:,\d{3})*(?:\.\d+)*(?:K|M|B|T|Qa|Qi|Sx|Sp|Oc|No|Dc)?(?:%|s|m|h|d)?(?![\p{L}\d])/gu;
let NAMES = [], NAME_RE = null;
// Game names that appear inside sentences (farm, tool, item and theme names). Longest first.
export function setNames(list) {
  NAMES = [...new Set(list.filter((n) => n && n.length > 2))].sort((a, b) => b.length - a.length);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  NAME_RE = NAMES.length ? new RegExp(`(?<![\\p{L}])(?:${NAMES.map(esc).join('|')})(?![\\p{L}])`, 'gu') : null;
}
// "Unlocks at 3.10K potatoes picked" -> { key: 'Unlocks at {0} potatoes picked', vals: ['3.10K'] }
function keyOf(text) {
  const vals = [];
  const put = (m) => { vals.push(m); return `{${vals.length - 1}}`; };
  let k = text;
  if (NAME_RE) k = k.replace(NAME_RE, (m) => (m === text.trim() ? m : put(m)));
  if (MAP_IN) k = k.replace(MAP_IN, (m) => (m === text.trim() ? m : put(m)));
  // tag and icon markers (<0>, </0>, [i0]) and placeholders are left alone
  k = k.replace(/(<\/?\d+>|\[i\d+\]|\{\d+\})|([^<[{]+|[<[{])/g, (seg, mark) => (mark ? seg : seg.replace(NUM, put)));
  // renumber placeholders in order of appearance
  const order = [];
  k = k.replace(/\{(\d+)\}/g, (_, i) => { order.push(vals[+i]); return `{${order.length - 1}}`; });
  return { key: k, vals: order };
}
// A name or number value inside a sentence: names are translated on their own.
// Generated farm names ("Misty Glen", "Golden Ridge III"): each language table can give
// _adj and _noun word lists and an _map(adj, noun) pattern.
let MAP_RE = null, MAP_IN = null;
export function setMapWords(adj, noun) {
  const body = `(${adj.join('|')}) (${noun.join('|')})( [IVX]+)?`;
  MAP_RE = new RegExp(`^${body}$`);
  MAP_IN = new RegExp(`(?<![\\p{L}])${body}(?![\\p{L}])`, 'gu');
}
function mapName(v) {
  const m = table && table._map && MAP_RE && v.match(MAP_RE);
  if (!m) return null;
  return table._map(table._adj[m[1]] || m[1], table._noun[m[2]] || m[2]) + (m[3] || '');
}
// Times inside text ("12s", "+60s", "3h") use the language's own units (the table's _time).
const TIME = /^([+\-]?)(\d+(?:\.\d+)?)([hmsd])$/;
function timeVal(v) {
  const m = table && table._time && v.match(TIME);
  return m && table._time[m[3]] ? m[1] + table._time[m[3]].replace('{0}', m[2]) : null;
}
// Numbers inside text use the language's own punctuation (the table's _num): "3,20K" and "1.750"
// in German, "1 750" in Russian. Versions ("v1.0.0") and ranks ("#3") are left alone.
function localNum(v) {
  const n = table && table._num;
  if (!n || !/^[+\-−]?(?:A?\$|[x×])?\d/.test(v)) return v;
  return v.replace(/\d[\d.,]*\d/g, (m) => m.replace(/[.,]/g, (c) => (c === '.' ? n.dec : n.group)));
}
const fillVal = (v) => (table && (table[v] || mapName(v) || localNum(timeVal(v) || v))) || v;
function fill(tpl, vals) { return tpl.replace(/\{(\d+)\}/g, (_, i) => (vals[+i] != null ? fillVal(vals[+i]) : '')); }

// Loose match: the same words with icon and tag markers numbered differently, or bold missing.
// Some keys were written from the source, where icons and <b> tags are counted apart; on screen
// they share one count ("[i0] … <1>{0}</1>."). The translation's markers are renumbered to the
// screen's by their order; if the table has no bold, the text is still translated.
const canon = (k) => {
  const icons = [], tags = [];
  const c = k.replace(/\[i(\d+)\]|<(\/?)(\d+)>/g, (m, ic, close, tg) => { if (ic != null) { icons.push(+ic); return '[i]'; } if (!close) tags.push(+tg); return ''; })
    .replace(/\s+/g, ' ').replace(/ ([.,!?:;])/g, '$1').trim();
  return { c, icons, tags };
};
const looseIndex = new WeakMap();
function looseMatch(key) {
  let idx = looseIndex.get(table);
  if (!idx) {
    idx = new Map();
    for (const k of Object.keys(table)) if (!k.startsWith('_') && typeof table[k] === 'string') { const c = canon(k).c; if (!idx.has(c)) idx.set(c, k); }
    looseIndex.set(table, idx);
  }
  const rk = canon(key), src = idx.get(rk.c);
  if (!src) return null;
  const sk = canon(src);
  const iconTo = new Map(sk.icons.map((n, i) => [n, rk.icons[i]])), tagTo = new Map(sk.tags.map((n, i) => [n, rk.tags[i]]));
  return table[src].replace(/\[i(\d+)\]|<(\/?)(\d+)>/g, (m, ic, close, tg) => {
    if (ic != null) return iconTo.get(+ic) != null ? `[i${iconTo.get(+ic)}]` : '';
    const to = tagTo.get(+tg);
    return to != null ? `<${close}${to}>` : '';
  });
}

// Translate one string (for canvas text and code). Returns English if there's no translation.
export function t(text) {
  if (!table || !text) return text;
  const lead = text.match(/^\s*/)[0], tail = text.match(/\s*$/)[0], core = text.trim();
  if (!core) return text;
  if (table[core]) return lead + table[core] + tail;
  const mn = mapName(core);
  if (mn) return lead + mn + tail;
  const { key, vals } = keyOf(core);
  if (table[key]) return lead + fill(table[key], vals) + tail;
  const loose = looseMatch(key);
  if (loose) return lead + fill(loose, vals) + tail;
  // no words of its own ("[i0] {0}", "{0} / {1}"): just translate the names inside
  if (vals.length && !/\p{L}/u.test(key.replace(/\{\d+\}|\[i\d+\]|<\/?\d+>/g, ''))) return lead + fill(key, vals) + tail;
  // an icon in front of a phrase the table has on its own ("[i0] Fullscreen mode")
  const ic = core.match(/^(\[i\d+\] ?)(.+)$/s);
  if (ic) { const rest = t(ic[2]); if (rest !== ic[2]) return lead + ic[1] + rest + tail; }
  if (collect) collect.add(key);
  return text;
}

// ---------- the page ----------
// Elements translated as one unit when they only hold text and these inline tags.
const INLINE = new Set(['B', 'STRONG', 'EM', 'I', 'A', 'BR']);
const isIcon = (n) => n.nodeType === 1 && (n.classList.contains('px') || n.tagName === 'svg' || n.tagName === 'IMG' || n.tagName === 'CANVAS');
const isInline = (n) => n.nodeType === 3 || isIcon(n) || (n.nodeType === 1 && INLINE.has(n.tagName) && [...n.childNodes].every((c) => c.nodeType === 3));
const SKIP = new Set(['SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA', 'CANVAS', 'svg']);
const done = new WeakMap(); // node -> the text we wrote, so we don't translate our own output

// The unit's text with tags as <0>…</0> and icons as {i0}
function flatten(el) {
  const parts = [], nodes = [];
  for (const n of el.childNodes) {
    if (n.nodeType === 3) parts.push(n.data.replace(/[<>{}]/g, ''));
    else if (isIcon(n)) { nodes.push(n); parts.push(`[i${nodes.length - 1}]`); }
    else if (n.tagName === 'BR') { nodes.push(n); parts.push(`[i${nodes.length - 1}]`); }
    else { nodes.push(n); parts.push(`<${nodes.length - 1}>${n.textContent.replace(/[<>{}]/g, '')}</${nodes.length - 1}>`); }
  }
  return { text: parts.join(''), nodes };
}
function rebuild(el, out, nodes) {
  const frag = document.createDocumentFragment();
  const re = /<(\d+)>([\s\S]*?)<\/\1>|\[i(\d+)\]|[^<[]+|[<[]/g;
  let m;
  while ((m = re.exec(out))) {
    if (m[1] != null) { const src = nodes[+m[1]]; if (!src) continue; const c = src.cloneNode(false); c.textContent = m[2]; frag.appendChild(c); }
    else if (m[3] != null) { const src = nodes[+m[3]]; if (src) frag.appendChild(src); }
    else frag.appendChild(document.createTextNode(m[0]));
  }
  el.replaceChildren(frag);
}
function translateUnit(el) {
  const { text, nodes } = flatten(el);
  if (done.get(el) === text || !text.trim()) return;
  // keep icon/tag markers out of the key, but keep their positions
  const tr = t(text);
  if (tr === text) { done.set(el, text); return; }
  rebuild(el, tr, nodes);
  done.set(el, flatten(el).text);
}
function translateText(n) {
  if (done.get(n) === n.data || !n.data.trim()) return;
  const tr = t(n.data);
  if (tr !== n.data) n.data = tr;
  done.set(n, n.data);
}
// Labels a screen reader reads out (icon-only buttons), tooltips and placeholders.
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
function translateAttrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const tr = t(v);
    if (tr !== v) el.setAttribute(a, tr);
  }
}
export function translateTree(root) {
  if (!table || !root) return;
  if (root.nodeType === 3) { const p = root.parentNode; if (p) translateTree(p); return; }
  if (root.nodeType !== 1 || root.closest('[data-noi18n]')) return;
  translateAttrs(root);
  if (SKIP.has(root.tagName)) return;
  const kids = [...root.childNodes];
  if (kids.length && kids.some((n) => n.nodeType === 3 && n.data.trim()) && kids.every(isInline) && kids.some((n) => n.nodeType === 1)) {
    root.querySelectorAll('[aria-label],[title]').forEach(translateAttrs);
    translateUnit(root); return;
  }
  for (const n of kids) {
    if (n.nodeType === 3) translateText(n);
    else if (n.nodeType === 1) translateTree(n);
  }
}
let observer = null, collect = null;
export function startTranslating() {
  if (observer) observer.disconnect();
  if (!table) return;
  translateTree(document.body);
  observer = new MutationObserver((list) => {
    const seen = new Set();
    for (const r of list) {
      const n = r.type === 'characterData' ? r.target.parentNode : r.target;
      if (n && !seen.has(n)) { seen.add(n); translateTree(n); }
    }
  });
  observer.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });
}
// For building the tables: records every English key seen that has no translation yet.
export function collectKeys() { collect = new Set(); table = table || {}; return collect; }
export const _keyOf = keyOf;
