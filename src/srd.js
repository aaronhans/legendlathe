/**
 * Rules facts for a character, from the System Reference Document
 * 5.2.1 (Creative Commons Attribution 4.0). Checked against the document on
 * 2026-12-02: classes (hit die, saves, skills, weapon training), backgrounds,
 * species, origin feats, weapons and armor. Left out on purpose: weapons this
 * lab never hands out (dart, glaive, halberd, lance, morningstar, pike, war
 * pick, blowgun, heavy crossbow, musket, pistol) and species traits that come
 * at level 5. `primary` and the kit each class wears are this lab's choices.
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

/** `str`: the Strength below which the armor slows its wearer by 10 feet. */
export const ARMOR = {
  none: { name: 'No armor', base: 10, dex: Infinity },
  leather: { name: 'Leather Armor', base: 11, dex: Infinity },
  studded: { name: 'Studded Leather Armor', base: 12, dex: Infinity },
  chainShirt: { name: 'Chain Shirt', base: 13, dex: 2 },
  chainMail: { name: 'Chain Mail', base: 16, dex: 0, str: 13 },
};

/**
 * `primary`: the two abilities that matter most ('str|dex' is the player's choice).
 * `weapons`: which weapons the class is trained with: 'simple', 'martial' (all),
 * 'rogue' (simple, and martial that are finesse or light), 'monk' (simple, and martial that are light).
 * `armor`, `shield`: what this lab dresses the class in (a plain kit, not the book's starting equipment).
 * `unarmored`: an ability whose modifier is added to Armor Class when wearing no armor.
 */
