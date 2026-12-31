// Game names that can appear inside sentences, so translations can swap them in as one piece.
import { TOOLS, UPGRADES, SKILLS, COSMETIC_PRODUCTS, PRESTIGE_ITEMS, UNLOCKS, unlockName, mapDef, ACHIEVEMENTS, HAIR_NAMES, DYE_NAMES, WEATHER, EVENTS } from './data.js?v=55';
import { HOUSE_STEPS } from './sprites.js?v=55';
import { NUMBER_NAMES } from './util.js?v=55';
export function gameNames() {
  const out = [];
  for (const x of [...TOOLS, ...UPGRADES, ...SKILLS, ...COSMETIC_PRODUCTS, ...PRESTIGE_ITEMS, ...ACHIEVEMENTS]) out.push(x.name);
  for (const u of UNLOCKS) out.push(unlockName(u.key));
  for (let i = 0; i < 60; i++) out.push(mapDef(i).name);
  out.push(...NUMBER_NAMES.slice(1), ...HOUSE_STEPS, ...HAIR_NAMES, ...DYE_NAMES, ...Object.values(WEATHER).map((w) => w.name), ...Object.values(EVENTS).map((e) => e.name));
  return out;
}
