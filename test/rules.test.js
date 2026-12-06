/**
 * The numbers, held to the book. Every figure expected here was read from the text of the
 * SRD 5.2.1 (the class tables, "Gaining a Level" and the features named) on 2026-12-05, not
 * from this code: if one of these fails, the code is wrong or the book has been misread.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/make.js';

/** A character of a class at a level, with Constitution 14 and nothing that raises it: an orc acolyte whose Strength, the highest, takes the Ability Score Improvements. */
const of = (cls, level, kept = {}) => generate({ brawn: 1 }, 1, 7, { class: cls, species: 'orc', background: 'acolyte', scores: '15.10.14.10.10.10', ...kept }, level);

test('rules: Proficiency Bonus by level', () => {
  for (const [level, bonus] of [[1, 2], [3, 2], [4, 2], [5, 3], [8, 3], [9, 4], [11, 4], [13, 5], [17, 6], [20, 6]]) assert.equal(of('fighter', level).raw.proficiency, bonus, `level ${level}`);
});

test('rules: hit points are the whole die at level 1, then the fixed value a level', () => {
  // "Fixed Hit Points by Class": Barbarian 7, Fighter Paladin Ranger 6, Bard Cleric Druid Monk Rogue Warlock 5, Sorcerer Wizard 4; each and the Constitution modifier (+2 here).
  const table = { barbarian: [12, 7], fighter: [10, 6], paladin: [10, 6], ranger: [10, 6], bard: [8, 5], cleric: [8, 5], druid: [8, 5], monk: [8, 5], rogue: [8, 5], warlock: [8, 5], sorcerer: [6, 4], wizard: [6, 4] };
  for (const [cls, [die, fixed]] of Object.entries(table)) {
    assert.equal(of(cls, 1).raw.hitPoints, die + 2, `${cls} 1`);
    // A Draconic sorcerer has 3 more at level 3 and 1 more each level after: as many as their level.
    assert.equal(of(cls, 5).raw.hitPoints, die + 2 + 4 * (fixed + 2) + (cls === 'sorcerer' ? 5 : 0), `${cls} 5`);
  }
  // Dwarven Toughness: 1 more, and 1 more again each level.
  assert.equal(of('fighter', 5, { species: 'dwarf' }).raw.hitPoints, of('fighter', 5).raw.hitPoints + 5);
  // Never less than 1 a level, however poor the Constitution (3 is a modifier of -4; a wizard's fixed 4 comes to 0).
  assert.equal(of('wizard', 5, { scores: '15.10.3.10.10.10' }).raw.hitPoints, 6 - 4 + 4 * 1);
});

