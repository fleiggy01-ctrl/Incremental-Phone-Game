// Static game data and the procedural map generator.
import { rng, hsl, fmt, aest, aestMidnight, aestDay, easterDate } from './util.js?v=91';

export const GAME = {
  name: 'Spudillion',
  tagline: 'From humble spud to potato empire',
  studio: 'Busted Plugger Studios',
  year: 2026,
  version: '1.0.0',
  privacyUrl: 'https://bustedpluggerstudios.com/spudillion/privacy.html',
  helpUrl: 'https://bustedpluggerstudios.com/spudillion/help.html', // answers to common questions
  website: 'https://bustedpluggerstudios.com',
  contactEmail: 'support@bustedpluggerstudios.com',
};

// ---- Canvas layout (pixel-art resolution, scaled up with CSS) ----
export const W = 192;
export const H = 300;
export const GRID = { cols: 6, rows: 8, tile: 28, x: 12, y: 66 };
export const DOOR = { x: 160, y: 50 };          // storehouse door
export const HOME = { x: 96, y: 54 };           // where the farmer stands

// ---- Tools that pick on their own ----
export const TOOLS = [
  { id: 'pitchfork', name: 'Pitchfork',     base: 25,    rate: 0.5,   growth: 1.15, desc: 'A trusty fork, mate. Digs while you put your feet up.' },
  { id: 'vacuum',    name: 'Spud Vacuum',   base: 300,   rate: 4,     growth: 1.15, desc: 'Sucks spuds out of the dirt. Ripper bit of kit!' },
  { id: 'tractor',   name: 'Mini Tractor',  base: 4e3,   rate: 30,    growth: 1.15, desc: 'Chugs along the rows. She\'s a little beauty.' },
  { id: 'drone',     name: 'Potato Drone',  base: 55e3,  rate: 220,   growth: 1.15, desc: 'Scans, grabs, drops. Too easy!' },
  { id: 'harvester', name: 'Mega Harvester',base: 8e5,   rate: 1700,  growth: 1.15, desc: 'Munches whole rows before morning tea.' },
  { id: 'quantum',   name: 'Quantum Digger',base: 15e6,  rate: 14000, growth: 1.15, desc: 'Digs spuds in every timeline. Fair dinkum clever!' },
  { id: 'robot',     name: 'Robo Farmhand', base: 6e8,   rate: 1.4e5, growth: 1.15, desc: 'Never sleeps, never whinges.' },
  { id: 'satellite', name: 'Spud Satellite',base: 2.4e10,rate: 1.4e6, growth: 1.15, desc: 'Spots ripe spuds from space. Good on ya, satellite!' },
  { id: 'teleporter',name: 'Tuber Teleporter', base: 1e12, rate: 1.4e7, growth: 1.15, desc: 'Beams spuds straight out of the ground. No worries!' },
  { id: 'planet',    name: 'Planet Plough', base: 4e13,  rate: 1.4e8, growth: 1.15, desc: 'Ploughs a whole planet before lunch. Beauty!' },
  { id: 'combine',   name: 'Galactic Combine', base: 1.6e15, rate: 1.4e9, growth: 1.15, desc: 'Harvests the Milky Way, one row at a time. Bonza!' },
  { id: 'singularity', name: 'Spud Singularity', base: 6.4e16, rate: 1.4e10, growth: 1.15, desc: 'Every spud, everywhere, all at once. Crikey!' },
];
// Owning this many of one tool doubles it, each time.
// "What's new" after an update (shown once, to players who already had a farm). [icon, text]
export const WHATS_NEW = [
  { build: 45, items: [
    ['upgrades', 'Hold a Buy button to keep buying.'],
    ['chart', 'Hold an upgrade, tool or skill to see exactly what the next one changes.'],
    ['cash', 'Buy buttons fill up as your cash grows.'],
    ['ranks', 'A trophy pops up when you earn an achievement.'],
    ['gear', 'New in Settings: number style and save backups.'],
    ['star', 'My stats: see your farming life in the Me tab.'],
  ] },
  { build: 46, items: [
    ['star', 'Day and night follow your clock, with lit windows and fireflies after dark.'],
    ['check', 'New in Settings: high contrast, and day and night on or off.'],
    ['fullscreen', 'Turn your phone on its side to play in landscape.'],
  ] },
  { build: 70, items: [
    ['paw', 'Pets! Tap the paw button by the farm name to pick your pet, and play Vole Patrol to level it up.'],
    ['star', 'Four mythical pets to earn late in the game, or find in the Shop.'],
    ['commune', 'Pick the name other players see, name your pet, and report unkind names.'],
    ['skills', 'Three new Legend skills in the Skill Tree.'],
  ] },
  { build: 80, items: [
    ['ribbon', 'The Harvest Fair: a theme and tasks every week, and a season track with a reward on every tier. Find it in the Daily tab.'],
    ['potato', 'Heirloom Potatoes: rare old varieties turn up while you dig, from farm 20. See them in the Maps tab.'],
    ['star', 'New: a guided first Replant, and season looks for your farmer and farm.'],
  ] },
  { build: 82, items: [
    ['paw', 'Two new pet games, Sorting Shed and Tractor Dash, join Vole Patrol. Find them in the Pets menu. The games with XP each day are shared by all three.'],
  ] },
  { build: 83, items: [
    ['treat', 'Mysterious Pet Treats: the Fair Pass gives them every season. Use them to upgrade a pet to its next rarity.'],
    ['paw', 'The four legendary pets are now Mythical, with a bonus for your own farm and skills with no level limit.'],
  ] },
];
export const MILESTONES = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000, 1250, 1500, 1750, 2000, 2500, 3000];
export const TUNE_MAX = 8;

// ---- Cash upgrades ----
// kind: 'hand' | 'haul'
export const UPGRADES = [
  { id: 'grip',     kind: 'hand', name: 'Strong Grip',      desc: '+1 potato per dig',          base: 15,   growth: 1.42, max: Infinity },
  { id: 'lucky',    kind: 'hand', name: 'Lucky Fingers',    desc: '+2% lucky dig chance (x5)',  base: 100,  growth: 1.6,  max: 20 },
  { id: 'value',    kind: 'hand', name: 'Market Contacts',  desc: '+25% cash per potato',       base: 200,  growth: 2.1,  max: Infinity },
  { id: 'basket',   kind: 'haul', name: 'Bigger Basket',    desc: '+30% basket size',           base: 40,   growth: 1.6,  max: Infinity },
  { id: 'boots',    kind: 'haul', name: 'Sturdy Boots',     desc: '-10% trip time',             base: 60,   growth: 1.8,  max: 20 },
  { id: 'conveyor', kind: 'haul', name: 'Storehouse Chute', desc: '-15% trip time',             base: 500,  growth: 2.5,  max: 10 },
  { id: 'hauler',   kind: 'haul', name: 'Hired Hauler',     desc: 'Hauls automatically when the basket is full', base: 1500, growth: 1, max: 1 },
];
// Hybridisation "Thrifty farmer" lowers every cash price a little (state.js sets it in recalc)
let priceMult = 1;
export function setPriceMult(m) { priceMult = m > 0 && m <= 1 ? m : 1; }
export const upgCost = (u, lvl) => Math.ceil(u.base * Math.pow(u.growth, lvl) * priceMult);
export const toolCost = (t, n) => Math.ceil(t.base * Math.pow(t.growth, n) * priceMult);
export const tuneCost = (t, lvl) => Math.ceil(t.base * 40 * Math.pow(6, lvl) * priceMult);

// ---- Skill tree (coins from hidden coins and daily challenges) ----
export const BRANCHES = [
  { id: 'hands', name: 'Hands', icon: 'hand' },
  { id: 'tools', name: 'Tools', icon: 'items' },
  { id: 'haul',  name: 'Hauling', icon: 'cart' },
  { id: 'luck',  name: 'Fortune', icon: 'clover' },
  { id: 'legend', name: 'Legend', icon: 'star' },
];
export const SKILLS = [
  { id: 'h1', b: 'hands', name: 'Calloused Hands', desc: '+25% hand dig power',          max: 10, base: 2, growth: 1.5 },
  { id: 'h2', b: 'hands', name: 'Lucky Streak',    desc: '+3% lucky dig chance',         max: 10, base: 3, growth: 1.55, req: 'h1' },
  { id: 'h3', b: 'hands', name: 'Spud Whisperer',  desc: '+x1 lucky dig payout',        max: 5,  base: 5, growth: 1.8,  req: 'h2' },
  { id: 't1', b: 'tools', name: 'Sharp Tines',     desc: '+20% power for all tools',     max: 10, base: 2, growth: 1.5 },
  { id: 't2', b: 'tools', name: 'Overclock',       desc: 'All tools x1.1 (stacks)',      max: 10, base: 4, growth: 1.6,  req: 't1' },
  { id: 't3', b: 'tools', name: 'Fork Mastery',    desc: 'Pitchforks +50% power',        max: 5,  base: 3, growth: 1.7,  req: 't1' },
  { id: 't4', b: 'tools', name: 'Suction Mastery', desc: 'Vacuums +50% power',           max: 5,  base: 4, growth: 1.7,  req: 't3' },
  { id: 't5', b: 'tools', name: 'Heavy Machinery', desc: 'Tractor and up +25% power',    max: 8,  base: 6, growth: 1.7,  req: 't2' },
  { id: 'c1', b: 'haul',  name: 'Big Pockets',     desc: '+20% basket size',             max: 10, base: 2, growth: 1.5 },
  { id: 'c2', b: 'haul',  name: 'Swift Feet',      desc: '-6% trip time',                max: 10, base: 3, growth: 1.55, req: 'c1' },
  { id: 'c3', b: 'haul',  name: 'Dual Baskets',    desc: 'Tools keep digging while you haul', max: 1, base: 12, growth: 1, req: 'c2' },
  { id: 'f1', b: 'luck',  name: 'Market Savvy',    desc: '+15% cash per potato',         max: 10, base: 2, growth: 1.55 },
  { id: 'f2', b: 'luck',  name: 'Golden Spuds',    desc: '+10% cash per potato',         max: 10, base: 3, growth: 1.6,  req: 'f1' },
  { id: 'f3', b: 'luck',  name: 'Offline Dreams',  desc: 'Offline tools work 15 points harder (base 50%)',        max: 5,  base: 4, growth: 1.7,  req: 'f1' },
  // Legend: opens after the first Replant, no level cap. Somewhere to spend Skill Coins once the tree is full.
  { id: 'L1', b: 'legend', name: 'Legendary Hands',  desc: 'Hand dig power x1.05 per level',     max: Infinity, base: 15, growth: 1.05, replant: true },
  { id: 'L2', b: 'legend', name: 'Legendary Tools',  desc: 'All tools x1.05 per level',          max: Infinity, base: 15, growth: 1.05, replant: true },
  { id: 'L3', b: 'legend', name: 'Legendary Basket', desc: 'Basket size x1.05 per level',        max: Infinity, base: 15, growth: 1.05, replant: true },
  { id: 'L4', b: 'legend', name: 'Legendary Market', desc: 'Cash per potato x1.05 per level',    max: Infinity, base: 15, growth: 1.05, replant: true },
  // Master skills: open after 25 Replants, for players deep in the game
  { id: 'M1', b: 'legend', name: 'Grand Harvest',  desc: 'Cash per potato x1.1 per level',     max: 10, base: 150, growth: 1.3, replant: 25 },
  { id: 'M2', b: 'legend', name: 'Bumper Crops',   desc: 'All tools x1.1 per level',           max: 10, base: 150, growth: 1.3, replant: 25 },
  { id: 'L5', b: 'legend', name: 'Farm Manager', desc: 'Buys upgrades and tools for you (switch it on or off in Upgrades)', max: 1, base: 100, growth: 1, replant: true },
  // 2 Jan: three more Legend skills, so late-game Skill Coins always have somewhere useful to go
  { id: 'L6', b: 'legend', name: 'Legendary Luck',   desc: 'Lucky dig payout x1.05 per level',   max: Infinity, base: 15, growth: 1.05, replant: true },
  { id: 'L7', b: 'legend', name: 'Legendary Rush',   desc: 'Golden Rush power x1.05 per level',  max: Infinity, base: 15, growth: 1.05, replant: true },
  { id: 'L8', b: 'legend', name: 'Legendary Stride', desc: 'Trip time x0.97 per level (past the fastest trip it adds basket size)', max: Infinity, base: 15, growth: 1.05, replant: true },
  { id: 'f4', b: 'luck',  name: 'Daily Grind',     desc: '+20% Skill Coins from daily challenges', max: 5, base: 4, growth: 1.7, req: 'f2' },
  { id: 'f5', b: 'luck',  name: 'Long Nap',        desc: '+1 hour of away time (8 hours to start)', max: 16, base: 3, growth: 1.3, req: 'f3' },
];
export const skillCost = (s, lvl) => Math.min(1e300, Math.ceil(s.base * Math.pow(s.growth, lvl)));

