// Edit the name filter's word list in js/namecheck.js.
//   node tools/badwords.mjs list            prints the words
//   node tools/badwords.mjs add <word>      adds one ("=word" matches the whole word only)
//   node tools/badwords.mjs remove <word>   removes one
//   node tools/badwords.mjs test "<name>"   says whether a name passes
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../js/namecheck.js', import.meta.url);
const src = readFileSync(file, 'utf8');
const m = src.match(/const WORDS_B64 = '([^']*)';/);
const words = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
const [cmd, arg] = process.argv.slice(2);
const write = (list) => { writeFileSync(file, src.replace(m[0], `const WORDS_B64 = '${Buffer.from(JSON.stringify(list), 'utf8').toString('base64')}';`)); console.log(`${list.length} words`); };
if (cmd === 'list') console.log(words.join('\n'));
else if (cmd === 'add' && arg) { if (words.includes(arg)) console.log('already there'); else write([...words, arg]); }
else if (cmd === 'remove' && arg) write(words.filter((w) => w !== arg));
else if (cmd === 'test' && arg) { const { checkName } = await import(file.href); console.log(checkName(arg)); }
else console.log('usage: list | add <word> | remove <word> | test "<name>"');
