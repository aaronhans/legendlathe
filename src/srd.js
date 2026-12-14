/**
 * Rules facts for a character, from the System Reference Document
 * 5.2.1 (Creative Commons Attribution 4.0). Checked against the document on
 * 2026-12-02: classes (hit die, saves, skills, weapon training), backgrounds,
 * species, origin feats, weapons and armor; and on 2026-12-10 the whole of the
 * Weapons and Armor tables, with each class's armor training. `primary` is this lab's choice.
 *
 * Only facts live here. What each thing "feels like" is in `flavor.js`.
 */

export const ABILITIES = /** @type {const} */ (['str', 'dex', 'con', 'int', 'wis', 'cha']);
export const ABILITY_NAMES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

/** The standard array, highest first. */
export const ARRAY = [15, 14, 13, 12, 10, 8];
/** Point buy: what each score from 8 to 15 costs, and the points there are to spend. */
export const POINT_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const POINTS = 27;

export const SKILLS = [
  'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception', 'History', 'Insight', 'Intimidation', 'Investigation',
  'Medicine', 'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion', 'Sleight of Hand', 'Stealth', 'Survival',
];

/** The ability each skill goes by (the SRD's Skills table). */
export const SKILL_ABILITY = {
  Acrobatics: 'dex', 'Animal Handling': 'wis', Arcana: 'int', Athletics: 'str', Deception: 'cha', History: 'int', Insight: 'wis', Intimidation: 'cha', Investigation: 'int',
  Medicine: 'wis', Nature: 'int', Perception: 'wis', Performance: 'cha', Persuasion: 'cha', Religion: 'int', 'Sleight of Hand': 'dex', Stealth: 'dex', Survival: 'wis',
};

/**
 * `skill`: a list to choose one from, or 'any'. `feat`: an origin feat of choice. `at5`: a trait that comes at level 5.
 * `dark`: feet of Darkvision. `resist`: damage types resisted.
 * `size`: Small, where the species is; the rest are Medium (a human or a tiefling may be either, and is Medium here).
 * Sizes checked against the SRD 5.2.1 on 2026-12-05.
 */
export const SPECIES = {
  dragonborn: { name: 'Dragonborn', speed: 30, dark: 60, traits: ['Draconic Ancestry', 'Breath Weapon', 'Damage Resistance', 'Darkvision'], at5: 'Draconic Flight' },
  dwarf: { name: 'Dwarf', speed: 30, hp: 1, dark: 120, resist: ['Poison'], traits: ['Darkvision', 'Dwarven Resilience', 'Dwarven Toughness', 'Stonecunning'] },
  elf: { name: 'Elf', speed: 30, dark: 60, skill: ['Insight', 'Perception', 'Survival'], traits: ['Darkvision', 'Elven Lineage', 'Fey Ancestry', 'Keen Senses', 'Trance'] },
  gnome: { name: 'Gnome', size: 'Small', speed: 30, dark: 60, traits: ['Darkvision', 'Gnomish Cunning', 'Gnomish Lineage'] },
  goliath: { name: 'Goliath', speed: 35, traits: ['Giant Ancestry', 'Powerful Build'], at5: 'Large Form' },
  halfling: { name: 'Halfling', size: 'Small', speed: 30, traits: ['Brave', 'Halfling Nimbleness', 'Luck', 'Naturally Stealthy'] },
  human: { name: 'Human', speed: 30, skill: 'any', feat: true, traits: ['Resourceful', 'Skillful', 'Versatile'] },
  orc: { name: 'Orc', speed: 30, dark: 120, traits: ['Adrenaline Rush', 'Darkvision', 'Relentless Endurance'] },
  tiefling: { name: 'Tiefling', speed: 30, dark: 60, traits: ['Darkvision', 'Fiendish Legacy', 'Otherworldly Presence'] },
};

/**
 * The Armor table, whole. `kind`: Light, Medium or Heavy. `dex`: the most of the Dexterity modifier that counts.
 * `str`: the Strength below which the armor slows its wearer by 10 feet. `loud`: Disadvantage on Dexterity (Stealth) checks.
 * A Shield is 2 more, for one trained with it.
 */
