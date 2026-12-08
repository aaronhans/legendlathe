/**
 * The further choices the rules give a player, beyond species, class and
 * background: what there is to choose from in each, with a few words on what
 * each thing is. Facts and words alike are from the System Reference Document
 * 5.2.1 (Creative Commons Attribution 4.0), read from its text on 2026-12-06.
 * `gist` is the SRD's description put shortly, not its words.
 *
 * Who has which choice, and how many, is in `make.js`. What each "feels like"
 * (for the ring to choose by) is at the foot of this file, and is ours.
 */

/** A dragonborn's Draconic Ancestry: the kind of dragon, and the damage of its breath and its resistance. */
const dragon = (/** @type {string} */ name, /** @type {string} */ damage) => ({ name: `${name} (${damage})`, damage, gist: `Your Breath Weapon deals ${damage} damage, and you have Resistance to ${damage} damage.` });
export const DRAGONS = {
  black: dragon('Black', 'Acid'), blue: dragon('Blue', 'Lightning'), brass: dragon('Brass', 'Fire'), bronze: dragon('Bronze', 'Lightning'), copper: dragon('Copper', 'Acid'),
  gold: dragon('Gold', 'Fire'), green: dragon('Green', 'Poison'), red: dragon('Red', 'Fire'), silver: dragon('Silver', 'Cold'), white: dragon('White', 'Cold'),
};

/** A goliath's Giant Ancestry: one gift, used as many times a day as the Proficiency Bonus. */
export const GIFTS = {
  cloud: { name: 'Cloud’s Jaunt (Cloud Giant)', gist: 'As a Bonus Action, teleport up to 30 feet to a space you can see.' },
  fire: { name: 'Fire’s Burn (Fire Giant)', gist: 'When you hit with an attack roll and deal damage, deal 1d10 Fire damage as well.' },
  frost: { name: 'Frost’s Chill (Frost Giant)', gist: 'When you hit with an attack roll and deal damage, deal 1d6 Cold damage as well and slow the target by 10 feet until your next turn.' },
  hill: { name: 'Hill’s Tumble (Hill Giant)', gist: 'When you hit a Large or smaller creature with an attack roll and deal damage, knock it Prone.' },
  stone: { name: 'Stone’s Endurance (Stone Giant)', gist: 'When you take damage, use your Reaction to roll 1d12, add your Constitution modifier, and take that much less.' },
  storm: { name: 'Storm’s Thunder (Storm Giant)', gist: 'When a creature within 60 feet damages you, use your Reaction to deal 1d8 Thunder damage to it.' },
};

/** A human or a tiefling is Medium or Small, chosen with the species. */
export const SIZES = {
  medium: { name: 'Medium', gist: 'About 4 to 7 feet tall.' },
  small: { name: 'Small', gist: 'About 2 to 4 feet tall for a human, 3 to 4 for a tiefling.' },
};

/** Fighting Style feats. The names are as the rest of the generator knows them. */
export const STYLES = {
  archery: { name: 'Archery', gist: '+2 to attack rolls with Ranged weapons.' },
  defense: { name: 'Defense', gist: '+1 to Armor Class while wearing Light, Medium or Heavy armor.' },
  'great-weapon': { name: 'Great Weapon Fighting', gist: 'With a Melee weapon held in two hands (Two-Handed or Versatile), any 1 or 2 on a damage die counts as a 3.' },
  'two-weapon': { name: 'Two-Weapon Fighting', gist: 'Add your ability modifier to the damage of the extra attack a Light weapon gives.' },
  // In place of a Fighting Style feat, for the one class (`of`): two cantrips, cast with the class's own ability.
  'blessed-warrior': { name: 'Blessed Warrior', of: 'paladin', list: 'cleric', gist: 'A paladin only, in place of a feat: two cleric cantrips, which count as paladin spells and are cast with Charisma.' },
  'druidic-warrior': { name: 'Druidic Warrior', of: 'ranger', list: 'druid', gist: 'A ranger only, in place of a feat: two druid cantrips, which count as ranger spells and are cast with Wisdom.' },
};

