/**
 * The Legend Lathe character format: a character written down as one JSON
 * document, for any tool to read. Pure: no DOM. The format is described in
 * `docs/format.md` and its schema is `docs/character.schema.json`; change all
 * three together, and the version with them.
 */

import { ABILITIES, ABILITY_NAMES } from './srd.js';
import { SPELLS } from './spells.js';

export const FORMAT = 'legend-lathe-character';
/** 0.x while it is a draft: anything may still change. From 1.0, a reader of 1.x can read any 1.y. */
export const VERSION = '0.1';

const spell = (/** @type {string} */ id) => ({ id, name: SPELLS[id].name, level: SPELLS[id].level });

/**
 * A character in the format.
 * @param {ReturnType<typeof import('./make.js').generate>} made the character, as the generator gives it
 * @param {Record<string, string>} [recipe] what made it in Legend Lathe (the link's parts), so it can be made again
 */
export function toCharacter(made, recipe) {
  const { raw, chosen, spells, extras } = made;
  const { names } = raw;
  const casting = [
    ...(spells ? [{
      source: names.class, ability: spells.abilityId, attackBonus: spells.attackBonus, saveDC: spells.saveDC,
      ...(raw.slots ? { slots: raw.slots, slotsSpent: raw.slots.map(() => 0), slotsAre: raw.pact ? 'pact' : 'spell' } : {}),
      cantrips: spells.cantrips.map(spell), prepared: spells.prepared.map(spell),
      ...(spells.book.length ? { spellbook: spells.book.map(spell) } : {}),
    }] : []),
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
    classes: [{ id: chosen.class, name: names.class, level: made.level, hitDie: `d${raw.hitDie}`, hitDiceSpent: 0, ...(names.subclass ? { subclass: names.subclass } : {}) }],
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
    speed: { walk: raw.speed, ...(raw.roving ? { climb: raw.speed, swim: raw.speed } : {}), unit: 'ft' },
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
    attacks: [{
      name: raw.weapon.name, weapon: raw.weapon.id, bonus: raw.weapon.toHit, proficient: raw.weapon.trained,
      damage: { dice: raw.weapon.die, modifier: raw.weapon.modifier, type: raw.weapon.type },
    }],
    weaponMasteries: raw.masteries,
    armor: { ...(raw.armor ? { name: raw.armor } : {}), shield: raw.shield },
    equipment: raw.kit,
    spellcasting: casting,
    // Every further choice made, whatever it is of: a reader that knows one by its id may use it, and one that does not may show its name.
    choices: made.picks.map((pick) => ({ id: pick.id, name: pick.label, chosen: pick.chosen.map((id, i) => ({ id, name: pick.names[i] })) })),
    // What changes in play and has no greatest value to sit beside. A human wakes with Heroic Inspiration (Resourceful).
    inPlay: { conditions: [], exhaustion: 0, heroicInspiration: chosen.species === 'human', deathSaves: { successes: 0, failures: 0 } },
    madeWith: { tool: 'Legend Lathe', ...(recipe ? { recipe } : {}) },
  };
}

/** A name for the file a character is saved as. @param {{ name: string }} character */
export const fileName = (character) => `${character.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'character'}.character.json`;
