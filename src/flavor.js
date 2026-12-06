/**
 * What things feel like. Ten leanings, and how far each object on the ring,
 * each species, class, background, skill and weapon leans toward them.
 * All of this is opinion, made up for the character lab: change it freely.
 * The rules facts are in `srd.js`.
 */

export const LEANINGS = ['brawn', 'grace', 'charm', 'wits', 'faith', 'wild', 'shadow', 'arcane', 'sea', 'craft'];

/**
 * The bag the ring is dealt from. Each thing's picture is in `pictures.js`.
 * @type {Record<string, { name: string, lean: Record<string, number> }>}
 */
export const BAG = {
  // Each thing is the mark of a class, and leans a little toward a species as well.
  wraps: { name: 'Bloodied hand wraps', lean: { brawn: 1, wild: 0.5 } },
  pelt: { name: 'Wolf pelt', lean: { wild: 0.9, brawn: 0.8 } },
  chain: { name: 'Broken chain', lean: { brawn: 0.8, wild: 0.8, shadow: 0.2 } },
  lute: { name: 'Lute', lean: { charm: 0.9, grace: 0.4, wits: 0.3 } },
  mirror: { name: 'Hand mirror', lean: { charm: 1, wits: 0.3, arcane: 0.2 } },
  beads: { name: 'Prayer beads', lean: { faith: 1, wits: 0.2 } },
  bell: { name: 'Temple bell', lean: { faith: 0.8, craft: 0.7 } },
  herbs: { name: 'Bundle of herbs', lean: { wild: 1, faith: 0.5, brawn: 0.2 } },
  moon: { name: 'Moon charm', lean: { wild: 0.7, arcane: 0.5, faith: 0.4, grace: 0.3 } },
  shield: { name: 'Battered shield', lean: { brawn: 0.8, craft: 0.5, faith: 0.2 } },
  cutlass: { name: 'Notched sabre', lean: { brawn: 0.8, grace: 0.4, craft: 0.3, sea: 0.3 } },
  hammer: { name: "Smith's hammer", lean: { craft: 1, brawn: 0.6 } },
  tankard: { name: 'Tankard', lean: { craft: 0.6, brawn: 0.5, charm: 0.3 } },
  incense: { name: 'Incense burner', lean: { grace: 0.7, faith: 0.8, charm: 0.2 } },
  sandals: { name: 'Worn sandals', lean: { grace: 0.8, brawn: 0.6, faith: 0.5 } },
  crown: { name: 'Dented crown', lean: { charm: 0.7, brawn: 0.6, faith: 0.5, arcane: 0.2 } },
  oath: { name: 'Sealed oath', lean: { faith: 0.8, brawn: 0.5, charm: 0.4 } },
  bow: { name: 'Hunting bow', lean: { wild: 0.8, grace: 0.8 } },
  compass: { name: 'Compass', lean: { wild: 0.7, grace: 0.6, brawn: 0.3, sea: 0.2 } },
  brooch: { name: 'Leaf brooch', lean: { wild: 0.9, arcane: 0.6, grace: 0.4, faith: 0.3 } },
  key: { name: 'Skeleton key', lean: { shadow: 1, grace: 0.5, wits: 0.2 } },
  dice: { name: 'Loaded dice', lean: { shadow: 0.8, grace: 0.5, charm: 0.4 } },
  coin: { name: 'Old coin', lean: { shadow: 0.7, craft: 0.4, wits: 0.4 } },
  orb: { name: 'Crystal orb', lean: { arcane: 0.9, charm: 0.6 } },
  scale: { name: 'Dragon scale', lean: { arcane: 0.7, charm: 0.5, brawn: 0.5 } },
  embers: { name: 'Jar of embers', lean: { arcane: 0.7, charm: 0.6, brawn: 0.4 } },
  skull: { name: 'Skull', lean: { arcane: 0.7, shadow: 0.7 } },
  mask: { name: 'Mask', lean: { shadow: 0.7, charm: 0.6, arcane: 0.5 } },
  spellbook: { name: 'Spellbook', lean: { arcane: 1, wits: 0.8 } },
  quill: { name: 'Quill', lean: { wits: 1, arcane: 0.5, craft: 0.2 } },
  vial: { name: 'Stoppered vial', lean: { wits: 0.7, arcane: 0.6, craft: 0.4 } },
};

export const SPECIES_LEAN = {
  dragonborn: { brawn: 0.6, charm: 0.6, arcane: 0.6 },
  dwarf: { craft: 1, brawn: 0.6, faith: 0.3 },
  elf: { grace: 0.6, arcane: 0.7, wild: 0.6 },
  gnome: { wits: 0.8, craft: 0.6, arcane: 0.5 },
  goliath: { brawn: 1, wild: 0.4, craft: 0.2 },
  halfling: { grace: 0.8, charm: 0.4, shadow: 0.4 },
  human: { faith: 0.7, charm: 0.4, brawn: 0.4, wits: 0.4, sea: 0.5, craft: 0.2, shadow: 0.2 },
  orc: { brawn: 0.7, wild: 0.9 },
  tiefling: { charm: 0.6, shadow: 0.6, arcane: 0.6 },
};