/** The mastery properties of weapons, and which each weapon in `srd.js` has (the Weapons table). */
export const MASTERIES = {
  cleave: { name: 'Cleave', gist: 'Once a turn, when you hit a creature, attack a second creature within 5 feet of it and in your reach; on a hit it takes the weapon’s damage without your ability modifier.' },
  graze: { name: 'Graze', gist: 'When you miss a creature, it still takes damage equal to the ability modifier you attacked with.' },
  nick: { name: 'Nick', gist: 'The extra attack of the Light property is made as part of the Attack action, not as a Bonus Action; once a turn.' },
  push: { name: 'Push', gist: 'When you hit a Large or smaller creature, push it up to 10 feet straight away from you.' },
  sap: { name: 'Sap', gist: 'When you hit a creature, it has Disadvantage on its next attack roll before your next turn.' },
  slow: { name: 'Slow', gist: 'When you hit a creature and deal damage, its Speed is 10 feet less until your next turn.' },
  topple: { name: 'Topple', gist: 'When you hit a creature, it makes a Constitution saving throw or falls Prone.' },
  vex: { name: 'Vex', gist: 'When you hit a creature and deal damage, you have Advantage on your next attack roll against it before the end of your next turn.' },
};
export const WEAPON_MASTERY = {
  club: 'slow', dagger: 'nick', greatclub: 'push', handaxe: 'vex', javelin: 'slow', lightHammer: 'nick', mace: 'sap', quarterstaff: 'topple', sickle: 'nick', spear: 'sap',
  lightCrossbow: 'slow', shortbow: 'vex', sling: 'slow',
  battleaxe: 'topple', flail: 'sap', greataxe: 'cleave', greatsword: 'graze', longsword: 'sap', maul: 'topple', rapier: 'vex', scimitar: 'nick', shortsword: 'vex', trident: 'topple', warhammer: 'push', whip: 'slow',
  longbow: 'slow', handCrossbow: 'vex',
};

/** Languages. Every character knows Common and two of the standard ones; `rare` ones come only by a feature that says so. */
export const LANGUAGES = {
  'common-sign': { name: 'Common Sign Language' }, draconic: { name: 'Draconic' }, dwarvish: { name: 'Dwarvish' }, elvish: { name: 'Elvish' }, giant: { name: 'Giant' },
  gnomish: { name: 'Gnomish' }, goblin: { name: 'Goblin' }, halfling: { name: 'Halfling' }, orc: { name: 'Orc' },
  abyssal: { name: 'Abyssal', rare: true }, celestial: { name: 'Celestial', rare: true }, 'deep-speech': { name: 'Deep Speech', rare: true }, infernal: { name: 'Infernal', rare: true },
  primordial: { name: 'Primordial', rare: true }, sylvan: { name: 'Sylvan', rare: true }, undercommon: { name: 'Undercommon', rare: true },
};

/** Tools of which one kind is chosen: the variants of a Gaming Set and of a Musical Instrument, and the Artisan's Tools. */
export const GAMING_SETS = { dice: { name: 'Dice' }, dragonchess: { name: 'Dragonchess' }, cards: { name: 'Playing Cards' }, ante: { name: 'Three-Dragon Ante' } };
export const INSTRUMENTS = {
  bagpipes: { name: 'Bagpipes' }, drum: { name: 'Drum' }, dulcimer: { name: 'Dulcimer' }, flute: { name: 'Flute' }, horn: { name: 'Horn' },
  lute: { name: 'Lute' }, lyre: { name: 'Lyre' }, 'pan-flute': { name: 'Pan Flute' }, shawm: { name: 'Shawm' }, viol: { name: 'Viol' },
};
export const ARTISANS_TOOLS = {
  alchemist: { name: 'Alchemist’s Supplies' }, brewer: { name: 'Brewer’s Supplies' }, calligrapher: { name: 'Calligrapher’s Supplies' }, carpenter: { name: 'Carpenter’s Tools' },
  cartographer: { name: 'Cartographer’s Tools' }, cobbler: { name: 'Cobbler’s Tools' }, cook: { name: 'Cook’s Utensils' }, glassblower: { name: 'Glassblower’s Tools' },
  jeweler: { name: 'Jeweler’s Tools' }, leatherworker: { name: 'Leatherworker’s Tools' }, mason: { name: 'Mason’s Tools' }, painter: { name: 'Painter’s Supplies' },
  potter: { name: 'Potter’s Tools' }, smith: { name: 'Smith’s Tools' }, tinker: { name: 'Tinker’s Tools' }, weaver: { name: 'Weaver’s Tools' }, woodcarver: { name: 'Woodcarver’s Tools' },
};

