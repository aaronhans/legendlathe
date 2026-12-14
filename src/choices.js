/**
 * The further choices the rules give a player, beyond species, class and
 * background: what there is to choose from in each, with a few words on what
 * each thing is. Facts and words alike are from the System Reference Document
 * 5.2.1 (Creative Commons Attribution 4.0), read from its text on 2026-12-06.
 * `gist` is the SRD's description, word for word (the owner, 2026-12-11: no liberties with the
 * intricacies of a character sheet), taken from the text by script and held against it sentence by
 * sentence. Where the SRD has a table and no sentence (a dragon's damage), the gist says the table's line.

 *
 * Who has which choice, and how many, is in `make.js`. What each "feels like"
 * (for the ring to choose by) is at the foot of this file, and is ours.
 */

/** A dragonborn's Draconic Ancestry: the kind of dragon, and the damage of its breath and its resistance. */
const dragon = (/** @type {string} */ name, /** @type {string} */ damage) => ({ name: `${name} (${damage})`, damage, gist: `Damage Type: ${damage}. Your choice affects your Breath Weapon and Damage Resistance traits as well as your appearance.` });
export const DRAGONS = {
  black: dragon('Black', 'Acid'), blue: dragon('Blue', 'Lightning'), brass: dragon('Brass', 'Fire'), bronze: dragon('Bronze', 'Lightning'), copper: dragon('Copper', 'Acid'),
  gold: dragon('Gold', 'Fire'), green: dragon('Green', 'Poison'), red: dragon('Red', 'Fire'), silver: dragon('Silver', 'Cold'), white: dragon('White', 'Cold'),
};

/** A goliath's Giant Ancestry: one gift, used as many times a day as the Proficiency Bonus. */
export const GIFTS = {
  cloud: { name: 'Cloud’s Jaunt (Cloud Giant)', gist: 'As a Bonus Action, you magically teleport up to 30 feet to an unoccupied space you can see.' },
  fire: { name: 'Fire’s Burn (Fire Giant)', gist: 'When you hit a target with an attack roll and deal damage to it, you can also deal 1d10 Fire damage to that target.' },
  frost: { name: 'Frost’s Chill (Frost Giant)', gist: 'When you hit a target with an attack roll and deal damage to it, you can also deal 1d6 Cold damage to that target and reduce its Speed by 10 feet until the start of your next turn.' },
  hill: { name: 'Hill’s Tumble (Hill Giant)', gist: 'When you hit a Large or smaller creature with an attack roll and deal damage to it, you can give that target the Prone condition.' },
  stone: { name: 'Stone’s Endurance (Stone Giant)', gist: 'When you take damage, you can take a Reaction to roll 1d12. Add your Constitution modifier to the number rolled and reduce the damage by that total.' },
  storm: { name: 'Storm’s Thunder (Storm Giant)', gist: 'When you take damage from a creature within 60 feet of you, you can take a Reaction to deal 1d8 Thunder damage to that creature.' },
};

/** A human or a tiefling is Medium or Small, chosen with the species. */
export const SIZES = {
  medium: { name: 'Medium', gist: 'About 4–7 feet tall.' },
  small: { name: 'Small', gist: 'About 2–4 feet tall for a Human, about 3–4 feet tall for a Tiefling.' },
};