// ---- Look options for the character creator ----
// Colours are referenced by index so saves stay valid when new ones are appended.
const SKIN = ['#fbd5b5', '#f0b98d', '#d99a6c', '#b57448', '#8a5532', '#5e3a22'];
// (Galaxy and Flame are shop-only; the seven after them are daily shop colours. Append only: saves store the index.)
const HAIRC = ['#2a1a10', '#5a3a1e', '#a0662b', '#e0b050', '#c8501e', '#8d8d8d', '#3a6ea5', '#b04fa0', '#eeeeee', '#ff8ab0', '#3aa860', '#5a3ab8', '#ff4a1a',
  '#7ae0b8', '#b8a0f0', '#ffb890', '#2a8ab8', '#ff7a6a', '#ffcc33', '#c8f0ff'];
export const HAIR_NAMES = ['Black', 'Brown', 'Auburn', 'Blonde', 'Ginger', 'Silver', 'Blue', 'Purple', 'White', 'Pink', 'Green', 'Galaxy', 'Flame',
  'Mint', 'Lavender', 'Peach', 'Ocean', 'Coral', 'Sunny Gold', 'Ice'];
const CLOTH = ['#3b6fb5', '#2e8b57', '#c0392b', '#e0a030', '#7b4fb0', '#d86aa0', '#3a3a3a', '#e8e0d0', '#ffd84a', '#40c0c0', '#ff7a3a', '#1f2f5f', '#9ad04a', '#8a5a34'];
export const DYE_NAMES = ['Blue', 'Green', 'Red', 'Mustard', 'Purple', 'Pink', 'Charcoal', 'Cream', 'Gold', 'Teal', 'Orange', 'Navy', 'Lime', 'Brown'];
export const LOOK_OPTS = {
  body: ['male', 'female'],
  skin: SKIN,
  hair: ['short', 'long', 'ponytail', 'bun', 'curly', 'braids', 'mohawk', 'bald'],
  hairColor: HAIRC,
  hat: ['none', 'straw', 'cap', 'beanie', 'bandana', 'cowboy', 'sunhat', 'tophat', 'crown', 'pirate', 'chef', 'wizard', 'flowercrown',
    'goldstraw', 'dragonhat', 'earmuffs', 'sharkhood', 'dinohood', 'captain', 'fairyband', 'acorn', 'safari', 'propeller', 'rainhat', 'visor', 'nightcap', 'bunnyears', 'robohelm',
    'beret', 'hardhat', 'sombrero', 'bowler', 'viking', 'gradcap', 'sailor', 'feathercap'],
  hatColor: CLOTH,
  shirt: CLOTH,
  pattern: ['plain', 'plaid', 'stripes'],
  overalls: CLOTH,
  length: ['long', 'short'],
  extra: ['none', 'scarf', 'glasses', 'freckles', 'shades', 'eyepatch', 'hearts', 'stars', 'monocle', 'moustache', 'facepaint', 'snorkel', 'headphones', 'bowtie', 'flower'],
  // something in the farmer's hand (always in the hand on the left; the basket goes in the other one)
  held: ['none', 'pitchfork', 'shovel', 'rake', 'wateringcan', 'lantern', 'sunflower'],
  // shop-only: a full outfit replaces hat, shirt and overalls; a theme decorates the farm
  outfit: ['none', 'astronaut', 'knight', 'beekeeper', 'santa', 'bunny', 'witch', 'beach', 'scarecrow', 'ninja', 'firefighter', 'superhero'],
  theme: ['none', 'christmas', 'easter', 'halloween', 'summer', 'space', 'castle', 'bees',
    'lunar', 'solstice', 'shark', 'dino', 'piratecove', 'fairy', 'harvest', 'safari', 'sweets', 'rainbow', 'desert', 'moonlit', 'blossom', 'robots'],
};

// ---- Prestige rewards: one per Replant tier, up to tier 100 ----
// 10 families x 10 materials. Tier k gives family (k-1) % 10 in material floor((k-1) / 10),
// so every Replant brings a different kind of item and each lap of ten is fancier.
export const PRESTIGE_MAX = 100;
export const PRESTIGE_FAMILIES = [
  { id: 'cape', slot: 'back', name: 'Cape' },
  { id: 'pet', slot: 'pet', name: 'Pet' },
  { id: 'aura', slot: 'aura', name: 'Aura' },
  { id: 'halo', slot: 'halo', name: 'Halo' },
  { id: 'boots', slot: 'boots', name: 'Boots' },
  { id: 'wings', slot: 'back', name: 'Wings' },
  { id: 'trail', slot: 'trail', name: 'Sparkle Trail' },
  { id: 'badge', slot: 'badge', name: 'Badge' },
  { id: 'gloves', slot: 'gloves', name: 'Gloves' },
  { id: 'belt', slot: 'belt', name: 'Belt' },
];
export const PRESTIGE_MATERIALS = [
  { name: 'Bronze', c: '#c87533', l: '#e8a060' }, { name: 'Silver', c: '#b8c4d0', l: '#eef4fa' },
  { name: 'Gold', c: '#f0b828', l: '#ffe880' }, { name: 'Emerald', c: '#2eb86a', l: '#8af0b0' },
  { name: 'Sapphire', c: '#3a6ee0', l: '#8ab8ff' }, { name: 'Ruby', c: '#d8304a', l: '#ff8aa0' },
  { name: 'Amethyst', c: '#9a4ae0', l: '#d0a0ff' }, { name: 'Diamond', c: '#9ae8f8', l: '#ffffff' },
  { name: 'Rainbow', c: '#ff5a8a', l: '#ffe060', rainbow: true }, { name: 'Cosmic', c: '#3a1a6a', l: '#c8a0ff', cosmic: true },
];
// Pets get a different animal per lap instead of a material.
export const PRESTIGE_PETS = ['Chick', 'Puppy', 'Kitten', 'Bunny', 'Piglet', 'Duckling', 'Fox Cub', 'Owlet', 'Koala', 'Baby Dragon'];
export function prestigeItem(tier) {
  if (!(tier >= 1 && tier <= PRESTIGE_MAX)) return null;
  const f = PRESTIGE_FAMILIES[(tier - 1) % 10], m = Math.floor((tier - 1) / 10);
  const name = f.id === 'pet' ? `Pet ${PRESTIGE_PETS[m]}` : `${PRESTIGE_MATERIALS[m].name} ${f.name}`;
  return { tier, family: f.id, slot: f.slot, level: m, val: `${f.id}${m}`, name };
}
export const PRESTIGE_ITEMS = Array.from({ length: PRESTIGE_MAX }, (_, i) => prestigeItem(i + 1));
export const PRESTIGE_SLOTS = [...new Set(PRESTIGE_FAMILIES.map((f) => f.slot))];
const PRESTIGE_BY_KEY = new Map(PRESTIGE_ITEMS.map((it) => [`${it.slot}:${it.val}`, it]));
export const prestigeFor = (slot, val) => PRESTIGE_BY_KEY.get(`${slot}:${val}`) || null;
for (const slot of PRESTIGE_SLOTS) LOOK_OPTS[slot] = ['none', ...PRESTIGE_ITEMS.filter((it) => it.slot === slot).map((it) => it.val)];
// More pets after the ten Replant pets: dogs and cats are earned by picking, the exotic ones are in the Shop.
export const EXTRA_PETS = [
  { val: 'pet10', name: 'Brown dog' }, { val: 'pet11', name: 'Spotty dog' }, { val: 'pet12', name: 'Ginger cat' }, { val: 'pet13', name: 'Black cat' },
  { val: 'pet14', name: 'Parrot', shop: true }, { val: 'pet15', name: 'Tortoise', shop: true }, { val: 'pet16', name: 'Red panda', shop: true },
  { val: 'pet17', name: 'Penguin', shop: true }, { val: 'pet18', name: 'Axolotl', shop: true }, { val: 'pet19', name: 'Hedgehog', shop: true },
];
// The first pet is the reward of an easy early goal (build 87; it came with farm 2 before): picking FIRST_PET_AT potatoes in total,
// the "First Harvest" achievement (a casual player gets there at about minute 3 to 6). Players who already have the Brown dog keep it (petsKept),
// and anyone on farm 2 has picked more than this. Keep it equal to the first achievement's goal above.
export const FIRST_PET_AT = 1000;
export const FARM_PETS = [{ val: 'pet10', earn: { total: FIRST_PET_AT } }];
// The four Mythical pets (2 Jan, called legendary until the Mysterious Pet Treat update): earned late in the game, or from the Shop on their own or in a seasonal pack
export const LEGEND_PETS = [
  { val: 'pet20', name: 'Dragon', id: 'pet_dragon', earn: { farm: 50 } },
  { val: 'pet21', name: 'Phoenix', id: 'pet_phoenix', earn: { replants: 50 } },
  { val: 'pet22', name: 'Pegasus', id: 'pet_pegasus', earn: { coWins: 25 } },
  { val: 'pet23', name: 'Unicorn', id: 'pet_unicorn', earn: { petLevel: 25 } },
];
LOOK_OPTS.pet.push(...EXTRA_PETS.map((p) => p.val), ...LEGEND_PETS.map((p) => p.val));