test('rules: cantrips, prepared spells and spell slots, from the class tables', () => {
  /** [class, level, cantrips, prepared, slots by spell level] */
  const rows = [
    ['wizard', 3, 3, 6, [4, 2]], ['wizard', 5, 4, 9, [4, 3, 2]], ['wizard', 11, 5, 16, [4, 3, 3, 3, 2, 1]], ['wizard', 20, 5, 25, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
    ['cleric', 1, 3, 4, [2]], ['cleric', 5, 4, 9, [4, 3, 2]], ['cleric', 11, 5, 16, [4, 3, 3, 3, 2, 1]], ['cleric', 20, 5, 22, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
    ['paladin', 3, 0, 4, [3]], ['paladin', 5, 0, 6, [4, 2]], ['paladin', 11, 0, 10, [4, 3, 3]],
    // A warlock's Pact Magic slots are all of one level: 1 of level 1; 2 of level 3; 3 of level 5; 4 of level 5.
    ['warlock', 1, 2, 2, [1]], ['warlock', 5, 3, 6, [0, 0, 2]], ['warlock', 11, 4, 11, [0, 0, 0, 0, 3]], ['warlock', 20, 4, 15, [0, 0, 0, 0, 4]],
  ];
  for (const [cls, level, cantrips, prepared, slots] of rows) {
    const c = of(cls, level);
    assert.deepEqual(c.spells.allowed, { cantrips, prepared }, `${cls} ${level}`);
    assert.equal(c.spells.cantrips.length, cantrips, `${cls} ${level} cantrips chosen`);
    assert.equal(c.spells.prepared.length, prepared, `${cls} ${level} spells prepared`);
    const has = [...c.raw.slots];
    while (has.length && has.at(-1) === 0) has.pop();
    assert.deepEqual(has, slots, `${cls} ${level} slots`);
  }
  assert.equal(of('warlock', 5).raw.pact, true);
  for (const cls of ['barbarian', 'fighter', 'monk', 'rogue']) assert.equal(of(cls, 20).spells, null, cls);
});

test('rules: what the class features come to, from the class tables', () => {
  const play = (cls, level) => of(cls, level).play;
  // Barbarian: Rages and Rage Damage.
  for (const [level, rages, damage] of [[1, 2, 2], [3, 3, 2], [5, 3, 2], [11, 4, 3], [20, 6, 4]]) assert.match(play('barbarian', level), new RegExp(`Rage: ${rages} a day, \\+${damage} damage`), `barbarian ${level}`);
  // Rogue: Sneak Attack.
  for (const [level, dice] of [[1, '1d6'], [5, '3d6'], [20, '10d6']]) assert.match(play('rogue', level), new RegExp(`Sneak Attack: ${dice}\\b`), `rogue ${level}`);
  // Fighter: Second Wind uses, and attacks with the Attack action (Extra Attack at 5, two at 11, three at 20).
  for (const [level, winds] of [[1, 2], [3, 2], [5, 3], [11, 4], [20, 4]]) assert.match(play('fighter', level), new RegExp(`Second Wind: ${winds} uses`), `fighter ${level}`);
  for (const [level, attacks] of [[5, 2], [11, 3], [20, 4]]) assert.match(play('fighter', level), new RegExp(`^${attacks} attacks`), `fighter ${level}`);
  assert.doesNotMatch(play('fighter', 4), /attacks with/);
  // Warlock: Eldritch Invocations.
  for (const [level, known] of [[1, 1], [5, 5], [11, 7], [20, 10]]) assert.match(play('warlock', level), new RegExp(`Eldritch Invocations: ${known}\\b`), `warlock ${level}`);
  // Channel Divinity: a cleric's 2 at level 3 and 4 at 20; a paladin's 2 at level 3 and 3 at 11.
  for (const [cls, level, uses] of [['cleric', 3, 2], ['cleric', 20, 4], ['paladin', 3, 2], ['paladin', 11, 3]]) assert.match(play(cls, level), new RegExp(`Channel Divinity: ${uses} uses`), `${cls} ${level}`);
  // Features by name, at the level the table gives them.
  const has = (cls, level, feature) => of(cls, level).raw.features.includes(feature);
  for (const [cls, level, feature] of [['fighter', 5, 'Extra Attack'], ['fighter', 5, 'Tactical Shift'], ['wizard', 5, 'Memorize Spell'], ['cleric', 5, 'Sear Undead'], ['paladin', 5, 'Faithful Steed'], ['barbarian', 5, 'Fast Movement'], ['rogue', 5, 'Uncanny Dodge'], ['rogue', 20, 'Stroke of Luck'], ['wizard', 20, 'Signature Spells']]) {
    assert.ok(has(cls, level, feature), `${cls} ${level} has ${feature}`);
    assert.ok(!has(cls, level - 1, feature), `${cls} ${level - 1} has not ${feature} yet`);
  }
});

test('rules: Armor Class and attacks are worked out as the book says', () => {
  // Unarmored Defense: a barbarian's 10 and Dexterity and Constitution; a monk's 10 and Dexterity and Wisdom.
  assert.equal(of('barbarian', 1, { scores: '10.14.16.10.10.10', weapon: 'greataxe' }).raw.armorClass, 10 + 2 + 3);
  const monk = of('monk', 1, { scores: '10.16.10.10.14.10', background: 'soldier', raise: 'str.con' }).raw;
  assert.equal(monk.armorClass, 10 + 3 + 2);
  // To hit: the ability's modifier and the Proficiency Bonus, with a weapon they are trained with; without the bonus, with one they are not.
  const strong = { scores: '16.10.10.10.10.10', background: 'acolyte' };
  assert.equal(of('fighter', 1, { ...strong, weapon: 'longsword' }).raw.weapon.toHit, 3 + 2);
  assert.equal(of('wizard', 1, { ...strong, weapon: 'longsword' }).raw.weapon.toHit, 3);
  assert.equal(of('wizard', 1, { ...strong, weapon: 'longsword' }).raw.weapon.trained, false);
  // A finesse weapon uses the better of Strength and Dexterity.
  assert.equal(of('rogue', 1, { scores: '8.16.10.10.10.10', weapon: 'rapier' }).raw.weapon.modifier, 3);
});
