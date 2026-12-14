/**
 * The Legend Lathe character format: a character written down as one JSON
 * document, for any tool to read. Pure: no DOM. The format is described in
 * `format.html` and its schema is `docs/character.schema.json`; change all
 * three together, and the version with them.
 */

import { ABILITIES, ABILITY_NAMES, SKILLS } from './srd.js';
import { SPELLS } from './spells.js';

export const FORMAT = 'legend-lathe-character';
/** 0.x while it is a draft: anything may still change. From 1.0, a reader of 1.x can read any 1.y. */
export const VERSION = '0.2';

/**
 * A spell with what is needed to cast it at a glance, in the SRD's words; and what it does, whole, where the
 * text is given (`spell-text.js`, which is large: the page fetches it only to write a file).
 * @param {Record<string, string>} [texts]
 */
export const spellWith = (texts) => (/** @type {string} */ id) => {
  const { name, level, school, time, range, duration } = SPELLS[id];
  return { id, name, level, school, castingTime: time, range, duration, ...(texts?.[id] ? { description: texts[id] } : {}) };
};
/** An id from a name: lower case, a hyphen wherever there is anything but a letter or a digit. */
const slug = (/** @type {string} */ name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** An id as the format writes them, from one of ours: `lightCrossbow` is `light-crossbow`. */
const kebab = (/** @type {string} */ id) => id.replace(/[A-Z]/g, (capital) => `-${capital.toLowerCase()}`);
/** Dice with a number added, as any roller reads them: `1d20+5`, `1d8-1`, `1d20`. Damage that is a plain number (a blowgun's 1) is so many dice of one side: `1d1+2`. */
const dice = (/** @type {string} */ die, /** @type {number} */ add) => `${/d/.test(die) ? die : `${die}d1`}${add > 0 ? `+${add}` : add < 0 ? add : ''}`;

/**
 * Every roll the character makes often, each with its dice worked out, so that a tool that
 * knows no rules can roll them. Exactly one is of the kind `initiative`.
 * @param {ReturnType<typeof import('./make.js').generate>} made
 */
export function rolls(made) {
  const { raw, spells, spells2, extras } = made;
  const { mods } = raw;
  const save = (/** @type {string} */ a) => mods[a] + (raw.saves.includes(a) ? raw.proficiency : 0) + (raw.saveBonus ?? 0);
  // One spell attack for each ability cast with: spells from several places that share an ability share its bonus.
  const casts = [...new Map([...(spells ? [spells] : []), ...(spells2 ? [spells2] : []), ...extras].map((from) => [from.abilityId, from.attackBonus]))];
  return [
    { id: 'initiative', name: 'Initiative', kind: 'initiative', dice: dice('1d20', raw.initiative) },
    // Each weapon carried, the one in hand first: to hit, damage, and the damage in two hands where it is Versatile.
    ...raw.attacks.flatMap((/** @type {any} */ weapon) => [
      { id: `attack-${kebab(weapon.id)}`, name: weapon.name, kind: 'attack', dice: dice('1d20', weapon.toHit) },
      { id: `damage-${kebab(weapon.id)}`, name: `${weapon.name} damage`, kind: 'damage', dice: dice(weapon.die, weapon.modifier) },
      ...(weapon.versatile ? [{ id: `damage-${kebab(weapon.id)}-two-hands`, name: `${weapon.name} damage (two hands)`, kind: 'damage', dice: dice(weapon.versatile, weapon.modifier) }] : []),
    ]),
    // The dice of a feature or a trait (a rogue's Sneak Attack, a dragonborn's breath), then of a magic item's use (a potion drunk).
    ...(raw.featureRolls ?? []).map((/** @type {any} */ feature) => ({ id: feature.id, name: feature.name, kind: feature.kind, dice: dice(feature.dice, feature.modifier) })),
    ...(raw.itemRolls ?? []).map((/** @type {any} */ item) => ({ id: `item-${kebab(item.id)}`, name: item.name, kind: 'other', dice: dice(item.dice, item.modifier) })),
    ...casts.map(([a, bonus]) => ({ id: `spell-attack-${a}`, name: casts.length > 1 ? `Spell attack (${ABILITY_NAMES[a]})` : 'Spell attack', kind: 'attack', dice: dice('1d20', bonus) })),
    ...ABILITIES.map((a) => ({ id: `save-${a}`, name: `${ABILITY_NAMES[a]} save`, kind: 'save', dice: dice('1d20', save(a)) })),
    ...SKILLS.map((skill) => ({ id: `skill-${slug(skill)}`, name: skill, kind: 'skill', dice: dice('1d20', raw.skillBonuses[skill]) })),
    ...ABILITIES.map((a) => ({ id: `check-${a}`, name: `${ABILITY_NAMES[a]} check`, kind: 'check', dice: dice('1d20', mods[a]) })),
  ];
}

/**
 * What runs down in play and comes back, hit points apart (they are in `hitPoints`): a name,
 * how many at most, how many now. Written fresh from a Long Rest: every one full.
 * An id must not change as the character gains levels: a reader carries what is left across
 * by it. So a warlock's slots, which are all of one level that rises, are plain `pact-slots`.
 * @param {ReturnType<typeof import('./make.js').generate>} made
 */
export function counters(made) {
  const { raw } = made;
  // `rest`: the rest that brings all of them back. Pact Magic's slots come back on a Short Rest; the others, and every
  // Hit Point Die ("all spent Hit Point Dice"), on a Long one.
  const full = (/** @type {string} */ id, /** @type {string} */ name, /** @type {number} */ max, rest = 'long', shortRest = 0) => ({ id, name, max, current: max, rest, ...(shortRest ? { shortRest } : {}) });
  return [
    ...(raw.slots ?? []).flatMap((/** @type {number} */ n, /** @type {number} */ i) => (n
      ? [raw.pact ? full('pact-slots', `Pact Magic slots (level ${i + 1})`, n, 'short') : full(`spell-slots-${i + 1}`, `Level ${i + 1} spell slots`, n)]
      : [])),
    // One with spell slots and Pact Magic too has both, each its own.
    ...(raw.pactSlots ?? []).flatMap((/** @type {number} */ n, /** @type {number} */ i) => (n ? [full('pact-slots', `Pact Magic slots (level ${i + 1})`, n, 'short')] : [])),
    // Hit Point Dice: those of two classes are one pool where the die is the same, and two where it is not.
    ...[...new Set(raw.classes.map((/** @type {any} */ each) => each.die))].map((die) => full(`hit-dice-d${die}`, `Hit Point Dice (d${die})`, raw.classes.filter((/** @type {any} */ each) => each.die === die).reduce((/** @type {number} */ sum, /** @type {any} */ each) => sum + each.level, 0))),
    // The uses of a class's features and a species' traits (`uses` in `make.js`).
    ...(raw.uses ?? []).map((/** @type {any} */ use) => full(use.id, use.name, use.max, use.rest, use.shortRest)),
  ];
}

/**
 * A character in the format.
 * @param {ReturnType<typeof import('./make.js').generate>} made the character, as the generator gives it
 * @param {Record<string, string>} [recipe] what made it in Legend Lathe (the link's parts), so it can be made again
 * @param {string} [url] the address of this character's own page, where it can be opened and changed
 * @param {Record<string, string>} [texts] each spell's whole description by its id (`SPELL_TEXT`); left out, a spell has none
 */
export function toCharacter(made, recipe, url, texts) {
  const spell = spellWith(texts);
  const { raw, chosen, spells, spells2, extras } = made;
  const { names } = raw;
  // The slots a class's spells are cast with: Pact Magic's for a warlock, and for the others the spell slots. Two classes that
  // share the spell slots have one table between them: it is written once, with the first of the two.
  let written = false;
  const slotsOf = (/** @type {{ pact: boolean }} */ from) => {
    const slots = from.pact ? (raw.pact ? raw.slots : raw.pactSlots) : raw.pact ? null : raw.slots;
    if (!slots || (!from.pact && written)) return {};
    if (!from.pact) written = true;
    return { slots, slotsAre: from.pact ? 'pact' : 'spell' };
  };
  const casting = [
    ...[spells, spells2].flatMap((from) => (from ? [{
      source: raw.classes.find((/** @type {any} */ each) => each.id === from.classId).name, ability: from.abilityId, attackBonus: from.attackBonus, saveDC: from.saveDC,
      ...slotsOf(from),
      cantrips: from.cantrips.map(spell), prepared: from.prepared.map(spell),
      ...(from.book.length ? { spellbook: from.book.map(spell) } : {}),
    }] : [])),
    ...extras.map((extra) => ({
      source: extra.source, ability: extra.abilityId, attackBonus: extra.attackBonus, saveDC: extra.saveDC,
      cantrips: extra.spells.filter((id) => SPELLS[id].level === 0).map(spell),
      prepared: extra.spells.filter((id) => SPELLS[id].level > 0).map(spell),
    })),
  ];
  return {
    format: FORMAT,
    version: VERSION,
    rules: { system: 'dnd5e', source: 'SRD 5.2.1' },
    name: made.name,
    size: raw.size,
    species: { id: chosen.species, name: names.species, ...(names.lineage ? { lineage: { id: chosen.lineage, name: names.lineage } } : {}), traits: raw.traits },
    // A list from the first version, so that a character of more than one class is no new shape later.
    // The class begun in is the first.
    classes: raw.classes.map((/** @type {any} */ each) => ({ id: each.id, name: each.name, level: each.level, hitDie: `d${each.die}`, ...(each.subclass ? { subclass: each.subclass } : {}) })),
    level: made.level,
    background: { id: chosen.background, name: names.background },
    alignment: { id: chosen.alignment, name: names.alignment },
    abilities: Object.fromEntries(ABILITIES.map((a) => [a, { name: ABILITY_NAMES[a], score: raw.scores[a], modifier: raw.mods[a] }])),
    proficiencyBonus: raw.proficiency,
    // As they stand in play. Legend Lathe writes a character fresh from a Long Rest: nothing spent, nothing lost.
    hitPoints: { max: raw.hitPoints, current: raw.hitPoints, temporary: 0 },
    armorClass: raw.armorClass,
    initiative: raw.initiative,
    passivePerception: raw.passivePerception,
    speed: { walk: raw.speed, ...(raw.roving ? { climb: raw.speed, swim: raw.speed } : raw.climber ? { climb: raw.speed } : {}), unit: 'ft' },
    proficiencies: { savingThrows: raw.saves, skills: raw.skills, expertise: raw.expertise, tools: raw.tools },
    // Added to every saving throw, whether or not the character is proficient in it (a paladin's Aura of Protection).
    ...(raw.saveBonus ? { savingThrowBonus: raw.saveBonus } : {}),
    // What is added to a check with each of the eighteen skills, everything counted.
    skillModifiers: raw.skillBonuses,
    // Senses beyond the ordinary, in feet; and the kinds of damage resisted.
    senses: raw.senses,
    resistances: raw.resistances,
    languages: raw.languages,
    feats: raw.feats,
    features: raw.features,
    ...(raw.styles.length ? { fightingStyles: raw.styles } : {}),
    // One for each weapon carried, the one in hand first.
    attacks: raw.attacks.map((/** @type {any} */ weapon) => ({
      name: weapon.name, weapon: kebab(weapon.id), bonus: weapon.toHit, proficient: weapon.trained, ability: weapon.ability, ...(weapon.magicBonus ? { magicBonus: weapon.magicBonus } : {}),
      damage: { dice: weapon.die, modifier: weapon.modifier, type: weapon.type, ...(weapon.versatile ? { versatile: weapon.versatile } : {}) },
      properties: weapon.properties, ...(weapon.range ? { range: { normal: weapon.range[0], long: weapon.range[1], unit: 'ft' } } : {}),
      ...(weapon.mastery ? { mastery: weapon.mastery } : {}),
    })),
    weaponMasteries: raw.masteries,
    // What a feature or a trait comes to that is neither counted nor rolled: a save DC, a bonus, a pool.
    ...(raw.numbers?.length ? { numbers: raw.numbers } : {}),
    armor: { ...(raw.armor ? { id: kebab(raw.armorId), name: raw.armor, category: raw.armorKind, trained: raw.armorTrained } : {}), shield: raw.shield, ...(raw.armorNotes.length ? { notes: raw.armorNotes } : {}) },
    equipment: raw.kit,
    // Magic items carried, each with what it does in the SRD's words. What one adds to a number is already in that number.
    ...(raw.magicItems.length ? { magicItems: raw.magicItems.map((/** @type {any} */ item) => ({ ...item, id: kebab(item.id), ...(item.weapon ? { weapon: kebab(item.weapon) } : {}) })) } : {}),
    spellcasting: casting,
    // Every further choice made, whatever it is of: a reader that knows one by its id may use it, and one that does not may show its name.
    choices: made.picks.map((pick) => ({ id: pick.id, name: pick.label, chosen: pick.chosen.map((id, i) => ({ id: kebab(id), name: pick.names[i] })) })),
    // For a tool that knows no rules: what to roll, and what to count down.
    rolls: rolls(made),
    counters: counters(made),
    // What changes in play and has no greatest value to sit beside. A human wakes with Heroic Inspiration (Resourceful).
    inPlay: { conditions: [], exhaustion: 0, heroicInspiration: chosen.species === 'human', deathSaves: { successes: 0, failures: 0 } },
    madeWith: { tool: 'Legend Lathe', ...(url ? { url } : {}), ...(recipe ? { recipe } : {}) },
  };
}

/** A name for the file a character is saved as. @param {{ name: string }} character */
export const fileName = (character) => `${character.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'character'}.character.json`;