// ---- Pets: Vole Patrol, pet levels and pet skills (2 Jan) ----
// Every pet has a rarity. Normal pets learn 2 skills, rare pets 3, legendary and mythical pets 4. A worn pet's skills
// work on the farm, and every member's pet adds a little to everyone's Commune farm (team). A mythical pet also adds
// `own` to the value of every potato on the player's own farm while it is worn (and its skills have no level limit).
// Every pet starts Normal, Rare or Mythical; Mysterious Pet Treats (from the Fair Pass) upgrade a pet one rarity at a time.
export const PET_RARITY = {
  normal: { name: 'Normal', skills: 2, team: 0.01, own: 0, cost: 0 },
  rare: { name: 'Rare', skills: 3, team: 0.02, own: 0, cost: 2 },          // cost: Treats to upgrade a pet TO this rarity
  legendary: { name: 'Legendary', skills: 4, team: 0.03, own: 0, cost: 5 },
  mythical: { name: 'Mythical', skills: 4, team: 0.05, own: 0.05, cost: 10 },
};
export const RARITY_ORDER = ['normal', 'rare', 'legendary', 'mythical'];
export const nextRarity = (r) => RARITY_ORDER[RARITY_ORDER.indexOf(r) + 1] || null;
// Mysterious Pet Treat: a paid Fair Pass reward only. `every`: one on every 3rd paid tier (3, 6, ... 30), `per` each.
export const TREAT = { name: 'Mysterious Pet Treat', every: 3, per: 1 };
export const treatsPerSeason = () => Math.floor(FAIR.tiers / TREAT.every) * TREAT.per;
// per: the effect of one level. Each pet skill goes to level 10.
export const PET_SKILL_MAX = 10;
export const PET_SKILLS = [
  { id: 'farmhand', name: 'Farmhand', desc: 'Helps carry potatoes: +4% basket size', per: 0.04 },
  { id: 'digger', name: 'Digger', desc: 'Digs beside you: +5% hand dig power', per: 0.05 },
  { id: 'guard', name: 'Guard', desc: 'Keeps voles off the tools: tools dig 3% more', per: 0.03 },
  { id: 'charm', name: 'Charmer', desc: 'Buyers love it: potatoes sell for 3% more', per: 0.03 },
  { id: 'lucky', name: 'Lucky Paws', desc: '+1% lucky dig chance', per: 0.01 },
  { id: 'nose', name: 'Keen Nose', desc: 'Lucky digs pay +x0.2', per: 0.2 },
  { id: 'swift', name: 'Quick Feet', desc: 'Trips are 2% faster', per: 0.02 },
  { id: 'gold', name: 'Gold Sniffer', desc: 'Golden potatoes sprout 3% sooner', per: 0.03 },
];
const NORMAL = 'normal', RARE = 'rare', LEGEND = 'mythical';   // (the old legendary pets are Mythical now)
// val -> [rarity, skills]. Replant pets are pet0-9, dogs and cats pet10-13, Shop pets pet14-19, the four earned/bought pets pet20-23 (and the last Replant pet, pet9) are mythical.
const PET_TABLE = {
  pet0: [NORMAL, ['farmhand', 'lucky']], pet1: [NORMAL, ['digger', 'guard']], pet2: [NORMAL, ['lucky', 'swift']], pet3: [NORMAL, ['swift', 'farmhand']],
  pet4: [NORMAL, ['nose', 'digger']], pet5: [NORMAL, ['farmhand', 'charm']], pet6: [NORMAL, ['guard', 'nose']], pet7: [NORMAL, ['gold', 'lucky']],
  pet8: [RARE, ['charm', 'farmhand', 'guard']], pet9: [LEGEND, ['guard', 'gold', 'digger', 'charm']],
  pet10: [NORMAL, ['digger', 'farmhand']], pet11: [NORMAL, ['guard', 'swift']], pet12: [NORMAL, ['lucky', 'charm']], pet13: [NORMAL, ['nose', 'gold']],
  pet14: [RARE, ['charm', 'lucky', 'gold']], pet15: [RARE, ['guard', 'farmhand', 'nose']], pet16: [RARE, ['digger', 'swift', 'lucky']],
  pet17: [RARE, ['swift', 'farmhand', 'charm']], pet18: [RARE, ['lucky', 'nose', 'gold']], pet19: [RARE, ['guard', 'digger', 'nose']],
  pet20: [LEGEND, ['guard', 'digger', 'charm', 'nose']], pet21: [LEGEND, ['gold', 'lucky', 'charm', 'swift']],
  pet22: [LEGEND, ['swift', 'farmhand', 'guard', 'gold']], pet23: [LEGEND, ['lucky', 'charm', 'farmhand', 'digger']],
};
export const petName = (val) => { const i = +String(val).slice(3); if (i < 10) return PRESTIGE_PETS[i]; const p = [...EXTRA_PETS, ...LEGEND_PETS].find((x) => x.val === val); return p ? p.name : val; };
// The skills a pet has at a rarity: its own list, then the next ones from PET_SKILLS it doesn't have yet, starting
// from a place that depends on the pet (so the order is fixed for each pet, and the same on every phone).
export function petSkillsAt(val, rarity) {
  const r = PET_TABLE[val];
  if (!r) return [];
  const out = r[1].slice(), want = PET_RARITY[rarity].skills, start = (+String(val).slice(3) * 3) % PET_SKILLS.length;
  for (let i = 0; out.length < want && i < PET_SKILLS.length; i++) { const id = PET_SKILLS[(start + i) % PET_SKILLS.length].id; if (!out.includes(id)) out.push(id); }
  return out.slice(0, Math.max(want, r[1].length));
}
// A pet as it was made (commune members' pets use this: only the player's own pets can be upgraded)
export const basePetInfo = (val) => { const r = PET_TABLE[val]; return r ? { val, name: petName(val), rarity: r[0], skills: r[1] } : null; };
// state.js plugs in the rarity a pet was upgraded to (pets[val].rarity), so everything that asks about a pet reads the real one
export const petUpgrade = { get: null };
export const petInfo = (val) => {
  const b = basePetInfo(val);
  if (!b) return null;
  const up = petUpgrade.get && petUpgrade.get(val);
  return up && PET_RARITY[up] && RARITY_ORDER.indexOf(up) > RARITY_ORDER.indexOf(b.rarity) ? { ...b, rarity: up, skills: petSkillsAt(val, up), base: b.rarity } : { ...b, base: b.rarity };
};
export const PET_VALS = Object.keys(PET_TABLE);
// The pet mini games. XP from the first MINI.perDay games each AEST day, shared by all of them. Failing (the lives run out)
// gives half the XP; a score of MINIS[game].greatScore or more gives 1.5x, and a perfect game (no life lost) 2x.
// greatScore is half of 1.5x the score a casual player usually gets (the sims in test/: vole-sim.mjs, shed-sim.mjs,
// tractor-sim.mjs); casual is that score. Everything a game needs to be tuned is here.
export const MINI = { secs: 40, xp: 100, perDay: 5, fail: 0.5, great: 1.5, perfect: 2 };
export const MINI_IDS = ['voles', 'sort', 'tractor'];
export const MINIS = {
  // Vole Patrol (2 Jan): tap the voles on the head before they run off with a potato
  voles: { name: 'Vole Patrol', lives: 10, greatScore: 800, casual: 1070 },
  // Sorting Shed (2 Jan): potatoes ride the belt; tap the left half for the small bin, the right half for the big one, and leave rotten ones.
  // trav: seconds a potato takes to cross the belt (at the start and at the end of the game); every: seconds between potatoes;
  // win: a potato can be sorted once it is this far along the belt (0 to 1); big/rotten/gold: shares of the potatoes; pts: points for a sort
  sort: { name: 'Sorting Shed', lives: 6, greatScore: 664, casual: 885, trav: [3.3, 1.9], every: [1.2, 0.65], win: 0.2, big: 0.5, rotten: 0.14, gold: 0.07, pts: 16 },
  // Tractor Dash (2 Jan): 3 lanes; tap left or right of the tractor (or swipe) to change lane. speed: pixels a second (start, end);
  // gap: pixels between rows; hazard: chance that another lane of a row has a rock or log (start, end); gold: share of piles; pts: points for a pile
  tractor: { name: 'Tractor Dash', lives: 5, greatScore: 829, casual: 1106, speed: [62, 125], gap: 64, hazard: [0.3, 0.75], gold: 0.08, pts: 12 },
};
// XP from level L to L + 1; every level gives one pet skill point
export const petXpFor = (L) => 100 + 50 * (L - 1);
const NO_PRESTIGE = Object.fromEntries(PRESTIGE_SLOTS.map((s) => [s, 'none']));

// The default outfit for each body. Body and skin tone are always free.
export const BODY_DEFAULTS = {
  male:   { hair: 'short', hairColor: 1, hat: 'straw', hatColor: 3, shirt: 2, pattern: 'plain', overalls: 0, length: 'long', extra: 'none', held: 'none', outfit: 'none', theme: 'none', ...NO_PRESTIGE },
  female: { hair: 'long',  hairColor: 1, hat: 'straw', hatColor: 3, shirt: 2, pattern: 'plain', overalls: 0, length: 'long', extra: 'none', held: 'none', outfit: 'none', theme: 'none', ...NO_PRESTIGE },
};
export const DEFAULT_LOOK = { body: 'male', skin: 1, ...BODY_DEFAULTS.male };

// Look slots that share an unlock. Dyes unlock a colour for shirt, overalls and hat at once.
export const SLOT_KEY = { hair: 'hair', hairColor: 'hairColor', hat: 'hat', hatColor: 'dye', shirt: 'dye', overalls: 'dye', pattern: 'pattern', length: 'length', extra: 'extra', held: 'held', outfit: 'outfit', theme: 'theme' };
for (const slot of PRESTIGE_SLOTS) SLOT_KEY[slot] = slot;
const FREE = new Set(['hair:short', 'hair:long', 'hairColor:1', 'hat:none', 'hat:straw', 'dye:0', 'dye:2', 'dye:3', 'pattern:plain', 'length:long', 'extra:none', 'held:none', 'outfit:none', 'theme:none']);
for (const slot of PRESTIGE_SLOTS) FREE.add(`${slot}:none`);
// Everything else unlocks in this order as total potatoes picked grows.
const UNLOCK_ORDER = [
  'hairColor:0', 'dye:1', 'hat:cap', 'hair:ponytail', 'length:short', 'dye:6', 'hairColor:3', 'extra:scarf', 'hair:bun',
  'hat:beanie', 'dye:7', 'hairColor:4', 'pattern:plaid', 'hair:curly', 'dye:4', 'extra:glasses', 'hat:bandana', 'hairColor:2',
  'dye:13', 'hair:braids', 'hat:cowboy', 'dye:5', 'pattern:stripes', 'hairColor:5', 'dye:9', 'hair:mohawk', 'extra:freckles',
  'hat:sunhat', 'dye:11', 'hairColor:6', 'dye:10', 'hair:bald', 'extra:shades', 'dye:12', 'hairColor:7', 'hat:tophat',
  'hairColor:9', 'dye:8', 'hairColor:8', 'hairColor:10', 'hat:crown',
  // 1 Jan: twenty more, spread much further apart so looks keep coming for weeks (farms past 24 need Replants)
  'held:pitchfork', 'hat:beret', 'held:shovel', 'extra:bowtie', 'hat:hardhat', 'pet:pet12', 'held:wateringcan', 'hat:sombrero', 'hat:bowler',
  'held:rake', 'pet:pet11', 'hat:viking', 'extra:flower', 'held:lantern', 'hat:sailor', 'pet:pet13', 'hat:gradcap', 'held:sunflower', 'hat:feathercap',
];
const FIRST_LAP = 41;   // the original unlocks: x1.8 apart; the later ones about x14 apart, from 10 trillion
const nice = (n) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / p) * p; };
export const UNLOCKS = UNLOCK_ORDER.map((key, k) => ({ key, at: k < FIRST_LAP ? nice(50 * Math.pow(1.8, k)) : nice(1e13 * Math.pow(10, (k - FIRST_LAP) * 1.15)) }));
const UNLOCK_AT = new Map(UNLOCKS.map((u) => [u.key, u.at]));
export const FREE_KEYS = FREE;
export const lookKey = (slot, val) => `${SLOT_KEY[slot]}:${val}`;
export const unlockAt = (slot, val) => {
  if (slot === 'body' || slot === 'skin') return 0;
  const k = lookKey(slot, val);
  if (PREMIUM.has(k)) return Infinity; // shop-only: never unlocked by picking potatoes
  if (PRESTIGE_BY_KEY.has(k)) return Infinity; // prestige rewards come from Replant tiers only
  return FREE.has(k) ? 0 : UNLOCK_AT.get(k) ?? Infinity;
};
export function unlockName(key) {
  const fl = FAIR_LOOK_BY_KEY.get(key);   // a Harvest Fair look
  if (fl) return fl.name;
  const [slot, v] = key.split(':');
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  switch (slot) {
    case 'dye': return `${DYE_NAMES[v]} clothing dye`;
    case 'hairColor': return `${HAIR_NAMES[v]} hair colour`;
    case 'hair': return `${cap(v)} hair style`;
    case 'hat': return { cap: 'Cap', beanie: 'Beanie', bandana: 'Bandana', cowboy: 'Cowboy hat', sunhat: 'Sun hat', tophat: 'Top hat', crown: 'Potato crown',
      pirate: 'Pirate hat', chef: "Chef's hat", wizard: 'Wizard hat', flowercrown: 'Flower crown', goldstraw: 'Golden straw hat', ...DAILY_HAT_NAMES,
      beret: 'Beret', hardhat: 'Hard hat', sombrero: 'Sombrero', bowler: 'Bowler hat', viking: 'Viking helmet', gradcap: 'Graduation cap', sailor: 'Sailor cap', feathercap: 'Feathered cap' }[v];
    case 'pattern': return `${cap(v)} shirt`;
    case 'length': return 'Short overalls';
    case 'extra': return { scarf: 'Scarf', glasses: 'Glasses', freckles: 'Freckles', shades: 'Sunglasses', eyepatch: 'Eye patch', bowtie: 'Bow tie', flower: 'Flower behind the ear', ...DAILY_EXTRA_NAMES }[v];
    case 'held': return { pitchfork: 'Pitchfork', shovel: 'Shovel', rake: 'Rake', wateringcan: 'Watering can', lantern: 'Lantern', sunflower: 'Sunflower' }[v];
    case 'pet': return petName(v);
    case 'outfit': return { astronaut: 'Astronaut outfit', knight: 'Knight armour', beekeeper: 'Beekeeper suit', santa: 'Santa suit', bunny: 'Easter bunny suit', witch: 'Witch costume', beach: 'Beach outfit', champion: 'Champion outfit', legend: 'Legend outfit', scarecrow: 'Scarecrow costume', ninja: 'Ninja outfit', firefighter: 'Firefighter gear', superhero: 'Superhero suit' }[v];
    case 'theme': return { christmas: 'Snowy Christmas farm', easter: 'Easter egg farm', halloween: 'Halloween farm', summer: 'Summer sunflower farm', space: 'Space Farm', castle: 'Castle Farm', bees: 'Bee Farm', ...Object.fromEntries(DAILY_THEMES.map((t) => [t.theme, t.name])) }[v];
    default: return key;
  }
}