export const CLASS_LEAN = {
  barbarian: { brawn: 1, wild: 0.8 },
  bard: { charm: 1, wits: 0.4, grace: 0.3 },
  cleric: { faith: 1, craft: 0.3, wits: 0.2 },
  druid: { wild: 1, faith: 0.5, arcane: 0.4 },
  fighter: { brawn: 0.9, craft: 0.4, sea: 0.3, grace: 0.2 },
  monk: { grace: 0.9, faith: 0.6, brawn: 0.4 },
  paladin: { faith: 0.8, brawn: 0.7, charm: 0.5 },
  ranger: { wild: 0.8, grace: 0.7, sea: 0.2 },
  rogue: { shadow: 1, grace: 0.6, sea: 0.3 },
  sorcerer: { arcane: 0.8, charm: 0.7 },
  warlock: { arcane: 0.7, shadow: 0.7, charm: 0.4 },
  wizard: { arcane: 0.9, wits: 0.9 },
};

export const BACKGROUND_LEAN = {
  acolyte: { faith: 1, wits: 0.2, charm: 0.2 },
  criminal: { shadow: 1, sea: 0.5, grace: 0.2 },
  sage: { wits: 1, arcane: 0.6 },
  soldier: { brawn: 0.9, craft: 0.4, sea: 0.2, wild: 0.2 },
};

/**
 * Neutral leans a little every way, so it is what the middle of the ring gives. Shadow alone is
 * a close call between three of them, which the seed settles.
 */
export const ALIGNMENT_LEAN = {
  lg: { faith: 1, brawn: 0.4, craft: 0.3 },
  ng: { faith: 0.5, charm: 0.5, wild: 0.4, craft: 0.3 },
  cg: { grace: 0.7, charm: 0.6, sea: 0.4, wild: 0.3 },
  ln: { craft: 0.7, wits: 0.7, arcane: 0.5, brawn: 0.4, faith: 0.2 },
  n: { brawn: 0.4, grace: 0.4, charm: 0.4, wits: 0.4, faith: 0.4, wild: 0.6, shadow: 0.4, arcane: 0.5, sea: 0.4, craft: 0.4 },
  cn: { sea: 0.6, wild: 0.6, brawn: 0.5, shadow: 0.4, charm: 0.2 },
  le: { shadow: 0.7, wits: 0.5, charm: 0.5 },
  ne: { shadow: 1, arcane: 0.5 },
  ce: { shadow: 0.9, brawn: 0.6, wild: 0.2 },
};

export const ABILITY_LEAN = {
  str: { brawn: 1, sea: 0.3, craft: 0.3 },
  dex: { grace: 1, shadow: 0.7, sea: 0.3 },
  con: { wild: 0.5, craft: 0.5, brawn: 0.4, sea: 0.3 },
  int: { wits: 1, arcane: 0.6, craft: 0.2 },
  wis: { faith: 0.9, wild: 0.7 },
  cha: { charm: 1, arcane: 0.2 },
};

export const SKILL_LEAN = {
  'Acrobatics': { grace: 1 },
  'Animal Handling': { wild: 1 },
  'Arcana': { arcane: 1 },
  'Athletics': { brawn: 1, sea: 0.3 },
  'Deception': { shadow: 0.7, charm: 0.5 },
  'History': { wits: 0.8, craft: 0.3 },
  'Insight': { faith: 0.5, wits: 0.5 },
  'Intimidation': { brawn: 0.6, charm: 0.4, shadow: 0.3 },
  'Investigation': { wits: 0.8, shadow: 0.3 },
  'Medicine': { faith: 0.5, wits: 0.4, wild: 0.3 },
  'Nature': { wild: 0.9, wits: 0.2 },
  'Perception': { wild: 0.5, sea: 0.5, grace: 0.2 },
  'Performance': { charm: 1, grace: 0.2 },
  'Persuasion': { charm: 0.9, faith: 0.2 },
  'Religion': { faith: 1 },
  'Sleight of Hand': { shadow: 0.8, grace: 0.5 },
  'Stealth': { shadow: 0.9, grace: 0.4 },
  'Survival': { wild: 0.8, sea: 0.4 },
};

