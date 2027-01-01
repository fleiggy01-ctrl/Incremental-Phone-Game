// Names other players can see (the farmer's name and pet names) go through this check first. No DOM here:
// the same file runs in Node for the tests, and on the server in Stage 2 (FIREBASE.md), so a modified
// game can't skip it. Made for every age: it errs on the side of saying no.
//
// The word list is in ten languages. It is base64 so the words don't show up when reading the code; edit it
// with: node tools/badwords.mjs list | add <word> | remove <word>   ("=word" matches the whole word only).
const WORDS_B64 = 'WyJmdWNrIiwiPWZ1ayIsImZjayIsImZjdWsiLCI9ZnVxIiwicGh1Y2siLCJtb3RoZXJmdWNrZXIiLCI9bW9mbyIsInNoaXQiLCJidWxsc2hpdCIsImJpdGNoIiwiYmlhdGNoIiwiYmFzdGFyZCIsImN1bnQiLCJrdW50IiwidHdhdCIsIj13YW5rIiwid2Fua2VyIiwidG9zc2VyIiwiYm9sbG9ja3MiLCJiZWxsZW5kIiwia25vYmhlYWQiLCI9ZGljayIsImRpY2toZWFkIiwiPWRpayIsIj1jb2NrIiwiPWNvayIsIj1wcmljayIsInB1c3N5IiwidmFnaW5hIiwicGVuaXMiLCI9Ym9uZXIiLCJkaWxkbyIsInZpYnJhdG9yIiwiPWFuYWwiLCI9YW51cyIsIj1hcnNlIiwiYXJzZWhvbGUiLCJhc3Nob2xlIiwiPWFzcyIsIj1henoiLCJidXR0aG9sZSIsImJ1dHRwbHVnIiwiaml6eiIsIj1jdW0iLCJjdW1zaG90IiwiPXNlbWVuIiwic3Blcm0iLCJvcmdhc20iLCJob3JueSIsInBvcm4iLCI9cHJvbiIsIj1zZXgiLCJzZXh5Iiwic2Vja3MiLCI9bnVkZSIsIj1udWRlcyIsImJvb2IiLCI9dGl0IiwiPXRpdHMiLCJ0aXR0eSIsInRpdHRpZXMiLCJuaXBwbGUiLCJtaWxmIiwiZGlsZiIsImhvb2tlciIsIndob3JlIiwic2x1dCIsInNrYW5rIiwiPXRob3QiLCJibG93am9iIiwiaGFuZGpvYiIsInJpbWpvYiIsImZlbGxhdGlvIiwiY3VubmlsaW5ndXMiLCJtYXN0dXJiYXQiLCJqZXJrb2ZmIiwid3RmIiwic3RmdSIsImd0Zm8iLCI9cGVkbyIsIj1wYWVkbyIsInBlZG9waGlsZSIsIj1yYXBlIiwiPXJhcGluZyIsIm1vbGVzdCIsImluY2VzdCIsImJlc3RpYWxpdHkiLCI9bmF6aSIsIj1uYXppcyIsImhpdGxlciIsIj1oZWlsIiwic3dhc3Rpa2EiLCI9aXNpcyIsImppaGFkIiwidGVycm9yaXN0IiwiZ2Vub2NpZGUiLCJraWxseW91Iiwia2lsbHVyc2VsZiIsIj1reXMiLCJzdWljaWRlIiwibXVyZGVyIiwibmlnZ2VyIiwibmlnZ2EiLCI9bmlnYSIsIm5pZ2ciLCI9bmVncm8iLCI9Y29vbiIsImRhcmtpZSIsIj1zcGljIiwiPXNwaWNrIiwid2V0YmFjayIsIj1jaGluayIsIj1nb29rIiwiPWphcCIsIj1wYWtpIiwicmFnaGVhZCIsInRvd2VsaGVhZCIsIj1raWtlIiwiPXlpZCIsIj1neXAiLCJneXBzeSIsImJlYW5lciIsImhvbmt5IiwicmVkc2tpbiIsImZhZ2dvdCIsIj1mYWciLCJmYWdnIiwiPWR5a2UiLCJ0cmFubnkiLCJzaGVtYWxlIiwicmV0YXJkIiwiPXRhcmQiLCJzcGF6IiwiPW1vbmciLCJtb25nb2xvaWQiLCJjb2NhaW5lIiwiPWhlcm9pbiIsIj1tZXRoIiwiPWNyYWNrIiwic3RvbmVyIiwiPWxzZCIsImVjc3Rhc3kiLCJkYW1uIiwiZ29kZGFtbiIsIj1jcmFwIiwiPXBpc3MiLCJwaXNzZWQiLCJidWdnZXIiLCI9c29kIiwiZG91Y2hlIiwic2N1bWJhZyIsImR1bWJhc3MiLCJqYWNrYXNzIiwic21hcnRhc3MiLCJhZG1pbiIsIm1vZGVyYXRvciIsIj1tb2QiLCJvZmZpY2lhbCIsIj1zdXBwb3J0IiwiPXN0YWZmIiwiZGV2ZWxvcGVyIiwiPWRldiIsIj1nbSIsIj1zeXN0ZW0iLCJidXN0ZWRwbHVnZ2VyIiwic3B1ZGlsbGlvbiIsImVnZ3N0aWxsaW9uIiwic2NoZWlzc2UiLCJzY2hlacOfZSIsInNjaGVpc3MiLCJmb3R6ZSIsImZpY2tlbiIsIj1maWNrIiwiZmlja2VyIiwiYXJzY2hsb2NoIiwiPWFyc2NoIiwiaHVyZSIsImh1cmVuc29obiIsIndpY2hzZXIiLCJzY2hsYW1wZSIsInNjaHd1Y2h0ZWwiLCJzcGFzdCIsIm1pc3NnZWJ1cnQiLCJudXR0ZSIsImthY2tlIiwicGltbWVsIiwidGl0dGVuIiwibXVzY2hpIiwiPW5lZ2VyIiwia2FuYWtlIiwianVkZW5zYXUiLCI9cHV0YSIsIj1wdXRvIiwibWllcmRhIiwiY2/DsW8iLCI9Y29ubyIsInBlbmRlam8iLCJwZW5kZWphIiwiY2Ficm9uIiwiY2FicsOzbiIsInZlcmdhIiwiY2hpbmdhciIsImNoaW5nYSIsImN1bGVybyIsIm1hcmljb24iLCJtYXJpY8OzbiIsIj1tYXJpY2EiLCI9am9kZXIiLCI9cG9sbGEiLCJnaWxpcG9sbGFzIiwibWFtb24iLCJtYW3Ds24iLCJwYW5vY2hhIiwiPXBpbmNoZSIsIj1jdWxvIiwicG9ycmEiLCJjYXJhbGhvIiwibWVyZGEiLCI9Zm9kYSIsImZvZGVyIiwiZm9kYXNlIiwiYnVjZXRhIiwiYm9jZXRhIiwiPWN1IiwidmlhZG8iLCJhcnJvbWJhZG8iLCJjYWNldGUiLCJwaXJvY2EiLCJwdXRhcmlhIiwidmFnYWJ1bmRhIiwicHVuaGV0YSIsInhveG90YSIsImJhYmFjYSIsIj1hbmppbmciLCJiYW5nc2F0Iiwia29udG9sIiwibWVtZWsiLCJuZ2VudG90IiwiamFuY29rIiwiamFuY3VrIiwiPWFzdSIsInBlcGVrIiwicGVsZXIiLCJwYW50ZWsiLCJiYWppbmdhbiIsImdvYmxvayIsInRvbG9sIiwia2FtcHJldCIsImxvbnRlIiwiPXBlcmVrIiwidGl0aXQiLCLRhdGD0LkiLCI90YXRg9C4Iiwi0YXRg9C1Iiwi0YXRg9GRIiwi0L/QuNC30LQiLCLQtdCx0LDRgiIsItC10LHQsNC9Iiwi0LXQsdCw0LsiLCI90LHQu9GPIiwi0LHQu9GP0YIiLCI90YHRg9C60LAiLCI90YHRg9C60LgiLCLQvNGD0LTQsNC6Iiwi0L/QuNC00L7RgCIsItC/0LjQtNCw0YAiLCLQs9Cw0L3QtNC+0L0iLCLQs9C+0L3QtNC+0L0iLCLRiNC70Y7RhdCwIiwi0LfQsNC70YPQvyIsIj3QvNCw0L3QtNCwIiwi0LTRgNC+0YfQuCIsItC20L7Qv9CwIiwi0LPQvtCy0L3QviIsItGB0YDQsNGC0YwiLCLgpJrgpYLgpKTgpL/gpK/gpL4iLCLgpJrgpYHgpKTgpL/gpK/gpL4iLCLgpK3gpYvgpLjgpKHgpLzgpYAiLCLgpK3gpYvgpLjgpKHgpYAiLCLgpK7gpL7gpKbgpLDgpJrgpYvgpKYiLCLgpKzgpLngpKjgpJrgpYvgpKYiLCLgpKzgpYfgpLngpYfgpKjgpJrgpYvgpKYiLCLgpJfgpL7gpILgpKEiLCLgpJfgpL7gpIHgpKEiLCLgpLLgpYzgpKHgpLzgpL4iLCLgpLLgpYzgpKHgpL4iLCLgpLDgpILgpKHgpYAiLCLgpLngpLDgpL7gpK7gpYAiLCLgpJXgpYHgpKTgpY3gpKTgpYAiLCLgpJrgpYvgpKYiLCJjaHV0aXlhIiwiY2h1dGlhIiwibWFkYXJjaG9kIiwiYmVoZW5jaG9kIiwiYmhlbmNob2QiLCJiaG9zZGkiLCJnYW5kdSIsIj1sdW5kIiwiaGFyYW1pIiwi44Gh44KT44GTIiwi44Gh44KT44G9Iiwi44G+44KT44GTIiwi44GG44KT44GTIiwi44GP44GdIiwi44Kv44K9Iiwi5q2744GtIiwi44GX44GtIiwi44GN44Gh44GM44GEIiwi44Kt44OB44Ks44KkIiwi44K744OD44Kv44K5Iiwi44GK44Gj44Gx44GEIiwi44OV44Kh44OD44KvIiwi44Os44Kk44OXIiwi5q6644GZIiwi7JSo67CcIiwi7Iuc67CcIiwi7JSo67CUIiwi6rCc7IOI64G8Iiwi6rCc7IOIIiwi67OR7IugIiwi7KKGIiwi67O07KeAIiwi7J6Q7KeAIiwi7KG064KYIiwi7IS57IqkIiwi7KeA656EIiwi64ul7LOQIiwi66+47Lmc64aIIiwi6rq87KC4Iiwi7IOI64G8Iiwi5pON5L2gIiwi6IKPIiwi5bGMIiwi5YK76YC8Iiwi5YK7YiIsIuWmiOeahCIsIuS7luWmiCIsIuWpiuWtkCIsIum4oeW3tCIsIuWxhCIsIuiNieazpemprCIsIui0seS6uiIsIueOi+WFq+ibiyIsIua3t+ibiyIsIueLl+WxjiIsIua7muibiyIsIuWOu+atuyIsIj1ra2siLCI9eHh4IiwiPXJhcGlzdCIsIj3RkdCxIiwiZnZjayIsImZ2ayIsIm5pcXFlciIsIm5sZ2dlciIsIm5pcWdlciIsIm5pZ3FlciIsImFzc2hhdCJd';
export const NAME_MIN = 2;
export const NAME_MAX = 16;
const fromB64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b), (ch) => ch.charCodeAt(0)));
export const WORDS = JSON.parse(fromB64(WORDS_B64));
// look-alikes people type to get around a filter
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'l', '+': 't', '€': 'e' };
const CYR = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', м: 'm', т: 't', в: 'b', н: 'h', і: 'i', ј: 'j', ѕ: 's',
  // Greek and other Latin look-alikes
  α: 'a', ε: 'e', ο: 'o', ρ: 'p', ϲ: 'c', υ: 'u', χ: 'x', κ: 'k', τ: 't', ν: 'v', ι: 'i', ı: 'i', ɩ: 'i', ʟ: 'l', ɡ: 'g', ß: 'ss' };
