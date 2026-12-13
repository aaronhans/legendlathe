/**
 * The Common and Uncommon magic items of the SRD 5.2.1 (Creative Commons Attribution 4.0), in its own words.
 * Made by `node scripts/make-items.mjs <srd.txt>`; do not edit by hand.
 *
 * `kind`: Armor, Potion, Ring, Rod, Scroll, Staff, Wand, Weapon or Wondrous Item. `rarity`: common or uncommon.
 * `attune`: it must be attuned to: by anyone (true), by a spellcaster, or by one of the classes listed.
 * `more`: the SRD says more of it than is here (a long entry is cut at a sentence's end).
 * @type {Record<string, { name: string, kind: string, rarity: string, attune?: true | 'spellcaster' | string[], text: string, more?: true }>}
 */
export const ITEMS = {
  "adamantine-armor": {
    "name": "Adamantine Armor",
    "kind": "Armor",
    "rarity": "uncommon",
    "text": "This suit of armor is reinforced with adamantine, one of the hardest substances in existence. While you’re wearing it, any Critical Hit against you becomes a normal hit."
  },
  "ammunition-1": {
    "name": "Ammunition, +1",
    "kind": "Weapon",
    "rarity": "uncommon",
    "text": "You have a bonus to attack rolls and damage rolls made with this piece of magic ammunition. The bonus is determined by the rarity of the ammunition. Once it hits a target, the ammunition is no longer magical. This ammunition is typically found or sold in quantities of ten or twenty pieces. Ten pieces of this ammunition are equivalent in value to a potion of the same rarity. Bonus: +1."
  },
  "amulet-of-proof-against-detection-and-location": {
    "name": "Amulet of Proof against Detection and Location",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this amulet, you can’t be targeted by Divination spells or perceived through magical scrying sensors unless you allow it."
  },
  "bag-of-holding": {
    "name": "Bag of Holding",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This bag has an interior space considerably larger than its outside dimensions—roughly 2 feet square and 4 feet deep on the inside. The bag can hold up to 500 pounds, not exceeding a volume of 64 cubic feet. The bag weighs 5 pounds, regardless of its contents. Retrieving an item from the bag requires a Utilize action. If the bag is overloaded, pierced, or torn, it is destroyed, and its contents are scattered in the Astral Plane. If the bag is turned inside out, its contents spill forth unharmed, but the bag must be put right before it can be used again.",
    "more": true
  },
  "bag-of-tricks": {
    "name": "Bag of Tricks",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This bag made from gray, rust, or tan cloth appears empty. Reaching inside the bag, however, reveals the presence of a small, fuzzy object. You can take a Magic action to pull the fuzzy object from the bag and throw it up to 20 feet. When the object lands, it transforms into a creature you determine by rolling on the table that corresponds to the bag’s color. See “Monsters” for the creature’s stat block. The creature vanishes at the next dawn or when it is reduced to 0 Hit Points. The creature is Friendly to you and your allies, and it acts immediately after you on your Initiative count.",
    "more": true
  },
  "bead-of-nourishment": {
    "name": "Bead of Nourishment",
    "kind": "Wondrous Item",
    "rarity": "common",
    "text": "This flavorless, gelatinous bead dissolves on your tongue and provides as much nourishment as 1 day of Rations."
  },
  "boots-of-elvenkind": {
    "name": "Boots of Elvenkind",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "While you wear these boots, your steps make no sound, regardless of the surface you are moving across. You also have Advantage on Dexterity (Stealth) checks."
  },
  "boots-of-striding-and-springing": {
    "name": "Boots of Striding and Springing",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While you wear these boots, your Speed becomes 30 feet unless your Speed is higher, and your Speed isn’t reduced by you carrying weight in excess of your carrying capacity or wearing Heavy Armor. Once on each of your turns, you can jump up to 30 feet by spending only 10 feet of movement."
  },
  "boots-of-the-winterlands": {
    "name": "Boots of the Winterlands",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "These furred boots are snug and feel warm. While wearing them, you gain the following benefits. Cold Resistance. You have Resistance to Cold damage and can tolerate temperatures of 0 degrees Fahrenheit or lower without any additional protection. Winter Strider. You ignore Difficult Terrain created by ice or snow."
  },
  "bracers-of-archery": {
    "name": "Bracers of Archery",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing these bracers, you have proficiency with the Longbow and Shortbow, and you gain a +2 bonus to damage rolls made with such weapons."
  },
  "brooch-of-shielding": {
    "name": "Brooch of Shielding",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this brooch, you have Resistance to Force damage, and you have Immunity to damage from the Magic Missile spell."
  },
  "broom-of-flying": {
    "name": "Broom of Flying",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "This wooden broom functions like a mundane broom until you stand astride it and take a Magic action to make it hover beneath you, at which time it can be ridden in the air. It has a Fly Speed of 50 feet. It can carry up to 400 pounds, but its Fly Speed becomes 30 feet while carrying over 200 pounds. The broom stops hovering when you land or when you’re no longer riding it. As a Magic action, you can send the broom to travel alone to a destination within 1 mile of you if you name the location and are familiar with it.",
    "more": true
  },
  "circlet-of-blasting": {
    "name": "Circlet of Blasting",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "While wearing this circlet, you can cast Scorching Ray with it (+5 to hit). The circlet can’t cast this spell again until the next dawn."
  },
  "cloak-of-elvenkind": {
    "name": "Cloak of Elvenkind",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While you wear this cloak, Wisdom (Perception) checks made to perceive you have Disadvantage, and you have Advantage on Dexterity (Stealth) checks."
  },
  "cloak-of-protection": {
    "name": "Cloak of Protection",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "You gain a +1 bonus to Armor Class and saving throws while you wear this cloak."
  },
  "cloak-of-the-manta-ray": {
    "name": "Cloak of the Manta Ray",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this cloak, you can breathe underwater, and you have a Swim Speed of 60 feet."
  },
  "decanter-of-endless-water": {
    "name": "Decanter of Endless Water",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This stoppered flask sloshes when shaken, as if it contains water. The decanter weighs 2 pounds. You can take a Magic action to remove the stopper and issue one of three command words, whereupon an amount of fresh water or salt water (your choice) pours out of the flask. The water stops pouring out at the start of your next turn. Choose from the following command words: Splash. The decanter produces 1 gallon of water. Fountain. The decanter produces 5 gallons of water. Geyser. The decanter produces 30 gallons of water that gushes forth in a Line 30 feet long and 1 foot wide.",
    "more": true
  },
  "deck-of-illusions": {
    "name": "Deck of Illusions",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This box contains a set of cards. A full deck has 34 cards: 32 depicting specific creatures and two with a mirrored surface. A deck found as treasure is usually missing 1d20 − 1 cards. The magic of the deck functions only if its cards are drawn at random. You can take a Magic action to draw a card at random from the deck and throw it to the ground at a point within 30 feet of yourself. An illusion of a creature, determined by rolling on the Deck of Illusions table, forms over the thrown card and remains until dispelled.",
    "more": true
  },
  "dust-of-disappearance": {
    "name": "Dust of Disappearance",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This powder resembles fine sand. There is enough of it for one use. When you take a Utilize action to throw the dust into the air, you and each creature and object within a 10-foot Emanation originating from you have the Invisible condition for 2d4 minutes. The duration is the same for all subjects, and the dust is consumed when its magic takes effect. Immediately after an affected creature makes an attack roll, deals damage, or casts a spell, the Invisible condition ends for that creature."
  },
  "dust-of-dryness": {
    "name": "Dust of Dryness",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This small packet contains 1d6 + 4 pinches of dust. As a Utilize action, you can sprinkle a pinch of the dust over water, turning up to a 15-foot Cube of water into one marble-sized pellet, which floats or rests near where the dust was sprinkled. The pellet’s weight is negligible. A creature can take a Utilize action to smash the pellet against a hard surface, causing the pellet to shatter and release the water the dust absorbed. Doing so destroys the pellet and ends its magic.",
    "more": true
  },
  "dust-of-sneezing-and-choking": {
    "name": "Dust of Sneezing and Choking",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "Found in a small container, this powder resembles Dust of Disappearance, and Identify reveals it to be such. There is enough of it for one use. As a Utilize action, you can throw the dust into the air, forcing yourself and every creature in a 30-foot Emanation originating from you to make a DC 15 Constitution saving throw. Constructs, Elementals, Oozes, Plants, and Undead succeed on the save automatically. On a failed save, a creature begins sneezing uncontrollably; it has the Incapacitated condition and is suffocating. The creature repeats the save at the end of each of its turns, ending the effect on itself on a success.",
    "more": true
  },
  "efficient-quiver": {
    "name": "Efficient Quiver",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "Each of the quiver’s three compartments connects to an extradimensional space that allows the quiver to hold numerous items while never weighing more than 2 pounds. The shortest compartment can hold up to 60 Arrows, Bolts, or similar objects. The midsize compartment holds up to 18 Javelins or similar objects. The longest compartment holds up to 6 long objects, such as bows, Quarterstaffs, or Spears. You can draw any item the quiver contains as if doing so from a regular quiver or scabbard."
  },
  "elemental-gem": {
    "name": "Elemental Gem",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This gem contains a mote of elemental energy. When you take a Utilize action to break the gem, an elemental is summoned (see “Monsters” for its stat block), and the gem ceases to be magical. The elemental appears in an unoccupied space as close to the broken gem as possible, understands your languages, obeys your commands, and takes its turn immediately after you on your Initiative count. The elemental disappears after 1 hour, when it dies, or when you dismiss it as a Bonus Action. The type of gem determines the elemental, as shown in the following table.",
    "more": true
  },
  "eversmoking-bottle": {
    "name": "Eversmoking Bottle",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "As a Magic action, you can open or close this bottle. Opening the bottle causes thick smoke to billow out, forming a cloud that fills a 60-foot Emanation originating from the bottle. The area within the smoke is Heavily Obscured. Each minute the bottle remains open, the size of the Emanation increases by 10 feet until it reaches its maximum size of 120 feet. Closing the bottle causes the cloud to become fixed in place until it disperses after 10 minutes. A strong wind (such as that created by the Gust of Wind spell) disperses the cloud after 1 minute."
  },
  "eyes-of-charming": {
    "name": "Eyes of Charming",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "These crystal lenses fit over the eyes. They have 3 charges. While wearing them, you can expend 1 or more charges to cast Charm Person (save DC 13). For 1 charge, you cast the level 1 version of the spell. You increase the spell’s level by one for each additional charge you expend. The lenses regain all expended charges daily at dawn."
  },
  "eyes-of-minute-seeing": {
    "name": "Eyes of Minute Seeing",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "These crystal lenses fit over the eyes. While wearing them, your vision improves significantly out to a range of 1 foot, granting you Darkvision within that range and Advantage on Intelligence (Investigation) checks made to examine something within that range."
  },
  "eyes-of-the-eagle": {
    "name": "Eyes of the Eagle",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "These crystal lenses fit over the eyes. While wearing them, you have Advantage on Wisdom (Perception) checks that rely on sight. In conditions of clear visibility, you can make out details of even extremely distant creatures and objects as small as 2 feet across."
  },
  "gauntlets-of-ogre-power": {
    "name": "Gauntlets of Ogre Power",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "Your Strength is 19 while you wear these gauntlets. They have no effect on you if your Strength is 19 or higher without them."
  },
  "gem-of-brightness": {
    "name": "Gem of Brightness",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This prism has 50 charges. While you are holding it, you can take a Magic action and use one of three command words to cause one of the following effects: First Command Word. The gem sheds Bright Light in a 30-foot radius and Dim Light for an additional 30 feet. This effect doesn’t expend a charge. It lasts until you take a Bonus Action to repeat the command word or until you use another function of the gem. Second Command Word. You expend 1 charge and cause the gem to fire a brilliant beam of light at one creature you can see within 60 feet of yourself.",
    "more": true
  },
  "gloves-of-missile-snaring": {
    "name": "Gloves of Missile Snaring",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "If you’re hit by an attack roll made with a Ranged or Thrown weapon while wearing these gloves, you can take a Reaction to reduce the damage by 1d10 plus your Dexterity modifier if you have a free hand. If you reduce the damage to 0, you can catch the ammunition or weapon if it is small enough for you to hold in that hand."
  },
  "gloves-of-swimming-and-climbing": {
    "name": "Gloves of Swimming and Climbing",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing these gloves, you have a Climb Speed and a Swim Speed equal to your Speed, and you gain a +5 bonus to Strength (Athletics) checks made to climb or swim."
  },
  "gloves-of-thievery": {
    "name": "Gloves of Thievery",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "These gloves are imperceptible while worn. While wearing them, you gain a +5 bonus to Dexterity (Sleight of Hand) checks."
  },
  "goggles-of-night": {
    "name": "Goggles of Night",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "While wearing these dark lenses, you have Darkvision out to 60 feet. If you already have Darkvision, wearing the goggles increases its range by 60 feet."
  },
  "hat-of-disguise": {
    "name": "Hat of Disguise",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this hat, you can cast the Disguise Self spell. The spell ends if the hat is removed."
  },
  "headband-of-intellect": {
    "name": "Headband of Intellect",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "Your Intelligence is 19 while you wear this headband. It has no effect on you if your Intelligence is 19 or higher without it."
  },
  "helm-of-comprehending-languages": {
    "name": "Helm of Comprehending Languages",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "While wearing this helm, you can cast Comprehend Languages from it."
  },
  "helm-of-telepathy": {
    "name": "Helm of Telepathy",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this helm, you have telepathy with a range of 30 feet, and you can cast Detect Thoughts or Suggestion (save DC 13) from the helm. Once either spell is cast from the helm, that spell can’t be cast from it again until the next dawn."
  },
  "immovable-rod": {
    "name": "Immovable Rod",
    "kind": "Rod",
    "rarity": "uncommon",
    "text": "This iron rod has a button on one end. You can take a Utilize action to press the button, which causes the rod to become magically fixed in place. Until you or another creature takes a Utilize action to push the button again, the rod doesn’t move, even if it defies gravity. The rod can hold up to 8,000 pounds of weight. More weight causes the rod to deactivate and fall. A creature can take a Utilize action to make a DC 30 Strength (Athletics) check, moving the fixed rod up to 10 feet on a successful check."
  },
  "javelin-of-lightning": {
    "name": "Javelin of Lightning",
    "kind": "Weapon",
    "rarity": "uncommon",
    "text": "Each time you make an attack roll with this magic weapon and hit, you can have it deal Lightning damage instead of Piercing damage. Lightning Bolt. When you throw this weapon at a target no farther than 120 feet from you, you can forgo making a ranged attack roll and instead turn the weapon into a bolt of lightning. This bolt forms a 5-foot-wide Line between you and the target. The target and each other creature in the Line (excluding you) makes a DC 13 Dexterity saving throw, taking 4d6 Lightning damage on a failed save or half as much damage on a successful one.",
    "more": true
  },
  "lantern-of-revealing": {
    "name": "Lantern of Revealing",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "While lit, this hooded lantern burns for 6 hours on 1 pint of oil, shedding Bright Light in a 30-foot radius and Dim Light for an additional 30 feet. Invisible creatures and objects are visible as long as they are in the lantern’s Bright Light. You can take a Utilize action to lower the hood, reducing the lantern’s light to Dim Light in a 5-foot radius. Luck Blade Weapon (Glaive, Greatsword, Longsword, Rapier, Scimitar, Sickle, or Shortsword), Legendary (Requires Attunement) You gain a +1 bonus to attack rolls and damage rolls made with this magic weapon.",
    "more": true
  },
  "medallion-of-thoughts": {
    "name": "Medallion of Thoughts",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "The medallion has 5 charges. While wearing it, you can expend 1 charge to cast Detect Thoughts (save DC 13) from it. The medallion regains 1d4 expended charges daily at dawn."
  },
  "mithral-armor": {
    "name": "Mithral Armor",
    "kind": "Armor",
    "rarity": "uncommon",
    "text": "Mithral is a light, flexible metal. Armor made of this substance can be worn under normal clothes. If the armor normally imposes Disadvantage on Dexterity (Stealth) checks or has a Strength requirement, the mithral version of the armor doesn’t."
  },
  "necklace-of-adaptation": {
    "name": "Necklace of Adaptation",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this necklace, you can breathe normally in any environment, and you have Advantage on saving throws made to avoid or end the Poisoned condition."
  },
  "oil-of-slipperiness": {
    "name": "Oil of Slipperiness",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "One vial of this oil can cover one Medium or smaller creature, along with the equipment it’s wearing and carrying (one additional vial is required for each size category above Medium). Applying the oil takes 10 minutes. The affected creature then gains the effect of the Freedom of Movement spell for 8 hours. Alternatively, the oil can be poured on the ground as a Magic action, where it covers a 10-foot square, duplicating the effect of the Grease spell in that area for 8 hours. This sticky, black unguent is thick and heavy, but it flows quickly when poured."
  },
  "pearl-of-power": {
    "name": "Pearl of Power",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": "spellcaster",
    "text": "While this pearl is on your person, you can take a Magic action to regain one expended spell slot of level 3 or lower. Once you use the pearl, it can’t be used again until the next dawn."
  },
  "periapt-of-health": {
    "name": "Periapt of Health",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this pendant, you can take a Magic action to regain 2d4 + 2 Hit Points. Once used, this property can’t be used again until the next dawn. In addition, you have Advantage on saving throws to avoid or end the Poisoned condition while you wear this pendant."
  },
  "periapt-of-wound-closure": {
    "name": "Periapt of Wound Closure",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this pendant, you gain the following benefits. Life Preservation. Whenever you make a Death Saving Throw, you can change a roll of 9 or lower to a 10, turning a failed save into a successful one. Natural Healing Boost. Whenever you roll a Hit Point Die to regain Hit Points, double the number of Hit Points it restores."
  },
  "philter-of-love": {
    "name": "Philter of Love",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "The next time you see a creature within 10 minutes after drinking this philter, you are charmed by that creature and have the Charmed condition for 1 hour. This rose-hued, effervescent liquid contains one easy-to-miss bubble shaped like a heart."
  },
  "pipes-of-haunting": {
    "name": "Pipes of Haunting",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "These pipes have 3 charges and regain 1d3 expended charges daily at dawn. You can take a Magic action to play them and expend 1 charge to create an eerie, spellbinding tune. Each creature of your choice within 30 feet of you must succeed on a DC 15 Wisdom saving throw or have the Frightened condition for 1 minute. A creature that fails the save repeats it at the end of each of its turns, ending the effect on itself on a success. A creature that succeeds on its save is immune to the effect of these pipes for 24 hours."
  },
  "pipes-of-the-sewers": {
    "name": "Pipes of the Sewers",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While these pipes are on your person, ordinary rats and giant rats are Indifferent toward you and won’t attack you unless you threaten or harm them. The pipes have 3 charges and regain 1d3 expended charges daily at dawn. If you play the pipes as a Magic action, you can take a Bonus Action to expend 1 to 3 charges, calling forth one Swarm of Rats with each expended charge if enough rats are within half a mile of you to be called in this fashion (as determined by the GM). If there aren’t enough rats to form a swarm, the charge is wasted.",
    "more": true
  },
  "potion-of-animal-friendship": {
    "name": "Potion of Animal Friendship",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "When you drink this potion, you can cast the level 3 version of the Animal Friendship spell (save DC 13). Agitating this potion’s muddy liquid brings little bits into view: a fish scale, a hummingbird feather, a cat claw, or a squirrel hair."
  },
  "potion-of-climbing": {
    "name": "Potion of Climbing",
    "kind": "Potion",
    "rarity": "common",
    "text": "When you drink this potion, you gain a Climb Speed equal to your Speed for 1 hour. During this time, you have Advantage on Strength (Athletics) checks to climb. This potion is separated into brown, silver, and gray layers resembling bands of stone. Shaking the bottle fails to mix the colors."
  },
  "potion-of-giant-strength-hill": {
    "name": "Potion of Giant Strength (hill)",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "When you drink this potion, your Strength score changes for 1 hour. The type of giant determines the score (see the table below). The potion has no effect on you if your Strength is equal to or greater than that score. This potion’s transparent liquid has floating in it a sliver of light resembling a giant’s fingernail. Strength: 21."
  },
  "potion-of-growth": {
    "name": "Potion of Growth",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "When you drink this potion, you gain the “enlarge” effect of the Enlarge/Reduce spell for 10 minutes (no Concentration required). The red in the potion’s liquid continuously expands from a tiny bead to color the clear liquid around it and then contracts. Shaking the bottle fails to interrupt this process."
  },
  "potion-of-healing": {
    "name": "Potion of Healing",
    "kind": "Potion",
    "rarity": "common",
    "text": "You regain Hit Points when you drink this potion. The number of Hit Points depends on the potion’s rarity, as shown in the table below. Whatever its potency, the potion’s red liquid glimmers when agitated. HP Regained: 2d4 + 2."
  },
  "potion-of-healing-greater": {
    "name": "Potion of Healing (greater)",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "You regain Hit Points when you drink this potion. The number of Hit Points depends on the potion’s rarity, as shown in the table below. Whatever its potency, the potion’s red liquid glimmers when agitated. HP Regained: 4d4 + 4."
  },
  "potion-of-poison": {
    "name": "Potion of Poison",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "This concoction looks, smells, and tastes like a Potion of Healing or another beneficial potion. However, it is actually poison masked by illusion magic. Identify reveals its true nature. If you drink this potion, you take 4d6 Poison damage and must succeed on a DC 13 Constitution saving throw or have the Poisoned condition for 1 hour."
  },
  "potion-of-resistance": {
    "name": "Potion of Resistance",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "When you drink this potion, you have Resistance to one type of damage for 1 hour. The GM chooses the type or determines it randomly by rolling on the following table. 1d10 Damage Type 1d10 Damage Type 1 Acid 6 Necrotic 2 Cold 7 Poison 3 Fire 8 Psychic 4 Force 9 Radiant 5 Lightning 10 Thunder"
  },
  "potion-of-water-breathing": {
    "name": "Potion of Water Breathing",
    "kind": "Potion",
    "rarity": "uncommon",
    "text": "You can breathe underwater for 24 hours after drinking this potion. This potion’s cloudy green fluid smells of the sea and has a jellyfish-like bubble floating in it."
  },
  "ring-of-jumping": {
    "name": "Ring of Jumping",
    "kind": "Ring",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this ring, you can cast Jump from it, but can target only yourself when you do so."
  },
  "ring-of-mind-shielding": {
    "name": "Ring of Mind Shielding",
    "kind": "Ring",
    "rarity": "uncommon",
    "attune": true,
    "text": "While wearing this ring, you are immune to magic that allows other creatures to read your thoughts, determine whether you are lying, know your alignment, or know your creature type. Creatures can telepathically communicate with you only if you allow it. You can take a Magic action to cause the ring to become imperceptible until you take another Magic action to make it perceptible, until you remove the ring, or until you die. If you die while wearing the ring, your soul enters it, unless it already houses a soul. You can remain in the ring or depart for the afterlife.",
    "more": true
  },
  "ring-of-swimming": {
    "name": "Ring of Swimming",
    "kind": "Ring",
    "rarity": "uncommon",
    "text": "You have a Swim Speed of 40 feet while wearing this ring."
  },
  "ring-of-warmth": {
    "name": "Ring of Warmth",
    "kind": "Ring",
    "rarity": "uncommon",
    "attune": true,
    "text": "If you take Cold damage while wearing this ring, the ring reduces the damage you take by 2d8. In addition, while wearing this ring, you and everything you wear and carry are unharmed by temperatures of 0 degrees Fahrenheit or lower."
  },
  "ring-of-water-walking": {
    "name": "Ring of Water Walking",
    "kind": "Ring",
    "rarity": "uncommon",
    "text": "While wearing this ring, you cast Water Walk from it, targeting only yourself."
  },
  "robe-of-useful-items": {
    "name": "Robe of Useful Items",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This robe has cloth patches of various shapes and colors covering it. While wearing the robe, you can take a Magic action to detach one of the patches, causing it to become the object or creature it represents. Once the last patch is removed, the robe becomes an ordinary garment. The robe has two of each of the following patches: Bullseye Lantern (filled and lit) Dagger Mirror Pole Rope (coiled) Sack In addition, the robe has 4d4 other patches. The GM chooses the patches or determines them randomly by rolling on the following table.",
    "more": true
  },
  "rope-of-climbing": {
    "name": "Rope of Climbing",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "This 60-foot length of rope can hold up to 3,000 pounds. While holding one end of the rope, you can take a Magic action to command the other end of the rope to animate and move toward a destination you choose, up to the rope’s length away from you. That end moves 10 feet on your turn when you first command it and 10 feet at the start of each of your subsequent turns until reaching its destination or until you tell it to stop.",
    "more": true
  },
  "sending-stones": {
    "name": "Sending Stones",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "Sending Stones come in pairs, with each stone carved to match the other so the pairing is easily recognized. While you touch one stone, you can cast Sending from it. The target is the bearer of the other stone. If no creature bears the other stone, you know that fact as soon as you use the stone, and you don’t cast the spell. Once Sending is cast using either stone, the stones can’t be used again until the next dawn. If one of the stones in a pair is destroyed, the other one becomes nonmagical."
  },
  "sentinel-shield": {
    "name": "Sentinel Shield",
    "kind": "Armor",
    "rarity": "uncommon",
    "text": "While holding this Shield, you have Advantage on Initiative rolls and Wisdom (Perception) checks. The Shield is emblazoned with a symbol of an eye."
  },
  "shield-1": {
    "name": "Shield, +1",
    "kind": "Armor",
    "rarity": "uncommon",
    "text": "While holding this Shield, you have a bonus to Armor Class determined by the Shield’s rarity, in addition to the Shield’s normal bonus to AC. Bonus: +1."
  },
  "slippers-of-spider-climbing": {
    "name": "Slippers of Spider Climbing",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While you wear these light shoes, you can move up, down, and across vertical surfaces and along ceilings, while leaving your hands free. You have a Climb Speed equal to your Speed. However, the slippers don’t allow you to move this way on a slippery surface, such as one covered by ice or oil."
  },
  "spell-scroll-cantrip": {
    "name": "Spell Scroll (Cantrip)",
    "kind": "Scroll",
    "rarity": "common",
    "text": "A Spell Scroll bears the words of a single spell, written in a mystical cipher. If the spell is on your spell list, you can read the scroll and cast its spell without Material components. Otherwise, the scroll is unintelligible. Casting the spell by reading the scroll requires the spell’s normal casting time. Once the spell is cast, the scroll crumbles to dust. If the casting is interrupted, the scroll isn’t lost. If the spell is on your spell list but of a higher level than you can normally cast, you make an ability check using your spellcasting ability to determine whether you cast the spell. Save DC 13, attack bonus +5.",
    "more": true
  },
  "spell-scroll-level-1": {
    "name": "Spell Scroll (Level 1)",
    "kind": "Scroll",
    "rarity": "common",
    "text": "A Spell Scroll bears the words of a single spell, written in a mystical cipher. If the spell is on your spell list, you can read the scroll and cast its spell without Material components. Otherwise, the scroll is unintelligible. Casting the spell by reading the scroll requires the spell’s normal casting time. Once the spell is cast, the scroll crumbles to dust. If the casting is interrupted, the scroll isn’t lost. If the spell is on your spell list but of a higher level than you can normally cast, you make an ability check using your spellcasting ability to determine whether you cast the spell. Save DC 13, attack bonus +5.",
    "more": true
  },
  "spell-scroll-level-2": {
    "name": "Spell Scroll (Level 2)",
    "kind": "Scroll",
    "rarity": "uncommon",
    "text": "A Spell Scroll bears the words of a single spell, written in a mystical cipher. If the spell is on your spell list, you can read the scroll and cast its spell without Material components. Otherwise, the scroll is unintelligible. Casting the spell by reading the scroll requires the spell’s normal casting time. Once the spell is cast, the scroll crumbles to dust. If the casting is interrupted, the scroll isn’t lost. If the spell is on your spell list but of a higher level than you can normally cast, you make an ability check using your spellcasting ability to determine whether you cast the spell. Save DC 13, attack bonus +5.",
    "more": true
  },
  "spell-scroll-level-3": {
    "name": "Spell Scroll (Level 3)",
    "kind": "Scroll",
    "rarity": "uncommon",
    "text": "A Spell Scroll bears the words of a single spell, written in a mystical cipher. If the spell is on your spell list, you can read the scroll and cast its spell without Material components. Otherwise, the scroll is unintelligible. Casting the spell by reading the scroll requires the spell’s normal casting time. Once the spell is cast, the scroll crumbles to dust. If the casting is interrupted, the scroll isn’t lost. If the spell is on your spell list but of a higher level than you can normally cast, you make an ability check using your spellcasting ability to determine whether you cast the spell. Save DC 15, attack bonus +7.",
    "more": true
  },
  "staff-of-the-python": {
    "name": "Staff of the Python",
    "kind": "Staff",
    "rarity": "uncommon",
    "attune": true,
    "text": "As a Magic action, you can throw this staff so that it lands in an unoccupied space within 10 feet of you, causing the staff to become a Giant Constrictor Snake in that space. The snake is under your control and shares your Initiative count, taking its turn immediately after yours. On your turn, you can mentally command the snake (no action required) if it is within 60 feet of you and you don’t have the Incapacitated condition. You decide what action the snake takes and where it moves during its turn, or you can issue it a general command, such as to attack your enemies or guard a location.",
    "more": true
  },
  "stone-of-good-luck-luckstone": {
    "name": "Stone of Good Luck (Luckstone)",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "While this polished agate is on your person, you gain a +1 bonus to ability checks and saving throws."
  },
  "trident-of-fish-command": {
    "name": "Trident of Fish Command",
    "kind": "Weapon",
    "rarity": "uncommon",
    "attune": true,
    "text": "This magic weapon has 3 charges, and it regains 1d3 expended charges daily at dawn. While you carry it, you can expend 1 charge to cast Dominate Beast (save DC 15) from it on a Beast that has a Swim Speed."
  },
  "wand-of-magic-detection": {
    "name": "Wand of Magic Detection",
    "kind": "Wand",
    "rarity": "uncommon",
    "text": "This wand has 3 charges. While holding it, you can expend 1 charge to cast Detect Magic from it. The wand regains 1d3 expended charges daily at dawn."
  },
  "wand-of-magic-missiles": {
    "name": "Wand of Magic Missiles",
    "kind": "Wand",
    "rarity": "uncommon",
    "text": "This wand has 7 charges. While holding it, you can expend no more than 3 charges to cast Magic Missile from it. For 1 charge, you cast the level 1 version of the spell. You can increase the spell’s level by 1 for each additional charge you expend. Regaining Charges. The wand regains 1d6 + 1 expended charges daily at dawn. If you expend the wand’s last charge, roll 1d20. On a 1, the wand crumbles into ashes and is destroyed."
  },
  "wand-of-secrets": {
    "name": "Wand of Secrets",
    "kind": "Wand",
    "rarity": "uncommon",
    "text": "This wand has 3 charges and regains 1d3 expended charges daily at dawn. While holding it, you can take a Magic action to expend 1 charge, and if a secret door or trap is within 60 feet of you, the wand pulses and points at the one nearest to you."
  },
  "wand-of-the-war-mage-1": {
    "name": "Wand of the War Mage, +1",
    "kind": "Wand",
    "rarity": "uncommon",
    "attune": "spellcaster",
    "text": "While holding this wand, you gain a bonus to spell attack rolls determined by the wand’s rarity. In addition, you ignore Half Cover when making a spell attack roll. Bonus: +1."
  },
  "wand-of-web": {
    "name": "Wand of Web",
    "kind": "Wand",
    "rarity": "uncommon",
    "attune": "spellcaster",
    "text": "This wand has 7 charges. While holding it, you can expend 1 charge to cast Web (save DC 13) from it. Regaining Charges. The wand regains 1d6 + 1 expended charges daily at dawn. If you expend the wand’s last charge, roll 1d20. On a 1, the wand crumbles into ashes and is destroyed."
  },
  "weapon-of-warning": {
    "name": "Weapon of Warning",
    "kind": "Weapon",
    "rarity": "uncommon",
    "attune": true,
    "text": "As long as this weapon is within your reach and you are attuned to it, you and allies within 30 feet of you gain the following benefits. Alarm. The weapon magically awakens each subject who is sleeping naturally when combat begins. This benefit doesn’t wake a subject from magically induced sleep. Supernatural Readiness. Each subject has Advantage on its Initiative rolls."
  },
  "weapon-1": {
    "name": "Weapon, +1",
    "kind": "Weapon",
    "rarity": "uncommon",
    "text": "You have a bonus to attack rolls and damage rolls made with this magic weapon. The bonus is determined by the weapon’s rarity. Bonus: +1."
  },
  "wind-fan": {
    "name": "Wind Fan",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "text": "While holding this fan, you can cast Gust of Wind (save DC 13) from it. Each subsequent time the fan is used before the next dawn, it has a cumulative 20 percent chance of not working; if the fan fails to work, it tears into useless, nonmagical tatters."
  },
  "winged-boots": {
    "name": "Winged Boots",
    "kind": "Wondrous Item",
    "rarity": "uncommon",
    "attune": true,
    "text": "These boots have 4 charges and regain 1d4 expended charges daily at dawn. While wearing the boots, you can take a Magic action to expend 1 charge, gaining a Fly Speed of 30 feet for 1 hour. If you are flying when the duration expires, you descend at a rate of 30 feet per round until you land."
  }
};