export const WEAPON_LEAN = {
  club: { wild: 0.4, brawn: 0.3 },
  dagger: { shadow: 0.9, grace: 0.3, charm: 0.2 },
  greatclub: { brawn: 0.7, wild: 0.6 },
  handaxe: { wild: 0.6, brawn: 0.5, craft: 0.3 },
  javelin: { brawn: 0.5, wild: 0.4 },
  lightHammer: { craft: 0.9 },
  mace: { faith: 0.9, brawn: 0.3 },
  quarterstaff: { arcane: 0.5, faith: 0.4, wits: 0.4, wild: 0.2 },
  sickle: { wild: 0.8, faith: 0.3 },
  spear: { wild: 0.5, sea: 0.4, brawn: 0.3 },
  lightCrossbow: { wits: 0.5, craft: 0.5, shadow: 0.3 },
  shortbow: { wild: 0.6, grace: 0.6 },
  sling: { wild: 0.4, grace: 0.3 },
  battleaxe: { brawn: 0.7, craft: 0.5 },
  flail: { brawn: 0.6, faith: 0.5 },
  greataxe: { brawn: 0.9, wild: 0.7 },
  greatsword: { brawn: 1, charm: 0.2 },
  longsword: { brawn: 0.5, faith: 0.4, charm: 0.4 },
  maul: { brawn: 0.9, craft: 0.6 },
  rapier: { grace: 0.8, charm: 0.7 },
  scimitar: { sea: 1, grace: 0.4 },
  shortsword: { grace: 0.6, shadow: 0.5 },
  trident: { sea: 1, brawn: 0.4 },
  warhammer: { craft: 0.8, brawn: 0.5, faith: 0.3 },
  whip: { charm: 0.6, shadow: 0.4, grace: 0.4 },
  longbow: { grace: 0.7, wild: 0.7 },
  handCrossbow: { shadow: 0.7, sea: 0.4, wits: 0.3 },
};

export const FEAT_LEAN = {
  'Alert': { shadow: 0.6, grace: 0.6, wits: 0.3 },
  'Magic Initiate': { arcane: 0.8, faith: 0.5 },
  'Savage Attacker': { brawn: 0.9, wild: 0.5 },
  'Skilled': { wits: 0.6, craft: 0.6, charm: 0.4, sea: 0.3 },
};

/** A word for the strongest leaning, and an ending for the second. */
export const ADJECTIVES = {
  brawn: ['scarred', 'hulking', 'heavy-fisted'],
  grace: ['light-footed', 'poised', 'quick'],
  charm: ['beautiful', 'vain', 'silver-tongued'],
  wits: ['sharp-eyed', 'bookish', 'calculating'],
  faith: ['devout', 'solemn', 'oath-bound'],
  wild: ['feral', 'weather-beaten', 'half-tame'],
  shadow: ['shifty', 'soft-spoken', 'watchful'],
  arcane: ['uncanny', 'spark-fingered', 'strange'],
  sea: ['salt-stained', 'swaggering', 'sunburned'],
  craft: ['soot-streaked', 'patient', 'stubborn'],
};

export const ENDINGS = {
  brawn: ['who hits first', 'with a broken nose and no regrets', 'who settles things with their fists'],
  grace: ['who never spills a drop', 'who is already somewhere else', 'who moves like a dancer'],
  charm: ['who knows everyone is watching', 'who could talk a door open', 'with a smile that gets them out of trouble'],
  wits: ['who has read about this', 'who is three steps ahead', 'who writes everything down'],
  faith: ['who answers to something higher', 'who prays before every fight', 'keeping an old vow'],
  wild: ['who sleeps better outdoors', 'raised a long way from any road', 'who smells of woodsmoke'],
  shadow: ['who owes money in three towns', 'who knows a back way in', 'who was never here'],
  arcane: ['who hums with something unearthly', 'whose shadow moves a little late', 'who dreams in a dead language'],
  sea: ['with salt in their boots', 'who jumped ship one port ago', 'who still walks as if the deck were moving'],
  craft: ['who made their own gear', 'who can fix anything but their temper', 'who judges every wall they pass'],
};

/** Made-up names, a handful for each species. */
export const NAMES = {
  dragonborn: ['Arveth', 'Korrin', 'Sashka', 'Dremmel', 'Yvarra', 'Torash', 'Mekhet', 'Ghaveth', 'Nerrik', 'Ozra'],
  dwarf: ['Brunna', 'Hodrik', 'Thessa', 'Garrum', 'Oda', 'Kelvar', 'Marda', 'Dunnick', 'Sigra', 'Borl'],
  elf: ['Ilwen', 'Saerith', 'Thalo', 'Mirae', 'Elowar', 'Vaeris', 'Lune', 'Aerwyn', 'Cael', 'Nimra'],
  gnome: ['Pim', 'Fenwick', 'Tolly', 'Zira', 'Bixby', 'Nell', 'Orrin', 'Wim', 'Dabble', 'Juno'],
  goliath: ['Karga', 'Tholm', 'Uthra', 'Makkan', 'Ilga', 'Brannoch', 'Ostra', 'Garoth', 'Peira', 'Vund'],
  halfling: ['Posy', 'Tam', 'Wilkin', 'Dulcie', 'Bram', 'Hetty', 'Corbin', 'Lark', 'Nedda', 'Rollo'],
  human: ['Mara', 'Jorun', 'Sela', 'Tobias', 'Ines', 'Radek', 'Halima', 'Cormac', 'Yusra', 'Bette'],
  orc: ['Grusha', 'Makk', 'Vola', 'Durz', 'Hesk', 'Ragna', 'Sharn', 'Uzra', 'Obb', 'Kesh'],
  tiefling: ['Vesper', 'Ashka', 'Malen', 'Sorrow', 'Kaziah', 'Lucan', 'Nyx', 'Embry', 'Tavi', 'Drace'],
};