/** Fighting Style feats. The names are as the rest of the generator knows them. */
export const STYLES = {
  archery: { name: 'Archery', gist: 'Fighting Style Feat (Prerequisite: Fighting Style Feature) You gain a +2 bonus to attack rolls you make with Ranged weapons.' },
  defense: { name: 'Defense', gist: 'Fighting Style Feat (Prerequisite: Fighting Style Feature) While you’re wearing Light, Medium, or Heavy armor, you gain a +1 bonus to Armor Class.' },
  'great-weapon': { name: 'Great Weapon Fighting', gist: 'Fighting Style Feat (Prerequisite: Fighting Style Feature) When you roll damage for an attack you make with a Melee weapon that you are holding with two hands, you can treat any 1 or 2 on a damage die as a 3. The weapon must have the Two-Handed or Versatile property to gain this benefit.' },
  'two-weapon': { name: 'Two-Weapon Fighting', gist: 'Fighting Style Feat (Prerequisite: Fighting Style Feature) When you make an extra attack as a result of using a weapon that has the Light property, you can add your ability modifier to the damage of that attack if you aren’t already adding it to the damage.' },
  // In place of a Fighting Style feat, for the one class (`of`): two cantrips, cast with the class's own ability.
  'blessed-warrior': { name: 'Blessed Warrior', of: 'paladin', list: 'cleric', gist: 'You learn two Cleric cantrips of your choice (see the Cleric class’s section for a list of Cleric spells). Guidance and Sacred Flame are recommended. The chosen cantrips count as Paladin spells for you, and Charisma is your spellcasting ability for them. Whenever you gain a Paladin level, you can replace one of these cantrips with another Cleric cantrip.' },
  'druidic-warrior': { name: 'Druidic Warrior', of: 'ranger', list: 'druid', gist: 'You learn two Druid cantrips of your choice (see the Druid class’s section for a list of Druid spells). Guidance and Starry Wisp are recommended. The chosen cantrips count as Ranger spells for you, and Wisdom is your spellcasting ability for them. Whenever you gain a Ranger level, you can replace one of these cantrips with another Druid cantrip.' },
};