export const ARMOR = {
  none: { name: 'No armor', base: 10, dex: Infinity },
  padded: { name: 'Padded Armor', kind: 'light', base: 11, dex: Infinity, loud: true },
  leather: { name: 'Leather Armor', kind: 'light', base: 11, dex: Infinity },
  studded: { name: 'Studded Leather Armor', kind: 'light', base: 12, dex: Infinity },
  hide: { name: 'Hide Armor', kind: 'medium', base: 12, dex: 2 },
  chainShirt: { name: 'Chain Shirt', kind: 'medium', base: 13, dex: 2 },
  scaleMail: { name: 'Scale Mail', kind: 'medium', base: 14, dex: 2, loud: true },
  breastplate: { name: 'Breastplate', kind: 'medium', base: 14, dex: 2 },
  halfPlate: { name: 'Half Plate Armor', kind: 'medium', base: 15, dex: 2, loud: true },
  ringMail: { name: 'Ring Mail', kind: 'heavy', base: 14, dex: 0, loud: true },
  chainMail: { name: 'Chain Mail', kind: 'heavy', base: 16, dex: 0, str: 13, loud: true },
  splint: { name: 'Splint Armor', kind: 'heavy', base: 17, dex: 0, str: 15, loud: true },
  plate: { name: 'Plate Armor', kind: 'heavy', base: 18, dex: 0, str: 15, loud: true },
};
export const SHIELD = 2;
export const ARMOR_KINDS = { light: 'Light', medium: 'Medium', heavy: 'Heavy' };

/**
 * `primary`: the two abilities that matter most ('str|dex' is the player's choice).
 * `weapons`: which weapons the class is trained with: 'simple', 'martial' (all),
 * 'rogue' (simple, and martial that are finesse or light), 'monk' (simple, and martial that are light).
 * `trains`: the armor the class is trained with (Armor Training, in its Core Traits table).
 * What a class wears and carries, left to the ring, is what its starting equipment holds (`KITS`).
 * `unarmored`: an ability whose modifier is added to Armor Class when wearing no armor.
 */