// ---- Daily shop: one farm theme and one cosmetic each day (AEST), in a fixed rotation ----
// All of it is made for every age: friendly animals, no scary or violent themes, no real brands.
export const DAILY_THEMES = [
  { theme: 'lunar', name: 'Lunar New Year Farm', desc: 'Red lanterns, plum blossom and golden roosters, with a proud ox.' },
  { theme: 'solstice', name: 'Winter Solstice Farm', desc: 'Snow, candles and northern lights, with reindeer and penguins.' },
  { theme: 'shark', name: 'Shark Splash Farm', desc: 'Splash pools with friendly fins, sea turtles, seals and crabs.' },
  { theme: 'dino', name: 'Dino Days Farm', desc: 'Ferns, dino eggs and a sleepy volcano, with gentle long-necks.' },
  { theme: 'piratecove', name: 'Pirate Cove Farm', desc: 'Treasure chests, palm trees and anchors, with chatty parrots.' },
  { theme: 'fairy', name: 'Fairy Garden Farm', desc: 'Glowing mushrooms and fireflies, with a unicorn and bunnies.' },
  { theme: 'harvest', name: 'Autumn Harvest Farm', desc: 'Falling leaves, hay bales and apple crates, with turkeys.' },
  { theme: 'safari', name: 'Jungle Safari Farm', desc: 'Palms and tall grass, with an elephant, a zebra and toucans.' },
  { theme: 'sweets', name: 'Sweet Treats Farm', desc: 'Lollipops, candy canes and cupcakes, with a strawberry cow.' },
  { theme: 'rainbow', name: 'Rainy Rainbow Farm', desc: 'Gentle rain, puddles, umbrellas and a rainbow, with ducks.' },
  { theme: 'desert', name: 'Desert Oasis Farm', desc: 'Cacti, dunes and an oasis, with a camel and goats.' },
  { theme: 'moonlit', name: 'Moonlit Night Farm', desc: 'A big moon, stars and fireflies, with owls and sleepy sheep.' },
  { theme: 'blossom', name: 'Cherry Blossom Farm', desc: 'Cherry trees, tulips and drifting petals, with lambs and bunnies.' },
  { theme: 'robots', name: 'Robot Farm', desc: 'Gears, solar panels and drones, with robot cows and hens.' },
].map((t) => ({ ...t, id: `dtheme_${t.theme}`, grants: [`theme:${t.theme}`], price: 'A$4.99' }));
// Themes tied to a real date skip the daily rotation: they're on sale from 14 days before the date
// until the end of the day after it (AEST), every year.
// Lunar New Year (first day of the first lunar month), 2026-2050:
const LUNAR_NEW_YEAR = {
  2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19],
  2035: [2, 8], 2036: [1, 28], 2037: [2, 15], 2038: [2, 4], 2039: [1, 24], 2040: [2, 12], 2041: [2, 1], 2042: [1, 22], 2043: [2, 10],
  2044: [1, 30], 2045: [2, 17], 2046: [2, 6], 2047: [1, 26], 2048: [2, 14], 2049: [2, 2], 2050: [1, 23],
};
export const THEME_DATES = {
  dtheme_lunar: (y) => LUNAR_NEW_YEAR[y] || null,
  dtheme_solstice: () => [6, 21], // winter solstice in Australia
};
export const DATED_THEMES = DAILY_THEMES.filter((t) => THEME_DATES[t.id]);
const ROTATION = DAILY_THEMES.filter((t) => !THEME_DATES[t.id]);
const DAILY_HAT_NAMES = {
  dragonhat: 'Dragon dance hat', earmuffs: 'Fluffy earmuffs', sharkhood: 'Shark hood', dinohood: 'Dino hood', captain: "Captain's cap",
  fairyband: 'Fairy headband', acorn: 'Acorn cap', safari: 'Safari hat', propeller: 'Propeller beanie', rainhat: 'Rain hat',
  visor: 'Sun visor', nightcap: 'Starry nightcap', bunnyears: 'Bunny ears', robohelm: 'Robot helmet',
};
const DAILY_EXTRA_NAMES = { hearts: 'Heart glasses', stars: 'Star glasses', monocle: 'Monocle', moustache: 'Silly moustache', facepaint: 'Star face paint', snorkel: 'Snorkel mask', headphones: 'Headphones' };
const DAILY_HATS = Object.entries(DAILY_HAT_NAMES).map(([v, name]) => ({ id: `ditem_hat_${v}`, name, grants: [`hat:${v}`] }));
const DAILY_EXTRAS = Object.entries(DAILY_EXTRA_NAMES).map(([v, name]) => ({ id: `ditem_${v}`, name, grants: [`extra:${v}`] }));
const DAILY_HAIR = [13, 14, 15, 16, 17, 18, 19].map((i) => ({ id: `ditem_hair_${i}`, name: `${HAIR_NAMES[i]} hair colour`, grants: [`hairColor:${i}`] }));
// Alternate hats with an extra or a hair colour so two days in a row never sell the same kind of thing.
const EXTRA_OR_HAIR = DAILY_EXTRAS.flatMap((e, i) => [e, DAILY_HAIR[i]]);
export const DAILY_ITEMS = DAILY_HATS.flatMap((h, i) => [h, EXTRA_OR_HAIR[i]]).map((it) => ({ ...it, price: 'A$1.49' }));   // single items A$1.49 (1 Jan)
// What's on sale on a given AEST day, and when today's offers end.
// `owns(id)` says whether the player already has a product: owned offers are skipped and the next one in the
// rotation takes their place, so nobody is offered something they already bought.
export const DAILY_ITEM_SLOTS = 3;   // farmer items on sale each day
const mod = (a, n) => ((a % n) + n) % n;
function pickDaily(list, start, n, owns) {
  const out = [];
  for (let k = 0; k < list.length && out.length < n; k++) { const p = list[mod(start + k, list.length)]; if (!owns(p.id)) out.push(p); }
  return out;
}
export const dailyTheme = (now = Date.now(), owns = () => false) => pickDaily(ROTATION, aestDay(now), 1, owns)[0] || null;
export const ROTATING_THEMES = ROTATION;
export const dailyItems = (now = Date.now(), owns = () => false) => pickDaily(DAILY_ITEMS, aestDay(now) * DAILY_ITEM_SLOTS, DAILY_ITEM_SLOTS, owns);
export function dailyEnds(now = Date.now()) { const t = aest(now); return aestMidnight(t.y, t.m, t.d + 1); }
const DAILY_IDS = new Set([...ROTATION, ...DAILY_ITEMS].map((p) => p.id));
export const isDaily = (id) => DAILY_IDS.has(id);

// ---- Shop ----
// Prices are the Australian list prices set in the Play Console; the game shows Google's own
// localized price string when it has one. Coin packs: 100 coins per A$4.99, plus a bonus on
// bigger packs. The first purchase of each pack uses its "_first" product at 10% off.
// Cosmetics bought here can't be unlocked any other way, and outfit/seasonal pieces aren't sold alone.
export const SHOP = {
  // The ladder follows the usual store price points (US$0.99, 1.99, 4.99, 9.99, 19.99, 49.99) and is sized against
  // free play: an engaged free player earns about 60 Skill Coins a day (1 Jan), so the A$2.99 pack is two days and the
  // A$7.99 pack about a week. bonus: how many % more coins per dollar than the A$2.99 pack (shown as a badge).
  coinPacks: [
    { id: 'coins_55', coins: 55, bonus: 0, price: 'A$1.49', firstPrice: 'A$1.34' },
    { id: 'coins_120', coins: 120, bonus: 0, price: 'A$2.99', firstPrice: 'A$2.69' },
    { id: 'coins_350', coins: 350, bonus: 9, price: 'A$7.99', firstPrice: 'A$7.19' },
    { id: 'coins_760', coins: 760, bonus: 18, price: 'A$15.99', firstPrice: 'A$14.39' },
    { id: 'coins_1650', coins: 1650, bonus: 25, price: 'A$32.99', firstPrice: 'A$29.69' },
    { id: 'coins_4500', coins: 4500, bonus: 40, price: 'A$79.99', firstPrice: 'A$71.99' },
  ],
  // one-time: doubles cash per potato forever, plus a hat that can't be got any other way
  starter: { id: 'starter_pack', name: 'Starter Pack', desc: 'Double cash for every potato, forever, plus the Golden straw hat.', grants: ['hat:goldstraw'], price: 'A$4.99', fromMap: 1, cashMult: 2 },
  // Spud Jar: fills with 1 Skill Coin for every Skill Coin you earn in play; buy it to open it
  jar: { id: 'spud_jar', price: 'A$2.99', min: 60, cap: 300, capPerLevel: 50, bonusPerLevel: 0.1 },

  seasons: [
    // seasonal packs A$8.99 and themes A$7.49 (2 Jan); each pack also has a mythical pet
    { id: 'season_christmas', name: 'Christmas', desc: 'A snowy farm with twinkling lights, a Santa suit and a mythical Pegasus.', grants: ['outfit:santa', 'theme:christmas', 'pet:pet22'], price: 'A$8.99' },
    { id: 'season_easter', name: 'Easter', desc: 'Painted eggs and spring flowers, an Easter bunny suit and a mythical Unicorn.', grants: ['outfit:bunny', 'theme:easter', 'pet:pet23'], price: 'A$8.99' },
    { id: 'season_halloween', name: 'Halloween', desc: 'Jack-o\'-lanterns, bats and a spooky dusk, a witch costume and a mythical Dragon.', grants: ['outfit:witch', 'theme:halloween', 'pet:pet20'], price: 'A$8.99' },
    { id: 'season_summer', name: 'Summer', desc: 'Sunflowers and butterflies, a beach outfit and a mythical Phoenix.', grants: ['outfit:beach', 'theme:summer', 'pet:pet21'], price: 'A$8.99' },
  ],
  themes: [
    { id: 'theme_space', name: 'Space Farm', desc: 'Starry skies, a rocket, moon cows and little green aliens. Goes with the Astronaut.', grants: ['theme:space'], price: 'A$7.49' },
    { id: 'theme_castle', name: 'Castle Farm', desc: 'Banners, stone walls, torches and horses. Goes with the Knight.', grants: ['theme:castle'], price: 'A$7.49' },
    { id: 'theme_bees', name: 'Bee Farm', desc: 'Hives, honey pots, wildflowers and busy bees. Goes with the Beekeeper.', grants: ['theme:bees'], price: 'A$7.49' },
  ],
  outfits: [
    // full costumes A$4.99 (1 Jan)
    { id: 'outfit_astronaut', name: 'Astronaut', desc: 'Space suit and bubble helmet.', grants: ['outfit:astronaut'], price: 'A$4.99' },
    { id: 'outfit_knight', name: 'Knight', desc: 'Shining armour and a plumed helm.', grants: ['outfit:knight'], price: 'A$4.99' },
    { id: 'outfit_beekeeper', name: 'Beekeeper', desc: 'Suit, veiled hat and a friendly bee.', grants: ['outfit:beekeeper'], price: 'A$4.99' },
    { id: 'outfit_scarecrow', name: 'Scarecrow', desc: 'Patched burlap, a floppy straw hat and straw poking out everywhere.', grants: ['outfit:scarecrow'], price: 'A$4.99' },
    { id: 'outfit_ninja', name: 'Ninja', desc: 'A dark suit, a hood and a red headband.', grants: ['outfit:ninja'], price: 'A$4.99' },
    { id: 'outfit_firefighter', name: 'Firefighter', desc: 'Coat with shiny stripes and a red helmet.', grants: ['outfit:firefighter'], price: 'A$4.99' },
    { id: 'outfit_superhero', name: 'Superhero', desc: 'A blue suit, a red cape and a mask.', grants: ['outfit:superhero'], price: 'A$4.99' },
  ],
  items: [
    { id: 'item_hat_pirate', name: 'Pirate hat', grants: ['hat:pirate'], price: 'A$1.49' },
    { id: 'item_hat_chef', name: "Chef's hat", grants: ['hat:chef'], price: 'A$1.49' },
    { id: 'item_hat_wizard', name: 'Wizard hat', grants: ['hat:wizard'], price: 'A$1.49' },
    { id: 'item_hat_flowercrown', name: 'Flower crown', grants: ['hat:flowercrown'], price: 'A$1.49' },
    { id: 'item_hair_galaxy', name: 'Galaxy hair colour', grants: ['hairColor:11'], price: 'A$1.49' },
    { id: 'item_hair_flame', name: 'Flame hair colour', grants: ['hairColor:12'], price: 'A$1.49' },
    { id: 'item_eyepatch', name: 'Eye patch', grants: ['extra:eyepatch'], price: 'A$1.49' },
    // exotic pets (dogs and cats are earned by picking)
    ...EXTRA_PETS.filter((p) => p.shop).map((p) => ({ id: `item_pet_${p.name.toLowerCase().replace(/ /g, '')}`, name: p.name, desc: 'A rare pet that follows your farmer around the farm.', grants: [`pet:${p.val}`], price: 'A$1.49' })),
  ],
  // mythical pets on their own A$2.99 (also in the seasonal packs, and earned late in the game)
  pets: LEGEND_PETS.map((p) => ({ id: p.id, name: p.name, desc: 'A mythical pet that learns 4 pet skills. Also in a seasonal pack, or earn it late in the game (Pets menu, the paw button by the farm name).', grants: [`pet:${p.val}`], price: 'A$2.99' })),
  adCoins: 2,       // coins per rewarded ad
  adsPerDay: 10,    // daily cap on all rewarded ads together
  skipHours: 2,     // time-skip ad: this many hours of earnings straight away
  boost: { mult: 2, hours: 4, maxHours: 8 }, // ad: double cash for 4 hours (stacks to 8)
  rushAdSec: 60,    // ad: add 60 s to a Golden Rush, once per rush
  // boosts bought with Skill Coins and kept until the player uses them (Shop > Coins)
  coinBoosts: [
    { id: 'market', name: 'Market Rush', coins: 15, mult: 3, mins: 30, maxMins: 120 },  // cash per potato x3, adds to the ad boost
    { id: 'warp', name: 'Time Warp', coins: 25, hours: 2 },                               // 2 hours of earnings now
  ],
  // one purchase: ad rewards without watching (the same daily limit), and time away earns double
  pro: { id: 'pro_farmer', name: 'Pro Farmer', desc: 'Ad rewards straight away without watching the ad, and time away earns double.', grants: [], price: 'A$7.99', awayMult: 2 },
};
export const firstId = (packId) => packId + '_first';
// (Pro Farmer gives no looks but is kept forever like them, so it lives in the same list)
export const COSMETIC_PRODUCTS = [...SHOP.seasons, ...SHOP.themes, ...SHOP.outfits, ...SHOP.items, ...SHOP.pets, ...DAILY_THEMES, ...DAILY_ITEMS, SHOP.starter, SHOP.pro];

