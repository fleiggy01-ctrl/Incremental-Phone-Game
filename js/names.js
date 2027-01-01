// Game names that can appear inside sentences, so translations can swap them in as one piece.
import { TOOLS, UPGRADES, SKILLS, COSMETIC_PRODUCTS, PRESTIGE_ITEMS, UNLOCKS, unlockName, mapDef, ACHIEVEMENTS, HAIR_NAMES, DYE_NAMES, WEATHER, EVENTS, CO_ADJ, CO_NAMES, CO_GROUP, CO_OUTFITS, PET_VALS, petName } from './data.js?v=71';
import { HOUSE_STEPS } from './sprites.js?v=71';
import { NUMBER_NAMES } from './util.js?v=71';
export function gameNames() {
  const out = [];
  for (const x of [...TOOLS, ...UPGRADES, ...SKILLS, ...COSMETIC_PRODUCTS, ...PRESTIGE_ITEMS, ...ACHIEVEMENTS]) out.push(x.name);
  for (const u of UNLOCKS) out.push(unlockName(u.key));
  for (let i = 0; i < 60; i++) out.push(mapDef(i).name);
  out.push(...NUMBER_NAMES.slice(1), ...HOUSE_STEPS, ...HAIR_NAMES, ...DYE_NAMES, ...Object.values(WEATHER).map((w) => w.name), ...Object.values(EVENTS).map((e) => e.name));
  // Commune players and groups (made from word lists, so every possible one is known)
  for (const a of CO_ADJ) { for (const n of CO_NAMES) out.push(`${a} ${n}`); for (const g of CO_GROUP) out.push(`The ${a} ${g}`); }
  for (const o of CO_OUTFITS) out.push(o.name);
  for (const v of PET_VALS) out.push(petName(v));   // pet species, inside "Brown dog · Normal · Level 3"
  return out;
}