export const CLASSES = {
  barbarian: { name: 'Barbarian', die: 12, primary: ['str', 'con'], saves: ['str', 'con'], pick: 2, weapons: 'martial', trains: ['light', 'medium', 'shield'], unarmored: 'con',
    skills: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival'] },
  bard: { name: 'Bard', die: 8, primary: ['cha', 'dex'], saves: ['dex', 'cha'], pick: 3, weapons: 'simple', trains: ['light'], skills: SKILLS },
  cleric: { name: 'Cleric', die: 8, primary: ['wis', 'con'], saves: ['wis', 'cha'], pick: 2, weapons: 'simple', trains: ['light', 'medium', 'shield'],
    skills: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion'] },
  druid: { name: 'Druid', die: 8, primary: ['wis', 'con'], saves: ['int', 'wis'], pick: 2, weapons: 'simple', trains: ['light', 'shield'],
    skills: ['Arcana', 'Animal Handling', 'Insight', 'Medicine', 'Nature', 'Perception', 'Religion', 'Survival'] },
  fighter: { name: 'Fighter', die: 10, primary: ['str|dex', 'con'], saves: ['str', 'con'], pick: 2, weapons: 'martial', trains: ['light', 'medium', 'heavy', 'shield'],
    skills: ['Acrobatics', 'Animal Handling', 'Athletics', 'History', 'Insight', 'Intimidation', 'Persuasion', 'Perception', 'Survival'] },
  monk: { name: 'Monk', die: 8, primary: ['dex', 'wis'], saves: ['str', 'dex'], pick: 2, weapons: 'monk', trains: [], unarmored: 'wis',
    skills: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth'] },
  paladin: { name: 'Paladin', die: 10, primary: ['str', 'cha'], saves: ['wis', 'cha'], pick: 2, weapons: 'martial', trains: ['light', 'medium', 'heavy', 'shield'],
    skills: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion'] },
  ranger: { name: 'Ranger', die: 10, primary: ['dex', 'wis'], saves: ['str', 'dex'], pick: 3, weapons: 'martial', trains: ['light', 'medium', 'shield'],
    skills: ['Animal Handling', 'Athletics', 'Insight', 'Investigation', 'Nature', 'Perception', 'Stealth', 'Survival'] },
  rogue: { name: 'Rogue', die: 8, primary: ['dex', 'int'], saves: ['dex', 'int'], pick: 4, weapons: 'rogue', trains: ['light'],
    skills: ['Acrobatics', 'Athletics', 'Deception', 'Insight', 'Intimidation', 'Investigation', 'Perception', 'Persuasion', 'Sleight of Hand', 'Stealth'] },
  sorcerer: { name: 'Sorcerer', die: 6, primary: ['cha', 'con'], saves: ['con', 'cha'], pick: 2, weapons: 'simple', trains: [],
    skills: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion'] },
  warlock: { name: 'Warlock', die: 8, primary: ['cha', 'con'], saves: ['wis', 'cha'], pick: 2, weapons: 'simple', trains: ['light'],
    skills: ['Arcana', 'Deception', 'History', 'Intimidation', 'Investigation', 'Nature', 'Religion'] },
  wizard: { name: 'Wizard', die: 6, primary: ['int', 'con'], saves: ['int', 'wis'], pick: 2, weapons: 'simple', trains: [],
    skills: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Nature', 'Religion'] },
};

/** `abilities`: the three a background may raise (+2 to one and +1 to another here). */
export const BACKGROUNDS = {
  acolyte: { name: 'Acolyte', abilities: ['int', 'wis', 'cha'], feat: 'Magic Initiate (Cleric)', skills: ['Insight', 'Religion'], tool: 'Calligrapher’s Supplies' },
  criminal: { name: 'Criminal', abilities: ['dex', 'con', 'int'], feat: 'Alert', skills: ['Sleight of Hand', 'Stealth'], tool: 'Thieves’ Tools' },
  sage: { name: 'Sage', abilities: ['con', 'int', 'wis'], feat: 'Magic Initiate (Wizard)', skills: ['Arcana', 'History'], tool: 'Calligrapher’s Supplies' },
  soldier: { name: 'Soldier', abilities: ['str', 'dex', 'con'], feat: 'Savage Attacker', skills: ['Athletics', 'Intimidation'], tool: 'Gaming Set' },
};

/**
 * The nine alignments, in the SRD's order: Lawful, Neutral, Chaotic within Good, Neutral, Evil.
 * An alignment changes no number. `gist` is the SRD's description, word for word.
 */
export const ALIGNMENTS = {
  lg: { name: 'Lawful Good', gist: 'Lawful Good creatures endeavor to do the right thing as expected by society. Someone who fights injustice and protects the innocent without hesitation is probably Lawful Good.' },
  ng: { name: 'Neutral Good', gist: 'Neutral Good creatures do the best they can, working within rules but not feeling bound by them. A kindly person who helps others according to their needs is probably Neutral Good.' },
  cg: { name: 'Chaotic Good', gist: 'Chaotic Good creatures act as their conscience directs with little regard for what others expect. A rebel who waylays a cruel baron’s tax collectors and uses the stolen money to help the poor is probably Chaotic Good.' },
  ln: { name: 'Lawful Neutral', gist: 'Lawful Neutral individuals act in accordance with law, tradition, or personal codes. Someone who follows a disciplined rule of life—and isn’t swayed either by the demands of those in need or by the temptations of evil—is probably Lawful Neutral.' },
  n: { name: 'Neutral', gist: 'Neutral is the alignment of those who prefer to avoid moral questions and don’t take sides, doing what seems best at the time. Someone who’s bored by moral debate is probably Neutral.' },
  cn: { name: 'Chaotic Neutral', gist: 'Chaotic Neutral creatures follow their whims, valuing their personal freedom above all else. A scoundrel who wanders the land living by their wits is probably Chaotic Neutral.' },
  le: { name: 'Lawful Evil', gist: 'Lawful Evil creatures methodically take what they want within the limits of a code of tradition, loyalty, or order. An aristocrat exploiting citizens while scheming for power is probably Lawful Evil.' },
  ne: { name: 'Neutral Evil', gist: 'Neutral Evil is the alignment of those who are untroubled by the harm they cause as they pursue their desires. A criminal who robs and murders as they please is probably Neutral Evil.' },
  ce: { name: 'Chaotic Evil', gist: 'Chaotic Evil creatures act with arbitrary violence, spurred by their hatred or bloodlust. A villain pursuing schemes of vengeance and havoc is probably Chaotic Evil.' },
};

export const ORIGIN_FEATS = ['Alert', 'Magic Initiate', 'Savage Attacker', 'Skilled'];

/**
 * The Weapons table, whole. `m`: Martial. `r`: Ranged. `f`: Finesse. `l`: Light. `two`: Two-Handed.
 * `v`: Versatile, and the damage in two hands. `thrown`: Thrown, and its normal and long range in feet.
 * `range`: Ammunition, its two ranges and what it fires. `heavy`, `reach`, `loading`: those properties.
 * A blowgun's damage is 1, with no die. Each one's mastery property is in `choices.js`.
 */
export const WEAPONS = {
  club: { name: 'Club', dmg: '1d4', type: 'bludgeoning', l: true },
  dagger: { name: 'Dagger', dmg: '1d4', type: 'piercing', f: true, l: true, thrown: [20, 60] },
  greatclub: { name: 'Greatclub', dmg: '1d8', type: 'bludgeoning', two: true },
  handaxe: { name: 'Handaxe', dmg: '1d6', type: 'slashing', l: true, thrown: [20, 60] },
  javelin: { name: 'Javelin', dmg: '1d6', type: 'piercing', thrown: [30, 120] },
  lightHammer: { name: 'Light Hammer', dmg: '1d4', type: 'bludgeoning', l: true, thrown: [20, 60] },
  mace: { name: 'Mace', dmg: '1d6', type: 'bludgeoning' },
  quarterstaff: { name: 'Quarterstaff', dmg: '1d6', type: 'bludgeoning', v: '1d8' },
  sickle: { name: 'Sickle', dmg: '1d4', type: 'slashing', l: true },
  spear: { name: 'Spear', dmg: '1d6', type: 'piercing', thrown: [20, 60], v: '1d8' },
  dart: { name: 'Dart', dmg: '1d4', type: 'piercing', r: true, f: true, thrown: [20, 60] },
  lightCrossbow: { name: 'Light Crossbow', dmg: '1d8', type: 'piercing', r: true, two: true, loading: true, range: [80, 320, 'Bolt'] },
  shortbow: { name: 'Shortbow', dmg: '1d6', type: 'piercing', r: true, two: true, range: [80, 320, 'Arrow'] },
  sling: { name: 'Sling', dmg: '1d4', type: 'bludgeoning', r: true, range: [30, 120, 'Bullet'] },
  battleaxe: { name: 'Battleaxe', dmg: '1d8', type: 'slashing', m: true, v: '1d10' },
  flail: { name: 'Flail', dmg: '1d8', type: 'bludgeoning', m: true },
  glaive: { name: 'Glaive', dmg: '1d10', type: 'slashing', m: true, heavy: true, reach: true, two: true },
  greataxe: { name: 'Greataxe', dmg: '1d12', type: 'slashing', m: true, heavy: true, two: true },
  greatsword: { name: 'Greatsword', dmg: '2d6', type: 'slashing', m: true, heavy: true, two: true },
  halberd: { name: 'Halberd', dmg: '1d10', type: 'slashing', m: true, heavy: true, reach: true, two: true },
  // Two-Handed "unless mounted".
  lance: { name: 'Lance', dmg: '1d10', type: 'piercing', m: true, heavy: true, reach: true, two: true },
  longsword: { name: 'Longsword', dmg: '1d8', type: 'slashing', m: true, v: '1d10' },
  maul: { name: 'Maul', dmg: '2d6', type: 'bludgeoning', m: true, heavy: true, two: true },
  morningstar: { name: 'Morningstar', dmg: '1d8', type: 'piercing', m: true },
  pike: { name: 'Pike', dmg: '1d10', type: 'piercing', m: true, heavy: true, reach: true, two: true },
  rapier: { name: 'Rapier', dmg: '1d8', type: 'piercing', m: true, f: true },
  scimitar: { name: 'Scimitar', dmg: '1d6', type: 'slashing', m: true, f: true, l: true },
  shortsword: { name: 'Shortsword', dmg: '1d6', type: 'piercing', m: true, f: true, l: true },
  trident: { name: 'Trident', dmg: '1d8', type: 'piercing', m: true, thrown: [20, 60], v: '1d10' },
  warhammer: { name: 'Warhammer', dmg: '1d8', type: 'bludgeoning', m: true, v: '1d10' },
  warPick: { name: 'War Pick', dmg: '1d8', type: 'piercing', m: true, v: '1d10' },
  whip: { name: 'Whip', dmg: '1d4', type: 'slashing', m: true, f: true, reach: true },
  blowgun: { name: 'Blowgun', dmg: '1', type: 'piercing', m: true, r: true, loading: true, range: [25, 100, 'Needle'] },
  handCrossbow: { name: 'Hand Crossbow', dmg: '1d6', type: 'piercing', m: true, r: true, l: true, loading: true, range: [30, 120, 'Bolt'] },
  heavyCrossbow: { name: 'Heavy Crossbow', dmg: '1d10', type: 'piercing', m: true, r: true, heavy: true, two: true, loading: true, range: [100, 400, 'Bolt'] },
  longbow: { name: 'Longbow', dmg: '1d8', type: 'piercing', m: true, r: true, heavy: true, two: true, range: [150, 600, 'Arrow'] },
  musket: { name: 'Musket', dmg: '1d12', type: 'piercing', m: true, r: true, two: true, loading: true, range: [40, 120, 'Bullet'] },
  pistol: { name: 'Pistol', dmg: '1d10', type: 'piercing', m: true, r: true, loading: true, range: [30, 90, 'Bullet'] },
};

/** A weapon's properties as the Weapons table writes them, in its order (by the alphabet). @param {Record<string, any>} w @returns {string[]} */
export const weaponProperties = (w) => [
  ...(w.range ? [`Ammunition (Range ${w.range[0]}/${w.range[1]}; ${w.range[2]})`] : []),
  ...(w.f ? ['Finesse'] : []), ...(w.heavy ? ['Heavy'] : []), ...(w.l ? ['Light'] : []), ...(w.loading ? ['Loading'] : []), ...(w.reach ? ['Reach'] : []),
  ...(w.thrown ? [`Thrown (Range ${w.thrown[0]}/${w.thrown[1]})`] : []), ...(w.two ? ['Two-Handed'] : []), ...(w.v ? [`Versatile (${w.v})`] : []),
];

/**
 * The armor and the weapons named in a list of starting equipment ("Chain Mail, Shield, Longsword, 6 Javelins, ..."),
 * by their ids: a number before a name and the `s` of several are passed over, and a focus that is a
 * weapon ("Druidic Focus (Quarterstaff)") is that weapon.
 * @param {string} kit @returns {{ armor: string, shield: boolean, weapons: string[] }}
 */
export function gearIn(kit) {
  const items = kit.split(', ').map((item) => (/ Focus \((.+)\)$/.exec(item)?.[1] ?? item).replace(/^\d+ /, ''));
  const found = (/** @type {Record<string, { name: string }>} */ table) => Object.keys(table).filter((id) => items.some((item) => item === table[id].name || item === `${table[id].name}s`));
  return { armor: found(ARMOR)[0] ?? 'none', shield: items.includes('Shield'), weapons: found(WEAPONS) };
}

/** Whether a class is trained with a weapon. @param {string} rule @param {{m?: boolean, f?: boolean, l?: boolean}} w */
export function trained(rule, w) {
  if (!w.m || rule === 'martial') return true;
  if (rule === 'rogue') return !!(w.f || w.l);
  if (rule === 'monk') return !!w.l;
  return false;
}

/**
 * How a class casts spells: the ability it casts with. How many cantrips,
 * prepared spells and slots it has at each level is in `levels.js`. `book`: a
 * wizard's spellbook starts with six level 1 spells and gains two a level.
 * `pact`: a warlock's few slots are all of one level.
 */
export const CASTING = {
  bard: { ability: 'cha' },
  cleric: { ability: 'wis' },
  druid: { ability: 'wis' },
  paladin: { ability: 'cha' },
  ranger: { ability: 'wis' },
  sorcerer: { ability: 'cha' },
  warlock: { ability: 'cha', pact: true },
  wizard: { ability: 'int', book: true },
};

/** The Magic Initiate feat: two cantrips and one level 1 spell from one of these lists. */
export const INITIATE_LISTS = ['cleric', 'druid', 'wizard'];

/**
 * Spells a species has through its lineage or legacy (ids in `spells.js`):
 * `spells` from level 1, `at3` and `at5` from character levels 3 and 5.
 * `also`: known whichever is chosen. `speed`: a wood elf is quicker. `dark`: a drow sees further in the dark.
 * `resist`: the damage a tiefling's legacy resists.
 */
export const LINEAGES = {
  elf: { trait: 'Elven Lineage', choices: {
    drow: { name: 'Drow', dark: 120, spells: ['dancing-lights'], at3: 'faerie-fire', at5: 'darkness' },
    high: { name: 'High Elf', spells: ['prestidigitation'], at3: 'detect-magic', at5: 'misty-step' },
    wood: { name: 'Wood Elf', spells: ['druidcraft'], at3: 'longstrider', at5: 'pass-without-trace', speed: 35 },
  } },
  gnome: { trait: 'Gnomish Lineage', choices: {
    forest: { name: 'Forest Gnome', spells: ['minor-illusion', 'speak-with-animals'] },
    rock: { name: 'Rock Gnome', spells: ['mending', 'prestidigitation'] },
  } },
  tiefling: { trait: 'Fiendish Legacy', also: ['thaumaturgy'], choices: {
    abyssal: { name: 'Abyssal', resist: 'Poison', spells: ['poison-spray'], at3: 'ray-of-sickness', at5: 'hold-person' },
    chthonic: { name: 'Chthonic', resist: 'Necrotic', spells: ['chill-touch'], at3: 'false-life', at5: 'ray-of-enfeeblement' },
    infernal: { name: 'Infernal', resist: 'Fire', spells: ['fire-bolt'], at3: 'hellish-rebuke', at5: 'darkness' },
  } },
};

/** The highest level a character can be. */
export const TOP_LEVEL = 20;
/** Proficiency Bonus at a level. @param {number} level */
export const proficiency = (level) => 2 + Math.floor((level - 1) / 4);

/*
 * What features come to in numbers, by class level. All checked against the
 * class tables and feature text of the SRD 5.2.1 on 2026-12-02.
 */

/**
 * The magic items a character begins with who starts above level 1 ("Starting Equipment at Higher Levels"):
 * how many Common and how many Uncommon. (From level 11 there are Rare ones too, and from 17 a Very Rare
 * one: those are not offered here yet. The gold of that table is not counted: the owner, 2026-12-11.)
 * @type {[number, { common: number, uncommon: number }][]}
 */
export const STARTING_ITEMS = [[2, { common: 1, uncommon: 0 }], [5, { common: 1, uncommon: 1 }], [11, { common: 2, uncommon: 3 }], [17, { common: 2, uncommon: 4 }]];
/** The level from which what is worn and carried need not be in the starting equipment, with nothing said of it: by then there is gold for any of it. */
export const ANY_GEAR_FROM = 5;

/** The value in force at a level, from a list of [from level, value]. @template T @param {[number, T][]} steps @param {number} level @returns {T | undefined} */
export const at = (steps, level) => steps.findLast(([from]) => level >= from)?.[1];

/** The classes half of whose levels (rounded up) count toward the spell slots of one with two classes that cast. */
export const HALF_CASTERS = ['paladin', 'ranger'];
/**
 * A second class (SRD, "Multiclassing" and each class's "As a Multiclass Character"). `needs`: the class's Primary Ability,
 * in which a 13 is asked for to take a second class or to take this one as a second ("Strength or Dexterity": `str|dex`).
 * And what the first level in it gives one who began in another class, besides its Hit Point Die and its level 1 features:
 * `weapons` (Martial weapons), `trains` (armor and Shields), `skill` (one: `any`, or `own` from the class's list), `tools`.
 * @type {Record<string, { needs: string[], weapons?: 'martial', trains?: string[], skill?: 'any' | 'own', tools?: string[], instrument?: boolean }>}
 */
export const MULTICLASS = {
  barbarian: { needs: ['str'], weapons: 'martial', trains: ['shield'] },
  bard: { needs: ['cha'], skill: 'any', instrument: true, trains: ['light'] },
  cleric: { needs: ['wis'], trains: ['light', 'medium', 'shield'] },
  druid: { needs: ['wis'], trains: ['light', 'shield'] },
  fighter: { needs: ['str|dex'], weapons: 'martial', trains: ['light', 'medium', 'shield'] },
  monk: { needs: ['dex', 'wis'] },
  paladin: { needs: ['str', 'cha'], weapons: 'martial', trains: ['light', 'medium', 'shield'] },
  ranger: { needs: ['dex', 'wis'], weapons: 'martial', skill: 'own', trains: ['light', 'medium', 'shield'] },
  rogue: { needs: ['dex'], skill: 'own', tools: ['Thieves’ Tools'], trains: ['light'] },
  sorcerer: { needs: ['cha'] },
  warlock: { needs: ['cha'], trains: ['light'] },
  wizard: { needs: ['int'] },
};

/** How many attacks the Attack action gives. */
export const ATTACKS = {
  barbarian: [[5, 2]], monk: [[5, 2]], paladin: [[5, 2]], ranger: [[5, 2]], fighter: [[5, 2], [11, 3], [20, 4]],
};
/** Feet added to Speed: a barbarian or a ranger (Roving) out of heavy armor, a monk in none. */
export const SWIFT = {
  barbarian: [[5, 10]],
  monk: [[2, 10], [6, 15], [10, 20], [14, 25], [18, 30]],
  ranger: [[6, 10]],
};
export const RAGES = [[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]];
export const RAGE_DAMAGE = [[1, 2], [9, 3], [16, 4]];
export const INSPIRATION_DIE = [[1, 'd6'], [5, 'd8'], [10, 'd10'], [15, 'd12']];
export const CHANNEL = { cleric: [[2, 2], [6, 3], [18, 4]], paladin: [[3, 2], [11, 3]] };
export const WILD_SHAPES = [[2, 2], [6, 3], [17, 4]];
export const SECOND_WINDS = [[1, 2], [4, 3], [10, 4]];
export const ACTION_SURGES = [[2, 1], [17, 2]];
export const MARTIAL_ARTS = [[1, '1d6'], [5, '1d8'], [11, '1d10'], [17, '1d12']];
export const FAVORED_ENEMY = [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]];
export const INVOCATIONS = [[1, 1], [2, 3], [5, 5], [7, 6], [9, 7], [12, 8], [15, 9], [18, 10]];
/** A Champion's critical hits. */
export const CRITICAL = [[3, '19 or 20'], [15, '18 to 20']];
/** At level 20: four more to two abilities, to at most 25. */
export const CAPSTONE = { barbarian: ['str', 'con'], monk: ['dex', 'wis'] };

/** Fighting Style feats, and the level each class first chooses one. A Champion chooses another at 7. */
export const FIGHTING_STYLE_AT = { fighter: 1, paladin: 2, ranger: 2 };

/** The Grappler feat (General; level 4 and Strength or Dexterity 13): one point to Strength or Dexterity, to 20 at most. */
export const GRAPPLER_NEEDS = 13;
/** Epic Boons (level 19). `raise`: the abilities one more point may go to; none listed means any. */
export const BOONS = {
  prowess: { name: 'Boon of Combat Prowess' },
  travel: { name: 'Boon of Dimensional Travel' },
  fate: { name: 'Boon of Fate' },
  offense: { name: 'Boon of Irresistible Offense', raise: ['str', 'dex'] },
  // It needs the Spellcasting feature, which a warlock (Pact Magic) has not.
  recall: { name: 'Boon of Spell Recall', raise: ['int', 'wis', 'cha'], casters: true },
  night: { name: 'Boon of the Night Spirit' },
  truesight: { name: 'Boon of Truesight' },
  // "Or another feat of your choice for which you qualify": the two General feats of the SRD. `instead`: no boon,
  // and never the ring's choice. `cap`: neither takes a score past 20. `two`: two points. `feat`: a feat by name.
  improvement: { name: 'Ability Score Improvement, in place of a boon', instead: true, cap: 20, two: true },
  grappler: { name: 'Grappler, in place of a boon', instead: true, cap: 20, raise: ['str', 'dex'], feat: 'Grappler' },
};

/** Spells a subclass always has prepared, by the class level they come at (ids in `spells.js`). */
export const SUBCLASS_SPELLS = {
  cleric: { 3: ['aid', 'bless', 'cure-wounds', 'lesser-restoration'], 5: ['mass-healing-word', 'revivify'], 7: ['aura-of-life', 'death-ward'], 9: ['greater-restoration', 'mass-cure-wounds'] },
  paladin: { 3: ['protection-from-evil-and-good', 'shield-of-faith'], 5: ['aid', 'zone-of-truth'], 9: ['beacon-of-hope', 'dispel-magic'], 13: ['freedom-of-movement', 'guardian-of-faith'], 17: ['commune', 'flame-strike'] },
  sorcerer: { 3: ['alter-self', 'chromatic-orb', 'command', 'dragon-s-breath'], 5: ['fear', 'fly'], 7: ['arcane-eye', 'charm-monster'], 9: ['legend-lore', 'summon-dragon'] },
  warlock: { 3: ['burning-hands', 'command', 'scorching-ray', 'suggestion'], 5: ['fireball', 'stinking-cloud'], 7: ['fire-shield', 'wall-of-fire'], 9: ['geas', 'insect-plague'] },
};
/**
 * Spells a class feature always has prepared: the class level, the feature, the spells (ids in `spells.js`),
 * and what else the feature says of casting them. Checked against the SRD 5.2.1 on 2026-12-06.
 * @type {Record<string, [number, string, string[], string][]>}
 */
export const FEATURE_SPELLS = {
  bard: [[20, 'Words of Creation', ['power-word-heal', 'power-word-kill'], 'Either can take a second creature within 10 feet of the first.']],
  druid: [[1, 'Druidic', ['speak-with-animals'], '']],
  paladin: [
    [2, 'Paladin’s Smite', ['divine-smite'], 'Can be cast once without a slot, and again after a Long Rest.'],
    [5, 'Faithful Steed', ['find-steed'], 'Can be cast once without a slot, and again after a Long Rest.'],
  ],
  ranger: [[1, 'Favored Enemy', ['hunter-s-mark'], 'Can be cast without a slot as many times a day as Favored Enemy gives.']],
  warlock: [[9, 'Contact Patron', ['contact-other-plane'], 'Can be cast once without a slot to reach the patron, with its saving throw passed; and again after a Long Rest.']],
};
/** A warlock's Mystic Arcanum: the class levels at which a spell of level 6, 7, 8 and 9 comes. */
export const ARCANUM_AT = [11, 13, 15, 17];
/** A Circle of the Land druid chooses a kind of land (each Long Rest) and has its spells prepared. `resist`: the damage it resists from level 10 (Nature's Ward). */
export const LANDS = {
  arid: { name: 'Arid Land', resist: 'Fire', spells: { 3: ['blur', 'burning-hands', 'fire-bolt'], 5: ['fireball'], 7: ['blight'], 9: ['wall-of-stone'] } },
  polar: { name: 'Polar Land', resist: 'Cold', spells: { 3: ['fog-cloud', 'hold-person', 'ray-of-frost'], 5: ['sleet-storm'], 7: ['ice-storm'], 9: ['cone-of-cold'] } },
  temperate: { name: 'Temperate Land', resist: 'Lightning', spells: { 3: ['misty-step', 'shocking-grasp', 'sleep'], 5: ['lightning-bolt'], 7: ['freedom-of-movement'], 9: ['tree-stride'] } },
  tropical: { name: 'Tropical Land', resist: 'Poison', spells: { 3: ['acid-splash', 'ray-of-sickness', 'web'], 5: ['stinking-cloud'], 7: ['polymorph'], 9: ['insect-plague'] } },
};

/**
 * A fighter's other set of starting equipment (the book's choice B). The book also lets each class and
 * background take gold in place of its equipment; that is not offered here (the owner, 2026-12-11: no buying).
 */
export const KITS_B = {
  fighter: "Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Dungeoneer's Pack, 11 GP",
};
/** What a class and a background start with: the book's choice A of each. */
export const KITS = {
  barbarian: "Greataxe, 4 Handaxes, Explorer's Pack, 15 GP",
  bard: "Leather Armor, 2 Daggers, a Musical Instrument, Entertainer's Pack, 19 GP",
  cleric: "Chain Shirt, Shield, Mace, Holy Symbol, Priest's Pack, 7 GP",
  druid: "Leather Armor, Shield, Sickle, Druidic Focus (Quarterstaff), Explorer's Pack, Herbalism Kit, 9 GP",
  fighter: "Chain Mail, Greatsword, Flail, 8 Javelins, Dungeoneer's Pack, 4 GP",
  monk: "Spear, 5 Daggers, Artisan's Tools or a Musical Instrument, Explorer's Pack, 11 GP",
  paladin: "Chain Mail, Shield, Longsword, 6 Javelins, Holy Symbol, Priest's Pack, 9 GP",
  ranger: "Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Druidic Focus (sprig of mistletoe), Explorer's Pack, 7 GP",
  rogue: "Leather Armor, 2 Daggers, Shortsword, Shortbow, 20 Arrows, Quiver, Thieves' Tools, Burglar's Pack, 8 GP",
  sorcerer: "Spear, 2 Daggers, Arcane Focus (crystal), Dungeoneer's Pack, 28 GP",
  warlock: "Leather Armor, Sickle, 2 Daggers, Arcane Focus (orb), Book (occult lore), Scholar's Pack, 15 GP",
  wizard: "2 Daggers, Arcane Focus (Quarterstaff), Robe, Spellbook, Scholar's Pack, 5 GP",
  acolyte: "Calligrapher's Supplies, Book (prayers), Holy Symbol, Parchment (10 sheets), Robe, 8 GP",
  criminal: "2 Daggers, Thieves' Tools, Crowbar, 2 Pouches, Traveler's Clothes, 16 GP",
  sage: "Quarterstaff, Calligrapher's Supplies, Book (history), Parchment (8 sheets), Robe, 8 GP",
  soldier: "Spear, Shortbow, 20 Arrows, Gaming Set, Healer's Kit, Quiver, Traveler's Clothes, 14 GP",
};