// ---- When seasonal packs are on sale (AEST): from 14 days before the holiday to its end ----
// Returns { start, end } in ms for the window that is open at `now` or the next one to open.
const SEASON_DAYS = {
  season_christmas: (y) => [aestMidnight(y, 12, 11), aestMidnight(y, 12, 26)],
  season_halloween: (y) => [aestMidnight(y, 10, 17), aestMidnight(y, 11, 1)],
  season_summer: (y) => [aestMidnight(y, 11, 17), aestMidnight(y + 1, 1, 1)],   // Australian summer, into the new year
  season_easter: (y) => { const [m, d] = easterDate(y); return [aestMidnight(y, m, d - 14), aestMidnight(y, m, d + 2)]; }, // to the end of Easter Monday
};
for (const [id, dateOf] of Object.entries(THEME_DATES)) {
  SEASON_DAYS[id] = (y) => { const md = dateOf(y); return md ? [aestMidnight(y, md[0], md[1] - 14), aestMidnight(y, md[0], md[1] + 2)] : [0, 0]; };
}
export function seasonWindow(id, now = Date.now()) {
  const f = SEASON_DAYS[id];
  if (!f) return null;
  const y = aest(now).y;
  for (const yy of [y - 1, y, y + 1]) { const [start, end] = f(yy); if (now < end) return { start, end }; }
  return null;
}
// Can this product be bought right now? (Owned items always stay wearable.)
export function productAvailable(id, now = Date.now(), owns = () => false) {
  if (DAILY_IDS.has(id)) return (dailyTheme(now, owns) || {}).id === id || dailyItems(now, owns).some((p) => p.id === id);
  const w = seasonWindow(id, now);
  if (w) return now >= w.start && now < w.end;
  return true;
}
// look key ('hat:pirate') -> product that grants it
// (a mythical pet is in a seasonal pack and sold on its own: PREMIUM names the one sold on its own, and
// PRODUCTS_FOR lists every product that grants a look)
export const PREMIUM = new Map(COSMETIC_PRODUCTS.flatMap((p) => p.grants.map((g) => [g, p.id])));
export const PRODUCTS_FOR = new Map();
for (const p of COSMETIC_PRODUCTS) for (const g of p.grants) PRODUCTS_FOR.set(g, [...(PRODUCTS_FOR.get(g) || []), p.id]);
export const ALL_PRODUCT_IDS = [...SHOP.coinPacks.flatMap((p) => [p.id, firstId(p.id)]), SHOP.jar.id, ...COSMETIC_PRODUCTS.map((p) => p.id)];

// ---- Hidden coins: a flat 1% chance on every hand dig. Nothing changes the chance. ----
// A hand dig also turns up this many seconds of the tools' digging, so tapping keeps paying once the
// tools are big (a dig is the hand's potatoes plus 0.2 s of tools: tapping 2 times a second adds 40%).
export const TAP_TOOL_SEC = 0.2;
// Skill Coins are also sold, so the free ones are kept in proportion (31 Dec playtest: heavy tappers
// dug up 16,000 a month). Hidden coins pay Skill Coins up to TAP_COINS_PER_DAY a day; after that a hidden
// coin pays TAP_COIN_CASH_MIN minutes of earnings instead. A daily challenge pays at most DAILY_MAX_COINS.
export const TAP_COINS_PER_DAY = 20;
export const TAP_COIN_CASH_MIN = 10;
export const DAILY_MAX_COINS = 12;
export const COIN_CHANCE = 0.01;
export const coinValue = () => 1; // the same on every map
// Golden potatoes: from farm 15, one sometimes sprouts; tapping it starts a Golden Rush.
export const GOLDEN = { fromMap: 14, every: [120, 240], lasts: 20, rush: 60, mult: 5 };

// ---- Procedural maps. Hand-tuned first six, then an endless generator. ----
// Farms after the last farmhouse upgrade (Gilded roof, farm 13): from farm 14 the basket holds
// 10% more on that farm, +10% more on each farm after (farm 14: +10%, farm 20: +70%). Helps the
// late game, where tools dig faster than the basket can carry. Returns a fraction (0.1 = +10%).
export const basketBonus = (i) => 0.1 * Math.max(0, i - 12);
const HAND_MAPS = [
  { name: 'Home Garden',      pal: { g1: '#5fa341', g2: '#548f38', soil: '#8a5a34', soil2: '#6f4627', leaf: '#3f9a3a', leaf2: '#2f7a2c', canopy: '#2f7d32', trunk: '#6b4423', rock: '#9a9a9a', flower: '#f4d03f', fence: '#c9a063', roof: '#b03a2e', wall: '#a8743f' } },
  { name: 'Sunny Meadow',     pal: { g1: '#9bc24a', g2: '#8bb23c', soil: '#93613a', soil2: '#774b2b', leaf: '#4aa63a', leaf2: '#378a2c', canopy: '#5aa83a', trunk: '#7a5230', rock: '#b0aa98', flower: '#ffffff', fence: '#d8b878', roof: '#c0562e', wall: '#b88a50' } },
  { name: 'Riverside Fields', pal: { g1: '#4fa58a', g2: '#44937a', soil: '#7d5a40', soil2: '#634430', leaf: '#35a070', leaf2: '#27805a', canopy: '#2a8a6a', trunk: '#5a4a38', rock: '#8aa0a8', flower: '#7ec8f0', fence: '#b09a78', roof: '#2e6fa0', wall: '#9a8060' } },
  { name: 'Autumn Hollow',    pal: { g1: '#b88a38', g2: '#a87a2e', soil: '#7c5232', soil2: '#654128', leaf: '#c8782a', leaf2: '#a85c1c', canopy: '#d0642a', trunk: '#5a3a20', rock: '#8a7a6a', flower: '#e8503a', fence: '#8a6a40', roof: '#8a3a22', wall: '#8a5a30' } },
  { name: 'Frostbite Hills',  pal: { g1: '#dbe9ef', g2: '#c8dce6', soil: '#6a5a5a', soil2: '#4e4242', leaf: '#4a8a7a', leaf2: '#35705f', canopy: '#2f6a5f', trunk: '#5a4a40', rock: '#9aaab8', flower: '#8ad0f0', fence: '#9a8a78', roof: '#4a6a8a', wall: '#8a7a68' } },
  { name: 'Ember Flats',      pal: { g1: '#c98a5e', g2: '#b97b50', soil: '#8a5236', soil2: '#74422b', leaf: '#5f9a3a', leaf2: '#4a7e2c', canopy: '#a8502e', trunk: '#5a3424', rock: '#b09080', flower: '#ffb02a', fence: '#8a6048', roof: '#a8402a', wall: '#c8a080' } },
];
export const ADJ = ['Mossy', 'Whispering', 'Crimson', 'Golden', 'Misty', 'Sleepy', 'Thunder', 'Emerald', 'Dusty', 'Lonely', 'Starlit', 'Crooked'];
export const NOUN = ['Hollow', 'Acres', 'Terrace', 'Ridge', 'Basin', 'Glen', 'Commons', 'Bottoms', 'Heath', 'Orchard', 'Fen', 'Steppe'];
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];

const DECOR = ['tree', 'bush', 'rock', 'flowers', 'pond', 'scarecrow', 'well', 'barrel', 'hay', 'stump', 'mushroom'];
export const DECOR_SIZE = { tree: [20, 24], bush: [14, 10], rock: [12, 9], flowers: [12, 8], pond: [26, 14], scarecrow: [12, 22], well: [14, 14], barrel: [10, 12], hay: [16, 12], stump: [12, 9], mushroom: [10, 9] };

// Capped so numbers stay finite on very deep maps (around map 330 the curve would overflow).
export const mapTarget = (i) => Math.min(1e300, Math.round(8000 * Math.pow(8, i)));
export const mapValue = (i) => Math.min(1e200, Math.pow(2.5, i));

const cache = new Map();
// Farm looks by the first word of the name: grass [hue, saturation, lightness], soil, and the hues
// of tree tops, flowers, roof and walls.
const FARM_LOOKS = [
  { g: [95, 40, 46], soil: [28, 38, 37], canopy: 110, flower: 330, roof: 8, wall: 32 },     // Mossy
  { g: [80, 26, 58], soil: [30, 30, 41], canopy: 95, flower: 285, roof: 200, wall: 40 },    // Whispering: sage
  { g: [88, 38, 50], soil: [14, 36, 40], canopy: 0, flower: 350, roof: 352, wall: 28 },     // Crimson: red clay, maples
  { g: [48, 55, 56], soil: [30, 40, 39], canopy: 70, flower: 15, roof: 212, wall: 36 },     // Golden: wheat
  { g: [158, 24, 62], soil: [25, 22, 43], canopy: 170, flower: 200, roof: 222, wall: 205 },  // Misty: mint
  { g: [266, 22, 66], soil: [24, 28, 41], canopy: 280, flower: 300, roof: 252, wall: 30 },  // Sleepy: lavender field
  { g: [175, 28, 46], soil: [25, 26, 37], canopy: 160, flower: 52, roof: 48, wall: 190 },   // Thunder: stormy teal
  { g: [140, 44, 45], soil: [26, 40, 37], canopy: 145, flower: 45, roof: 18, wall: 34 },    // Emerald
  { g: [38, 40, 63], soil: [28, 42, 45], canopy: 85, flower: 10, roof: 190, wall: 30 },     // Dusty: sand
  { g: [68, 25, 56], soil: [30, 30, 41], canopy: 80, flower: 200, roof: 28, wall: 45 },     // Lonely: pale olive
  { g: [195, 30, 58], soil: [25, 25, 39], canopy: 185, flower: 55, roof: 238, wall: 210 },  // Starlit: twilight blue-green
  { g: [32, 52, 53], soil: [20, 40, 37], canopy: 22, flower: 50, roof: 200, wall: 30 },     // Crooked: autumn
];
// Which of the 12 looks a farm uses (the six hand-made farms are matched to the nearest look);
// the music follows it too.
export const farmLook = (i) => (i < HAND_MAPS.length ? [0, 3, 7, 11, 4, 2][i] : ((i - HAND_MAPS.length) % 144) % 12);
export function mapDef(i) {
  if (cache.has(i)) return cache.get(i);
  const r = rng('spud-map-' + i);
  let name, pal;
  if (i < HAND_MAPS.length) {
    ({ name, pal } = HAND_MAPS[i]);
  } else {
    const k = i - HAND_MAPS.length;
    // Every adjective/noun pair is used once (144 names) before the cycle repeats with a numeral.
    const idx = k % 144, round = Math.floor(k / 144);
    name = `${ADJ[idx % 12]} ${NOUN[(idx * 5 + Math.floor(idx / 12)) % 12]}`;
    if (round > 0) name += round < ROMAN.length ? ROMAN[round] : ` ${round + 1}`;
    // the look follows the name's first word (Mossy, Golden, Misty…), with a little variety per farm;
    // grass and soil stay light enough to be easy on the eyes, and soil always looks like soil
    const t = FARM_LOOKS[idx % 12], j = (n) => (r() - 0.5) * n;
    const h = t.g[0] + j(12), gs = t.g[1] + j(6), gl = t.g[2] + j(5), sl = t.soil[2] + j(4);
    const H = (v) => ((v % 360) + 360) % 360;
    pal = {
      g1: hsl(H(h), gs, gl), g2: hsl(H(h), gs, gl - 5), soil: hsl(t.soil[0], t.soil[1], sl), soil2: hsl(t.soil[0], t.soil[1], sl - 7),
      leaf: hsl(105 + j(20), 48, 40), leaf2: hsl(105, 48, 31), canopy: hsl(t.canopy, 42, 36), trunk: hsl(25, 38, 30),
      rock: hsl(H(h), 8, 64), flower: hsl(t.flower, 80, 64), fence: hsl(30, 28, 62), roof: hsl(t.roof, 52, 44), wall: hsl(t.wall, 26, 56),
    };
  }
  // Decor in the yard to the left of the storehouse.
  const placed = [{ x: 84, y: 26, w: 28, h: 34 }]; // keep the farmer's spot clear
  const place = (type, minGap) => {
    const [w, h] = DECOR_SIZE[type];
    for (let t = 0; t < 60; t++) {
      const x = 4 + r() * (118 - w), y = 4 + r() * (56 - h);
      if (placed.every((p) => Math.abs(p.x - x) > (p.w + w) / 2 + minGap || Math.abs(p.y - y) > (p.h + h) / 2 + minGap)) {
        const o = { type, x: Math.round(x), y: Math.round(y), w, h };
        placed.push(o);
        return o;
      }
    }
    return null;
  };
  const decor = [];
  // every farm gets at least one tree (birds fly to and from it)
  const tree = place('tree', 3);
  if (tree) decor.push(tree);
  const n = 3 + Math.floor(r() * 2);
  for (let d = 0; d < n; d++) {
    const o = place(DECOR[Math.floor(r() * DECOR.length)], 3);
    if (o) decor.push(o);
  }
  const def = { i, name, pal, seed: 'spud-map-' + i, target: mapTarget(i), value: mapValue(i), decor };
  cache.set(i, def);
  return def;
}