/** A cleric's Divine Order and a druid's Primal Order. `cantrip`: one more from the class's list. `martial`: trained with Martial weapons. `lore`: skills whose checks have the Wisdom modifier (at least 1) added. */
export const ORDERS = {
  protector: { name: 'Protector', of: 'cleric', martial: true, gist: 'Trained for battle: proficiency with Martial weapons and training with Heavy armor.' },
  thaumaturge: { name: 'Thaumaturge', of: 'cleric', cantrip: true, lore: ['Arcana', 'Religion'], gist: 'One more cleric cantrip, and your Wisdom modifier (at least 1) added to Intelligence (Arcana or Religion) checks.' },
  magician: { name: 'Magician', of: 'druid', cantrip: true, lore: ['Arcana', 'Nature'], gist: 'One more druid cantrip, and your Wisdom modifier (at least 1) added to Intelligence (Arcana or Nature) checks.' },
  warden: { name: 'Warden', of: 'druid', martial: true, gist: 'Trained for battle: proficiency with Martial weapons and training with Medium armor.' },
};

/** A sorcerer's Metamagic options. Each costs Sorcery Points to use. */
export const METAMAGIC = {
  careful: { name: 'Careful Spell', gist: '1 point: some creatures of your choice succeed on their save against your spell, and take no damage where they would take half.' },
  distant: { name: 'Distant Spell', gist: '1 point: double a spell’s range, or make a Touch spell reach 30 feet.' },
  empowered: { name: 'Empowered Spell', gist: '1 point: reroll some of a spell’s damage dice. Can be used with another option.' },
  extended: { name: 'Extended Spell', gist: '1 point: double a spell’s duration (24 hours at most), with Advantage on saves to keep Concentration on it.' },
  heightened: { name: 'Heightened Spell', gist: '2 points: one target has Disadvantage on saves against the spell.' },
  quickened: { name: 'Quickened Spell', gist: '2 points: cast a spell that takes an action as a Bonus Action.' },
  seeking: { name: 'Seeking Spell', gist: '1 point: reroll a spell attack that missed. Can be used with another option.' },
  subtle: { name: 'Subtle Spell', gist: '1 point: cast with no Verbal, Somatic or free Material components.' },
  transmuted: { name: 'Transmuted Spell', gist: '1 point: change a spell’s Acid, Cold, Fire, Lightning, Poison or Thunder damage to another of those.' },
  twinned: { name: 'Twinned Spell', gist: '1 point: a spell that a higher slot would let reach one more creature is cast as if one level higher.' },
};

/**
 * A warlock's Eldritch Invocations. `level`: the warlock level it needs, where it needs one.
 * `needs`: another invocation it needs. `cantrip`: it needs a warlock cantrip that deals damage
 * (said in the gist; not checked here).
 */