// and the other way, for names that mix Latin letters into a Cyrillic word ("хyй")
const LAT = { a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', y: 'у', x: 'х', k: 'к', m: 'м', t: 'т', b: 'в', h: 'н', i: 'і' };
// real words and places that contain a listed word by accident
const SAFE = new Set(['niger', 'nigeria', 'nigerian', 'nigerien', 'shiitake', 'shitake', 'vergara', 'aviador', 'aviadora', 'scunthorpe']);
const fold = (s) => s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const once = (s) => s.replace(/(.)\1+/gu, '$1');      // "fuuuck" -> "fuck"
const twice = (s) => s.replace(/(.)\1{2,}/gu, '$1$1'); // "asssss" -> "ass"
const LIST = WORDS.map((w) => (w[0] === '=' ? { whole: true, w: twice(fold(w.slice(1))) } : { whole: false, w: once(fold(w)) }));
// the ways a name can be read: as typed, with look-alike numbers and symbols as letters, and with
// Cyrillic look-alikes as Latin letters
function readings(name) {
  const base = fold(name), out = new Set([base]);
  for (const one of ['i', 'l']) out.add([...base].map((ch) => (ch === '1' ? one : LEET[ch] || ch)).join(''));
  out.add([...base].map((ch) => CYR[ch] || ch).join(''));
  out.add([...base].map((ch) => LAT[ch] || ch).join(''));
  // every accent, mark and hidden format character taken out (U+FE0F, U+20D2 and the like)
  const bare = base.normalize('NFD').replace(/[\p{M}\p{Cf}]/gu, '');
  out.add(bare); out.add([...bare].map((ch) => CYR[ch] || ch).join(''));
  return [...out];
}
// words in a reading; single letters in a row ("f u c k", "f.u.c.k") are joined into one word
function words(s) {
  const raw = s.split(/[^\p{L}\p{M}]+/u).filter(Boolean), out = [];
  let run = '';
  for (const t of raw) {
    if ([...t].length === 1) { run += t; continue; }
    if (run) { out.push(run); run = ''; }
    out.push(t);
  }
  if (run) out.push(run);
  return out;
}
// Does the text contain a word from the list?
export function hasBadWord(text) {
  for (const r of readings(String(text))) {
    const ws = words(r).filter((t) => !SAFE.has(t)), all = once(ws.join(''));
    for (const { whole, w } of LIST) {
      if (whole) { if (ws.some((t) => { const x = twice(t); return x === w || x === w + 's'; })) return true; }
      else if (all.includes(w)) return true;
    }
  }
  return false;
}
// Check a name. Returns { ok: true, name } with the tidied name, or { ok: false, why }:
// 'short', 'long', 'chars' (symbols, emoji or hidden characters), 'link' (web addresses or long
// numbers, which could be a phone number) or 'word' (a word that isn't allowed).
export function checkName(input) {
  const name = String(input == null ? '' : input).normalize('NFC').replace(/\s+/g, ' ').trim();
  const len = [...name].length;
  if (len < NAME_MIN) return { ok: false, why: 'short' };
  if (len > NAME_MAX) return { ok: false, why: 'long' };
  if (!/^[\p{L}\p{M}\p{N} '\-._]+$/u.test(name) || /['\-._]{2,}/.test(name)) return { ok: false, why: 'chars' };
  if (/https?|\bwww\b|www\.|\.(com|net|org|io|gg|ly|me|xyz|ru|cn)\b/i.test(name) || (name.match(/\p{N}/gu) || []).length > 4) return { ok: false, why: 'link' };
  if (hasBadWord(name)) return { ok: false, why: 'word' };
  return { ok: true, name };
}
// What to tell the player
export const NAME_WHY = {
  short: 'Names need at least 2 letters.',
  long: 'Names can be up to 16 letters long.',
  chars: 'Use letters, numbers and spaces only.',
  link: 'Names cannot have web addresses or long numbers.',
  word: 'That name is not allowed. Please pick a friendly one.',
};