// ---- Daily challenges ----
export const DAILY_TEMPLATES = [
  { id: 'pick',    text: (n) => `Pick ${fmt(n)} potatoes`,                    target: (m) => Math.max(40, Math.round(mapTarget(m) * 0.04)) }, // a session or two of picking on the newest farm
  { id: 'taps',    text: (n) => `Dig ${n} times by hand`,                target: () => 150 },
  { id: 'trips',   text: (n) => `Make ${n} trips to the storehouse`,     target: () => 8 },
  { id: 'crit',    text: (n) => `Land ${n} lucky digs`,                  target: () => 6 },
  { id: 'buy',     text: (n) => `Buy ${n} upgrades or tools`,            target: () => 5 },
  { id: 'coin',    text: (n) => `Find ${n} hidden Skill Coins while digging`,    target: () => 2 },
];

// ---- Greengrocer's orders (build 88): optional delivery orders in the Daily tab (rules in orders.js) ----
// Up to `max` orders wait at once; a new one comes every `everyH` hours (the timer waits while the board is full) and runs out after `lifeH` hours.
// Every shown order counts the potatoes picked from the moment it appears, on the home farm and on the Commune farm (as the daily challenges do).
// Size: `mins` minutes of the farm's normal picking (about 3 digs a second, as incomePerSec). Rewards: Skill Coins, minutes of earnings or x2 cash minutes.
export const ORDERS = {
  fromFarm: 1,                   // orders start from farm 2 (index 1), once the basics are learned
  max: 3, everyH: 2, lifeH: 24,
  goneH: 24,                     // a lapsed order stays on the board (greyed out) this long, or until the player clears it
  digsPerSec: 3,
  minWant: 30,                   // fewest potatoes an order asks for
  ribbons: 6, ribbonClaims: 3,   // Harvest Fair Ribbons for each of the first 3 orders claimed each day (FAIR.pts.order)
  coinsPerDay: 6, coinCashMin: 2,   // Skill Coins orders give per day at most; a coin over the cap pays coinCashMin minutes of earnings instead
  sizes: [                       // weight: how often; rew: what the order can pay
    { weight: 4, mins: 10, rew: [{ k: 'coins', n: 2 }, { k: 'cash', n: 2 }] },
    { weight: 4, mins: 20, rew: [{ k: 'coins', n: 3 }, { k: 'cash', n: 3 }, { k: 'boost', n: 10 }] },
    { weight: 2, mins: 30, rew: [{ k: 'coins', n: 5 }, { k: 'cash', n: 5 }, { k: 'boost', n: 15 }] },
  ],
  who: ['grocer', 'chips', 'canteen'],
};
export const ORDER_WHO = { grocer: 'Greengrocer', chips: 'Chip shop', canteen: 'School canteen' };

// ---- Weekend events (free, AEST Saturday and Sunday), alternating each week ----
export const EVENTS = {
  seeds: { name: 'Double Seed Potatoes weekend', desc: 'Replant this weekend for twice the Seed Potatoes.' },
  golden: { name: 'Golden Potato Festival', desc: 'Golden potatoes sprout twice as often, on every farm.' },
};
export function eventNow(now = Date.now()) {
  const d = new Date(now + 10 * 3600e3), dow = d.getUTCDay();  // AEST
  if (dow !== 6 && dow !== 0) return null;
  const sat = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (dow === 0 ? 1 : 0)) - 10 * 3600e3;
  const week = Math.floor((sat + 10 * 3600e3) / (7 * 86400e3));
  const id = week % 2 ? 'seeds' : 'golden';
  return { id, ...EVENTS[id], ends: sat + 2 * 86400e3 };
}

// ---- Achievements: one-time Skill Coin rewards ----
// test(s, st, x): s = save, st = derived stats, x = { looks, allLooks, toolsOwned } computed by the game
const big = (n) => (n < 1e6 ? n.toLocaleString('en') : fmt(n).replace('.00', ''));
// prog(s, st, x) -> [value, goal]: how far along it is, for the "Next goal" bar (optional)
const A = (id, name, desc, coins, test, prog) => ({ id, name, desc, coins, test, prog });
export const ACHIEVEMENTS = [
  ...[[1e3, 5], [1e6, 10], [1e9, 20], [1e12, 30], [1e18, 50], [1e24, 75], [1e30, 100]].map(([n, c], i) =>
    ({ ...A(`pick${i}`, ['First Harvest', 'Spud Millionaire', 'Billion-Spud Legend', 'Trillion Tater', 'Potato Magnate', 'Tuber Tycoon', 'Potato Empire'][i], `Pick ${big(n)} potatoes in total`, c, (s) => s.total >= n, (s) => [s.total, n]),
      ...(i === 0 ? { reward: 'Reward: your first pet!' } : {}) })),   // the first one is also what brings the first pet (FIRST_PET_AT); reward: shown under the Next goal bar
  ...[[5, 10], [10, 20], [20, 30], [30, 50], [40, 75]].map(([n, c]) => A(`farm${n}`, `Farm ${n}`, `Reach farm ${n}`, c, (s) => Math.max(s.unlockedMax, s.bestMap || 0) + 1 >= n, (s) => [Math.max(s.unlockedMax, s.bestMap || 0) + 1, n])),
  ...[[1, 15], [10, 30], [25, 50], [50, 75], [100, 150]].map(([n, c]) => A(`replant${n}`, n === 1 ? 'Fresh Start' : `Replanted x${n}`, n === 1 ? 'Replant for the first time' : `Replant ${n} times`, c, (s) => (s.replants || 0) >= n, (s) => [s.replants || 0, n])),
  ...[[1e3, 5], [1e4, 15], [1e5, 40]].map(([n, c]) => A(`taps${n}`, ['Green Thumbs', 'Dirt Under the Nails', 'Tough as Boots'][Math.log10(n) - 3], `Dig ${big(n)} times by hand`, c, (s) => s.taps >= n, (s) => [s.taps, n])),
  ...[[10, 10], [100, 40]].map(([n, c]) => A(`coins${n}`, n === 10 ? 'Sharp Eyes' : 'Treasure Hunter', `Find ${n} hidden Skill Coins`, c, (s) => s.coinsFound >= n, (s) => [s.coinsFound, n])),
  ...[[7, 20], [30, 60]].map(([n, c]) => A(`streak${n}`, n === 7 ? 'A Fair Dinkum Week' : 'Month of Harvests', `Reach a ${n}-day daily challenge streak`, c, (s) => (s.bestStreak || 0) >= n, (s) => [Math.max(s.bestStreak || 0, (s.daily && s.daily.streak) || 0), n])),
  ...[[1, 10], [50, 40]].map(([n, c]) => A(`rush${n}`, n === 1 ? 'Gold Rush' : 'Golden Touch', n === 1 ? 'Start a Golden Rush. Strike gold!' : `Start ${n} Golden Rushes`, c, (s) => (s.rushes || 0) >= n, (s) => [s.rushes || 0, n])),
  A('tools', 'Shed Full of Gear', 'Own at least one of every tool. What a shed!', 75, (s, st, x) => x.toolsOwned),
  A('looks', 'Dressed for Success', 'Unlock every look you can get by picking', 50, (s, st, x) => x.looks >= x.allLooks, (s, st, x) => [x.looks, x.allLooks]),
  A('hauler', 'Hired Help', 'Hire the Hired Hauler. No more lugging, mate!', 5, (s) => (s.upg.hauler || 0) > 0),
];

// ---- Daily gift calendar: one gift per day you play, 7-day cycle. Missing a day never resets it. ----
// coins: Skill Coins; cash: minutes of current income; boost: hours of the x2 cash boost
export const CALENDAR = [{ coins: 10 }, { cash: 10 }, { coins: 15 }, { boost: 2 }, { coins: 20 }, { cash: 30 }, { coins: 50 }];

// ---- Weather (every 8-15 minutes of play, lasts 2 minutes) and the travelling merchant ----
export const WEATHER = {
  rain: { name: 'Rain shower', desc: 'Hand digs x2 while it rains.', hand: 2 },
  sun: { name: 'Sunny spell', desc: 'Tools dig x1.5 in the sunshine.', tools: 1.5 },
};
// ---- Time away (build 87) ----
// A Welcome-back popup shows after more than `welcomeSec` away, even when nothing was earned. Before the Hired Hauler, time away
// pays potatoes and cash like a Hauler at `noHaulerShare` of the Hauler's away rate, for up to `noHaulerHours` hours (so the Hauler stays worth buying).
export const AWAY = { welcomeSec: 300, noHaulerShare: 0.5, noHaulerHours: 2 };
// "Your farming story" (Me > My stats): the play time when each thing first happened, kept on the phone only (and in the Send feedback email if the player sends it).
// [id, label, short code for the email]
export const STORY = [
  ['tut', 'Tutorial done', 'tut'], ['upg', 'First upgrade', 'upg'], ['tool', 'First tool', 'tool'], ['hauler', 'Hired Hauler', 'haul'], ['pet', 'First pet', 'pet'],
  ['farm2', 'Farm 2', 'f2'], ['farm5', 'Farm 5', 'f5'], ['replant', 'First Replant', 'replant'], ['mini', 'First pet game', 'mini'], ['season', 'First Fair reward', 'season'],
];
export const WEATHER_TIMING = { every: [480, 900], lasts: 120 };
export const MERCHANT = { every: [600, 1200], stays: 60, boostMult: 3, boostSec: 180, cashShare: 0.1, coinPrice: 5, coinCashMin: 60 };


