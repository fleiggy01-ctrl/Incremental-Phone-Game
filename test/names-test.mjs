// The name filter (js/namecheck.js): friendly names pass, unkind ones in any of the ten languages don't.
import assert from 'node:assert/strict';
import { checkName, hasBadWord } from '../js/namecheck.js?v=83';
const good = ['Rusty', 'Sir Spudsalot', 'Cassandra', 'Skillful Sam', 'Peacock', 'Scrap Heap', 'Grape', 'Therapist Tom', 'Sussex Spud', 'Analyn', 'Dickens',
  'Spud 2026', 'Fukuoka', 'Computadora', 'Команда', 'Хлеба', 'Рубля', 'Tater Tot', 'Pitchfork Pete', 'ジャガイモ', '감자왕', '土豆大王', 'आलू राजा', 'Bananalover',
  'Title', 'Cucumber', 'Shih Tzu', 'Torpedo', 'Raccoon', 'Ignazio', 'Heroine', 'Staffy', 'Method Man', 'Kitten Keeper', 'Spice', 'Japan', 'Randi', 'Mr. Whiskers',
  "O'Brien", 'Anne-Marie', 'José', 'Müller', 'Ковбой', 'Cocky', 'Classic Farmer', 'Basil', 'Sunny Pip', 'Nigeria', 'Niger', 'Vergara', 'Aviador', 'Shiitake', 'Awww Spud'];
const bad = ['fuck', 'F u c k', 'f.u.c.k', 'fuuuuck', 'FUCKER', 'sh1t', 'b1tch', 'Big Ass', 'assh0le', 'n1gger', 'www.site.com', 'Call 0412345678',
  'Spud💩', 'sexy spud', 'puta', 'сука', 'хуй', 'fuсk', '씨발', '傻逼', 'ちんこ', 'मादरचोद', 'Admin', 'Hitler', 'scheiße', 'Kontol', 'caralho', 'kys', 'a',
  'abcdefghijklmnopq', 'nazi spud', 'bass hole', 'p0rn', 'Spud\u200bKing', 'slut', 'coño', 'Pendejo', 'Bangsat', 'пидор', '개새끼', '婊子', 'くそ', 'fvck', 'niqqer', 'nlgger', 'asshat', 'хyй', 'fu\ufe0fck', 'fu\u20d2ck', 'ѕhιt', 'bıtch', 'fυck', 'Spud Nigger'];
const wrong = [];
for (const n of good) { const r = checkName(n); if (!r.ok) wrong.push(`blocked "${n}" (${r.why})`); }
for (const n of bad) { if (checkName(n).ok) wrong.push(`let through "${n}"`); }
assert.deepEqual(wrong, [], wrong.join('\n'));
assert.equal(checkName('  Tater   Tot ').name, 'Tater Tot', 'tidies spaces');
assert.equal(hasBadWord('a friendly farm'), false);
console.log(`names OK (${good.length} friendly, ${bad.length} blocked)`);