export const INVOCATIONS = {
  'agonizing-blast': { name: 'Agonizing Blast', level: 2, cantrip: true, gist: 'Add your Charisma modifier to the damage of one of your warlock cantrips that deals damage.' },
  'agonizing-blast-2': { name: 'Agonizing Blast (a second cantrip)', level: 2, cantrip: true, needs: 'agonizing-blast', gist: 'Agonizing Blast again, for a different damaging cantrip.' },
  'armor-of-shadows': { name: 'Armor of Shadows', gist: 'Cast Mage Armor on yourself without a spell slot.' },
  'ascendant-step': { name: 'Ascendant Step', level: 5, gist: 'Cast Levitate on yourself without a spell slot.' },
  'devil-s-sight': { name: 'Devil’s Sight', level: 2, gist: 'See normally in Dim Light and Darkness, magical or not, within 120 feet.' },
  'devouring-blade': { name: 'Devouring Blade', level: 12, needs: 'thirsting-blade', gist: 'Thirsting Blade gives two extra attacks, not one.' },
  'eldritch-mind': { name: 'Eldritch Mind', gist: 'Advantage on Constitution saving throws to keep Concentration.' },
  'eldritch-smite': { name: 'Eldritch Smite', level: 5, needs: 'pact-of-the-blade', gist: 'Once a turn when you hit with your pact weapon, spend a Pact Magic slot for 1d8 Force damage and 1d8 more for each level of the slot, and knock a Huge or smaller target Prone.' },
  'eldritch-spear': { name: 'Eldritch Spear', level: 2, cantrip: true, gist: 'One of your damaging warlock cantrips with a range of 10 feet or more reaches 30 feet further for each warlock level.' },
  'eldritch-spear-2': { name: 'Eldritch Spear (a second cantrip)', level: 2, cantrip: true, needs: 'eldritch-spear', gist: 'Eldritch Spear again, for a different damaging cantrip.' },
  'fiendish-vigor': { name: 'Fiendish Vigor', level: 2, gist: 'Cast False Life on yourself without a spell slot, for the most Temporary Hit Points it can give.' },
  'gaze-of-two-minds': { name: 'Gaze of Two Minds', level: 5, gist: 'As a Bonus Action, touch a willing creature and perceive through its senses; within 60 feet you can cast spells from its space.' },
  'gift-of-the-depths': { name: 'Gift of the Depths', level: 5, gist: 'Breathe underwater, swim at your Speed, and cast Water Breathing once a day without a spell slot.' },
  'gift-of-the-protectors': { name: 'Gift of the Protectors', level: 9, needs: 'pact-of-the-tome', gist: 'Creatures who write their names in your Book of Shadows drop to 1 Hit Point instead of 0, once between Long Rests.' },
  'investment-of-the-chain-master': { name: 'Investment of the Chain Master', level: 5, needs: 'pact-of-the-chain', gist: 'Your familiar flies or swims at 40 feet, attacks as your Bonus Action, can deal Necrotic or Radiant damage, uses your save DC, and can be given Resistance with your Reaction.' },
  'lessons-of-the-first-ones': { name: 'Lessons of the First Ones', level: 2, gist: 'One Origin feat of your choice.' },
  'lessons-of-the-first-ones-2': { name: 'Lessons of the First Ones (a second feat)', level: 2, needs: 'lessons-of-the-first-ones', gist: 'Another Origin feat of your choice, different from the first.' },
  lifedrinker: { name: 'Lifedrinker', level: 9, needs: 'pact-of-the-blade', gist: 'Once a turn when you hit with your pact weapon, deal 1d6 Necrotic, Psychic or Radiant damage more, and you can spend a Hit Point Die to heal.' },
  'mask-of-many-faces': { name: 'Mask of Many Faces', level: 2, gist: 'Cast Disguise Self without a spell slot.' },
  'master-of-myriad-forms': { name: 'Master of Myriad Forms', level: 5, gist: 'Cast Alter Self without a spell slot.' },
  'misty-visions': { name: 'Misty Visions', level: 2, gist: 'Cast Silent Image without a spell slot.' },
  'one-with-shadows': { name: 'One with Shadows', level: 5, gist: 'In Dim Light or Darkness, cast Invisibility on yourself without a spell slot.' },
  'otherworldly-leap': { name: 'Otherworldly Leap', level: 2, gist: 'Cast Jump on yourself without a spell slot.' },
  'pact-of-the-blade': { name: 'Pact of the Blade', gist: 'Conjure a pact weapon as a Bonus Action: you are proficient with it, it is a Spellcasting Focus, and you can attack with Charisma and deal Necrotic, Psychic or Radiant damage.' },
  'pact-of-the-chain': { name: 'Pact of the Chain', gist: 'Learn Find Familiar and cast it without a spell slot, with special forms to choose from; your familiar can attack in place of one of your attacks.' },
  'pact-of-the-tome': { name: 'Pact of the Tome', gist: 'A Book of Shadows that holds three cantrips and two level 1 Ritual spells from any class’s list, and is a Spellcasting Focus.' },
  'repelling-blast': { name: 'Repelling Blast', level: 2, cantrip: true, gist: 'When one of your warlock cantrips that needs an attack roll hits a Large or smaller creature, push it up to 10 feet away.' },
  'repelling-blast-2': { name: 'Repelling Blast (a second cantrip)', level: 2, cantrip: true, needs: 'repelling-blast', gist: 'Repelling Blast again, for a different cantrip.' },
  'thirsting-blade': { name: 'Thirsting Blade', level: 5, needs: 'pact-of-the-blade', gist: 'Extra Attack with your pact weapon: attack twice when you take the Attack action.' },
  'visions-of-distant-realms': { name: 'Visions of Distant Realms', level: 9, gist: 'Cast Arcane Eye without a spell slot.' },
  'whispers-of-the-grave': { name: 'Whispers of the Grave', level: 7, gist: 'Cast Speak with Dead without a spell slot.' },
  'witch-sight': { name: 'Witch Sight', level: 15, gist: 'Truesight out to 30 feet.' },
};