// ---- Communes: 4 to 6 players pick a shared weekly potato goal on a fresh Commune farm ----
// Opens on farm 5. Each player's Commune farm starts at farm 1 every week and can go to farm 100, with
// the player's skills and Hybridisations working on it (Seed Potatoes from Replant do not: they stay on
// the home farm). The group wins when all its potatoes together reach the target.
export const CO = {
  unlockMap: 4,            // map index reached before the Commune opens (farm 5)
  minMembers: 4, maxMembers: 6,
  maxLevel: 99,            // farms 1..100 (map index 0..99)
  target: 5.0e23,          // potatoes the whole group needs in a week's 6 farming days: 5 sensible casual players (12 min a day, test/commune-sim.mjs, 2 Jan: with the new Legend skills)
  shareCap: 0.4,           // one player's potatoes count up to 40% of the target, so it takes at least three players
  voteAfterDays: 2,        // votes open on day 3 of the week
  playDays: 6,             // farming runs Monday to Saturday; Sunday is collection day (results and prizes)
  minPlay: 20 * 60,        // seconds on the Commune farm in a week to share the prize (about 3 minutes a day)
  freePerDay: 1, paidPerDay: 5,
};
// Boosts players send each other (bought with Skill Coins; one free Dig Frenzy a day)
export const CO_BOOSTS = [
  { id: 'frenzy', name: 'Dig Frenzy', coins: 10, mult: 2, mins: 30 },
  { id: 'sack', name: 'Potato Sack', coins: 20, hours: 1 },
];
// Hybridisation: one pick per weekly win, each up to 10 picks. None of them touch Skill Coins.
export const HYBRID = [
  { id: 'value', name: 'Potato value', per: 0.025, desc: 'Potatoes sell for 2.5% more' },
  { id: 'hand', name: 'Strong roots', per: 0.025, desc: 'Hand digging finds 2.5% more' },
  { id: 'tools', name: 'Hardy tools', per: 0.025, desc: 'Tools dig 2.5% more' },
  { id: 'basket', name: 'Deep baskets', per: 0.025, desc: 'Baskets hold 2.5% more' },
  { id: 'price', name: 'Thrifty farmer', per: 0.025, desc: 'Upgrades and tools cost 2.5% less' },
  { id: 'away', name: 'Night shift', per: 0.05, desc: 'Time away earns 5% more' },
];
export const HYBRID_MAX = 10;
// Full outfits for 25 and 50 weekly wins
export const CO_OUTFITS = [
  { wins: 25, id: 'champion', name: 'Champion outfit' },
  { wins: 50, id: 'legend', name: 'Legend outfit' },
];
LOOK_OPTS.outfit.push('champion', 'legend');
// Names other players see. Never typed in, so nothing unkind can show up in someone else's game.
export const CO_ADJ = ['Sunny', 'Plucky', 'Brave', 'Jolly', 'Muddy', 'Golden', 'Rosy', 'Clever', 'Happy', 'Lucky', 'Merry', 'Swift', 'Quiet', 'Bold', 'Cozy', 'Dusty'];
export const CO_NAMES = ['Tater', 'Spud', 'Pip', 'Russet', 'Nugget', 'Biscuit', 'Maple', 'Sprout', 'Clover', 'Pickles', 'Barley', 'Turnip', 'Hazel', 'Rusty', 'Olive', 'Parsley', 'Fennel', 'Pebble', 'Willow', 'Bramble'];
export const CO_GROUP = ['Patch', 'Field', 'Furrow', 'Plot', 'Acre', 'Harvest'];
// Weeks run Monday to Sunday, Australian Eastern time (like the daily challenges)
export const weekOf = (now = Date.now()) => Math.floor((aestDay(now) + 3) / 7);
// (aestDay counts from 1 Jan 2026, a Thursday, so day + 3 lines weeks up with Mondays)
export const weekStart = (w) => Date.UTC(2026, 0, 1) + (w * 7 - 3) * 86400e3 - 10 * 3600e3;
// when farming on the Commune farm ends for week w (Saturday midnight AEST); Sunday is collection day
export const farmEnd = (w) => weekStart(w) + CO.playDays * 86400e3;
// Stage 1 members: potatoes a week on the Commune farm for each play style, and how a week's potatoes
// build up day by day (share of the week by the end of day 0..7). From test/commune-sim.mjs.
export const CO_PROFILES = { idle: 4.7e16, casual: 1.0e23, regular: 2.94e23, hardcore: 6.97e23 };   // a week's 6 farming days on the Commune farm (test/commune-sim.mjs, 2 Jan)
export const CO_CURVE = [0, 0.04, 0.13, 0.28, 0.48, 0.73, 1];   // share of the week by the end of farming day 0..6

// ============================================================================================
// Harvest Fair (weekly themes, a 4-week season track, the Fair Pass), Heirloom Potatoes and the
// guided first Replant (6 Jan). Every number here can be tuned; test/fair-test.mjs and the
// playtests (test/playtest.mjs) show what a change does.
// ============================================================================================

// What the commune's made-up members (commune.js) pick from: the looks as they were before the Fair
// added its seasonal colours, hats, scarves and themes (so groups made from a seed stay the same).
export const LOOK_BASE = Object.fromEntries(Object.entries(LOOK_OPTS).map(([k, v]) => [k, v.slice()]));

// ---- The Fair ----
// A season is 4 weeks (Monday 00:00 AEST). Season 1 is the 4 weeks from the first Monday on or after
// 4 Jan 2027 (that Monday is 4 Jan). The season number comes from the week number, so no server is needed.
export const FAIR = {
  name: 'Harvest Fair', points: 'Ribbons', passName: 'Fair Pass',
  passId: 'fair_pass', price: 'A$4.99',
  weeks: 4, tiers: 30, tierPts: 140,
  firstWeek: weekOf(aestMidnight(2027, 1, 4)),
  // Ribbons: a daily challenge claimed, the daily gift, a pet game (the 5 a day that give XP), each
  // weekly task, and a few for active play (per minute of play, up to `minuteCap` a day). Rewarded ads give none.
  pts: { daily: 12, gift: 30, mini: 6, minute: 2, minuteCap: 100, order: 6 },
  cycle: 13,                  // season sets in a year: the set is (season - 1) % 13
};
export const fairSeason = (now = Date.now()) => Math.max(1, Math.floor((weekOf(now) - FAIR.firstWeek) / FAIR.weeks) + 1);
export const fairSeasonStart = (season) => weekStart(FAIR.firstWeek + (season - 1) * FAIR.weeks);
export const fairSeasonEnd = (season) => fairSeasonStart(season + 1);
export const fairWeekIndex = (now = Date.now()) => Math.min(FAIR.weeks - 1, Math.max(0, (weekOf(now) - FAIR.firstWeek) % FAIR.weeks));
// (the Fair opens with season 1; before that nothing earns Ribbons and the pass can't be bought)
export const fairOpen = (now = Date.now()) => now >= fairSeasonStart(1);
export const fairTier = (points) => Math.min(FAIR.tiers, Math.max(0, Math.floor(points / FAIR.tierPts)));

// Weekly themes, 10 in a rotation (week number mod 10). Each has 3 tasks made of things the game already counts:
// id is the counter (taps, crit, coin, pick, buy, tool, golden, mini, daily), n the goal (a number, or a
// function of the farm the player is on for potato counts), pts the Ribbons it pays.
// (counters: taps, crit, coin, buy, pick, tool, golden, mini, daily)
const potatoGoal = (share) => (lv) => Math.max(40, Math.round(mapTarget(lv) * share));
export const FAIR_TEXT = {
  taps: (n) => `Dig ${fmt(n)} times by hand`, crit: (n) => `Land ${fmt(n)} lucky digs`, coin: (n) => `Find ${fmt(n)} hidden Skill Coins while digging`,
  buy: (n) => `Buy ${fmt(n)} upgrades or tools`, pick: (n) => `Pick ${fmt(n)} potatoes`,
  tool: (n) => `Dig ${fmt(n)} potatoes with tools`, golden: (n) => `Catch ${fmt(n)} golden potatoes`, mini: (n) => `Finish ${n} pet games`,
  daily: (n) => `Claim ${n} daily challenges`,
};
// Goals were sized with the playtest bots (test/playtest.mjs): the "regular" player can finish the first kind in most weeks, and only a
// hardcore player finishes the big ones, so a casual player earns their Ribbons from the daily things and a steady tier track.
// (Digs, lucky digs and buys count far more for a bot than for a person; with no data collected, these are the first thing to tune.)
export const FAIR_THEMES = [
  { id: 'tool', name: 'Tool Week', tasks: [{ id: 'tool', n: potatoGoal(0.8), pts: 200 }, { id: 'buy', n: 3000, pts: 150 }, { id: 'crit', n: 100000, pts: 250 }] },
  { id: 'golden', name: 'Golden Week', tasks: [{ id: 'golden', n: 150, pts: 250 }, { id: 'crit', n: 100000, pts: 200 }, { id: 'coin', n: 2000, pts: 250 }] },
  { id: 'pet', name: 'Pet Week', tasks: [{ id: 'mini', n: 30, pts: 250 }, { id: 'daily', n: 21, pts: 150 }, { id: 'taps', n: 150000, pts: 250 }] },
  { id: 'dig', name: 'Digging Week', tasks: [{ id: 'taps', n: 60000, pts: 200 }, { id: 'crit', n: 100000, pts: 250 }, { id: 'pick', n: potatoGoal(1), pts: 150 }] },
  { id: 'basket', name: 'Basket Week', tasks: [{ id: 'pick', n: potatoGoal(1), pts: 200 }, { id: 'buy', n: 3000, pts: 200 }, { id: 'taps', n: 150000, pts: 250 }] },
  { id: 'treasure', name: 'Treasure Week', tasks: [{ id: 'coin', n: 2000, pts: 250 }, { id: 'golden', n: 150, pts: 250 }, { id: 'taps', n: 60000, pts: 150 }] },
  { id: 'market', name: 'Market Week', tasks: [{ id: 'buy', n: 3000, pts: 200 }, { id: 'daily', n: 21, pts: 150 }, { id: 'mini', n: 30, pts: 200 }] },
  { id: 'lucky', name: 'Lucky Week', tasks: [{ id: 'crit', n: 100000, pts: 250 }, { id: 'coin', n: 2000, pts: 250 }, { id: 'golden', n: 150, pts: 200 }] },
  { id: 'daily', name: 'Farmer Week', tasks: [{ id: 'daily', n: 21, pts: 250 }, { id: 'mini', n: 30, pts: 200 }, { id: 'pick', n: potatoGoal(2), pts: 150 }] },
  { id: 'toolshed', name: 'Toolshed Week', tasks: [{ id: 'tool', n: potatoGoal(0.8), pts: 250 }, { id: 'buy', n: 3000, pts: 150 }, { id: 'pick', n: potatoGoal(2), pts: 150 }] },
];
export const fairTheme = (week) => FAIR_THEMES[((week % FAIR_THEMES.length) + FAIR_THEMES.length) % FAIR_THEMES.length];

// The 13 season sets. Each gives 3 free cosmetics (a pennant at tier 5, hair colour at tier 15, clothing dye at tier 30) and 3 for the
// pass (hat at tier 10, scarf at tier 20, farm theme at tier 30). All of them are colour and pattern variants of art
// the game already has: the hat is a beanie, cap or bandana with its own colours and pattern (sprites.js), the scarf
// is the scarf, and the farm theme mixes decorations and weather other themes already use (themes.js).
const FAIR_SETS = [
  { name: 'Sunny Fair', main: '#ffc83a', trim: '#ff8a2a', hat: 'beanie', pattern: 'stripes', hair: '#ffdc5a', theme: { items: [['sunflower', 16, 4], ['daisy', 14, 2]], flyers: [['butterfly', 4]], tint: 'rgba(255,200,90,0.09)' } },
  { name: 'Berry Fair', main: '#b0305a', trim: '#f07aa0', hat: 'cap', pattern: 'dots', hair: '#c84a7a', theme: { items: [['bloom', 24, 2], ['tulip', 12, 2], ['gumdrop', 6, 2]], sky: { petals: 16, petalCol: ['#f07aa0', '#ffc0d8'] }, tint: 'rgba(200,60,120,0.07)' } },
  { name: 'Honey Fair', main: '#e8a81a', trim: '#7a4a10', hat: 'bandana', pattern: 'check', hair: '#f0b830', theme: { items: [['hive', 4, 5], ['honeypot', 4, 3], ['wildflower', 22, 2]], flyers: [['bee', 7]], tint: 'rgba(255,190,60,0.08)' } },
  { name: 'Maple Fair', main: '#c8501e', trim: '#f0b040', hat: 'beanie', pattern: 'stripes', hair: '#d8602a', theme: { items: [['bale', 4, 6], ['gourd', 8, 3], ['applecrate', 3, 4]], sky: { leaves: 30 }, tint: 'rgba(255,130,40,0.08)' } },
  { name: 'Mist Fair', main: '#8aa8c0', trim: '#e8f0f8', hat: 'cap', pattern: 'dots', hair: '#a8c0d8', theme: { items: [['puddle', 8, 5], ['fern', 10, 3], ['glowshroom', 6, 2]], sky: { rain: 24 }, tint: 'rgba(110,140,170,0.16)' } },
  { name: 'Lantern Fair', main: '#d83a3a', trim: '#ffd84a', hat: 'bandana', pattern: 'check', hair: '#e85a4a', theme: { items: [['lantern', 7, 4], ['goldcoin', 10, 2], ['plumtree', 2, 7]], flyers: [['skylantern', 4]], tint: 'rgba(255,60,40,0.06)' } },
  { name: 'Starlight Fair', main: '#2a2a7a', trim: '#ffe07a', hat: 'beanie', pattern: 'dots', hair: '#4a4ab0', theme: { items: [['moon', 1, 8, 'sky'], ['glowshroom', 8, 2], ['lantern', 3, 4]], sky: { stars: 36, fireflies: 10 }, tint: 'rgba(20,20,80,0.28)' } },
  { name: 'Pumpkin Fair', main: '#e87a1a', trim: '#3a2a1a', hat: 'cap', pattern: 'stripes', hair: '#f08a2a', theme: { items: [['pumpkin', 10, 5], ['gourd', 6, 3], ['bale', 3, 6]], tint: 'rgba(255,120,30,0.09)' } },
  { name: 'Frost Fair', main: '#7ac0e8', trim: '#ffffff', hat: 'beanie', pattern: 'dots', hair: '#9ad0f0', theme: { items: [['snow', 20, 4], ['pine', 2, 9, 'top'], ['candle', 4, 2]], sky: { flakes: 34 }, tint: 'rgba(120,180,240,0.10)' } },
  { name: 'Candy Fair', main: '#ff7ab8', trim: '#7ae0e8', hat: 'bandana', pattern: 'stripes', hair: '#ff8ac8', theme: { items: [['lollipop', 6, 3], ['candycane', 6, 3], ['gumdrop', 10, 2], ['cupcake', 3, 3]], tint: 'rgba(255,120,200,0.07)' } },
  { name: 'Meadow Fair', main: '#4aa04a', trim: '#f0e060', hat: 'cap', pattern: 'check', hair: '#5ab85a', theme: { items: [['tallgrass', 14, 3], ['daisy', 16, 2], ['wildflower', 14, 2]], flyers: [['butterfly', 5]], tint: 'rgba(120,220,90,0.06)' } },
  { name: 'Ember Fair', main: '#c83a1a', trim: '#ffb030', hat: 'beanie', pattern: 'dots', hair: '#e04a22', theme: { items: [['torch', 5, 3], ['lantern', 4, 4], ['candle', 6, 2]], sky: { fireflies: 22 }, tint: 'rgba(255,90,30,0.12)' } },
  { name: 'Lilac Fair', main: '#9a6ad8', trim: '#f0d0ff', hat: 'cap', pattern: 'stripes', hair: '#b08ae8', theme: { items: [['bloom', 18, 2], ['glowshroom', 8, 2], ['tulip', 10, 2]], sky: { petals: 22, petalCol: ['#c8a0f0', '#f0d0ff'] }, tint: 'rgba(150,90,220,0.09)' } },
].map((s, i) => ({ ...s, i, id: String(i + 1).padStart(2, '0') }));
export const fairSet = (season) => FAIR_SETS[(((season - 1) % FAIR.cycle) + FAIR.cycle) % FAIR.cycle];
export const FAIR_SET_LIST = FAIR_SETS;

