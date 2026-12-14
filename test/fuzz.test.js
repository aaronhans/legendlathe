/**
 * Fuzzing: many made-up inputs, and things that must hold for every one of them.
 * Every run is from a seed, so a failure can be had again: it says which.
 *
 *   npm test                 a few hundred of each, in a second or two
 *   FUZZ=20000 npm test      many more
 *   FUZZ_SEED=123 npm test   begin somewhere else
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ABILITIES, SPECIES, CLASSES, BACKGROUNDS, ALIGNMENTS, WEAPONS, ARMOR, LINEAGES, SKILLS, SKILL_ABILITY, CASTING, MULTICLASS } from '../src/srd.js';
import { SPELLS } from '../src/spells.js';
import { LEVELS } from '../src/levels.js';
import { BLASTS, SPEARS, ITEM_ROLLS } from '../src/choices.js';
import { LEANINGS } from '../src/flavor.js';
import { generate, keepable, rng, skillId, FEAT_CHOICES, CHOICE_TABLES, MOST_CARRIED, RISE_FEATS, NAME_MOST, RING_WEAPONS } from '../src/make.js';
import { toCharacter } from '../src/format.js';
import { SPELL_TEXT } from '../src/spell-text.js';
import { wrong } from './schema.js';
import { readable } from '../src/read.js';

const RUNS = Number(process.env.FUZZ) || 400;
const FIRST = Number(process.env.FUZZ_SEED) || 1;
const schema = JSON.parse(readFileSync(new URL('../docs/character.schema.json', import.meta.url), 'utf8'));

/** Run a check many times, each with its own stream of numbers; a failure names its seed. */
function many(check) {
  for (let seed = FIRST; seed < FIRST + RUNS; seed++) {
    try {
      check(rng(seed), seed);
    } catch (error) {
      error.message = `FUZZ_SEED=${seed} FUZZ=1: ${error.message}`;
      throw error;
    }
  }
}

const whole = (rand, below) => Math.floor(rand() * below);
const one = (rand, list) => list[whole(rand, list.length)];
const some = (rand, list, most) => [...list].sort(() => rand() - 0.5).slice(0, whole(rand, most + 1));
const SPELL_IDS = Object.keys(SPELLS);
const LINEAGE_IDS = Object.values(LINEAGES).flatMap((l) => Object.keys(l.choices));

/** A leaning as the ring might give, or stranger: a few of the ten, of any strength, sometimes none at all. */
const leaning = (rand) => Object.fromEntries(some(rand, LEANINGS, 5).map((l) => [l, rand() * 2]));

/** Choices as a link might hold them: each there or not, and each sensible or not for the others. */
function choices(rand) {
  const maybe = (value) => (rand() < 0.4 ? value() : undefined);
  const given = {
    name: maybe(() => one(rand, ['Pip', 'Ålva the Bold', ' x ', 'Zed', 'Wolfeschlegelsteinhausenbergerdorff '.repeat(7)])),
    species: maybe(() => one(rand, Object.keys(SPECIES))),
    class: maybe(() => one(rand, Object.keys(CLASSES))),
    background: maybe(() => one(rand, Object.keys(BACKGROUNDS))),
    alignment: maybe(() => one(rand, Object.keys(ALIGNMENTS))),
    weapon: maybe(() => one(rand, Object.keys(WEAPONS))),
    lineage: maybe(() => one(rand, LINEAGE_IDS)),
    feat: maybe(() => one(rand, Object.keys(FEAT_CHOICES))),
    method: maybe(() => one(rand, ['array', 'buy', 'roll'])),
    rises: maybe(() => Array.from({ length: whole(rand, 12) }, () => one(rand, [...ABILITIES, ...ABILITIES, ...ABILITIES, 'grappler', 'feat', ...Object.keys(RISE_FEATS)])).join('.')),
    hp: maybe(() => Array.from({ length: whole(rand, 20) }, () => 1 + whole(rand, 12)).join('.')),
    boon: maybe(() => `${one(rand, ['prowess', 'travel', 'fate', 'offense', 'recall', 'night', 'truesight', 'improvement', 'grappler'])}${rand() < 0.6 ? `.${one(rand, ABILITIES)}` : ''}${rand() < 0.3 ? `.${one(rand, ABILITIES)}` : ''}`),
    scores: maybe(() => ABILITIES.map(() => 3 + whole(rand, 16)).join('.')),
    raise: maybe(() => some(rand, ABILITIES, 3).join('.')),
    skills: maybe(() => some(rand, SKILLS, 8).map(skillId).join('.')),
    spells: maybe(() => some(rand, SPELL_IDS, 12).join('.')),
    // A second class, of any level (more than the character has, often), and spells for it.
    also: rand() < 0.3 ? `${one(rand, Object.keys(CLASSES))}.${1 + whole(rand, 19)}` : undefined,
    spells2: maybe(() => some(rand, SPELL_IDS, 12).join('.')),
    initiate: maybe(() => some(rand, SPELL_IDS.filter((id) => SPELLS[id].level <= 1), 4).join('.')),
  };
  // The further choices: any of them, for anybody, of any number.
  for (const [choice, table] of Object.entries(CHOICE_TABLES)) if (rand() < 0.3) given[choice] = some(rand, Object.keys(table), 5).join('.');
  return keepable(given);
}