/*
 * How many of each, by class level (the class tables and the features named). [from level, how many]
 */

/** Skills with Expertise. A wizard's one (Scholar) is from the six in `SCHOLAR`. */
export const EXPERTISE = { rogue: [[1, 2], [6, 4]], bard: [[2, 2], [9, 4]], ranger: [[2, 1], [9, 3]], wizard: [[2, 1]] };
export const SCHOLAR = ['Arcana', 'History', 'Investigation', 'Medicine', 'Nature', 'Religion'];
/** Kinds of weapon whose mastery property can be used. A barbarian's are Melee weapons; a fighter's any; the others' those they are trained with. */
export const MASTERY_COUNT = { barbarian: [[1, 2], [4, 3], [10, 4]], fighter: [[1, 3], [4, 4], [10, 5], [16, 6]], paladin: [[1, 2]], ranger: [[1, 2]], rogue: [[1, 2]] };
/** Metamagic options: two at level 2, two more at 10 and at 17. */
/** A cleric's Blessed Strikes and a druid's Elemental Fury (level 7): one of two, which grows at 14 (cleric) or 15 (druid). */
export const STRIKES = {
  divine: { name: 'Divine Strike', gist: 'Once on each of your turns when you hit with a weapon, 1d8 more Necrotic or Radiant damage; 2d8 from level 14.' },
  potent: { name: 'Potent Spellcasting', gist: 'Your Wisdom modifier is added to the damage of any cleric cantrip. From level 14, a cantrip that deals damage also gives you or another within 60 feet Temporary Hit Points of twice your Wisdom modifier.' },
};
export const FURIES = {
  potent: { name: 'Potent Spellcasting', gist: 'Your Wisdom modifier is added to the damage of any druid cantrip. From level 15, a druid cantrip with a range of 10 feet or more reaches 300 feet further.' },
  primal: { name: 'Primal Strike', gist: 'Once on each of your turns when you hit with a weapon or a Beast form’s attack, 1d8 more Cold, Fire, Lightning or Thunder damage; 2d8 from level 15.' },
};
/** A Draconic sorcerer's Elemental Affinity (level 6): Resistance to the damage, and the Charisma modifier added to one damage roll of a spell that deals it. */
const affinity = (/** @type {string} */ damage) => ({ name: damage, gist: `Resistance to ${damage} damage, and your Charisma modifier added to one damage roll of a spell that deals it.` });
export const AFFINITIES = { acid: affinity('Acid'), cold: affinity('Cold'), fire: affinity('Fire'), lightning: affinity('Lightning'), poison: affinity('Poison') };