// Look values the sets add. Every list only ever gets added to (saves store the index or the name).
// (a hair colour and a clothing dye are colours; a hat, scarf and farm theme are named looks)
export const FAIR_LOOKS = [];       // { id, set, kind, slot, val, name }
export const FAIR_HAT = {};         // hat value -> { base, main, trim, pattern }
export const FAIR_SCARF = {};       // extra value -> { main, trim }
export const FAIR_HELD = {};        // held value -> { main, trim }: the season's pennant, the free look at tier 5 (build 87)
export const FAIR_THEME_DEFS = {};  // theme value -> a themes.js definition
export const FAIR_LOOK_BY_KEY = new Map();   // look key ('hat:fhat03') -> entry
const FAIR_KINDS = { hair: 'hair colour', dye: 'clothing dye', hat: 'hat', scarf: 'scarf', theme: 'farm', flag: 'pennant' };
for (const s of FAIR_SETS) {
  const add = (kind, slot, val) => {
    const e = { id: `${s.id}:${kind}`, set: s.i, kind, slot, val, key: lookKey(slot, val), name: kind === 'theme' ? `${s.name} farm` : `${s.name} ${FAIR_KINDS[kind]}` };
    FAIR_LOOKS.push(e); FAIR_LOOK_BY_KEY.set(e.key, e);
  };
  LOOK_OPTS.held.push(`fflag${s.id}`); FAIR_HELD[`fflag${s.id}`] = { main: s.main, trim: s.trim }; add('flag', 'held', `fflag${s.id}`);   // (first in the list: the looks are shown in tier order; saves store the ids, so the order does not matter)
  LOOK_OPTS.hairColor.push(s.hair); HAIR_NAMES.push(s.name); add('hair', 'hairColor', LOOK_OPTS.hairColor.length - 1);
  LOOK_OPTS.shirt.push(s.main); DYE_NAMES.push(s.name); add('dye', 'shirt', LOOK_OPTS.shirt.length - 1);   // (shirt, overalls and hat colour share one list of dyes)
  LOOK_OPTS.hat.push(`fhat${s.id}`); FAIR_HAT[`fhat${s.id}`] = { base: s.hat, main: s.main, trim: s.trim, pattern: s.pattern }; add('hat', 'hat', `fhat${s.id}`);
  LOOK_OPTS.extra.push(`fscarf${s.id}`); FAIR_SCARF[`fscarf${s.id}`] = { main: s.main, trim: s.trim }; add('scarf', 'extra', `fscarf${s.id}`);
  LOOK_OPTS.theme.push(`fair${s.id}`); FAIR_THEME_DEFS[`fair${s.id}`] = s.theme; add('theme', 'theme', `fair${s.id}`);
}
export const fairLookFor = (season, kind) => FAIR_LOOKS.find((e) => e.set === fairSet(season).i && e.kind === kind);

// Rewards. k: coins | cash (minutes of income) | boost (hours of cash x2) | rush (a Golden Rush) | market (a Market Rush
// to use later) | warp (a Time Warp to use later) | treat (Mysterious Pet Treats, paid row only) | petxp (XP for the worn pet; it doesn't use up the 5 games a day) | look.
const F = (k, n) => ({ k, n });
export const FAIR_FREE = [
  F('cash', 10), F('coins', 5), F('petxp', 60), F('boost', 2), F('coins', 5), F('rush'), F('cash', 20), F('coins', 5), F('petxp', 100), F('market'),
  F('coins', 5), F('boost', 2), F('cash', 30), F('coins', 5), { k: 'look', kind: 'hair' }, F('petxp', 120), F('coins', 5), F('rush'), F('cash', 45), F('warp'),
  F('coins', 5), F('petxp', 150), F('boost', 2), F('coins', 5), F('cash', 60), F('market'), F('coins', 5), F('petxp', 200), F('coins', 5), { k: 'look', kind: 'dye' },
];
// the pass: 5 Skill Coins on every tier (3 times the free track's 50), and a hat, a scarf and a farm theme on tiers 10, 20 and 30
export const FAIR_PAID_COINS = 5;
export const FAIR_PAID_LOOKS = { 10: 'hat', 20: 'scarf', 30: 'theme' };
export const fairPaidReward = (tier) => [F('coins', FAIR_PAID_COINS), ...(FAIR_PAID_LOOKS[tier] ? [{ k: 'look', kind: FAIR_PAID_LOOKS[tier] }] : []), ...(tier % TREAT.every === 0 ? [F('treat', TREAT.per)] : [])];
// tier 5 also gives the season's pennant (an early look for everyone, build 87); the looks at tiers 15 and 30 stay
export const FAIR_FREE_LOOKS = { 5: 'flag' };
export const fairFreeReward = (tier) => [FAIR_FREE[tier - 1], ...(FAIR_FREE_LOOKS[tier] ? [{ k: 'look', kind: FAIR_FREE_LOOKS[tier] }] : [])];

// ---- Heirloom Potatoes ----
// Rare finds while digging (by hand and by tools) from the first Replant or farm 20, whichever comes first. 24 in 6 sets
// of 4, real potato varieties. Each adds `per` to the value of every potato; a finished set adds its own bonus.
// Finds: a dig (hand) or a second of tools digging rolls `hand` / `tool`; at most `perDay` finds a day (AEST day of the phone), so
// a long session does not finish the collection. A find is a new one with chance `fresh`, else any of the 24 (so a duplicate
// can come up: this is what makes the last ones take a while).
// A duplicate pays Seed Potatoes (`dupeSeeds` of the player's Seed Potatoes, at least 1), or coins before the first Replant.
// Starter set (build 87): the first set (`starterSet`, 4 of the 24) can turn up from farm `starterFromFarm`, or from the first Replant if that comes sooner, so a casual
// player finds something early. Until farm 20 or the first Replant only these 4 can turn up, each one new, at `starterRate` times the usual chance.
export const HEIR = {
  fromFarm: 20, per: 0.02, hand: 1 / 27000, tool: 1 / 9500, perDay: 1, fresh: 0.27, dupeSeeds: 0.01, dupeCoins: 3,
  starterFromFarm: 8, starterSet: 0, starterRate: 8,
};
// col: [skin, shade, light, mark]; shape: round | long | finger; mark: none | eyes | speckle | stripe
export const HEIRLOOM_SETS = [
  { id: 'purple', name: 'Purple Patch', bonus: { tools: 0.1 }, desc: 'Tools dig 10% more' },
  { id: 'rosy', name: 'Rosy Reds', bonus: { hand: 0.1 }, desc: 'Hand digging finds 10% more' },
  { id: 'butter', name: 'Butter Yellows', bonus: { value: 0.1 }, desc: 'Potatoes sell for 10% more' },
  { id: 'baker', name: 'Good Bakers', bonus: { basket: 0.1 }, desc: 'Baskets hold 10% more' },
  { id: 'finger', name: 'Fingerlings', bonus: { luck: 0.02 }, desc: 'Lucky digs come up 2% more often' },
  { id: 'old', name: 'Old Timers', bonus: { hand: 0.05, tools: 0.05, value: 0.05, basket: 0.05 }, desc: 'Hand digs, tools, value and baskets +5%' },
];
export const HEIRLOOMS = [
  ['Purple Majesty', 0, ['#5a2a80', '#3a1a58', '#8a5ab0', '#2a0f40'], 'round', 'eyes'],
  ['Blue Congo', 0, ['#2a3a90', '#1a2468', '#5a6ac0', '#10184a'], 'long', 'speckle'],
  ['Vitelotte', 0, ['#3a1a50', '#260f38', '#6a4a88', '#a070c0'], 'long', 'stripe'],
  ['Purple Peruvian', 0, ['#6a3a90', '#482868', '#9a6ac0', '#d0a0f0'], 'finger', 'none'],
  ['Pink Fir Apple', 1, ['#e8a0a0', '#b87070', '#f8d0c8', '#a85050'], 'finger', 'eyes'],
  ['Desiree', 1, ['#d05a5a', '#a03a3a', '#f09090', '#f0d890'], 'round', 'eyes'],
  ['Red Duke of York', 1, ['#b82a2a', '#8a1a1a', '#e06060', '#f0d0a0'], 'long', 'none'],
  ['Red Pontiac', 1, ['#c03a4a', '#902030', '#e87080', '#701020'], 'round', 'speckle'],
  ['Yukon Gold', 2, ['#e8c860', '#b89a38', '#f8e8a0', '#8a6a20'], 'round', 'eyes'],
  ['Yellow Finn', 2, ['#f0d070', '#c0a040', '#fff0b0', '#a08030'], 'long', 'none'],
  ['Bintje', 2, ['#e0c060', '#b09a40', '#f4e090', '#c8a030'], 'long', 'speckle'],
  ['Charlotte', 2, ['#ecd480', '#c0a858', '#fcf0b8', '#d0b040'], 'finger', 'none'],
  ['Russet Burbank', 3, ['#b08050', '#80582e', '#d0a878', '#5a3a1a'], 'long', 'speckle'],
  ['King Edward', 3, ['#e0c0a8', '#b89078', '#f8e4d0', '#d07070'], 'round', 'stripe'],
  ['Maris Piper', 3, ['#d0b070', '#a08848', '#ecd498', '#7a5a28'], 'round', 'none'],
  ["Kerr's Pink", 3, ['#d88080', '#a85858', '#f0b0a8', '#8a3a3a'], 'round', 'speckle'],
  ['La Ratte', 4, ['#d8b060', '#a88438', '#f0d090', '#806020'], 'finger', 'speckle'],
  ['Russian Banana', 4, ['#e0c070', '#b09440', '#f8e4a0', '#90702a'], 'finger', 'stripe'],
  ['Rose Finn Apple', 4, ['#e09080', '#b06050', '#f8c0b0', '#903a30'], 'finger', 'eyes'],
  ['Ozette', 4, ['#d0a870', '#a07c48', '#ecd098', '#704a20'], 'finger', 'none'],
  ['Irish Cobbler', 5, ['#c8a070', '#987048', '#e4c898', '#684020'], 'round', 'eyes'],
  ['Green Mountain', 5, ['#b89868', '#887040', '#d8c090', '#584020'], 'round', 'speckle'],
  ['Early Rose', 5, ['#c86060', '#983838', '#e89898', '#701818'], 'long', 'stripe'],
  ['Katahdin', 5, ['#d8c090', '#a89058', '#f4e4b8', '#806838'], 'long', 'none'],
].map(([name, set, col, shape, mark], i) => ({ id: `h${String(i + 1).padStart(2, '0')}`, i, name, set, col, shape, mark }));
export const HEIR_BY_ID = new Map(HEIRLOOMS.map((h) => [h.id, h]));
export const heirloomsOf = (set) => HEIRLOOMS.filter((h) => h.set === set);

// ---- Guided first Replant (Spudillion) ----
// For a player who has never Replanted, once they are on farm `fromMap` + 1 or later and a Replant would give at least
// `minSeeds` Seed Potatoes (each seed is +10%, so 1000 seeds make everything x101; in the playtests a first Replant at 40 or 300
// seeds left casual players behind those who kept going, and from about 1000 it paid off): one friendly popup, then the Maps tab and
// the Replant button pulse for `pulseMin` minutes, then a tip after the Replant. It shows once and can be skipped.
export const GUIDE = { fromMap: 14, minSeeds: 1000, pulseMin: 6 };
// The Fair Pass is a consumable product like a coin pack (credited once per Google order, for one season)
ALL_PRODUCT_IDS.push(FAIR.passId);