/** Every value in a thing, however deep, with where it is. */
function* values(thing, at = '') {
  if (thing && typeof thing === 'object') for (const [key, value] of Object.entries(thing)) yield* values(value, `${at}.${key}`);
  else yield [at, thing];
}

/** What must be so of any character at all. */
function sound(c, said) {
  // Ability Score Improvements: each is two points, or Grappler and where its point goes, or another feat and nothing more.
  const points = c.improvements.points;
  for (let i = 0; i < points.length; i += 2) {
    const [first, second] = points.slice(i, i + 2);
    if (Object.hasOwn(RISE_FEATS, first)) assert.equal(second, 'feat', `a feat and a point: ${said}`);
    else if (first === 'grappler') assert.ok(second === 'str' || second === 'dex', `Grappler's point: ${said}`);
    else assert.ok(ABILITIES.includes(first) && (second === undefined || ABILITIES.includes(second)), `points ${first}, ${second}: ${said}`);
  }
  // A Fighting Style is had once, whoever chose it. (An Origin feat chosen twice by hand is named twice, and said to be: `feat.again`.)
  assert.equal(new Set(c.raw.styles).size, c.raw.styles.length, `a style twice, ${c.raw.styles}: ${said}`);
  // A warlock's invocation that works on a damaging cantrip has one to work on, a different one for each taking, or is said to be
  // wrong: whoever chose the invocations and whoever chose the spells (the accuracy pass, 2026-12-13).
  const invoked = c.picks.find((pick) => pick.id === 'invocations');
  for (const [name, fit] of [['agonizing-blast', BLASTS], ['repelling-blast', BLASTS], ['eldritch-spear', SPEARS]]) {
    const taken = (invoked?.chosen ?? []).filter((id) => id.startsWith(name) && !invoked.wrong.includes(id));
    const pact = [c.spells, c.spells2].find((each) => each?.classId === 'warlock');
    assert.ok((pact?.cantrips ?? []).filter((id) => fit.includes(id)).length >= taken.length, `${name} ${taken.length} times with ${pact?.cantrips}: ${said}`);
  }
  // A climb or swim speed, where there is one, is the walking speed: a ranger's from level 6 (Roving), a rogue's climb from 3 (a Thief).
  // (By the level had in that class.)
  const moves = toCharacter(c).speed, levelIn = (id) => c.raw.classes.find((each) => each.id === id)?.level ?? 0;
  assert.deepEqual([moves.climb, moves.swim], [levelIn('ranger') >= 6 || levelIn('rogue') >= 3 ? moves.walk : undefined, levelIn('ranger') >= 6 ? moves.walk : undefined], `speeds: ${said}`);
  // The classes: one, or two that are not the same; the first the one begun in; their levels the character's level between them.
  assert.ok(c.raw.classes.length >= 1 && c.raw.classes.length <= 2 && c.raw.classes[0].id === c.chosen.class && new Set(c.raw.classes.map((each) => each.id)).size === c.raw.classes.length, `classes: ${said}`);
  assert.ok(c.raw.classes.every((each) => each.level >= 1) && c.raw.classes.reduce((sum, each) => sum + each.level, 0) === c.level, `class levels ${c.raw.classes.map((each) => each.level)} at level ${c.level}: ${said}`);
  assert.equal(c.chosen.also, c.raw.classes[1] ? `${c.raw.classes[1].id}.${c.raw.classes[1].level}` : '', `the second class as kept: ${said}`);
  assert.equal(!!c.multiclass, c.raw.classes.length === 2, `multiclass: ${said}`);
  // A subclass comes at a class's own level 3, and saving throws only from the class begun in (and what its own features add).
  for (const each of c.raw.classes) assert.equal(!!each.subclass, each.level >= 3, `subclass of ${each.id} at ${each.level}: ${said}`);
  if (levelIn('monk') < 14 && levelIn('rogue') < 15) assert.deepEqual(c.raw.saves, CLASSES[c.chosen.class].saves, `saving throws: ${said}`);
  // Two classes with Spellcasting have one table of slots between them, a wizard's at the levels counted (SRD, "Multiclassing"); one has its own; Pact Magic is apart.
  const sharing = c.raw.classes.filter((each) => CASTING[each.id] && !CASTING[each.id].pact);
  const counted = sharing.reduce((sum, each) => sum + (['paladin', 'ranger'].includes(each.id) ? Math.ceil(each.level / 2) : each.level), 0);
  const due = sharing.length > 1 ? LEVELS.wizard.casting.slots[counted - 1] : sharing.length ? LEVELS[sharing[0].id].casting.slots[sharing[0].level - 1] : null;
  const pacts = levelIn('warlock') ? LEVELS.warlock.casting.slots[levelIn('warlock') - 1] : null;
  assert.deepEqual([c.raw.slots, c.raw.pact, c.raw.pactSlots], [due ?? pacts, !due && !!pacts, due ? pacts : null], `slots: ${said}`);
  for (const [at, value] of values(c)) {
    // A name is whatever was typed, and may read as anything.
    if (/(^|\.)(name|label)$/.test(at) && typeof value === 'string') continue;
    assert.notEqual(value, undefined, `${at} is undefined: ${said}`);
    assert.ok(!(typeof value === 'number' && Number.isNaN(value)), `${at} is NaN: ${said}`);
    assert.ok(!(typeof value === 'string' && /undefined|NaN|\[object/.test(value)), `${at} reads "${value}": ${said}`);
  }
  const { raw } = c;
  for (const a of ABILITIES) assert.ok(Number.isInteger(raw.scores[a]) && raw.scores[a] >= 1 && raw.scores[a] <= 30, `${a} is ${raw.scores[a]}: ${said}`);
  assert.ok(Number.isInteger(raw.hitPoints) && raw.hitPoints >= c.level, `hit points ${raw.hitPoints} at level ${c.level}: ${said}`);
  assert.ok(Number.isInteger(raw.armorClass), `armor class: ${said}`);
  assert.equal(new Set(raw.skills).size, raw.skills.length, `a skill twice: ${said}`);
  // A skill they have adds at least the Proficiency Bonus to its ability's modifier, and with Expertise at least twice that; none adds less than the modifier.
  for (const skill of SKILLS) {
    const least = raw.mods[SKILL_ABILITY[skill]] + (raw.expertise.includes(skill) ? 2 : raw.skills.includes(skill) ? 1 : 0) * raw.proficiency;
    assert.ok(Number.isInteger(raw.skillBonuses[skill]) && raw.skillBonuses[skill] >= least, `${skill} is ${raw.skillBonuses[skill]}: ${said}`);
  }
  assert.equal(raw.passivePerception, 10 + raw.skillBonuses.Perception, `Passive Perception: ${said}`);
  assert.ok(raw.initiative === raw.mods.dex || raw.initiative === raw.mods.dex + raw.proficiency, `Initiative: ${said}`);
  const cast2 = [c.spells, c.spells2].filter(Boolean);
  const spells = [...cast2.flatMap((each) => [...each.cantrips, ...each.prepared, ...each.book]), ...c.extras.flatMap((e) => e.spells)];
  for (const id of spells) assert.ok(SPELLS[id], `no such spell as ${id}: ${said}`);
  assert.deepEqual(cast2.map((each) => each.classId), c.raw.classes.filter((each) => CASTING[each.id]).map((each) => each.id), `who casts: ${said}`);
  // Each class's spells as if it were the only one: none above what its own level in that class could prepare.
  for (const each of cast2) {
    const own = LEVELS[each.classId].casting.slots[levelIn(each.classId) - 1].findLastIndex((n) => n > 0) + 1;
    assert.ok([...each.prepared, ...each.book].every((id) => SPELLS[id].level <= own), `a ${each.classId} spell too high for level ${levelIn(each.classId)}: ${said}`);
  }
  // A wizard's book, left to the ring, holds no more spells of a level or higher than were gathered since there were slots of that level:
  // two a wizard level (the first of them at twice the spell level less one), and an Evoker's (two of level 2 or lower at 3, one with each new level of slots).
  for (const each of cast2.filter((from) => from.classId === 'wizard' && !from.byHand && !c.picks.find((pick) => pick.id === 'book')?.byHand)) {
    const wizard = levelIn('wizard'), top = LEVELS.wizard.casting.slots[wizard - 1].findLastIndex((n) => n > 0) + 1, held = [...each.prepared, ...each.book].map((id) => SPELLS[id].level);
    for (let l = 2; l <= 9; l++) {
      const most = wizard < 2 * l - 1 ? 0 : 2 * (wizard - 2 * l + 2) + (wizard >= 3 ? (l <= 2 ? 2 : 0) + Math.max(0, top - Math.max(3, l) + 1) : 0);
      assert.ok(held.filter((level) => level >= l).length <= most, `a book with ${held.filter((level) => level >= l).length} spells of level ${l} or more at wizard ${wizard}: ${said}`);
    }
  }
  if (cast2.length && cast2.every((each) => !each.byHand)) {
    // Twice only where the feat's spells were chosen by hand and are had anyway: that is said, not taken away.
    const said2 = c.extras.flatMap((e) => e.twice ?? []);
    const twice = spells.filter((id, i) => spells.indexOf(id) !== i);
    assert.deepEqual(twice.filter((id) => !said2.includes(id)), [], `a spell twice and not said to be: ${said}`);
    // As many cantrips as the class allows; or fewer only where every cantrip on its list is had already, from here or elsewhere.
    for (const each of cast2) {
      if (each.cantrips.length !== each.allowed.cantrips) {
        assert.ok(each.cantrips.length < each.allowed.cantrips, `too many cantrips: ${said}`);
        assert.deepEqual(each.list[0].filter((id) => !spells.includes(id)), [], `cantrips left unchosen: ${said}`);
      }
      assert.equal(each.prepared.length, each.allowed.prepared, `prepared spells: ${said}`);
    }
  }
  const file = toCharacter(c, undefined, undefined, SPELL_TEXT);
  // With every spell's whole description, still inside what every reader takes (the limits in format.html).
  const cast = file.spellcasting.flatMap((from) => [...from.cantrips, ...from.prepared, ...(from.spellbook ?? [])]);
  assert.ok(JSON.stringify(file, null, 2).length <= 256_000 && cast.length <= 120, `too big a file, ${JSON.stringify(file, null, 2).length} letters and ${cast.length} spells: ${said}`);
  for (const each of cast) assert.ok(each.description && each.description.length <= 10_000 && [each.name, each.school, each.castingTime, each.range, each.duration].every((fact) => fact.length <= 200), `a spell past the limits, ${each.id}: ${said}`);
  // Magic items, inside the same limits.
  assert.ok((file.magicItems ?? []).length <= 40 && (file.magicItems ?? []).every((item) => [item.name, item.kind, item.rarity].every((fact) => fact.length <= 200) && item.description.length <= 10_000), `a magic item past the limits: ${said}`);
  assert.ok(file.name.length <= NAME_MOST, `a name past the limit: ${said}`);
  assert.deepEqual(wrong(file, schema, schema), [], `not a character by the schema: ${said}`);
  // Rolls: each one readable by a roller that knows no rules (this is how the Mapfix table reads dice, with its limits),
  // no id twice, one Initiative, and what is added the same number as is written elsewhere in the file.
  const added = (dice) => Number(/^1d20([+-]\d+)?$/.exec(dice)?.[1] ?? 0);
  for (const roll of file.rolls) {
    assert.ok(roll.name && roll.dice.length <= 60 && /^(\d*d\d+|\d+)([+-](\d*d\d+|\d+)){0,7}$/.test(roll.dice) && /^\d*d/.test(roll.dice), `a roll that cannot be read, ${JSON.stringify(roll)}: ${said}`);
    // And by this app's own reader, which leaves out a roll it cannot read.
    assert.ok(readable(roll.dice), `a roll our own reader would leave out, ${JSON.stringify(roll)}: ${said}`);
    if (roll.kind !== 'damage' && roll.kind !== 'other') assert.match(roll.dice, /^1d20([+-][1-9]\d*)?$/, `not a d20 roll, ${JSON.stringify(roll)}: ${said}`);
  }
  // A magic item's roll: one for each kind of item had whose use is rolled for, named for it, with the SRD's dice.
  const used = [...new Set((file.magicItems ?? []).map((item) => item.id))].filter((id) => Object.hasOwn(ITEM_ROLLS, id));
  assert.deepEqual(file.rolls.filter((roll) => roll.id.startsWith('item-')).map((roll) => [roll.id, roll.kind]).sort(), used.map((id) => [`item-${id}`, 'other']).sort(), `items' rolls: ${said}`);
  for (const id of used) assert.ok(file.rolls.find((roll) => roll.id === `item-${id}`).dice.startsWith(ITEM_ROLLS[id].dice.split('+')[0]), `the dice of ${id}: ${said}`);
  // A magic weapon that may be any weapon says which it is: the one in hand, whose attack is named as the item is.
  for (const item of (file.magicItems ?? []).filter((each) => RING_WEAPONS.includes(each.id))) {
    assert.equal(item.weapon, file.attacks[0].weapon, `which weapon ${item.id} is: ${said}`);
    assert.ok(file.attacks[0].name.includes(item.id === 'weapon-1' ? ', +1' : ' of Warning') && item.name.startsWith(file.attacks[0].name.split(/ of Warning|, \+1/)[0]), `${item.name} and ${file.attacks[0].name}: ${said}`);
  }
  assert.equal(new Set(file.rolls.map((roll) => roll.id)).size, file.rolls.length, `a roll's id twice: ${said}`);
  assert.deepEqual(file.rolls.filter((roll) => roll.kind === 'initiative').map((roll) => added(roll.dice)), [file.initiative], `initiative: ${said}`);
  assert.deepEqual(Object.fromEntries(file.rolls.filter((roll) => roll.kind === 'skill').map((roll) => [roll.name, added(roll.dice)])), file.skillModifiers, `skill rolls: ${said}`);
  for (const a of ABILITIES) {
    assert.equal(added(file.rolls.find((roll) => roll.id === `check-${a}`).dice), file.abilities[a].modifier, `${a} check: ${said}`);
    const save = file.abilities[a].modifier + (file.proficiencies.savingThrows.includes(a) ? file.proficiencyBonus : 0) + (file.savingThrowBonus ?? 0);
    assert.equal(added(file.rolls.find((roll) => roll.id === `save-${a}`).dice), save, `${a} save: ${said}`);
  }
  // An attack for each weapon carried, the one in hand first, none twice and no more than a reader's limit leaves room for;
  // each with its roll to hit and for damage, and for damage in two hands exactly where it is Versatile.
  // (A monk's Unarmed Strike is one more than the weapons carried, and the last.)
  const fists = file.classes.some((each) => each.id === 'monk') ? 1 : 0;
  assert.equal(file.attacks.filter((attack) => attack.weapon === 'unarmed-strike').length, fists, `Unarmed Strike: ${said}`);
  assert.ok(file.attacks.length >= 1 && file.attacks.length <= MOST_CARRIED + fists && file.attacks[0].weapon === file.rolls[1].id.slice('attack-'.length), `attacks: ${said}`);
  assert.equal(new Set(file.attacks.map((attack) => attack.weapon)).size, file.attacks.length, `a weapon twice: ${said}`);
  for (const attack of file.attacks) {
    assert.equal(added(file.rolls.find((roll) => roll.id === `attack-${attack.weapon}`).dice), attack.bonus, `attack: ${said}`);
    assert.ok(file.rolls.find((roll) => roll.id === `damage-${attack.weapon}`).dice.startsWith(attack.damage.dice), `damage: ${said}`);
    assert.equal(file.rolls.some((roll) => roll.id === `damage-${attack.weapon}-two-hands`), 'versatile' in attack.damage, `two hands: ${said}`);
    // To hit is the ability's modifier, and the Proficiency Bonus only where they are trained with it; Archery's 2 only with a Ranged weapon (one that takes ammunition, or a dart).
    // (And a magic weapon's own bonus, which the attack says.)
    const more = attack.bonus - file.abilities[attack.ability].modifier - (attack.proficient ? file.proficiencyBonus : 0) - (attack.magicBonus ?? 0);
    assert.ok(more === 0 || (more === 2 && (file.fightingStyles ?? []).includes('Archery') && (attack.weapon === 'dart' || attack.properties.some((property) => property.startsWith('Ammunition')))), `to hit with ${attack.weapon}: ${said}`);
    // Damage: the same modifier, the magic weapon's bonus, and 2 more with a bow in Bracers of Archery.
    const braced = (file.magicItems ?? []).some((item) => item.id === 'bracers-of-archery') && ['longbow', 'shortbow'].includes(attack.weapon) ? 2 : 0;
    assert.equal(attack.damage.modifier, file.abilities[attack.ability].modifier + (attack.magicBonus ?? 0) + braced, `damage with ${attack.weapon}: ${said}`);
  }
  // In armor, Armor Class is never under the armor's own number less a poor Dexterity (in none, a feature may add a poor modifier of its own).
  if (raw.armor) assert.ok(file.armorClass >= ARMOR[raw.armorId].base + Math.min(0, raw.mods.dex), `Armor Class ${file.armorClass} in ${raw.armorId}: ${said}`);
  assert.equal(file.armor.trained ?? true, raw.armorTrained, `armor training: ${said}`);
  assert.deepEqual(file.rolls.filter((roll) => roll.id.startsWith('spell-attack-')).map((roll) => added(roll.dice)).sort(), [...new Set(file.spellcasting.map((from) => `${from.ability} ${from.attackBonus}`))].map((each) => Number(each.split(' ')[1])).sort(), `spell attacks: ${said}`);
  // Every counter says the rest that brings it back; one that a Short Rest only partly brings back says how many, and fewer than all.
  for (const counter of file.counters) {
    assert.ok(counter.rest === 'short' || counter.rest === 'long', `a counter with no rest, ${JSON.stringify(counter)}: ${said}`);
    assert.ok(!('shortRest' in counter) || (counter.rest === 'long' && counter.shortRest >= 1 && counter.shortRest < counter.max), `a Short Rest's part, ${JSON.stringify(counter)}: ${said}`);
  }
  // A roll with a counter's id is of the same thing, and by the same name or a longer one; every other roll's id is no counter's.
  for (const roll of file.rolls) { const counter = file.counters.find((each) => each.id === roll.id); if (counter) assert.ok(roll.name.startsWith(counter.name.split(' (')[0]), `${roll.name} and ${counter.name}: ${said}`); }
  // Numbers to show: each a name and a few words, no id twice, inside what every reader takes.
  const shown = file.numbers ?? [];
  assert.ok(shown.length <= 40 && new Set(shown.map((each) => each.id)).size === shown.length, `numbers: ${said}`);
  for (const each of shown) assert.ok(each.name && each.value && each.name.length <= 200 && each.value.length <= 200 && /^[a-z0-9-]{1,64}$/.test(each.id) && !/undefined|NaN|null/.test(each.value), `a number that cannot be shown, ${JSON.stringify(each)}: ${said}`);
  // Counters: no id twice, each full, the slots those of the class's own spellcasting, and a Hit Point Die for each level.
  assert.equal(new Set(file.counters.map((counter) => counter.id)).size, file.counters.length, `a counter's id twice: ${said}`);
  for (const counter of file.counters) assert.ok(counter.name && counter.max >= 1 && counter.current === counter.max, `a counter that is not full, ${JSON.stringify(counter)}: ${said}`);
  // (Spell slots are written once, whoever shares them; then Pact Magic's, for one who has both.)
  const owners = file.spellcasting.filter((from) => from.slots).sort((a, b) => (a.slotsAre === 'pact') - (b.slotsAre === 'pact'));
  assert.ok(owners.length <= 2 && new Set(owners.map((from) => from.slotsAre)).size === owners.length, `slots written twice: ${said}`);
  const slots = owners.flatMap((own) => own.slots.flatMap((n, i) => (n ? [[own.slotsAre === 'pact' ? 'pact-slots' : `spell-slots-${i + 1}`, n]] : [])));
  assert.deepEqual(file.counters.filter((counter) => /-slots/.test(counter.id)).map((counter) => [counter.id, counter.max]), slots, `slot counters: ${said}`);
  // What a reader may count on (the limits in format.html), with room to spare.
  assert.ok(file.rolls.length <= 100 && file.counters.length <= 40, `too many rolls or counters: ${said}`);
  for (const each of [...file.rolls, ...file.counters]) assert.ok(each.name.length <= 200 && /^[a-z0-9_-]{1,64}$/.test(each.id), `a name or an id past the limits, ${JSON.stringify(each)}: ${said}`);
  // A Hit Point Die for each level, of its own class's kind: one pool where two classes have the same die.
  const pools = [...new Set(file.classes.map((each) => each.hitDie))].map((die) => [`hit-dice-${die}`, file.classes.filter((each) => each.hitDie === die).reduce((sum, each) => sum + each.level, 0)]);
  assert.deepEqual(file.counters.filter((counter) => counter.id.startsWith('hit-dice-')).map((counter) => [counter.id, counter.max]), pools, `Hit Point Dice: ${said}`);
  assert.equal(pools.reduce((sum, [, n]) => sum + n, 0), file.level, `Hit Point Dice in all: ${said}`);
}

test('fuzz: any leaning, seed, level and choices make a sound character, the same every time', () => {
  many((rand) => {
    const lean = leaning(rand), strength = rand(), seed = whole(rand, 2 ** 32), level = 1 + whole(rand, 20), kept = choices(rand);
    const said = JSON.stringify({ lean, strength, seed, level, kept });
    const c = generate(lean, strength, seed, kept, level);
    sound(c, said);
    assert.deepEqual(generate(lean, strength, seed, kept, level), c, `not the same twice: ${said}`);
  });
});

test('fuzz: a Shield changes only the Armor Class and what a monk has without one: 2 more for one trained with Shields, nothing for another', () => {
  many((rand) => {
    const lean = leaning(rand), seed = whole(rand, 2 ** 32), level = 1 + whole(rand, 20);
    // The weapon in hand is kept, so that the ring does not choose another for the hand the Shield takes.
    const kept = keepable({ ...choices(rand), weapon: one(rand, Object.keys(WEAPONS)) });
    const said = JSON.stringify({ lean, seed, level, kept });
    const without = generate(lean, 1, seed, { ...kept, shield: 'none' }, level), held = generate(lean, 1, seed, { ...kept, shield: 'shield' }, level);
    if (without.raw.classes.some((each) => each.id === 'monk')) return;
    // (Trained by the class begun in, or by what a second class gives.)
    const trained = CLASSES[without.chosen.class].trains.includes('shield') || !!MULTICLASS[without.raw.classes[1]?.id]?.trains?.includes('shield');
    // (A +1 Shield among the magic items is 1 more again.)
    assert.equal(held.raw.armorClass - without.raw.armorClass, trained ? 2 + (held.raw.magicItems.some((item) => item.id === 'shield-1') ? 1 : 0) : 0, said);
    assert.deepEqual([held.raw.speed, held.raw.attacks, held.raw.hitPoints, held.spells], [without.raw.speed, without.raw.attacks, without.raw.hitPoints, without.spells], said);
  });
});

/** A character with all that only says whether a thing was chosen by hand taken off. */
const plain = (c) => JSON.parse(JSON.stringify(c, (key, value) => (['byHand', 'raiseByHand', 'method'].includes(key) ? undefined : value)));

test('fuzz: keeping every choice just as it is on show changes nothing', () => {
  many((rand) => {
    const lean = leaning(rand), strength = rand(), seed = whole(rand, 2 ** 32), level = 1 + whole(rand, 20), kept = choices(rand);
    const said = JSON.stringify({ lean, strength, seed, level, kept });
    const first = generate(lean, strength, seed, kept, level);
    const again = generate(lean, strength, seed, keepable({ ...kept, ...first.chosen }), level);
    assert.deepEqual(plain(again), plain(first), said);
  });
});

test('fuzz: a level more never takes away hit points, proficiency, spell slots, or the uses and dice of a feature', () => {
  many((rand) => {
    const lean = leaning(rand), seed = whole(rand, 2 ** 32), level = 1 + whole(rand, 19);
    const kept = keepable(generate(lean, 1, seed, choices(rand), level).chosen);
    const said = JSON.stringify({ lean, seed, level, kept });
    const now = generate(lean, 1, seed, kept, level).raw, next = generate(lean, 1, seed, kept, level + 1).raw;
    assert.ok(next.hitPoints > now.hitPoints, `hit points ${now.hitPoints} then ${next.hitPoints}: ${said}`);
    assert.ok(next.proficiency >= now.proficiency, said);
    // A warlock's few slots are all of one level, which rises: count what they come to instead.
    const worth = (slots) => (slots ?? []).reduce((sum, n, i) => sum + n * (i + 1), 0);
    assert.ok(worth(next.slots) >= worth(now.slots), `slots ${now.slots} then ${next.slots}: ${said}`);
    // Nor a use of a feature or a trait: each is there still, by its id, with as many or more, and no dice of theirs are fewer.
    for (const use of now.uses) assert.ok(next.uses.find((each) => each.id === use.id)?.max >= use.max, `${use.id} ${use.max} then ${next.uses.find((each) => each.id === use.id)?.max}: ${said}`);
    for (const roll of now.featureRolls) assert.ok(next.featureRolls.some((each) => each.id === roll.id), `${roll.id} is gone: ${said}`);
  });
});

/** Anything at all that might be found in a link, or sent to a server: the right keys and the wrong, of any kind. */
function junk(rand) {
  const keys = [...Object.keys(CHOICE_TABLES), 'name', 'species', 'class', 'background', 'alignment', 'weapon', 'also', 'spells', 'spells2', 'lineage', 'initiate', 'scores', 'raise', 'skills', 'feat', 'method', 'rises', 'boon', 'constructor', '__proto__', 'toString', 'x'];
  const value = () => one(rand, [
    () => undefined, () => null, () => whole(rand, 100) - 50, () => rand() < 0.5, () => [], () => ({}), () => [1, 'a'], () => '',
    () => one(rand, ['wizard', 'elf', 'sage', 'lg', 'dagger', 'drow', 'skilled', 'buy', 'fire-bolt', 'stealth', 'red', 'small', 'archery.defense', 'elvish.abyssal', 'lute', 'pact-of-the-blade.thirsting-blade']),
    () => Array.from({ length: whole(rand, 9) }, () => one(rand, ['15', '8', '-1', '3.5', 'str', 'dex', 'fire-bolt', 'light', 'stealth', '', '99', 'NaN', '__proto__'])).join('.'),
    () => String.fromCharCode(...Array.from({ length: whole(rand, 60) }, () => whole(rand, 0x3000))),
    () => '<script>alert(1)</script>'.repeat(whole(rand, 4)),
  ])();
  return Object.fromEntries(some(rand, keys, keys.length).map((key) => [key, value()]));
}

test('fuzz: whatever a link holds is cleaned to choices that make sense, and the same if cleaned again', () => {
  const KNOWN = [...Object.keys(CHOICE_TABLES), 'name', 'species', 'class', 'background', 'alignment', 'weapon', 'also', 'spells', 'spells2', 'lineage', 'initiate', 'scores', 'raise', 'skills', 'feat', 'method', 'rises', 'boon', 'hp'];
  many((rand) => {
    const given = junk(rand), said = JSON.stringify(given);
    const kept = keepable(given);
    for (const [key, value] of Object.entries(kept)) {
      assert.ok(KNOWN.includes(key), `kept ${key}: ${said}`);
      assert.equal(typeof value, 'string', `${key} is not text: ${said}`);
      assert.ok(value.length > 0 && value.length <= 700, `${key} is ${value.length} long: ${said}`);
    }
    assert.ok((kept.name ?? '').length <= NAME_MOST, said);
    assert.deepEqual(keepable(kept), kept, `not the same cleaned twice: ${said}`);
    sound(generate(leaning(rand), rand(), whole(rand, 2 ** 32), kept, 1 + whole(rand, 20)), said);
  });
});