/** The warlock cantrips that deal damage, which some invocations need one of (the SRD's warlock cantrips: these, and Mage Hand, Minor Illusion and Prestidigitation). */
export const BLASTS = ['chill-touch', 'eldritch-blast', 'poison-spray', 'true-strike'];
/** The ability spells from a feat or a species are cast with: one of three, chosen when they are gained. */
export const MINDS = { int: { name: 'Intelligence' }, wis: { name: 'Wisdom' }, cha: { name: 'Charisma' } };
/** A Hunter's Prey (ranger 3) and Defensive Tactics (7): one of two, which can be changed after a rest. */
export const PREY = {
  colossus: { name: 'Colossus Slayer', gist: 'Once a turn, a weapon hit deals 1d8 more damage to a creature that is missing any of its Hit Points.' },
  horde: { name: 'Horde Breaker', gist: 'Once a turn when you attack with a weapon, attack again with it a different creature within 5 feet of the first and in range, that you have not attacked this turn.' },
};
export const TACTICS = {
  escape: { name: 'Escape the Horde', gist: 'Opportunity Attacks have Disadvantage against you.' },
  multiattack: { name: 'Multiattack Defense', gist: 'A creature that hits you with an attack roll has Disadvantage on all its other attack rolls against you this turn.' },
};
/** Starting equipment: the class's (a fighter alone has a C), and the background's. */
export const KIT_CHOICES = {
  a: { name: 'Choice A', gist: 'The class’s own equipment, with a little gold.' },
  b: { name: 'Choice B', gist: 'Gold to buy your own with (for a fighter, a second set of equipment).' },
  c: { name: 'Choice C', gist: 'A fighter only: gold to buy your own with.' },
};
export const PACK_CHOICES = {
  a: { name: 'Choice A', gist: 'The background’s own equipment, with a little gold.' },
  b: { name: 'Choice B', gist: '50 GP to buy your own with.' },
};

export const METAMAGIC_COUNT = [[2, 2], [10, 4], [17, 6]];
/** Languages a class adds to the two every character chooses: a rogue's one with Thieves' Cant, a ranger's two (Deft Explorer). These may be rare ones. */
export const MORE_LANGUAGES = { rogue: [[1, 1]], ranger: [[2, 2]] };
/** Languages and tools a class has without choosing. */
export const CLASS_LANGUAGES = { druid: ['Druidic'], rogue: ['Thieves’ Cant'] };
export const CLASS_TOOLS = { druid: ['Herbalism Kit'], rogue: ['Thieves’ Tools'] };

/*
 * Ours, not the book's: what a choice leans toward, for the ring to choose by. Where a choice
 * has no leaning here, the seed chooses.
 */
export const DRAGON_LEAN = {
  black: { shadow: 1, wild: 0.4 }, blue: { arcane: 0.7, wits: 0.6 }, brass: { charm: 1, wild: 0.3 }, bronze: { sea: 0.8, faith: 0.5 }, copper: { charm: 0.6, wits: 0.6, craft: 0.3 },
  gold: { faith: 1, charm: 0.4 }, green: { wild: 0.8, shadow: 0.6 }, red: { brawn: 0.9, arcane: 0.5 }, silver: { faith: 0.6, grace: 0.6 }, white: { wild: 0.8, brawn: 0.6 },
};
export const GIFT_LEAN = {
  cloud: { grace: 0.8, arcane: 0.6 }, fire: { brawn: 0.8, craft: 0.6 }, frost: { wild: 0.8, brawn: 0.5 }, hill: { brawn: 1 }, stone: { craft: 0.7, faith: 0.5, brawn: 0.4 }, storm: { sea: 0.8, arcane: 0.5, wild: 0.4 },
};
export const ORDER_LEAN = {
  protector: { brawn: 1, craft: 0.4 }, thaumaturge: { arcane: 0.8, wits: 0.7, faith: 0.3 }, magician: { arcane: 0.8, wits: 0.7 }, warden: { brawn: 0.9, wild: 0.5 },
};
/** The tongue a species is most often heard in: a first language that suits, where the player has not said. */
export const SPECIES_TONGUE = { dragonborn: 'draconic', dwarf: 'dwarvish', elf: 'elvish', gnome: 'gnomish', goliath: 'giant', halfling: 'halfling', orc: 'orc' };