/** The mastery properties of weapons, and which each weapon in `srd.js` has (the Weapons table). */
export const MASTERIES = {
  cleave: { name: 'Cleave', gist: 'If you hit a creature with a melee attack roll using this weapon, you can make a melee attack roll with the weapon against a second creature within 5 feet of the first that is also within your reach. On a hit, the second creature takes the weapon’s damage, but don’t add your ability modifier to that damage unless that modifier is negative. You can make this extra attack only once per turn.' },
  graze: { name: 'Graze', gist: 'If your attack roll with this weapon misses a creature, you can deal damage to that creature equal to the ability modifier you used to make the attack roll. This damage is the same type dealt by the weapon, and the damage can be increased only by increasing the ability modifier.' },
  nick: { name: 'Nick', gist: 'When you make the extra attack of the Light property, you can make it as part of the Attack action instead of as a Bonus Action. You can make this extra attack only once per turn.' },
  push: { name: 'Push', gist: 'If you hit a creature with this weapon, you can push the creature up to 10 feet straight away from yourself if it is Large or smaller.' },
  sap: { name: 'Sap', gist: 'If you hit a creature with this weapon, that creature has Disadvantage on its next attack roll before the start of your next turn.' },
  slow: { name: 'Slow', gist: 'If you hit a creature with this weapon and deal damage to it, you can reduce its Speed by 10 feet until the start of your next turn. If the creature is hit more than once by weapons that have this property, the Speed reduction doesn’t exceed 10 feet.' },
  topple: { name: 'Topple', gist: 'If you hit a creature with this weapon, you can force the creature to make a Constitution saving throw (DC 8 plus the ability modifier used to make the attack roll and your Proficiency Bonus). On a failed save, the creature has the Prone condition.' },
  vex: { name: 'Vex', gist: 'If you hit a creature with this weapon and deal damage to the creature, you have Advantage on your next attack roll against that creature before the end of your next turn.' },
};
export const WEAPON_MASTERY = {
  club: 'slow', dagger: 'nick', greatclub: 'push', handaxe: 'vex', javelin: 'slow', lightHammer: 'nick', mace: 'sap', quarterstaff: 'topple', sickle: 'nick', spear: 'sap',
  dart: 'vex', lightCrossbow: 'slow', shortbow: 'vex', sling: 'slow',
  battleaxe: 'topple', flail: 'sap', glaive: 'graze', greataxe: 'cleave', greatsword: 'graze', halberd: 'cleave', lance: 'topple', longsword: 'sap', maul: 'topple', morningstar: 'sap', pike: 'push',
  rapier: 'vex', scimitar: 'nick', shortsword: 'vex', trident: 'topple', warhammer: 'push', warPick: 'sap', whip: 'slow',
  blowgun: 'vex', handCrossbow: 'vex', heavyCrossbow: 'push', longbow: 'slow', musket: 'slow', pistol: 'vex',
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

/** A cleric's Divine Order and a druid's Primal Order. `cantrip`: one more from the class's list. `martial`: trained with Martial weapons. `armor`: the kind of armor trained with besides. `lore`: skills whose checks have the Wisdom modifier (at least 1) added. */
export const ORDERS = {
  protector: { name: 'Protector', of: 'cleric', martial: true, armor: 'heavy', gist: 'Trained for battle, you gain proficiency with Martial weapons and training with Heavy armor.' },
  thaumaturge: { name: 'Thaumaturge', of: 'cleric', cantrip: true, lore: ['Arcana', 'Religion'], gist: 'You know one extra cantrip from the Cleric spell list. In addition, your mystical connection to the divine gives you a bonus to your Intelligence (Arcana or Religion) checks. The bonus equals your Wisdom modifier (minimum of +1).' },
  magician: { name: 'Magician', of: 'druid', cantrip: true, lore: ['Arcana', 'Nature'], gist: 'You know one extra cantrip from the Druid spell list. In addition, your mystical connection to nature gives you a bonus to your Intelligence (Arcana or Nature) checks. The bonus equals your Wisdom modifier (minimum bonus of +1).' },
  warden: { name: 'Warden', of: 'druid', martial: true, armor: 'medium', gist: 'Trained for battle, you gain proficiency with Martial weapons and training with Medium armor.' },
};

/** A sorcerer's Metamagic options. Each costs Sorcery Points to use. */
export const METAMAGIC = {
  careful: { name: 'Careful Spell', gist: 'Cost: 1 Sorcery Point When you cast a spell that forces other creatures to make a saving throw, you can protect some of those creatures from the spell’s full force. To do so, spend 1 Sorcery Point and choose a number of those creatures up to your Charisma modifier (minimum of one creature). A chosen creature automatically succeeds on its saving throw against the spell, and it takes no damage if it would normally take half damage on a successful save.' },
  distant: { name: 'Distant Spell', gist: 'Cost: 1 Sorcery Point When you cast a spell that has a range of at least 5 feet, you can spend 1 Sorcery Point to double the spell’s range. Or when you cast a spell that has a range of Touch, you can spend 1 Sorcery Point to make the spell’s range 30 feet.' },
  empowered: { name: 'Empowered Spell', gist: 'Cost: 1 Sorcery Point When you roll damage for a spell, you can spend 1 Sorcery Point to reroll a number of the damage dice up to your Charisma modifier (minimum of one), and you must use the new rolls. You can use Empowered Spell even if you’ve already used a different Metamagic option during the casting of the spell.' },
  extended: { name: 'Extended Spell', gist: 'Cost: 1 Sorcery Point When you cast a spell that has a duration of 1 minute or longer, you can spend 1 Sorcery Point to double its duration to a maximum duration of 24 hours. If the affected spell requires Concentration, you have Advantage on any saving throw you make to maintain that Concentration.' },
  heightened: { name: 'Heightened Spell', gist: 'Cost: 2 Sorcery Points When you cast a spell that forces a creature to make a saving throw, you can spend 2 Sorcery Points to give one target of the spell Disadvantage on saves against the spell.' },
  quickened: { name: 'Quickened Spell', gist: 'Cost: 2 Sorcery Points When you cast a spell that has a casting time of an action, you can spend 2 Sorcery Points to change the casting time to a Bonus Action for this casting. You can’t modify a spell in this way if you’ve already cast a level 1+ spell on the current turn, nor can you cast a level 1+ spell on this turn after modifying a spell in this way.' },
  seeking: { name: 'Seeking Spell', gist: 'Cost: 1 Sorcery Point If you make an attack roll for a spell and miss, you can spend 1 Sorcery Point to reroll the d20, and you must use the new roll. You can use Seeking Spell even if you’ve already used a different Metamagic option during the casting of the spell.' },
  subtle: { name: 'Subtle Spell', gist: 'Cost: 1 Sorcery Point When you cast a spell, you can spend 1 Sorcery Point to cast it without any Verbal, Somatic, or Material components, except Material components that are consumed by the spell or that have a cost specified in the spell.' },
  transmuted: { name: 'Transmuted Spell', gist: 'Cost: 1 Sorcery Point When you cast a spell that deals a type of damage from the following list, you can spend 1 Sorcery Point to change that damage type to one of the other listed types: Acid, Cold, Fire, Lightning, Poison, Thunder.' },
  twinned: { name: 'Twinned Spell', gist: 'Cost: 1 Sorcery Point When you cast a spell, such as Charm Person, that can be cast with a higher-level spell slot to target an additional creature, you can spend 1 Sorcery Point to increase the spell’s effective level by 1.' },
};

/**
 * A warlock's Eldritch Invocations. `level`: the warlock level it needs, where it needs one.
 * `needs`: another invocation it needs. `cantrip`: it needs a warlock cantrip that deals damage,
 * and one taken again needs a second such cantrip (`BLASTS`, `SPEARS`; checked in `make.js`).
 */
export const INVOCATIONS = {
  'agonizing-blast': { name: 'Agonizing Blast', level: 2, cantrip: true, gist: 'Prerequisite: Level 2+ Warlock, a Warlock Cantrip That Deals Damage Choose one of your known Warlock cantrips that deals damage. You can add your Charisma modifier to that spell’s damage rolls. Repeatable. You can gain this invocation more than once. Each time you do so, choose a different eligible cantrip.' },
  'agonizing-blast-2': { name: 'Agonizing Blast (a second cantrip)', level: 2, cantrip: true, needs: 'agonizing-blast', gist: 'Prerequisite: Level 2+ Warlock, a Warlock Cantrip That Deals Damage Choose one of your known Warlock cantrips that deals damage. You can add your Charisma modifier to that spell’s damage rolls. Repeatable. You can gain this invocation more than once. Each time you do so, choose a different eligible cantrip.' },
  'armor-of-shadows': { name: 'Armor of Shadows', gist: 'You can cast Mage Armor on yourself without expending a spell slot.' },
  'ascendant-step': { name: 'Ascendant Step', level: 5, gist: 'Prerequisite: Level 5+ Warlock You can cast Levitate on yourself without expending a spell slot.' },
  'devil-s-sight': { name: 'Devil’s Sight', level: 2, gist: 'Prerequisite: Level 2+ Warlock You can see normally in Dim Light and Darkness—both magical and nonmagical—within 120 feet of yourself.' },
  'devouring-blade': { name: 'Devouring Blade', level: 12, needs: 'thirsting-blade', gist: 'Prerequisite: Level 12+ Warlock, Thirsting Blade Invocation The Extra Attack of your Thirsting Blade invocation confers two extra attacks rather than one.' },
  'eldritch-mind': { name: 'Eldritch Mind', gist: 'You have Advantage on Constitution saving throws that you make to maintain Concentration.' },
  'eldritch-smite': { name: 'Eldritch Smite', level: 5, needs: 'pact-of-the-blade', gist: 'Prerequisite: Level 5+ Warlock, Pact of the Blade Invocation Once per turn when you hit a creature with your pact weapon, you can expend a Pact Magic spell slot to deal an extra 1d8 Force damage to the target, plus another 1d8 per level of the spell slot, and you can give the target the Prone condition if it is Huge or smaller.' },
  'eldritch-spear': { name: 'Eldritch Spear', level: 2, cantrip: true, gist: 'Prerequisite: Level 2+ Warlock, a Warlock Cantrip That Deals Damage Choose one of your known Warlock cantrips that deals damage and has a range of 10+ feet. When you cast that spell, its range increases by a number of feet equal to 30 times your Warlock level. Repeatable. You can gain this invocation more than once. Each time you do so, choose a different eligible cantrip.' },
  'eldritch-spear-2': { name: 'Eldritch Spear (a second cantrip)', level: 2, cantrip: true, needs: 'eldritch-spear', gist: 'Prerequisite: Level 2+ Warlock, a Warlock Cantrip That Deals Damage Choose one of your known Warlock cantrips that deals damage and has a range of 10+ feet. When you cast that spell, its range increases by a number of feet equal to 30 times your Warlock level. Repeatable. You can gain this invocation more than once. Each time you do so, choose a different eligible cantrip.' },
  'fiendish-vigor': { name: 'Fiendish Vigor', level: 2, gist: 'Prerequisite: Level 2+ Warlock You can cast False Life on yourself without expending a spell slot. When you cast the spell with this feature, you don’t roll the die for the Temporary Hit Points; you automatically get the highest number on the die.' },
  'gaze-of-two-minds': { name: 'Gaze of Two Minds', level: 5, gist: 'Prerequisite: Level 5+ Warlock You can use a Bonus Action to touch a willing creature and perceive through its senses until the end of your next turn. As long as the creature is on the same plane of existence as you, you can take a Bonus Action on subsequent turns to maintain this connection, extending the duration until the end of your next turn. The connection ends if you don’t maintain it in this way. While perceiving through the other creature’s senses, you benefit from any special senses possessed by that creature, and you can cast spells as if you were in your space or the other creature’s space if the two of you are within 60 feet of each other.' },
  'gift-of-the-depths': { name: 'Gift of the Depths', level: 5, gist: 'Prerequisite: Level 5+ Warlock You can breathe underwater, and you gain a Swim Speed equal to your Speed. You can also cast Water Breathing once without expending a spell slot. You regain the ability to cast it in this way again when you finish a Long Rest.' },
  'gift-of-the-protectors': { name: 'Gift of the Protectors', level: 9, needs: 'pact-of-the-tome', gist: 'Prerequisite: Level 9+ Warlock, Pact of the Tome Invocation A new page appears in your Book of Shadows when you conjure it. With your permission, a creature can take an action to write its name on that page, which can contain a number of names equal to your Charisma modifier (minimum of one name). When any creature whose name is on the page is reduced to 0 Hit Points but not killed outright, the creature magically drops to 1 Hit Point instead. Once this magic is triggered, no creature can benefit from it until you finish a Long Rest. As a Magic action, you can erase a name on the page by touching it.' },
  'investment-of-the-chain-master': { name: 'Investment of the Chain Master', level: 5, needs: 'pact-of-the-chain', gist: 'Prerequisite: Level 5+ Warlock, Pact of the Chain Invocation When you cast Find Familiar, you infuse the summoned familiar with a measure of your eldritch power, granting the creature the following benefits. Aerial or Aquatic. The familiar gains either a Fly Speed or a Swim Speed (your choice) of 40 feet. Quick Attack. As a Bonus Action, you can command the familiar to take the Attack action. Necrotic or Radiant Damage. Whenever the familiar deals Bludgeoning, Piercing, or Slashing damage, you can make it deal Necrotic or Radiant damage instead. Your Save DC. If the familiar forces a creature to make a saving throw, it uses your spell save DC. Resistance. When the familiar takes damage, you can take a Reaction to grant it Resistance against that damage.' },
  'lessons-of-the-first-ones': { name: 'Lessons of the First Ones', level: 2, gist: 'Prerequisite: Level 2+ Warlock You have received knowledge from an elder entity of the multiverse, allowing you to gain one Origin feat of your choice (see “Feats”). Repeatable. You can gain this invocation more than once. Each time you do so, choose a different Origin feat.' },
  'lessons-of-the-first-ones-2': { name: 'Lessons of the First Ones (a second feat)', level: 2, needs: 'lessons-of-the-first-ones', gist: 'Prerequisite: Level 2+ Warlock You have received knowledge from an elder entity of the multiverse, allowing you to gain one Origin feat of your choice (see “Feats”). Repeatable. You can gain this invocation more than once. Each time you do so, choose a different Origin feat.' },
  lifedrinker: { name: 'Lifedrinker', level: 9, needs: 'pact-of-the-blade', gist: 'Prerequisite: Level 9+ Warlock, Pact of the Blade Invocation Once per turn when you hit a creature with your pact weapon, you can deal an extra 1d6 Necrotic, Psychic, or Radiant damage (your choice) to the creature, and you can expend one of your Hit Point Dice to roll it and regain a number of Hit Points equal to the roll plus your Constitution modifier (minimum of 1 Hit Point).' },
  'mask-of-many-faces': { name: 'Mask of Many Faces', level: 2, gist: 'Prerequisite: Level 2+ Warlock You can cast Disguise Self without expending a spell slot.' },
  'master-of-myriad-forms': { name: 'Master of Myriad Forms', level: 5, gist: 'Prerequisite: Level 5+ Warlock You can cast Alter Self without expending a spell slot.' },
  'misty-visions': { name: 'Misty Visions', level: 2, gist: 'Prerequisite: Level 2+ Warlock You can cast Silent Image without expending a spell slot.' },
  'one-with-shadows': { name: 'One with Shadows', level: 5, gist: 'Prerequisite: Level 5+ Warlock While you’re in an area of Dim Light or Darkness, you can cast Invisibility on yourself without expending a spell slot.' },
  'otherworldly-leap': { name: 'Otherworldly Leap', level: 2, gist: 'Prerequisite: Level 2+ Warlock You can cast Jump on yourself without expending a spell slot.' },
  'pact-of-the-blade': { name: 'Pact of the Blade', gist: 'As a Bonus Action, you can conjure a pact weapon in your hand—a Simple or Martial Melee weapon of your choice with which you bond—or create a bond with a magic weapon you touch; you can’t bond with a magic weapon if someone else is attuned to it or another Warlock is bonded with it. Until the bond ends, you have proficiency with the weapon, and you can use it as a Spellcasting Focus. Whenever you attack with the bonded weapon, you can use your Charisma modifier for the attack and damage rolls instead of using Strength or Dexterity; and you can cause the weapon to deal Necrotic, Psychic, or Radiant damage or its normal damage type. Your bond with the weapon ends if you use this feature’s Bonus Action again, if the weapon is more than 5 feet away from you for 1 minute or more, or if you die. A conjured weapon disappears when the bond ends.' },
  'pact-of-the-chain': { name: 'Pact of the Chain', gist: 'You learn the Find Familiar spell and can cast it as a Magic action without expending a spell slot. When you cast the spell, you choose one of the normal forms for your familiar or one of the following special forms: Imp, Pseudodragon, Quasit, Skeleton, Sphinx of Wonder, Sprite, or Venomous Snake (see “Monsters” for the familiar’s stat block). Additionally, when you take the Attack action, you can forgo one of your own attacks to allow your familiar to make one attack of its own with its Reaction.' },
  'pact-of-the-tome': { name: 'Pact of the Tome', gist: 'Stitching together strands of shadow, you conjure forth a book in your hand at the end of a Short or Long Rest. This Book of Shadows (you determine its appearance) contains eldritch magic that only you can access, granting you the benefits below. The book disappears if you conjure another book with this feature or if you die. Cantrips and Rituals. When the book appears, choose three cantrips, and choose two level 1 spells that have the Ritual tag. The spells can be from any class’s spell list, and they must be spells you don’t already have prepared. While the book is on your person, you have the chosen spells prepared, and they function as Warlock spells for you. Spellcasting Focus. You can use the book as a Spellcasting Focus.' },
  'repelling-blast': { name: 'Repelling Blast', level: 2, cantrip: true, gist: 'Prerequisite: Level 2+ Warlock, a Warlock Cantrip That Deals Damage via an Attack Roll Choose one of your known Warlock cantrips that requires an attack roll. When you hit a Large or smaller creature with that cantrip, you can push the creature up to 10 feet straight away from you. Repeatable. You can gain this invocation more than once. Each time you do so, choose a different eligible cantrip.' },
  'repelling-blast-2': { name: 'Repelling Blast (a second cantrip)', level: 2, cantrip: true, needs: 'repelling-blast', gist: 'Prerequisite: Level 2+ Warlock, a Warlock Cantrip That Deals Damage via an Attack Roll Choose one of your known Warlock cantrips that requires an attack roll. When you hit a Large or smaller creature with that cantrip, you can push the creature up to 10 feet straight away from you. Repeatable. You can gain this invocation more than once. Each time you do so, choose a different eligible cantrip.' },
  'thirsting-blade': { name: 'Thirsting Blade', level: 5, needs: 'pact-of-the-blade', gist: 'Prerequisite: Level 5+ Warlock, Pact of the Blade Invocation You gain the Extra Attack feature for your pact weapon only. With that feature, you can attack twice with the weapon instead of once when you take the Attack action on your turn.' },
  'visions-of-distant-realms': { name: 'Visions of Distant Realms', level: 9, gist: 'Prerequisite: Level 9+ Warlock You can cast Arcane Eye without expending a spell slot.' },
  'whispers-of-the-grave': { name: 'Whispers of the Grave', level: 7, gist: 'Prerequisite: Level 7+ Warlock You can cast Speak with Dead without expending a spell slot.' },
  'witch-sight': { name: 'Witch Sight', level: 15, gist: 'Prerequisite: Level 15+ Warlock You have Truesight with a range of 30 feet.' },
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
  divine: { name: 'Divine Strike', gist: 'Once on each of your turns when you hit a creature with an attack roll using a weapon, you can cause the target to take an extra 1d8 Necrotic or Radiant damage (your choice).' },
  potent: { name: 'Potent Spellcasting', gist: 'Add your Wisdom modifier to the damage you deal with any Cleric cantrip.' },
};
export const FURIES = {
  potent: { name: 'Potent Spellcasting', gist: 'Add your Wisdom modifier to the damage you deal with any Druid cantrip.' },
  primal: { name: 'Primal Strike', gist: 'Once on each of your turns when you hit a creature with an attack roll using a weapon or a Beast form’s attack in Wild Shape, you can cause the target to take an extra 1d8 Cold, Fire, Lightning, or Thunder damage (choose when you hit).' },
};
/** A Draconic sorcerer's Elemental Affinity (level 6): Resistance to the damage, and the Charisma modifier added to one damage roll of a spell that deals it. */
const affinity = (/** @type {string} */ damage) => ({ name: damage, gist: 'Your draconic magic has an affinity with a damage type associated with dragons. Choose one of those types: Acid, Cold, Fire, Lightning, or Poison. You have Resistance to that damage type, and when you cast a spell that deals damage of that type, you can add your Charisma modifier to one damage roll of that spell.' });
export const AFFINITIES = { acid: affinity('Acid'), cold: affinity('Cold'), fire: affinity('Fire'), lightning: affinity('Lightning'), poison: affinity('Poison') };

/**
 * The dice a magic item's use is rolled with, for a roll of its own in a file (`rolls`, kind `other`, named for the item): what is
 * drunk, thrown or worn and then rolled for by whoever has it. Read from the SRD's words for each (`items.js`; a test holds
 * each to them). `plus`: an ability whose modifier is added. Not here: the dice a thing's charges come back with at dawn,
 * and a spell cast from a wand, which is the spell's own.
 * @type {Record<string, { dice: string, plus?: string }>}
 */
export const ITEM_ROLLS = {
  'potion-of-healing': { dice: '2d4+2' },
  'potion-of-healing-greater': { dice: '4d4+4' },
  'potion-of-poison': { dice: '4d6' },
  'periapt-of-health': { dice: '2d4+2' },
  'gloves-of-missile-snaring': { dice: '1d10', plus: 'dex' },
  'ring-of-warmth': { dice: '2d8' },
  'javelin-of-lightning': { dice: '4d6' },
};

/** The warlock cantrips that deal damage, which some invocations need one of (the SRD's warlock cantrips: these, and Mage Hand, Minor Illusion and Prestidigitation). */
export const BLASTS = ['chill-touch', 'eldritch-blast', 'poison-spray', 'true-strike'];
/** Those of them with a range of 10 feet or more, which Eldritch Spear needs (Chill Touch is Touch and True Strike is Self). */
export const SPEARS = ['eldritch-blast', 'poison-spray'];
/** The ability spells from a feat or a species are cast with: one of three, chosen when they are gained. */
export const MINDS = { int: { name: 'Intelligence' }, wis: { name: 'Wisdom' }, cha: { name: 'Charisma' } };
/** A Hunter's Prey (ranger 3) and Defensive Tactics (7): one of two, which can be changed after a rest. */
export const PREY = {
  colossus: { name: 'Colossus Slayer', gist: 'Your tenacity can wear down even the most resilient foes. When you hit a creature with a weapon, the weapon deals an extra 1d8 damage to the target if it’s missing any of its Hit Points. You can deal this extra damage only once per turn.' },
  horde: { name: 'Horde Breaker', gist: 'Once on each of your turns when you make an attack with a weapon, you can make another attack with the same weapon against a different creature that is within 5 feet of the original target, that is within the weapon’s range, and that you haven’t attacked this turn.' },
};
export const TACTICS = {
  escape: { name: 'Escape the Horde', gist: 'Opportunity Attacks have Disadvantage against you.' },
  multiattack: { name: 'Multiattack Defense', gist: 'When a creature hits you with an attack roll, that creature has Disadvantage on all other attack rolls against you this turn.' },
};
/** A fighter's two sets of starting equipment, each as the SRD lists it. No other class has a second set, and gold in place of equipment is not offered. */
export const KIT_CHOICES = {
  a: { name: 'Choice A', gist: 'Chain Mail, Greatsword, Flail, 8 Javelins, Dungeoneer’s Pack, and 4 GP' },
  b: { name: 'Choice B', gist: 'Studded Leather Armor, Scimitar, Shortsword, Longbow, 20 Arrows, Quiver, Dungeoneer’s Pack, and 11 GP' },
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