export const CLASSES = {
  barbarian: { name: 'Barbarian', die: 12, primary: ['str', 'con'], saves: ['str', 'con'], pick: 2, weapons: 'martial', armor: 'none', unarmored: 'con',
    skills: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival'] },
  bard: { name: 'Bard', die: 8, primary: ['cha', 'dex'], saves: ['dex', 'cha'], pick: 3, weapons: 'simple', armor: 'leather', skills: SKILLS },
  cleric: { name: 'Cleric', die: 8, primary: ['wis', 'con'], saves: ['wis', 'cha'], pick: 2, weapons: 'simple', armor: 'chainShirt', shield: true,
    skills: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion'] },
  druid: { name: 'Druid', die: 8, primary: ['wis', 'con'], saves: ['int', 'wis'], pick: 2, weapons: 'simple', armor: 'leather', shield: true,
    skills: ['Arcana', 'Animal Handling', 'Insight', 'Medicine', 'Nature', 'Perception', 'Religion', 'Survival'] },
  fighter: { name: 'Fighter', die: 10, primary: ['str|dex', 'con'], saves: ['str', 'con'], pick: 2, weapons: 'martial', armor: 'chainMail', light: 'studded',
    skills: ['Acrobatics', 'Animal Handling', 'Athletics', 'History', 'Insight', 'Intimidation', 'Persuasion', 'Perception', 'Survival'] },
  monk: { name: 'Monk', die: 8, primary: ['dex', 'wis'], saves: ['str', 'dex'], pick: 2, weapons: 'monk', armor: 'none', unarmored: 'wis',
    skills: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth'] },
  paladin: { name: 'Paladin', die: 10, primary: ['str', 'cha'], saves: ['wis', 'cha'], pick: 2, weapons: 'martial', armor: 'chainMail', shield: true,
    skills: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion'] },
  ranger: { name: 'Ranger', die: 10, primary: ['dex', 'wis'], saves: ['str', 'dex'], pick: 3, weapons: 'martial', armor: 'studded',
    skills: ['Animal Handling', 'Athletics', 'Insight', 'Investigation', 'Nature', 'Perception', 'Stealth', 'Survival'] },
  rogue: { name: 'Rogue', die: 8, primary: ['dex', 'int'], saves: ['dex', 'int'], pick: 4, weapons: 'rogue', armor: 'leather',
    skills: ['Acrobatics', 'Athletics', 'Deception', 'Insight', 'Intimidation', 'Investigation', 'Perception', 'Persuasion', 'Sleight of Hand', 'Stealth'] },
  sorcerer: { name: 'Sorcerer', die: 6, primary: ['cha', 'con'], saves: ['con', 'cha'], pick: 2, weapons: 'simple', armor: 'none',
    skills: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion'] },
  warlock: { name: 'Warlock', die: 8, primary: ['cha', 'con'], saves: ['wis', 'cha'], pick: 2, weapons: 'simple', armor: 'leather',
    skills: ['Arcana', 'Deception', 'History', 'Intimidation', 'Investigation', 'Nature', 'Religion'] },
  wizard: { name: 'Wizard', die: 6, primary: ['int', 'con'], saves: ['int', 'wis'], pick: 2, weapons: 'simple', armor: 'none',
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
 * An alignment changes no number. `gist` is the SRD's description put shortly, not its words.
 */
export const ALIGNMENTS = {
  lg: { name: 'Lawful Good', gist: 'Does the right thing as society expects it done.' },
  ng: { name: 'Neutral Good', gist: 'Does the best they can, within the rules but not bound by them.' },
  cg: { name: 'Chaotic Good', gist: 'Follows their conscience, whatever others expect.' },
  ln: { name: 'Lawful Neutral', gist: 'Keeps to law, tradition or a code of their own.' },
  n: { name: 'Neutral', gist: 'Takes no side, and does what seems best at the time.' },
  cn: { name: 'Chaotic Neutral', gist: 'Follows their whims, and prizes their freedom above all.' },
  le: { name: 'Lawful Evil', gist: 'Takes what they want, methodically, inside a code of loyalty or order.' },
  ne: { name: 'Neutral Evil', gist: 'Pursues what they want, untroubled by the harm it does.' },
  ce: { name: 'Chaotic Evil', gist: 'Violent as hatred or bloodlust moves them.' },
};

export const ORIGIN_FEATS = ['Alert', 'Magic Initiate', 'Savage Attacker', 'Skilled'];

/** m: martial. f: finesse. l: light. two: two-handed. r: ranged. */
export const WEAPONS = {
  club: { name: 'Club', dmg: '1d4', type: 'bludgeoning', l: true },
  dagger: { name: 'Dagger', dmg: '1d4', type: 'piercing', f: true, l: true },
  greatclub: { name: 'Greatclub', dmg: '1d8', type: 'bludgeoning', two: true },
  handaxe: { name: 'Handaxe', dmg: '1d6', type: 'slashing', l: true },
  javelin: { name: 'Javelin', dmg: '1d6', type: 'piercing' },
  lightHammer: { name: 'Light hammer', dmg: '1d4', type: 'bludgeoning', l: true },
  mace: { name: 'Mace', dmg: '1d6', type: 'bludgeoning' },
  quarterstaff: { name: 'Quarterstaff', dmg: '1d6', type: 'bludgeoning' },
  sickle: { name: 'Sickle', dmg: '1d4', type: 'slashing', l: true },
  spear: { name: 'Spear', dmg: '1d6', type: 'piercing' },
  lightCrossbow: { name: 'Light crossbow', dmg: '1d8', type: 'piercing', r: true, two: true },
  shortbow: { name: 'Shortbow', dmg: '1d6', type: 'piercing', r: true, two: true },
  sling: { name: 'Sling', dmg: '1d4', type: 'bludgeoning', r: true },
  battleaxe: { name: 'Battleaxe', dmg: '1d8', type: 'slashing', m: true },
  flail: { name: 'Flail', dmg: '1d8', type: 'bludgeoning', m: true },
  greataxe: { name: 'Greataxe', dmg: '1d12', type: 'slashing', m: true, two: true },
  greatsword: { name: 'Greatsword', dmg: '2d6', type: 'slashing', m: true, two: true },
  longsword: { name: 'Longsword', dmg: '1d8', type: 'slashing', m: true },
  maul: { name: 'Maul', dmg: '2d6', type: 'bludgeoning', m: true, two: true },
  rapier: { name: 'Rapier', dmg: '1d8', type: 'piercing', m: true, f: true },
  scimitar: { name: 'Scimitar', dmg: '1d6', type: 'slashing', m: true, f: true, l: true },
  shortsword: { name: 'Shortsword', dmg: '1d6', type: 'piercing', m: true, f: true, l: true },
  trident: { name: 'Trident', dmg: '1d8', type: 'piercing', m: true },
  warhammer: { name: 'Warhammer', dmg: '1d8', type: 'bludgeoning', m: true },
  whip: { name: 'Whip', dmg: '1d4', type: 'slashing', m: true, f: true },
  longbow: { name: 'Longbow', dmg: '1d8', type: 'piercing', m: true, r: true, two: true },
  handCrossbow: { name: 'Hand crossbow', dmg: '1d6', type: 'piercing', m: true, r: true, l: true },
};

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

/** The value in force at a level, from a list of [from level, value]. @template T @param {[number, T][]} steps @param {number} level @returns {T | undefined} */
export const at = (steps, level) => steps.findLast(([from]) => level >= from)?.[1];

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
 * The other choices of starting equipment: gold in its place (a fighter's B is a second set, and C the gold).
 * Checked against the SRD 5.2.1 on 2026-12-06.
 */
export const KITS_B = {
  barbarian: '75 GP', bard: '90 GP', cleric: '110 GP', druid: '50 GP',
  fighter: "Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Dungeoneer's Pack, 11 GP",
  monk: '50 GP', paladin: '150 GP', ranger: '150 GP', rogue: '100 GP', sorcerer: '50 GP', warlock: '100 GP', wizard: '55 GP',
  acolyte: '50 GP', criminal: '50 GP', sage: '50 GP', soldier: '50 GP',
};
export const KITS_C = { fighter: '155 GP' };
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
