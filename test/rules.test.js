/**
 * The numbers, held to the book. Every figure expected here was read from the text of the
 * SRD 5.2.1 (the class tables, "Gaining a Level" and the features named) on 2026-12-05, not
 * from this code: if one of these fails, the code is wrong or the book has been misread.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, RING_WEAPONS } from '../src/make.js';
import { ARMOR, WEAPONS, CLASSES, KITS, weaponProperties, gearIn } from '../src/srd.js';
import { WEAPON_MASTERY, MASTERIES, BLASTS, SPEARS, ITEM_ROLLS } from '../src/choices.js';
import { ITEMS } from '../src/items.js';
import { toCharacter } from '../src/format.js';
import { ART, artOf } from '../src/art.js';
import { existsSync } from 'node:fs';
import { SPELLS } from '../src/spells.js';

/** A character of a class at a level, with Constitution 14 and nothing that raises it: an orc acolyte whose Strength, the highest, takes the Ability Score Improvements. */
// (A cleric here is a Protector and a druid a Warden, the orders that add no cantrip, so that the class tables are met as they stand.)
// (And the magic items of a higher start are ones that change no number, unless a test says which: a Potion of Healing and Bags of Holding.)
const of = (cls, level, kept = {}) => generate({ brawn: 1 }, 1, 7, { class: cls, species: 'orc', background: 'acolyte', scores: '15.10.14.10.10.10', common: 'potion-of-healing', common2: 'potion-of-healing', uncommon: 'bag-of-holding', uncommon2: 'bag-of-holding', uncommon3: 'bag-of-holding', uncommon4: 'bag-of-holding', ...(cls === 'cleric' ? { order: 'protector' } : cls === 'druid' ? { order: 'warden' } : {}), ...kept }, level);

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

test('rules: an Ability Score Improvement is two points, to one ability or two, and none past 20', () => {
  // A fighter has them at levels 4, 6, 8, 12, 14 and 16; a wizard at 4, 8, 12 and 16; at 19 each has an Epic Boon instead (the class tables).
  assert.deepEqual(of('fighter', 20).improvements.levels, [4, 6, 8, 12, 14, 16]);
  assert.deepEqual(of('wizard', 20).improvements.levels, [4, 8, 12, 16]);
  assert.deepEqual(of('wizard', 3).improvements.levels, []);
  // Left alone: both points to the highest score, here Strength (15, and nothing else raises it).
  assert.equal(of('wizard', 4).raw.scores.str, 17);
  // By hand: one each to Dexterity and Constitution at 4; two to Intelligence at 8.
  // (The acolyte's own rise is sent to Wisdom and Charisma, so that Intelligence is only what is put there.)
  const mine = of('wizard', 8, { rises: 'dex.con.int.int', raise: 'wis.cha' });
  assert.deepEqual([mine.raw.scores.str, mine.raw.scores.dex, mine.raw.scores.con, mine.raw.scores.int], [15, 11, 15, 12]);
  assert.deepEqual([mine.improvements.byHand, mine.improvements.lost, mine.chosen.rises], [true, 0, 'dex.con.int.int']);
  // Only some chosen: the rest go to the ability that leads.
  assert.equal(of('wizard', 8, { rises: 'dex.con' }).chosen.rises, 'dex.con.str.str');
  // None past 20: a point put on a 20 is lost, and said to be.
  const high = of('wizard', 8, { scores: '18.10.14.10.10.10', rises: 'str.str.str.str' });
  assert.deepEqual([high.raw.scores.str, high.improvements.lost], [20, 2]);
});

test('rules: an Epic Boon at level 19 gives one more point, which may pass 20, to an ability the boon allows', () => {
  assert.equal(of('fighter', 18).boon, null);
  const fate = of('fighter', 19, { boon: 'fate.cha' });
  assert.deepEqual([fate.boon.id, fate.boon.to, fate.boon.byHand, fate.chosen.boon], ['fate', 'cha', true, 'fate.cha']);
  assert.equal(fate.raw.scores.cha, 11);
  assert.ok(fate.raw.features.includes('Epic Boon: Boon of Fate'));
  // Irresistible Offense raises Strength or Dexterity only; Spell Recall is for those who cast spells.
  assert.ok(['str', 'dex'].includes(of('fighter', 19, { boon: 'offense.cha' }).boon.to));
  assert.equal(of('fighter', 19, { boon: 'recall.int' }).boon.byHand, false);
  assert.deepEqual(of('wizard', 19, { boon: 'recall.int' }).boon.to, 'int');
  assert.ok(!of('fighter', 19).boon.options.some((option) => option.id === 'recall'));
  // Past 20: Strength at 20 by its improvements, and 21 with the boon.
  assert.equal(of('fighter', 19, { scores: '18.10.14.10.10.10', boon: 'prowess.str' }).raw.scores.str, 21);
});

/** One of a character's further choices, by its name in the link. */
const pick = (c, id) => c.picks.find((each) => each.id === id);

test('rules: who has which further choice, and how many of each, by the class tables and the features named', () => {
  // Expertise: a rogue's two at level 1 and two more at 6; a bard's two at 2 and two more at 9;
  // a ranger's one at 2 (Deft Explorer) and two more at 9; a wizard's one at 2 (Scholar).
  for (const [cls, level, count] of [['rogue', 1, 2], ['rogue', 5, 2], ['rogue', 6, 4], ['bard', 1, 0], ['bard', 2, 2], ['bard', 9, 4], ['ranger', 1, 0], ['ranger', 2, 1], ['ranger', 9, 3], ['wizard', 1, 0], ['wizard', 2, 1], ['wizard', 20, 1], ['fighter', 20, 0]]) {
    assert.equal(pick(of(cls, level), 'expertise')?.count ?? 0, count, `Expertise: ${cls} ${level}`);
  }
  // Weapon Mastery, from the column of each table.
  for (const [cls, level, count] of [['barbarian', 1, 2], ['barbarian', 4, 3], ['barbarian', 9, 3], ['barbarian', 10, 4], ['fighter', 1, 3], ['fighter', 4, 4], ['fighter', 10, 5], ['fighter', 16, 6], ['paladin', 1, 2], ['paladin', 20, 2], ['ranger', 1, 2], ['rogue', 1, 2], ['wizard', 20, 0], ['monk', 1, 0]]) {
    assert.equal(pick(of(cls, level), 'mastery')?.count ?? 0, count, `Weapon Mastery: ${cls} ${level}`);
  }
  // Fighting Style: a fighter's at 1 and another at 7; a paladin's and a ranger's at 2.
  for (const [cls, level, count] of [['fighter', 1, 1], ['fighter', 7, 2], ['paladin', 1, 0], ['paladin', 2, 1], ['ranger', 1, 0], ['ranger', 2, 1], ['barbarian', 20, 0]]) {
    assert.equal(pick(of(cls, level), 'style')?.count ?? 0, count, `Fighting Style: ${cls} ${level}`);
  }
  // Metamagic: two at 2, two more at 10 and at 17. Eldritch Invocations: as the table.
  for (const [level, count] of [[1, 0], [2, 2], [9, 2], [10, 4], [17, 6]]) assert.equal(pick(of('sorcerer', level), 'metamagic')?.count ?? 0, count, `Metamagic ${level}`);
  for (const [level, count] of [[1, 1], [2, 3], [5, 5], [20, 10]]) assert.equal(pick(of('warlock', level), 'invocations').count, count, `invocations ${level}`);
  // Languages: Common and two; a rogue's one more, with Thieves' Cant; a ranger's two more at level 2; a druid's Druidic.
  for (const [cls, level, count] of [['fighter', 1, 2], ['rogue', 1, 3], ['ranger', 1, 2], ['ranger', 2, 4]]) assert.equal(pick(of(cls, level), 'languages').count, count, `languages: ${cls} ${level}`);
  assert.match(of('rogue', 1).languages, /^Common, .*Thieves’ Cant$/);
  assert.match(of('druid', 1).languages, /Druidic$/);
  // Of the species: a dragonborn's dragon, a goliath's giant, a human's or a tiefling's size.
  assert.equal(pick(of('fighter', 1, { species: 'dragonborn' }), 'ancestry').options.length, 10);
  assert.equal(pick(of('fighter', 1, { species: 'goliath' }), 'gift').options.length, 6);
  for (const species of ['human', 'tiefling']) assert.deepEqual(pick(of('fighter', 1, { species }), 'size').options.map((o) => o.name), ['Medium', 'Small']);
  for (const species of ['orc', 'elf', 'gnome']) assert.equal(pick(of('fighter', 1, { species }), 'size'), undefined);
  assert.equal(of('fighter', 1, { species: 'human', size: 'small' }).raw.size, 'Small');
  assert.equal(of('fighter', 1, { species: 'halfling' }).raw.size, 'Small');
  // Tools: a soldier's kind of gaming set; a bard's three instruments; a monk's one tool or instrument; a rogue's and a druid's own.
  assert.match(of('fighter', 1, { background: 'soldier', gaming: 'dragonchess' }).tools, /^Gaming Set \(Dragonchess\)$/);
  assert.equal(pick(of('bard', 1), 'instruments').count, 3);
  assert.equal(pick(of('monk', 1), 'craft').options.length, 17 + 10);
  assert.match(of('rogue', 1).tools, /Thieves’ Tools/);
  assert.match(of('druid', 1).tools, /Herbalism Kit/);
  // A criminal rogue has Thieves' Tools from both, and is said to have them once.
  assert.equal(of('rogue', 1, { background: 'criminal' }).tools.match(/Thieves’ Tools/g).length, 1);
});

test('rules: what the further choices do to the numbers', () => {
  // A Thaumaturge or a Magician has one more cantrip; a Protector or a Warden is trained with Martial weapons.
  assert.equal(of('cleric', 1, { order: 'protector' }).spells.allowed.cantrips, 3);
  assert.equal(of('cleric', 1, { order: 'thaumaturge' }).spells.allowed.cantrips, 4);
  assert.equal(of('cleric', 1, { order: 'thaumaturge' }).spells.cantrips.length, 4);
  assert.equal(of('druid', 1, { order: 'magician' }).spells.allowed.cantrips, 3);
  assert.equal(of('druid', 1, { order: 'warden' }).spells.allowed.cantrips, 2);
  assert.equal(of('cleric', 1, { order: 'protector', weapon: 'longsword' }).raw.weapon.trained, true);
  assert.equal(of('cleric', 1, { order: 'thaumaturge', weapon: 'longsword' }).raw.weapon.trained, false);
  // A druid's order means nothing to a cleric.
  assert.equal(pick(of('cleric', 1, { order: 'warden' }), 'order').byHand, false);
  // Fighting Styles: Archery is +2 to hit with a Ranged weapon; Defense is +1 Armor Class in armor.
  const bow = (style) => of('fighter', 1, { scores: '10.16.14.10.10.10', weapon: 'longbow', style }).raw;
  assert.equal(bow('archery').weapon.toHit, 3 + 2 + 2);
  assert.equal(bow('defense').weapon.toHit, 3 + 2);
  assert.equal(bow('defense').armorClass, bow('archery').armorClass + 1);
  // Expertise is in skills they have: one they have not is said, not refused. A wizard's is from six fields of study.
  const sneak = of('rogue', 1, { skills: 'stealth.perception.insight.deception', expertise: 'stealth.arcana' });
  assert.match(sneak.skills, /Stealth \+4 \(Expertise\)/);
  assert.deepEqual(pick(sneak, 'expertise').wrong, ['arcana']);
  assert.deepEqual(pick(of('wizard', 2, { background: 'sage', skills: 'insight.medicine', expertise: 'insight' }), 'expertise').wrong, ['insight']);
  // Weapon Mastery: a barbarian's are Melee weapons; a rogue's those they are trained with.
  assert.deepEqual(pick(of('barbarian', 1, { mastery: 'greataxe.longbow' }), 'mastery').wrong, ['longbow']);
  assert.deepEqual(pick(of('rogue', 1, { mastery: 'dagger.greatsword' }), 'mastery').wrong, ['greatsword']);
  assert.deepEqual(pick(of('fighter', 1, { mastery: 'dagger.greatsword.longbow' }), 'mastery').wrong, []);
  assert.match(of('fighter', 1, { weapon: 'greatsword', mastery: 'greatsword.dagger.longbow' }).weaponDetail, /Mastery: Graze/);
  // Rare languages only as many as the class adds: none for a fighter, one for a rogue.
  assert.deepEqual(pick(of('fighter', 1, { languages: 'elvish.infernal' }), 'languages').wrong, ['infernal']);
  assert.deepEqual(pick(of('rogue', 1, { languages: 'elvish.dwarvish.infernal' }), 'languages').wrong, []);
  // An invocation needs its level and whatever else it needs: Thirsting Blade (level 5) needs Pact of the Blade.
  assert.ok(!pick(of('warlock', 4), 'invocations').options.some((o) => o.id === 'thirsting-blade'));
  assert.deepEqual(pick(of('warlock', 5, { invocations: 'thirsting-blade.eldritch-mind' }), 'invocations').wrong, ['thirsting-blade']);
  assert.deepEqual(pick(of('warlock', 5, { invocations: 'thirsting-blade.pact-of-the-blade' }), 'invocations').wrong, []);
  assert.deepEqual(pick(of('warlock', 2, { invocations: 'witch-sight' }), 'invocations').wrong, ['witch-sight']);
  // Left to itself, no choice is ever amiss, at any level.
  for (const cls of ['warlock', 'rogue', 'fighter', 'ranger', 'bard', 'wizard']) for (let level = 1; level <= 20; level++) {
    for (const each of of(cls, level).picks) {
      assert.deepEqual(each.wrong, [], `${cls} ${level} ${each.id}`);
      assert.equal(each.chosen.length, each.count, `${cls} ${level} ${each.id}`);
    }
  }
});

// Found wrong on 2026-12-06 by reading the SRD 5.2.1 against the sheet, and put right the same day.
test('rules: a monk has every saving throw from level 14 (Disciplined Survivor)', () => {
  assert.equal(of('monk', 13).raw.saves.length, 2);
  assert.equal(of('monk', 14).raw.saves.length, 6);
});

test('rules: a rogue has Wisdom and Charisma saving throws from level 15 (Slippery Mind)', () => {
  assert.deepEqual([...of('rogue', 15).raw.saves].sort(), ['cha', 'dex', 'int', 'wis']);
});

test('rules: a paladin adds their Charisma modifier, and no less than 1, to every saving throw from level 6 (Aura of Protection)', () => {
  const paladin = of('paladin', 6);
  const aura = Math.max(1, paladin.raw.mods.cha);
  assert.ok(paladin.saves.includes(`WIS +${paladin.raw.mods.wis + paladin.raw.proficiency + aura}`), paladin.saves);
});

test('rules: a ranger is 10 feet quicker from level 6 (Roving)', () => {
  assert.equal(of('ranger', 5).raw.speed, 30);
  assert.equal(of('ranger', 6).raw.speed, 40);
});

test('rules: a Thief climbs as fast as they walk from rogue level 3 (Second-Story Work), and does not swim so', () => {
  // Found 2026-12-13 by the accuracy pass: the file gave a Climb Speed to a ranger of level 6 only.
  for (let level = 1; level <= 20; level++) for (const species of ['human', 'goliath']) {
    const speed = toCharacter(of('rogue', level, { species })).speed;
    assert.deepEqual([speed.climb, speed.swim], [level >= 3 ? speed.walk : undefined, undefined], `rogue ${level}, ${species}`);
  }
  assert.equal(toCharacter(of('fighter', 10)).speed.climb, undefined);
});

test('rules: a barbarian has one more skill from level 3 (Primal Knowledge), and a College of Lore bard three more (Bonus Proficiencies)', () => {
  assert.equal(of('barbarian', 3).skillChoice.allowed, of('barbarian', 2).skillChoice.allowed + 1);
  assert.equal(of('bard', 3).skillChoice.allowed, of('bard', 2).skillChoice.allowed + 3);
});

test('rules: Boon of Spell Recall needs the Spellcasting feature, which a warlock (Pact Magic) has not', () => {
  assert.ok(!of('warlock', 19).boon.options.some((boon) => boon.id === 'recall'));
  assert.ok(of('wizard', 19).boon.options.some((boon) => boon.id === 'recall'));
});

test('rules: Chain Mail slows a wearer of Strength under 13 by 10 feet', () => {
  assert.equal(of('paladin', 1, { scores: '8.10.14.10.10.15' }).raw.speed, 20);
});

test('rules: a warlock has one spell of level 6 from level 11, and of 7, 8 and 9 from levels 13, 15 and 17 (Mystic Arcanum)', () => {
  const warlock = of('warlock', 17);
  const all = [...warlock.spells.prepared, ...warlock.extras.flatMap((extra) => extra.spells)];
  for (const level of [6, 7, 8, 9]) assert.ok(all.some((id) => SPELLS[id].level === level), `no spell of level ${level}`);
});

test('rules: the spells a class feature always has prepared', () => {
  // Druidic (1), Favored Enemy (1), Paladin's Smite (2), Faithful Steed (5), Contact Patron (9), Words of Creation (20).
  const has = (cls, level, id) => { const c = of(cls, level); return c.extras.some((extra) => extra.spells.includes(id)) && !c.spells.prepared.includes(id); };
  for (const [cls, level, id] of [['druid', 1, 'speak-with-animals'], ['ranger', 1, 'hunter-s-mark'], ['paladin', 2, 'divine-smite'], ['paladin', 5, 'find-steed'], ['warlock', 9, 'contact-other-plane'], ['bard', 20, 'power-word-heal'], ['bard', 20, 'power-word-kill']]) {
    assert.ok(has(cls, level, id), `${cls} ${level} ${id}`);
    if (level > 1) assert.ok(!has(cls, level - 1, id), `${cls} ${level - 1} ${id}`);
  }
  // The prepared spells are as many as the table gives, besides.
  assert.equal(of('ranger', 1).spells.prepared.length, 2);
});

test('rules: a monk has an Unarmed Strike among the attacks, with the Martial Arts die and the better of Strength and Dexterity', () => {
  // The accuracy pass, 2026-12-13: Martial Arts is built on the Unarmed Strike, and the file had none.
  for (const [level, die] of [[1, '1d6'], [4, '1d6'], [5, '1d8'], [10, '1d8'], [11, '1d10'], [17, '1d12']]) for (const scores of ['10.16.14.10.14.10', '16.10.14.10.14.10']) {
    const c = of('monk', level, { scores, species: 'human', background: 'sage' }), file = toCharacter(c), strike = file.attacks.at(-1), best = Math.max(c.raw.mods.str, c.raw.mods.dex);
    assert.deepEqual([strike.name, strike.weapon, strike.bonus, strike.damage.dice, strike.damage.modifier, strike.damage.type, strike.proficient], ['Unarmed Strike', 'unarmed-strike', best + c.raw.proficiency, die, best, 'bludgeoning', true], `monk ${level} ${scores}`);
    assert.equal(c.raw.mods[strike.ability], best);
    assert.deepEqual(file.rolls.filter((roll) => roll.id.endsWith('unarmed-strike')).map((roll) => roll.kind), ['attack', 'damage']);
    assert.ok(!c.raw.kit.join(' ').includes('Unarmed'), 'an Unarmed Strike is not carried');
  }
  // In armor it is anybody's: Strength, and 1 and the modifier. Nobody else has one among the attacks.
  const armored = toCharacter(of('monk', 5, { scores: '10.16.14.10.14.10', armor: 'leather', species: 'human', background: 'sage' })).attacks.at(-1);
  assert.deepEqual([armored.ability, armored.damage.dice, armored.damage.modifier], ['str', '1', 0]);
  for (const cls of Object.keys(CLASSES).filter((id) => id !== 'monk')) assert.ok(!toCharacter(of(cls, 5)).attacks.some((a) => a.weapon === 'unarmed-strike'), cls);
});

test('rules: Pact of the Blade makes the Melee weapon in hand the pact weapon: trained with it, and Charisma where that is the better', () => {
  // The accuracy pass, 2026-12-13: the invocation did nothing to an attack.
  const warlock = (invocations, weapon, carried = weapon) => of('warlock', 5, { scores: '10.12.14.10.10.17', species: 'human', background: 'sage', invocations, weapon, carried }).raw;
  const plain = warlock('eldritch-mind', 'longsword').attacks[0], pact = warlock('pact-of-the-blade', 'longsword').attacks[0];
  assert.deepEqual([plain.ability, plain.trained, pact.ability, pact.trained], ['str', false, 'cha', true]);
  const raw = warlock('pact-of-the-blade', 'longsword');
  assert.deepEqual([pact.toHit, pact.modifier], [raw.mods.cha + raw.proficiency, raw.mods.cha]);
  // Not a Ranged weapon, and not one that is only carried.
  assert.equal(warlock('pact-of-the-blade', 'longbow').attacks[0].ability, 'dex');
  assert.equal(warlock('pact-of-the-blade', 'dagger', 'dagger.longsword').attacks[1].ability, 'str');
  // Where Strength or Dexterity is the better, that is used.
  assert.equal(of('warlock', 5, { scores: '17.10.14.10.10.12', species: 'human', background: 'sage', invocations: 'pact-of-the-blade', weapon: 'longsword' }).raw.attacks[0].ability, 'str');
});

test('rules: a monk uses Dexterity and the Martial Arts die with Monk weapons only', () => {
  const monk = (weapon, level) => of('monk', level, { weapon, scores: '8.15.14.10.13.10' }).raw.weapon;
  // A dagger (1d4) is 1d6 at level 1 and 1d8 at 5; a spear (1d6) is its own until the die passes it.
  assert.equal(monk('dagger', 1).die, '1d6');
  assert.equal(monk('dagger', 5).die, '1d8');
  assert.equal(monk('spear', 1).die, '1d6');
  // A longsword is no Monk weapon: Strength, and its own die.
  assert.equal(monk('longsword', 5).die, '1d8');
  assert.equal(monk('longsword', 5).modifier, -1);
  assert.equal(monk('shortbow', 5).die, '1d6');
});

test('rules: what is added to a skill check, Initiative and Passive Perception', () => {
  // The fighter here: Strength 15 (+2), Wisdom 10 and 1 more from the acolyte's background at most; Proficiency Bonus 2 at level 1.
  const fighter = of('fighter', 1, { skills: 'athletics.perception' });
  assert.equal(fighter.raw.skillBonuses.Athletics, fighter.raw.mods.str + 2);
  assert.equal(fighter.raw.skillBonuses.Stealth, fighter.raw.mods.dex);
  assert.equal(fighter.raw.passivePerception, 10 + fighter.raw.mods.wis + 2);
  assert.equal(fighter.raw.initiative, fighter.raw.mods.dex);
  // Alert (a criminal's feat) adds the Proficiency Bonus to Initiative.
  const criminal = of('fighter', 5, { background: 'criminal' });
  assert.equal(criminal.raw.initiative, criminal.raw.mods.dex + 3);
  // Expertise counts the Proficiency Bonus twice.
  const rogue = of('rogue', 1, { skills: 'stealth.athletics.perception.deception', expertise: 'stealth.athletics' });
  assert.equal(rogue.raw.skillBonuses.Stealth, rogue.raw.mods.dex + 4);
  assert.ok(rogue.skills.includes('Stealth +') && rogue.skills.includes('(Expertise)'));
  // Jack of All Trades (bard, level 2): half the Proficiency Bonus, rounded down, in a skill they have not.
  const lacking = (c) => Object.keys(c.raw.skillBonuses).find((skill) => !c.raw.skills.includes(skill) && skill !== 'Arcana');
  const bard1 = of('bard', 1), bard9 = of('bard', 9);
  assert.equal(bard1.raw.skillBonuses.Survival - bard1.raw.mods.wis, bard1.raw.skills.includes('Survival') ? 2 : 0);
  const skill = lacking(bard9);
  if (skill) assert.equal(bard9.raw.skillBonuses[skill], bard9.raw.mods[{ Acrobatics: 'dex', 'Animal Handling': 'wis', Athletics: 'str', Deception: 'cha', History: 'int', Insight: 'wis', Intimidation: 'cha', Investigation: 'int', Medicine: 'wis', Nature: 'int', Perception: 'wis', Performance: 'cha', Persuasion: 'cha', Religion: 'int', 'Sleight of Hand': 'dex', Stealth: 'dex', Survival: 'wis' }[skill]] + 2);
  // A Thaumaturge adds their Wisdom modifier, and no less than 1, to Arcana and Religion; a Magician to Arcana and Nature.
  const plain = of('cleric', 1, { skills: 'history.medicine' }), mystic = of('cleric', 1, { skills: 'history.medicine', order: 'thaumaturge' });
  const more = Math.max(1, mystic.raw.mods.wis);
  assert.equal(mystic.raw.skillBonuses.Arcana, plain.raw.skillBonuses.Arcana + more);
  assert.equal(mystic.raw.skillBonuses.Religion, plain.raw.skillBonuses.Religion + more);
  assert.equal(mystic.raw.skillBonuses.Nature, plain.raw.skillBonuses.Nature);
  const magician = of('druid', 1, { order: 'magician' }), warden = of('druid', 1);
  assert.equal(magician.raw.skillBonuses.Nature - warden.raw.skillBonuses.Nature, Math.max(1, magician.raw.mods.wis) + (magician.raw.skills.includes('Nature') ? 2 : 0) - (warden.raw.skills.includes('Nature') ? 2 : 0));
});

test('rules: a bard from level 10 may prepare cleric, druid and wizard spells (Magical Secrets)', () => {
  const spells = 'vicious-mockery.fireball.cure-wounds';
  assert.ok(of('bard', 10, { spells }).spells.prepared.includes('fireball'));
  // Before level 10 a spell that is not a bard's means the spells kept are not this class's, and none holds.
  assert.equal(of('bard', 9, { spells }).spells.byHand, false);
  // No cantrip comes by it, and the ring keeps a bard to their own list.
  assert.equal(of('bard', 10, { spells: 'fire-bolt.fireball' }).spells.byHand, false);
  assert.ok(of('bard', 10).spells.prepared.every((id) => SPELLS[id].classes.includes('bard')));
});

test('rules: senses and the damage a character resists', () => {
  const as = (species, kept = {}, cls = 'fighter', level = 1) => of(cls, level, { species, ...kept }).raw;
  // Darkvision: 60 feet for a dragonborn, elf, gnome and tiefling; 120 for a dwarf, an orc and a drow; none for a goliath, halfling or human.
  for (const [species, feet] of [['dragonborn', 60], ['gnome', 60], ['tiefling', 60], ['dwarf', 120], ['orc', 120], ['goliath', undefined], ['halfling', undefined], ['human', undefined]]) assert.equal(as(species).senses.darkvision, feet, species);
  assert.equal(as('elf', { lineage: 'high' }).senses.darkvision, 60);
  assert.equal(as('elf', { lineage: 'drow' }).senses.darkvision, 120);
  assert.equal(as('elf', { lineage: 'wood' }).senses.darkvision, 60);
  // Feral Senses (ranger 18) and the Boon of Truesight.
  assert.equal(as('human', {}, 'ranger', 17).senses.blindsight, undefined);
  assert.equal(as('human', {}, 'ranger', 18).senses.blindsight, 30);
  assert.equal(as('human', { boon: 'truesight' }, 'fighter', 19).senses.truesight, 60);
  // Resistances: a dwarf's Poison; a dragonborn's dragon's; a tiefling's legacy's.
  assert.deepEqual(as('dwarf').resistances, ['Poison']);
  assert.deepEqual(as('dragonborn', { ancestry: 'silver' }).resistances, ['Cold']);
  assert.deepEqual(as('tiefling', { lineage: 'chthonic' }).resistances, ['Necrotic']);
  assert.deepEqual(as('human').resistances, []);
  // Nature's Ward (Land druid, 10): Arid Fire, Polar Cold, Temperate Lightning, Tropical Poison. Elemental Affinity (Draconic sorcerer, 6).
  for (const [land, damage] of [['arid', 'Fire'], ['polar', 'Cold'], ['temperate', 'Lightning'], ['tropical', 'Poison']]) {
    assert.deepEqual(as('human', { land }, 'druid', 10).resistances, [damage]);
    assert.deepEqual(as('human', { land }, 'druid', 9).resistances, []);
  }
  assert.deepEqual(as('human', { affinity: 'acid' }, 'sorcerer', 6).resistances, ['Acid']);
  assert.deepEqual(as('human', { affinity: 'acid' }, 'sorcerer', 5).resistances, []);
  // A dwarf who is a Tropical Land druid resists Poison once.
  assert.deepEqual(as('dwarf', { land: 'tropical' }, 'druid', 10).resistances, ['Poison']);
});

test('rules: a dragonborn’s Breath Weapon in numbers', () => {
  // 1d10, then 2d10 at 5, 3d10 at 11, 4d10 at 17; DC 8, Constitution modifier (+2 here) and Proficiency Bonus; as many uses as that bonus.
  for (const [level, said] of [[1, '1d10 Fire, Dexterity save DC 12, 2 uses'], [5, '2d10 Fire, Dexterity save DC 13, 3 uses'], [11, '3d10 Fire, Dexterity save DC 14, 4 uses'], [17, '4d10 Fire, Dexterity save DC 16, 6 uses']]) {
    const c = of('rogue', level, { species: 'dragonborn', ancestry: 'red', rises: 'dex.dex.dex.dex.dex.dex.dex.dex.dex.dex' });
    assert.ok(c.play.includes(`Breath Weapon: ${said}`), `${level}: ${c.play}`);
  }
});

test('rules: Blessed Strikes, Elemental Fury, Elemental Affinity and Magical Discoveries come at their levels', () => {
  const has = (cls, level, id) => of(cls, level).picks.some((pick) => pick.id === id);
  for (const [cls, level, id] of [['cleric', 7, 'strikes'], ['druid', 7, 'fury'], ['sorcerer', 6, 'affinity'], ['bard', 6, 'discoveries']]) {
    assert.ok(has(cls, level, id), `${cls} ${level}`);
    assert.ok(!has(cls, level - 1, id), `${cls} ${level - 1}`);
  }
  // Divine Strike is 1d8 and 2d8 from 14; Primal Strike 1d8 and 2d8 from 15.
  assert.ok(of('cleric', 13, { strikes: 'divine' }).play.includes('Divine Strike: 1d8'));
  assert.ok(of('cleric', 14, { strikes: 'divine' }).play.includes('Divine Strike: 2d8'));
  assert.ok(of('druid', 14, { fury: 'primal' }).play.includes('Primal Strike: 1d8'));
  assert.ok(of('druid', 15, { fury: 'primal' }).play.includes('Primal Strike: 2d8'));
  // Magical Discoveries: two spells of the cleric, druid or wizard lists, of a level there are slots for (level 3 at bard 6), besides the prepared.
  const bard = of('bard', 6);
  const found = bard.extras.find((extra) => extra.source === 'Magical Discoveries').spells;
  assert.equal(found.length, 2);
  for (const id of found) assert.ok(SPELLS[id].level <= 3 && ['cleric', 'druid', 'wizard'].some((list) => SPELLS[id].classes.includes(list)), id);
  assert.equal(bard.spells.prepared.length, 10);
  // One too high to cast yet is said to be not open.
  assert.deepEqual(of('bard', 6, { discoveries: 'fire-bolt.wish' }).picks.find((pick) => pick.id === 'discoveries').wrong, ['wish']);
});

test('rules: hit points rolled after level 1 take the place of the fixed value, level by level', () => {
  // A fighter (d10, fixed 6) with Constitution +2: 12 at level 1; a 10 and a 1 rolled for levels 2 and 3, and the fixed value at 4.
  assert.equal(of('fighter', 4, { hp: '10.1' }).raw.hitPoints, 12 + (10 + 2) + (1 + 2) + (6 + 2));
  // Rolls for levels not reached yet wait; a roll the die cannot show is said.
  assert.equal(of('fighter', 2, { hp: '10.1.1.1' }).raw.hitPoints, 12 + 12);
  assert.deepEqual(of('wizard', 3, { hp: '8.2' }).hp.wrong, [8]);
});

test('rules: starting equipment is the class’s and the background’s own, and a fighter has a second set', () => {
  assert.deepEqual(of('wizard', 1).raw.kit.slice(0, 2), ["2 Daggers, Arcane Focus (Quarterstaff), Robe, Spellbook, Scholar's Pack, 5 GP", "Calligrapher's Supplies, Book (prayers), Holy Symbol, Parchment (10 sheets), Robe, 8 GP"]);
  assert.ok(of('fighter', 1, { kit: 'a' }).raw.kit[0].startsWith('Chain Mail'));
  assert.ok(of('fighter', 1, { kit: 'b' }).raw.kit[0].startsWith('Studded Leather Armor'));
  // Gold in place of equipment is not offered (the owner, 2026-12-11): nobody but a fighter has the choice at all, and what a link says of it for another is passed over.
  for (const cls of ['wizard', 'paladin', 'rogue']) assert.equal(of(cls, 1, { kit: 'b' }).picks.some((pick) => pick.id === 'kit'), false, cls);
  assert.ok(of('wizard', 1, { kit: 'b' }).raw.kit[0].startsWith('2 Daggers'));
  assert.deepEqual(of('fighter', 1).picks.find((pick) => pick.id === 'kit').options.map((option) => option.id), ['a', 'b']);
  // The kinds chosen are named in the kit.
  assert.ok(of('bard', 1, { instruments: 'lute.drum.flute' }).raw.kit[0].includes('Lute'));
  assert.ok(of('fighter', 1, { background: 'soldier', gaming: 'dice' }).raw.kit[1].includes('Gaming Set (Dice'));
});


test('rules: Grappler in place of an Ability Score Improvement or an Epic Boon', () => {
  // The fighter here has Strength 15: at level 4, Grappler and one point to Strength.
  const grappler = of('fighter', 4, { rises: 'grappler.str' });
  assert.ok(grappler.raw.feats.includes('Grappler'));
  assert.equal(grappler.raw.scores.str, 16);
  assert.deepEqual(grappler.improvements.amiss, []);
  // It needs Strength or Dexterity 13, and is taken once: said, not refused.
  assert.equal(of('wizard', 4, { scores: '8.10.14.15.10.10', rises: 'grappler.str' }).improvements.amiss.length, 1);
  assert.equal(of('fighter', 6, { rises: 'grappler.str.grappler.dex' }).improvements.amiss.length, 1);
  // At level 19: an Ability Score Improvement (two points, to 20 at most) or Grappler in place of a boon; the ring gives a boon.
  const improved = of('fighter', 19, { boon: 'improvement.wis.cha' }), plain = of('fighter', 19, { boon: 'fate.wis' });
  assert.equal(improved.raw.scores.cha, plain.raw.scores.cha + 1);
  assert.equal(improved.raw.scores.wis, plain.raw.scores.wis);
  assert.ok(of('fighter', 19, { boon: 'grappler.dex' }).raw.feats.includes('Grappler'));
  assert.ok(!['improvement', 'grappler'].includes(of('fighter', 19).boon.id));
});

test('rules: in place of an Ability Score Improvement, any feat they qualify for: an Origin feat, or a Fighting Style feat for one with that feature', () => {
  // The accuracy pass, 2026-12-13: only Grappler was offered ("or another feat of your choice for which you qualify"). By hand only.
  const plain = of('fighter', 4), amiss = (c) => c.improvements.amiss;
  assert.ok(plain.improvements.points.every((to) => ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(to)), 'the ring takes the points');
  // Alert: no point, the Proficiency Bonus on Initiative. (An orc acolyte has it from nowhere else.)
  const alert = of('fighter', 4, { rises: 'alert.feat' });
  assert.deepEqual([alert.chosen.rises, alert.raw.scores, alert.raw.initiative, amiss(alert)], ['alert.feat', of('fighter', 3).raw.scores, plain.raw.mods.dex + plain.raw.proficiency, []]);
  assert.ok(alert.raw.feats.includes('Alert') && toCharacter(alert).feats.includes('Alert'));
  // Skilled: three more skills, and it may be had again. Savage Attacker: a name only.
  assert.equal(of('fighter', 4, { rises: 'skilled.feat' }).skillChoice.allowed, plain.skillChoice.allowed + 3);
  assert.equal(of('fighter', 6, { rises: 'skilled.feat.skilled.feat' }).skillChoice.allowed, plain.skillChoice.allowed + 6);
  assert.deepEqual(amiss(of('fighter', 6, { rises: 'skilled.feat.skilled.feat' })), []);
  assert.ok(of('fighter', 4, { rises: 'savage-attacker.feat' }).raw.feats.includes('Savage Attacker'));
  // Magic Initiate: two cantrips and a level 1 spell of its list. One only this way; and not a list had already (an acolyte's is Cleric).
  const initiate = of('fighter', 4, { rises: 'magic-initiate-wizard.feat' }).extras.find((extra) => extra.source === 'Magic Initiate (Wizard)');
  assert.deepEqual(initiate.spells.map((id) => SPELLS[id].level), [0, 0, 1]);
  assert.ok(initiate.spells.every((id) => SPELLS[id].classes.includes('wizard')));
  const two = of('fighter', 6, { rises: 'magic-initiate-wizard.feat.magic-initiate-druid.feat' });
  assert.deepEqual([amiss(two).length, two.raw.feats.includes('Magic Initiate (Druid)'), two.chosen.rises], [1, false, 'magic-initiate-wizard.feat.magic-initiate-druid.feat']);
  assert.equal(amiss(of('fighter', 4, { rises: 'magic-initiate-cleric.feat' })).length, 1);
  // A feat had already is said to be, and counts once.
  const twice = of('fighter', 4, { background: 'criminal', scores: '15.10.14.10.10.10', rises: 'alert.feat' });
  assert.deepEqual([amiss(twice), twice.raw.feats.filter((feat) => feat === 'Alert').length, twice.raw.initiative], [['Alert can be taken only once.'], 1, twice.raw.mods.dex + twice.raw.proficiency]);
  // A Fighting Style feat: with the class's own, and what it does. It needs the feature (a paladin has it from level 2, a wizard never).
  const archer = of('fighter', 4, { style: 'defense', rises: 'archery.feat', weapon: 'longbow', carried: 'longbow' });
  assert.deepEqual([archer.raw.styles, archer.raw.weapon.toHit, amiss(archer)], [['Defense', 'Archery'], archer.raw.mods.dex + archer.raw.proficiency + 2, []]);
  assert.deepEqual(toCharacter(archer).fightingStyles, ['Defense', 'Archery']);
  assert.equal(archer.chosen.style, 'defense');
  assert.deepEqual(amiss(of('fighter', 4, { style: 'defense', rises: 'defense.feat' })), ['Defense can be taken only once.']);
  const wizard = of('wizard', 4, { rises: 'defense.feat', armor: 'leather' });
  assert.deepEqual([amiss(wizard), wizard.raw.styles], [['Defense needs the Fighting Style feature.'], ['Defense']]);
  assert.deepEqual([plain.improvements.feats.some((feat) => feat.style), of('wizard', 4).improvements.feats.some((feat) => feat.style), of('paladin', 4).improvements.feats.some((feat) => feat.style)], [true, false, true]);
  // A feat and then points; and what is left of a feat when the first of the two is changed back to an ability goes where the ring would put it.
  assert.equal(of('fighter', 6, { rises: 'alert.feat.con.con' }).raw.scores.con, plain.raw.scores.con + 2);
  assert.equal(of('fighter', 4, { rises: 'con.feat' }).chosen.rises, 'con.str');
});

test('rules: Blessed Warrior and Druidic Warrior give two cantrips in place of a Fighting Style feat', () => {
  const paladin = of('paladin', 2, { style: 'blessed-warrior' });
  const cantrips = paladin.extras.find((extra) => extra.source === 'Blessed Warrior').spells;
  assert.equal(cantrips.length, 2);
  for (const id of cantrips) assert.ok(SPELLS[id].level === 0 && SPELLS[id].classes.includes('cleric'), id);
  assert.equal(paladin.extras.find((extra) => extra.source === 'Blessed Warrior').abilityId, 'cha');
  const ranger = of('ranger', 2, { style: 'druidic-warrior', warrior: 'guidance.starry-wisp' });
  assert.deepEqual(ranger.extras.find((extra) => extra.source === 'Druidic Warrior').spells, ['guidance', 'starry-wisp']);
  // Neither is open to a fighter, nor a paladin's to a ranger.
  assert.deepEqual(of('fighter', 1, { style: 'blessed-warrior' }).picks.find((pick) => pick.id === 'style').wrong, ['blessed-warrior']);
  assert.deepEqual(of('ranger', 2, { style: 'blessed-warrior' }).picks.find((pick) => pick.id === 'style').wrong, ['blessed-warrior']);
});

test('rules: a wizard’s spellbook, an Evoker’s Savant, Spell Mastery and Signature Spells', () => {
  const pages = (level) => { const { spells } = of('wizard', level); return spells.prepared.length + spells.book.length; };
  // Six spells at level 1 and two more a level; an Evoker adds two at level 3 and one more with each new level of slots (5, 7, 9, 11, 13, 15, 17).
  for (const [level, total] of [[1, 6], [2, 8], [3, 10 + 2], [4, 12 + 2], [5, 14 + 3], [9, 22 + 5], [17, 38 + 9], [20, 44 + 9]]) assert.equal(pages(level), total, `level ${level}`);
  const three = of('wizard', 3);
  assert.ok([...three.spells.prepared, ...three.spells.book].filter((id) => SPELLS[id].school === 'Evocation' && SPELLS[id].level <= 2).length >= 2);
  // By hand, the book is what was chosen.
  assert.deepEqual(of('wizard', 1, { spells: 'fire-bolt.light.mage-hand.shield.sleep.magic-missile.mage-armor', book: 'identify.alarm' }).spells.book, ['alarm', 'identify']);
  // Spell Mastery (18): a level 1 and a level 2 spell of the book. Signature Spells (20): two of level 3.
  const picked = (level, id) => of('wizard', level).picks.find((pick) => pick.id === id)?.chosen ?? null;
  assert.equal(picked(17, 'mastered'), null);
  assert.deepEqual(picked(18, 'mastered').map((id) => SPELLS[id].level), [1, 2]);
  assert.equal(picked(19, 'signature'), null);
  assert.deepEqual(picked(20, 'signature').map((id) => SPELLS[id].level), [3, 3]);
});

test('rules: what a warlock’s invocations give, and what they need', () => {
  const warlock = (invocations, kept = {}, level = 5) => of('warlock', level, { invocations, ...kept });
  const from = (c, source) => c.extras.find((extra) => extra.source.startsWith(source))?.spells;
  // Pact of the Chain: Find Familiar. Pact of the Tome: three cantrips and two level 1 rituals.
  assert.deepEqual(from(warlock('pact-of-the-chain'), 'Pact of the Chain'), ['find-familiar']);
  const tome = from(warlock('pact-of-the-tome'), 'Pact of the Tome');
  assert.deepEqual(tome.map((id) => SPELLS[id].level), [0, 0, 0, 1, 1]);
  for (const id of tome.slice(3)) assert.match(SPELLS[id].time, /Ritual/);
  // Lessons of the First Ones: an Origin feat, with what it brings (Alert's Initiative; Skilled's three skills).
  const alert = warlock('lessons-of-the-first-ones', { lessons: 'alert' });
  assert.ok(alert.raw.feats.includes('Alert'));
  assert.equal(alert.raw.initiative, alert.raw.mods.dex + alert.raw.proficiency);
  assert.equal(warlock('lessons-of-the-first-ones', { lessons: 'skilled' }).skillChoice.allowed, warlock('pact-of-the-chain').skillChoice.allowed + 3);
  // A cantrip that deals damage is needed by some: said of spells kept by hand with none; and the ring takes Eldritch Blast.
  assert.deepEqual(warlock('agonizing-blast', { spells: 'mage-hand.minor-illusion.hex' }).picks.find((pick) => pick.id === 'invocations').wrong, ['agonizing-blast']);
  assert.deepEqual(warlock('agonizing-blast', { spells: 'chill-touch.minor-illusion.hex' }).picks.find((pick) => pick.id === 'invocations').wrong, []);
  assert.ok(warlock('agonizing-blast').spells.cantrips.includes('eldritch-blast'));
  // One taken a second time is for a different cantrip, so two that fit must be known (found 2026-12-13: the ring gave Eldritch Spear twice
  // to a warlock whose only other damaging cantrip was Chill Touch, which is Touch). Eldritch Spear's must reach 10 feet: Eldritch Blast, Poison Spray.
  const wrong = (invocations, spells) => warlock(invocations, spells ? { spells } : {}).picks.find((pick) => pick.id === 'invocations').wrong;
  assert.deepEqual(wrong('eldritch-spear.eldritch-spear-2', 'eldritch-blast.chill-touch.hex'), ['eldritch-spear-2']);
  assert.deepEqual(wrong('eldritch-spear.eldritch-spear-2', 'eldritch-blast.poison-spray.hex'), []);
  assert.deepEqual(wrong('eldritch-spear', 'chill-touch.true-strike.hex'), ['eldritch-spear']);
  assert.deepEqual(wrong('agonizing-blast.agonizing-blast-2', 'eldritch-blast.chill-touch.hex'), []);
  assert.deepEqual(wrong('agonizing-blast.agonizing-blast-2', 'eldritch-blast.mage-hand.hex'), ['agonizing-blast-2']);
  // Left to the ring, at every level and many seeds: as many cantrips that fit as the invocations taken ask for.
  for (let level = 1; level <= 20; level++) for (let seed = 1; seed <= 60; seed++) {
    const made = generate({ shadow: 1, arcane: 1 }, 1, seed, { class: 'warlock' }, level), said = `warlock ${level}, seed ${seed}`;
    const taken = made.chosen.invocations.split('.').filter(Boolean), cantrips = [...made.spells.cantrips, ...made.extras.flatMap((extra) => extra.spells)];
    assert.deepEqual(made.picks.find((pick) => pick.id === 'invocations').wrong, [], said);
    for (const [name, fit] of [['agonizing-blast', BLASTS], ['repelling-blast', BLASTS], ['eldritch-spear', SPEARS]]) {
      assert.ok(cantrips.filter((id) => fit.includes(id)).length >= taken.filter((id) => id.startsWith(name)).length, `${said}: ${name} with ${cantrips}`);
    }
  }
});

test('rules: a second Magic Initiate, a High Elf’s cantrip, and the ability such spells are cast with', () => {
  const human = of('fighter', 1, { species: 'human', feat: 'magic-initiate-druid' });
  const second = human.extras.find((extra) => extra.source === 'Magic Initiate (Druid)').spells;
  assert.deepEqual(second.map((id) => SPELLS[id].level), [0, 0, 1]);
  for (const id of second) assert.ok(SPELLS[id].classes.includes('druid'), id);
  // The best of Intelligence, Wisdom and Charisma unless another is chosen.
  assert.equal(of('fighter', 1, { species: 'human', feat: 'magic-initiate-druid', castfeat: 'cha' }).extras.find((extra) => extra.source === 'Magic Initiate (Druid)').abilityId, 'cha');
  const elf = (kept) => of('fighter', 1, { species: 'elf', lineage: 'high', ...kept }).extras.find((extra) => extra.source.startsWith('Elven Lineage'));
  assert.deepEqual(elf({}).spells, ['prestidigitation']);
  assert.deepEqual(elf({ cantrip: 'fire-bolt' }).spells, ['fire-bolt']);
  assert.equal(elf({ castline: 'int' }).abilityId, 'int');
});

test('rules: a Hunter’s Prey at ranger level 3 and Defensive Tactics at 7', () => {
  const has = (level, id) => of('ranger', level).picks.some((pick) => pick.id === id);
  assert.deepEqual([has(2, 'prey'), has(3, 'prey'), has(6, 'tactics'), has(7, 'tactics')], [false, true, false, true]);
});

// Armor and weapons: read from the Weapons and Armor tables, "Armor Training", the weapon properties and each class's Core Traits table on 2026-12-10.

test('rules: the Weapons table and the Armor table are whole', () => {
  assert.equal(Object.keys(WEAPONS).length, 38);
  assert.equal(Object.keys(ARMOR).length, 12 + 1);
  for (const id of Object.keys(WEAPONS)) assert.ok(MASTERIES[WEAPON_MASTERY[id]], `${id} has a mastery property`);
  // A line of each kind, as the table prints it.
  const line = (id) => `${WEAPONS[id].name}: ${WEAPONS[id].dmg} ${WEAPONS[id].type}; ${weaponProperties(WEAPONS[id]).join(', ') || 'none'}; ${MASTERIES[WEAPON_MASTERY[id]].name}`;
  assert.equal(line('spear'), 'Spear: 1d6 piercing; Thrown (Range 20/60), Versatile (1d8); Sap');
  assert.equal(line('heavyCrossbow'), 'Heavy Crossbow: 1d10 piercing; Ammunition (Range 100/400; Bolt), Heavy, Loading, Two-Handed; Push');
  assert.equal(line('whip'), 'Whip: 1d4 slashing; Finesse, Reach; Slow');
  assert.equal(line('blowgun'), 'Blowgun: 1 piercing; Ammunition (Range 25/100; Needle), Loading; Vex');
  assert.equal(line('morningstar'), 'Morningstar: 1d8 piercing; none; Sap');
  // What the starting equipment holds is found in its words.
  assert.deepEqual(gearIn(KITS.paladin), { armor: 'chainMail', shield: true, weapons: ['javelin', 'longsword'] });
  assert.deepEqual(gearIn(KITS.druid), { armor: 'leather', shield: true, weapons: ['quarterstaff', 'sickle'] });
  assert.deepEqual(gearIn('150 GP'), { armor: 'none', shield: false, weapons: [] });
});

test('rules: Armor Class in each kind of armor, and a Shield', () => {
  // A fighter is trained with all of it (here with Archery, so that Defense adds nothing). Dexterity 16 (+3): all of it in Light armor, 2 of it in Medium, none in Heavy.
  const ac = (armor, scores = '10.16.10.10.10.10', more = {}) => of('fighter', 1, { scores, armor, shield: 'none', weapon: 'longsword', style: 'archery', ...more }).raw.armorClass;
  assert.deepEqual(['none', 'padded', 'leather', 'studded'].map((id) => ac(id)), [13, 14, 14, 15]);
  assert.deepEqual(['hide', 'chainShirt', 'scaleMail', 'breastplate', 'halfPlate'].map((id) => ac(id)), [14, 15, 16, 16, 17]);
  assert.deepEqual(['ringMail', 'chainMail', 'splint', 'plate'].map((id) => ac(id)), [14, 16, 17, 18]);
  // A poor Dexterity (8, −1) counts in Light and Medium armor and not in Heavy.
  assert.deepEqual(['leather', 'chainShirt', 'chainMail'].map((id) => ac(id, '10.8.10.10.10.10')), [10, 12, 16]);
  // A Shield is 2 more for one trained with Shields, and nothing for one who is not.
  assert.equal(ac('chainMail', undefined, { shield: 'shield' }), 18);
  const wizard = (shield) => of('wizard', 1, { armor: 'none', shield, weapon: 'dagger' });
  assert.equal(wizard('shield').raw.armorClass, wizard('none').raw.armorClass);
  assert.match(wizard('shield').armor, /No training with Shields/);
});

test('rules: who is trained with which armor, and what the lack of it does', () => {
  const trained = (cls, armor, more = {}) => of(cls, 1, { armor, ...more }).raw.armorTrained;
  const table = { barbarian: 'LM', bard: 'L', cleric: 'LMH', druid: 'LM', fighter: 'LMH', monk: '', paladin: 'LMH', ranger: 'LM', rogue: 'L', sorcerer: '', warlock: 'L', wizard: '' };
  // (`of` makes a cleric a Protector, with Heavy armor, and a druid a Warden, with Medium.)
  for (const [cls, has] of Object.entries(table)) assert.equal([['L', 'leather'], ['M', 'hide'], ['H', 'plate']].filter(([, armor]) => trained(cls, armor)).map(([kind]) => kind).join(''), has, cls);
  assert.equal(trained('cleric', 'plate', { order: 'thaumaturge' }), false);
  assert.equal(trained('druid', 'hide', { order: 'magician' }), false);
  for (const [cls, { trains }] of Object.entries(CLASSES)) assert.equal(trains.includes('shield'), ['barbarian', 'cleric', 'druid', 'fighter', 'paladin', 'ranger'].includes(cls), `${cls} and Shields`);
  // It is said, not refused; and the armor still counts.
  const wizard = of('wizard', 1, { armor: 'plate' });
  assert.equal(wizard.raw.armorClass, 18);
  assert.match(wizard.armor, /No training with Heavy armor: Disadvantage on any D20 Test that involves Strength or Dexterity, and no spells can be cast\./);
  assert.deepEqual(wizard.picks.find((pick) => pick.id === 'armor').wrong, ['plate']);
  assert.match(wizard.armor, /Disadvantage on Dexterity \(Stealth\) checks/);
});

test('rules: Unarmored Defense, Draconic Resilience and the Speed a class adds, in armor and with a Shield', () => {
  // A barbarian keeps Unarmored Defense behind a Shield, and loses it in armor.
  const barbarian = (more) => of('barbarian', 5, { scores: '15.14.16.10.10.10', rises: 'int.int', weapon: 'handaxe', ...more }).raw;
  assert.equal(barbarian({ armor: 'none', shield: 'shield' }).armorClass, 10 + 2 + 3 + 2);
  assert.equal(barbarian({ armor: 'hide', shield: 'none' }).armorClass, 12 + 2);
  // Fast Movement: 10 feet more, but not in Heavy armor (and Plate slows one of Strength under 15 besides).
  assert.equal(barbarian({ armor: 'hide' }).speed, 40);
  assert.equal(barbarian({ armor: 'ringMail' }).speed, 30);
  assert.equal(barbarian({ armor: 'plate', scores: '14.14.16.10.10.10' }).speed, 20);
  // A monk's Unarmored Defense and Unarmored Movement need no armor and no Shield; so do Dexterity and the Martial Arts die with a Monk weapon.
  const monk = (more) => of('monk', 2, { scores: '10.16.10.10.14.10', background: 'soldier', raise: 'str.con', weapon: 'club', ...more }).raw;
  assert.deepEqual([monk({}).armorClass, monk({}).speed, monk({}).weapon.ability, monk({}).weapon.die], [10 + 3 + 2, 40, 'dex', '1d6']);
  assert.deepEqual([monk({ shield: 'shield' }).armorClass, monk({ shield: 'shield' }).speed, monk({ shield: 'shield' }).weapon.ability, monk({ shield: 'shield' }).weapon.die], [10 + 3, 30, 'str', '1d4']);
  assert.deepEqual([monk({ armor: 'leather' }).armorClass, monk({ armor: 'leather' }).speed], [11 + 3, 30]);
  // A Draconic sorcerer's scales: 10, Dexterity and Charisma in no armor; the armor's own number in armor.
  const sorcerer = (armor) => of('sorcerer', 3, { scores: '10.14.10.10.10.16', background: 'soldier', raise: 'str.con', armor }).raw.armorClass;
  assert.deepEqual([sorcerer('none'), sorcerer('leather')], [10 + 2 + 3, 11 + 2]);
  // A ranger's Roving, from level 6, likewise gives nothing in Heavy armor.
  assert.deepEqual(['studded', 'ringMail'].map((armor) => of('ranger', 6, { armor }).raw.speed), [40, 30]);
});

test('rules: an attack with each weapon carried, and what its properties do', () => {
  const fighter = of('fighter', 1, { scores: '16.14.10.10.10.10', weapon: 'longsword', carried: 'longsword.javelin.longbow.dagger.blowgun', mastery: 'longsword.longbow.dagger' });
  const by = Object.fromEntries(fighter.raw.attacks.map((a) => [a.id, a]));
  assert.deepEqual(fighter.raw.attacks.map((a) => a.id), ['longsword', 'javelin', 'longbow', 'dagger', 'blowgun']);
  // Versatile: the greater die in two hands. Thrown: the same arm as in the hand, and a range.
  assert.deepEqual([by.longsword.toHit, by.longsword.die, by.longsword.versatile, by.longsword.modifier, by.longsword.mastery], [3 + 2, '1d8', '1d10', 3, 'Sap']);
  assert.deepEqual([by.javelin.ability, by.javelin.toHit, by.javelin.range], ['str', 5, [30, 120]]);
  // A Ranged weapon goes by Dexterity; a Finesse one by the better of the two.
  assert.deepEqual([by.longbow.ability, by.longbow.toHit, by.longbow.range], ['dex', 2 + 2, [150, 600]]);
  assert.equal(by.dagger.ability, 'str');
  // In the file: an attack for each, a roll to hit and for damage for each, and the damage in two hands; a blowgun's 1 is a die of one side.
  const file = toCharacter(fighter);
  assert.deepEqual(file.attacks.map((a) => a.weapon), ['longsword', 'javelin', 'longbow', 'dagger', 'blowgun']);
  const dice = Object.fromEntries(file.rolls.map((roll) => [roll.id, roll.dice]));
  assert.deepEqual([dice['attack-longsword'], dice['damage-longsword'], dice['damage-longsword-two-hands'], dice['attack-longbow'], dice['damage-blowgun']], ['1d20+5', '1d8+3', '1d10+3', '1d20+4', '1d1+2']);
  assert.deepEqual(file.attacks[0].damage, { dice: '1d8', modifier: 3, type: 'slashing', versatile: '1d10' });
  // Heavy: Disadvantage on attack rolls with a Melee weapon under Strength 13, or a Ranged one under Dexterity 13.
  const weak = of('fighter', 1, { scores: '12.12.10.10.10.10', weapon: 'greatsword', carried: 'greatsword.longbow.rapier' }).raw.attacks;
  assert.deepEqual(weak.map((a) => a.unwieldy), [true, true, false]);
  assert.deepEqual(of('fighter', 1, { scores: '13.13.10.10.10.10', weapon: 'greatsword', carried: 'greatsword.longbow' }).raw.attacks.map((a) => a.unwieldy), [false, false]);
  // A Shield and a weapon for two hands are said not to go together.
  assert.match(of('fighter', 1, { weapon: 'greatsword', shield: 'shield' }).armor, /needs both hands/);
});

test('rules: left to the ring, what is worn and carried is what the starting equipment holds', () => {
  for (const cls of Object.keys(CLASSES)) for (const seed of [1, 2, 3, 4, 5, 6]) for (const lean of [{ brawn: 1 }, { grace: 1 }, { arcane: 1, sea: 0.5 }]) {
    const c = generate(lean, 1, seed, { class: cls });
    const said = `${cls} ${seed} ${JSON.stringify(lean)}: ${c.kit}`;
    assert.equal(c.raw.kit.length, 2, said);
    // (A monk's Unarmed Strike is an attack and no thing carried.)
    for (const attack of c.raw.attacks.filter((a) => a.id !== 'unarmed-strike')) assert.ok(c.raw.kit.join(', ').includes(attack.name), `${attack.name}: ${said}`);
    // Left to the ring, a tool chosen is not one the background gave already, and a mastery is of a weapon carried while there is one
    // unmastered (the accuracy pass, 2026-12-13: a monk's tool was the Acolyte's own, and every rogue had mastered a Hand Crossbow they had not).
    assert.equal(new Set(c.raw.tools).size, c.raw.tools.length, `a tool twice: ${said}`);
    if (cls === 'monk') assert.equal(c.raw.tools.length, 2, `${c.raw.tools}: ${said}`);
    const carried = c.raw.attacks.map((a) => a.id), mastered = c.chosen.mastery.split('.').filter(Boolean);
    const open = c.picks.find((pick) => pick.id === 'mastery')?.options.map((option) => option.id).filter((id) => carried.includes(id)) ?? [];
    assert.ok(mastered.every((id) => carried.includes(id)) || open.every((id) => mastered.includes(id)), `mastered ${mastered} carrying ${carried}: ${said}`);
    if (c.raw.armor) assert.ok(c.raw.kit[0].includes(c.raw.armor), said);
    assert.equal(c.raw.shield && !c.raw.kit[0].includes('Shield'), false, said);
    assert.ok(c.raw.armorTrained && c.raw.attacks.every((a) => a.trained), said);
  }
  // What is chosen besides is named beside it.
  assert.equal(of('fighter', 1, { armor: 'plate', kit: 'a' }).raw.kit[2], 'Besides, and not in the starting equipment: Plate Armor');
});

test('every weapon and armor has its picture, but the two the owner left out, and every picture listed is there', () => {
  // (The owner, 2026-12-10: none for the musket and the pistol.)
  assert.deepEqual(Object.keys(WEAPONS).filter((id) => !artOf('weapons', id)), ['musket', 'pistol']);
  assert.deepEqual(Object.keys(ARMOR).filter((id) => !artOf('armor', id)), ['none']);
  assert.ok(artOf('armor', 'shield'));
  for (const [kind, ids] of Object.entries(ART)) for (const id of ids) assert.ok(existsSync(new URL(`../${artOf(kind, id)}`, import.meta.url)), `${kind} ${id}`);
});

// Magic items: "Starting Equipment at Higher Levels" and "Magic Items A–Z", read on 2026-12-11.

test('rules: the magic items a character starts with above level 1, by the level', () => {
  const slots = (level) => of('fighter', level).picks.filter((pick) => /^(un)?common\d?$/.test(pick.id)).map((pick) => pick.id);
  assert.deepEqual(slots(1), []);
  for (const level of [2, 4]) assert.deepEqual(slots(level), ['common'], `level ${level}`);
  for (const level of [5, 10]) assert.deepEqual(slots(level), ['common', 'uncommon'], `level ${level}`);
  for (const level of [11, 16]) assert.deepEqual(slots(level), ['common', 'common2', 'uncommon', 'uncommon2', 'uncommon3'], `level ${level}`);
  for (const level of [17, 20]) assert.deepEqual(slots(level), ['common', 'common2', 'uncommon', 'uncommon2', 'uncommon3', 'uncommon4'], `level ${level}`);
  // Left to the ring, the first Uncommon one is a magic weapon (the owner, 2026-12-13), whoever it is and at every level that has one;
  // the SRD has no Common magic weapon, so there is none before level 5. A hand may still choose anything.
  for (const cls of Object.keys(CLASSES)) for (let level = 1; level <= 20; level++) for (let seed = 1; seed <= 12; seed++) {
    const made = generate({ brawn: 1 }, 1, seed, { class: cls }, level), said = `${cls} ${level}, seed ${seed}`;
    if (level < 5) assert.equal(made.chosen.uncommon, '', said);
    else assert.ok(RING_WEAPONS.includes(made.chosen.uncommon), `${said}: ${made.chosen.uncommon}`);
    assert.equal(made.raw.weapon.name.endsWith(', +1'), made.chosen.uncommon === 'weapon-1', said);
  }
  assert.deepEqual([...new Set(Array.from({ length: 40 }, (_, seed) => generate({ brawn: 1 }, 1, seed + 1, { class: 'fighter' }, 5).chosen.uncommon))].sort(), [...RING_WEAPONS].sort());
  // Left to the ring, one this character can attune to; one for somebody else may be had by hand, and is said to.
  for (let seed = 1; seed < 40; seed++) assert.notEqual(generate({ brawn: 1 }, 1, seed, { class: 'fighter' }, 10).chosen.uncommon, 'wand-of-web');
  assert.deepEqual(of('fighter', 10, { uncommon: 'wand-of-web' }).picks.find((pick) => pick.id === 'uncommon').wrong, ['wand-of-web']);
  assert.deepEqual(of('wizard', 10, { uncommon: 'wand-of-web' }).picks.find((pick) => pick.id === 'uncommon').wrong, []);
  // In the file: each with the SRD's words.
  const file = toCharacter(of('fighter', 10, { common: 'potion-of-healing', uncommon: 'cloak-of-protection' }));
  assert.deepEqual(file.magicItems.map((item) => [item.id, item.name, item.rarity, item.attunement]), [['potion-of-healing', 'Potion of Healing', 'common', false], ['cloak-of-protection', 'Cloak of Protection', 'uncommon', true]]);
  assert.equal(file.magicItems[1].description, 'You gain a +1 bonus to Armor Class and saving throws while you wear this cloak.');
  assert.equal(toCharacter(of('fighter', 1)).magicItems, undefined);
});

test('rules: the uses of features and traits are counters in the file, with the rest that brings them back, and their dice are rolls', () => {
  // Every number here from the class tables and the features' own words in the SRD, read 2026-12-13 (the accuracy pass: none of it was in a file).
  // [id, how many, the rest that brings all back, how many a Short Rest brings back where that is not all]
  // (A human soldier with Alert: nothing of the species, the background or a feat is counted or rolled.)
  const human = (cls, level, kept = {}) => of(cls, level, { species: 'human', background: 'soldier', feat: 'alert', ...kept });
  const counted = (c) => toCharacter(c).counters.filter((k) => !/-slots|^hit-dice/.test(k.id)).map((k) => [k.id, k.max, k.rest, ...(k.shortRest ? [k.shortRest] : [])]);
  const rolled = (c) => Object.fromEntries(toCharacter(c).rolls.filter((roll) => !/^(initiative|attack-|damage-|spell-attack|save-|skill-|check-|item-)/.test(roll.id)).map((roll) => [roll.id, `${roll.kind} ${roll.dice}`]));
  const once = (id) => [id, 1, 'long'];
  const plain = 'eldritch-mind.armor-of-shadows.devil-s-sight.fiendish-vigor.mask-of-many-faces.misty-visions.otherworldly-leap';
  const cases = [
    ['barbarian', 1, [['rage', 2, 'long', 1]], {}],
    ['barbarian', 3, [['rage', 3, 'long', 1]], { frenzy: 'damage 2d6' }],
    ['barbarian', 9, [['rage', 4, 'long', 1]], { frenzy: 'damage 3d6', 'brutal-strike': 'damage 1d10' }],
    ['barbarian', 17, [['rage', 6, 'long', 1]], { frenzy: 'damage 4d6', 'brutal-strike': 'damage 2d10' }],
    ['cleric', 1, [], {}],
    ['cleric', 2, [['channel-divinity', 2, 'long', 1]], { 'divine-spark': 'other 1d8' }],
    ['cleric', 6, [['channel-divinity', 3, 'long', 1]], { 'sear-undead': 'damage 1d8', 'divine-spark': 'other 1d8' }],
    ['cleric', 10, [['channel-divinity', 3, 'long', 1], once('divine-intervention')], { 'sear-undead': 'damage 1d8', 'divine-spark': 'other 2d8' }],
    ['druid', 1, [], {}],
    ['druid', 2, [['wild-shape', 2, 'long', 1]], {}],
    ['druid', 3, [['wild-shape', 2, 'long', 1]], { 'lands-aid': 'other 2d6' }],
    ['druid', 6, [['wild-shape', 3, 'long', 1], ['wild-resurgence', 1, 'long'], once('natural-recovery'), once('natural-recovery-spell')], { 'lands-aid': 'other 2d6' }],
    ['druid', 10, [['wild-shape', 3, 'long', 1], ['wild-resurgence', 1, 'long'], once('natural-recovery'), once('natural-recovery-spell')], { 'lands-aid': 'other 3d6' }],
    ['fighter', 1, [['second-wind', 2, 'long', 1]], { 'second-wind': 'other 1d10+1' }],
    ['fighter', 2, [['second-wind', 2, 'long', 1], ['action-surge', 1, 'short']], { 'second-wind': 'other 1d10+2', 'tactical-mind': 'other 1d10' }],
    ['fighter', 4, [['second-wind', 3, 'long', 1], ['action-surge', 1, 'short']], { 'second-wind': 'other 1d10+4', 'tactical-mind': 'other 1d10' }],
    ['fighter', 10, [['second-wind', 4, 'long', 1], ['action-surge', 1, 'short'], ['indomitable', 1, 'long']], { 'second-wind': 'other 1d10+10', 'tactical-mind': 'other 1d10' }],
    ['fighter', 17, [['second-wind', 4, 'long', 1], ['action-surge', 2, 'short'], ['indomitable', 3, 'long']], { 'second-wind': 'other 1d10+17', 'tactical-mind': 'other 1d10' }],
    ['paladin', 1, [['lay-on-hands', 5, 'long']], {}],
    ['paladin', 3, [['channel-divinity', 2, 'long', 1], ['lay-on-hands', 15, 'long'], once('divine-smite')], {}],
    ['paladin', 11, [['channel-divinity', 3, 'long', 1], ['lay-on-hands', 55, 'long'], once('divine-smite'), once('find-steed')], {}],
    ['ranger', 1, [['favored-enemy', 2, 'long']], {}],
    ['ranger', 5, [['favored-enemy', 3, 'long']], { 'colossus-slayer': 'damage 1d8' }],
    ['ranger', 9, [['favored-enemy', 4, 'long']], { 'colossus-slayer': 'damage 1d8' }],
    ['rogue', 1, [], { 'sneak-attack': 'damage 1d6' }],
    ['rogue', 3, [], { 'sneak-attack': 'damage 2d6' }],
    ['rogue', 10, [], { 'sneak-attack': 'damage 5d6' }],
    ['sorcerer', 1, [['innate-sorcery', 2, 'long']], {}],
    ['sorcerer', 2, [['innate-sorcery', 2, 'long'], ['sorcery-points', 2, 'long']], {}],
    ['sorcerer', 10, [['innate-sorcery', 2, 'long'], ['sorcery-points', 10, 'long'], once('sorcerous-restoration')], {}],
    ['warlock', 1, [], {}],
    ['warlock', 5, [once('magical-cunning')], {}],
    ['wizard', 5, [once('arcane-recovery')], {}],
  ];
  for (const [cls, level, counters, rolls] of cases) {
    // (A cleric and a druid here are those who cast, not strike: the strike's dice are below.)
    const c = human(cls, level, cls === 'ranger' ? { prey: 'colossus' } : cls === 'warlock' ? { invocations: plain.split('.').slice(0, level === 1 ? 1 : 5).join('.') } : cls === 'cleric' ? { strikes: 'potent' } : cls === 'druid' ? { fury: 'potent' } : {});
    assert.deepEqual(counted(c), counters, `${cls} ${level}: counters`);
    assert.deepEqual(rolled(c), rolls, `${cls} ${level}: rolls`);
  }
  // Those that go by an ability: a bard's Inspiration (Charisma, once at least; a Short Rest from level 5) and its die;
  // a monk's Focus Points, Uncanny Metabolism (the Martial Arts die and the level), Deflect Attacks (1d10, Dexterity and the level)
  // and Wholeness of Body (Wisdom; the Martial Arts die and Wisdom).
  for (const [level, rest, die] of [[1, 'long', '1d6'], [4, 'long', '1d6'], [5, 'short', '1d8'], [10, 'short', '1d10']]) {
    const bard = human('bard', level, { scores: '8.14.12.10.10.16' });
    assert.deepEqual([counted(bard), rolled(bard)], [[['bardic-inspiration', Math.max(1, bard.raw.mods.cha), rest]], { 'bardic-inspiration': `other ${die}` }], `bard ${level}`);
  }
  assert.deepEqual(counted(human('bard', 1, { scores: '15.14.12.10.10.8' }))[0][1], 1, 'once at least');
  const monk = (level) => human('monk', level, { scores: '10.16.12.10.16.8' }), added = (n) => (n > 0 ? `+${n}` : n < 0 ? `${n}` : '');
  assert.deepEqual([counted(monk(1)), rolled(monk(1))], [[], {}]);
  assert.deepEqual(counted(monk(2)), [['focus-points', 2, 'short'], once('uncanny-metabolism')]);
  assert.deepEqual(rolled(monk(3)), { 'deflect-attacks': `other 1d10${added(monk(3).raw.mods.dex + 3)}`, 'uncanny-metabolism': 'other 1d6+3' });
  const six = monk(6);
  assert.deepEqual(counted(six), [['focus-points', 6, 'short'], ['wholeness-of-body', Math.max(1, six.raw.mods.wis), 'long'], once('uncanny-metabolism')]);
  assert.deepEqual([rolled(six)['wholeness-of-body'], rolled(six)['uncanny-metabolism']], [`other 1d8${added(six.raw.mods.wis)}`, 'other 1d8+6']);
  const ten = human('ranger', 10, { scores: '10.16.12.10.16.8', prey: 'horde' });
  assert.deepEqual([counted(ten), rolled(ten)], [[['favored-enemy', 4, 'long'], ['tireless', Math.max(1, ten.raw.mods.wis), 'long']], { tireless: `other 1d8${added(ten.raw.mods.wis)}` }]);
  // A warlock's: Dark One's Own Luck from level 6 (Charisma, once at least; 1d10), Contact Patron from 9; and what three invocations give:
  // Eldritch Smite (a d8 and one for each level of the slot, which at level 9 is 5), Lifedrinker's 1d6, Gift of the Depths' one Water Breathing.
  const nine = human('warlock', 9, { scores: '8.14.12.10.10.16', invocations: 'pact-of-the-blade.eldritch-smite.lifedrinker.gift-of-the-depths.eldritch-mind.devil-s-sight' });
  assert.deepEqual(counted(nine), [once('magical-cunning'), ['dark-ones-own-luck', Math.max(1, nine.raw.mods.cha), 'long'], once('contact-patron'), once('gift-of-the-depths')]);
  assert.deepEqual(rolled(nine), { 'dark-ones-own-luck': 'other 1d10', 'eldritch-smite': 'damage 6d8', lifedrinker: 'damage 1d6' });
  // A species' traits, on a rogue: as many as the Proficiency Bonus. An orc's rush comes back on a Short Rest; a dragonborn's breath is 1d10,
  // and 2d10 from level 5, when Draconic Flight comes; a goliath's Large Form at 5; and a giant's gift that is rolled for.
  const rogue = (species, level, kept = {}) => of('rogue', level, { species, background: 'soldier', ...kept });
  assert.deepEqual(counted(rogue('dwarf', 5)), [['stonecunning', 3, 'long']]);
  assert.deepEqual(counted(rogue('orc', 1)), [['adrenaline-rush', 2, 'short'], once('relentless-endurance')]);
  assert.deepEqual([counted(rogue('goliath', 4, { gift: 'stone' })), counted(rogue('goliath', 9, { gift: 'stone' }))], [[['giant-ancestry', 2, 'long']], [['giant-ancestry', 4, 'long'], once('large-form')]]);
  assert.equal(toCharacter(rogue('goliath', 9, { gift: 'stone' })).counters.find((k) => k.id === 'giant-ancestry').name, 'Stone’s Endurance (Stone Giant)');
  const stone = rogue('goliath', 1, { gift: 'stone' });
  assert.equal(rolled(stone)['giant-ancestry'], `other 1d12${added(stone.raw.mods.con)}`);
  assert.deepEqual(['fire', 'frost', 'storm', 'hill', 'cloud'].map((gift) => rolled(rogue('goliath', 1, { gift }))['giant-ancestry']), ['damage 1d10', 'damage 1d6', 'damage 1d8', undefined, undefined]);
  assert.deepEqual([counted(rogue('dragonborn', 4, { ancestry: 'red' })), rolled(rogue('dragonborn', 4, { ancestry: 'red' }))], [[['breath-weapon', 2, 'long']], { 'sneak-attack': 'damage 2d6', 'breath-weapon': 'damage 1d10' }]);
  assert.deepEqual([counted(rogue('dragonborn', 5, { ancestry: 'red' })), rolled(rogue('dragonborn', 5, { ancestry: 'red' }))['breath-weapon'], toCharacter(rogue('dragonborn', 5, { ancestry: 'red' })).rolls.find((roll) => roll.id === 'breath-weapon').name],
    [[['breath-weapon', 3, 'long'], once('draconic-flight')], 'damage 2d10', 'Breath Weapon (Fire)']);
  // Spells cast without a slot, once between Long Rests: a lineage's at levels 3 and 5, named for the spell; a Forest Gnome's Speak
  // with Animals as often as the Proficiency Bonus; the level 1 spell of each Magic Initiate (an acolyte's is the Cleric's).
  const names = (c) => toCharacter(c).counters.filter((k) => !/-slots|^hit-dice/.test(k.id)).map((k) => [k.id, k.name, k.max]);
  assert.deepEqual([names(rogue('elf', 2, { lineage: 'drow' })), names(rogue('elf', 3, { lineage: 'drow' })), names(rogue('elf', 5, { lineage: 'drow' }))],
    [[], [['lineage-spell-3', 'Faerie Fire (Drow)', 1]], [['lineage-spell-3', 'Faerie Fire (Drow)', 1], ['lineage-spell-5', 'Darkness (Drow)', 1]]]);
  assert.deepEqual(names(rogue('tiefling', 5, { lineage: 'infernal' })), [['lineage-spell-3', 'Hellish Rebuke (Infernal)', 1], ['lineage-spell-5', 'Darkness (Infernal)', 1]]);
  assert.deepEqual([names(rogue('gnome', 5, { lineage: 'forest' })), names(rogue('gnome', 5, { lineage: 'rock' }))], [[['speak-with-animals', 'Speak with Animals (Forest Gnome)', 3]], []]);
  const acolyte = of('rogue', 1, { species: 'halfling', background: 'acolyte' }), initiate = acolyte.extras.find((extra) => extra.source === 'Magic Initiate (Cleric)').spells.find((id) => SPELLS[id].level === 1);
  assert.deepEqual(names(acolyte), [['magic-initiate-cleric', `${SPELLS[initiate].name} (Magic Initiate)`, 1]]);
  // The slots and the Hit Point Dice say their rest too: a warlock's on a Short Rest.
  assert.deepEqual(toCharacter(human('warlock', 5)).counters.slice(0, 2).map((k) => [k.id, k.rest]), [['pact-slots', 'short'], ['hit-dice-d8', 'long']]);
  // A cleric and a druid who strike with a weapon (level 7): the dice of the strike.
  assert.equal(rolled(human('cleric', 7, { strikes: 'divine' }))['divine-strike'], 'damage 1d8');
  assert.equal(rolled(human('druid', 7, { fury: 'primal' }))['primal-strike'], 'damage 1d8');
});

test('rules: what a feature comes to that is neither counted nor rolled is a number in the file, by name', () => {
  // Read from the SRD 2026-12-13: a save DC is 8, the ability's modifier and the Proficiency Bonus.
  const human = (cls, level, kept = {}) => of(cls, level, { species: 'human', background: 'soldier', feat: 'alert', scores: '14.14.14.10.14.14', ...kept });
  const numbers = (c) => Object.fromEntries((toCharacter(c).numbers ?? []).map((n) => [n.id, n.value]));
  const dc = (c, ability) => String(8 + c.raw.mods[ability] + c.raw.proficiency);
  assert.deepEqual(numbers(human('barbarian', 1)), { rage: '+2' });
  assert.deepEqual(numbers(human('barbarian', 9)), { attacks: '2', rage: '+3' });
  assert.deepEqual(numbers(human('fighter', 2)), {});
  assert.deepEqual(numbers(human('fighter', 9)), { attacks: '2', 'critical-hit': 'on a 19 or 20', indomitable: '+9 to the roll made again' });
  const monk = human('monk', 5), rogue = human('rogue', 5);
  // (Slow Fall, from monk level 4: "five times your Monk level".)
  assert.deepEqual(numbers(monk), { attacks: '2', 'slow-fall': '25 less damage from a fall', 'focus-points': dc(monk, 'wis') });
  assert.deepEqual([numbers(human('rogue', 4)), numbers(rogue)], [{}, { 'cunning-strike': dc(rogue, 'dex') }]);
  assert.deepEqual(numbers(human('cleric', 3)), { 'preserve-life': '15 Hit Points to restore' });
  const paladin = human('paladin', 6);
  assert.deepEqual(numbers(paladin), { attacks: '2', 'aura-of-protection': `+${paladin.raw.mods.cha} to saving throws, theirs and their allies’ within 10 feet` });
  const warlock = human('warlock', 5);
  assert.deepEqual(numbers(warlock), { 'dark-ones-blessing': `${warlock.raw.mods.cha + 5} Temporary Hit Points`, 'magical-cunning': '1 Pact Magic slot won back' });
  assert.equal(numbers(human('warlock', 11))['magical-cunning'], '2 Pact Magic slots won back');
  assert.deepEqual(numbers(human('wizard', 1)), { 'arcane-recovery': 'spell slots worth 1 level in all, none of level 6 or more' });
  assert.equal(numbers(human('wizard', 5))['arcane-recovery'], 'spell slots worth 3 levels in all, none of level 6 or more');
  assert.equal(numbers(human('druid', 6))['natural-recovery'], 'spell slots worth 3 levels in all, none of level 6 or more');
  assert.equal(numbers(human('sorcerer', 5))['sorcerous-restoration'], '2 Sorcery Points won back');
  const dragon = of('rogue', 1, { species: 'dragonborn', background: 'soldier', ancestry: 'red' });
  assert.deepEqual(numbers(dragon), { 'breath-weapon': `Dexterity, DC ${dc(dragon, 'con')}` });
  assert.deepEqual(numbers(of('rogue', 5, { species: 'orc', background: 'soldier' }))['adrenaline-rush'], '3 Temporary Hit Points');
  // One with nothing of the kind has no list at all.
  assert.equal(toCharacter(human('rogue', 1)).numbers, undefined);
});

test('rules: the dice of a magic item that is used are the SRD\'s own, and are a roll in the file', () => {
  // The table session, 2026-12-13: a Potion of Healing's 2d4+2 was only in its words, and nothing to press.
  for (const [id, { dice, plus }] of Object.entries(ITEM_ROLLS)) {
    const spaced = dice.replace('+', ' + ');
    assert.ok(`${ITEMS[id].text} ${ITEMS[id].more ?? ''}`.includes(spaced), `${id}: ${spaced} is not in the SRD's words for it`);
    const slot = ITEMS[id].rarity === 'common' ? 'common' : 'uncommon';
    const c = of('fighter', 5, { scores: '14.16.14.10.10.10', [slot]: id }), roll = toCharacter(c).rolls.find((each) => each.id === `item-${id}`);
    assert.deepEqual([roll.name, roll.kind, roll.dice], [ITEMS[id].name, 'other', plus ? `${dice}+${c.raw.mods[plus]}` : dice], id);
  }
  // Two of one potion are one roll; an item that is not rolled for has none.
  const two = toCharacter(of('fighter', 11, { common: 'potion-of-healing', common2: 'potion-of-healing', uncommon: 'bag-of-holding', uncommon2: 'bag-of-holding', uncommon3: 'bag-of-holding' }));
  assert.deepEqual(two.rolls.filter((roll) => roll.id.startsWith('item-')).map((roll) => roll.id), ['item-potion-of-healing']);
});

test('rules: a magic weapon that may be any weapon is the one in hand, and says so: in its own name, by `weapon`, and in the attack\'s name', () => {
  // The table session, 2026-12-13: a Weapon of Warning showed on no attack, and neither item said which weapon it was.
  const base = { weapon: 'longsword', carried: 'longsword.longbow', common: 'potion-of-healing' };
  const item = (uncommon) => { const file = toCharacter(of('fighter', 5, { ...base, uncommon })); return [file.magicItems[1].name, file.magicItems[1].weapon, file.attacks[0].name, file.attacks[1].name, file.rolls[1].name]; };
  assert.deepEqual(item('weapon-1'), ['Longsword, +1', 'longsword', 'Longsword, +1', 'Longbow', 'Longsword, +1']);
  assert.deepEqual(item('weapon-of-warning'), ['Longsword of Warning', 'longsword', 'Longsword of Warning', 'Longbow', 'Longsword of Warning']);
  assert.deepEqual(item('bag-of-holding').slice(0, 3), ['Bag of Holding', undefined, 'Longsword']);
  // A Weapon of Warning adds to no number.
  const plain = of('fighter', 5, { ...base, uncommon: 'bag-of-holding' }).raw.weapon, warned = of('fighter', 5, { ...base, uncommon: 'weapon-of-warning' }).raw.weapon;
  assert.deepEqual([warned.toHit, warned.modifier], [plain.toHit, plain.modifier]);
});

test('rules: what a magic item adds to the numbers', () => {
  const base = { scores: '14.14.14.10.10.10', weapon: 'longsword', carried: 'longsword.longbow', armor: 'chainMail', shield: 'shield', style: 'archery', common: 'potion-of-healing' };
  const fighter = (uncommon) => of('fighter', 5, { ...base, uncommon });
  const plain = fighter('bag-of-holding').raw;
  const dice = (c) => Object.fromEntries(toCharacter(c).rolls.map((roll) => [roll.id, roll.dice]));
  // A +1 weapon is the one in hand: 1 more to hit and for damage, and so named.
  const sword = fighter('weapon-1');
  assert.deepEqual([sword.raw.weapon.name, sword.raw.weapon.toHit - plain.weapon.toHit, sword.raw.weapon.modifier - plain.weapon.modifier], ['Longsword, +1', 1, 1]);
  assert.deepEqual([sword.raw.attacks[1].toHit, sword.raw.attacks[1].modifier], [plain.attacks[1].toHit, plain.attacks[1].modifier]);
  // (Strength 16 by level 5, with the improvement of level 4: +3, the Proficiency Bonus of 3, and the weapon's 1.)
  assert.deepEqual([dice(sword)['attack-longsword'], dice(sword)['damage-longsword'], dice(sword)['damage-longsword-two-hands']], ['1d20+7', '1d8+4', '1d10+4']);
  // A +1 Shield: 1 more Armor Class than the Shield's own 2. A Cloak of Protection: 1 more Armor Class and 1 more to every saving throw.
  assert.equal(fighter('shield-1').raw.armorClass, plain.armorClass + 1);
  assert.equal(of('fighter', 5, { ...base, shield: 'none', uncommon: 'shield-1' }).raw.armorClass, plain.armorClass - 2);
  const cloak = fighter('cloak-of-protection');
  assert.equal(cloak.raw.armorClass, plain.armorClass + 1);
  const added = (roll) => Number(/[+-]\d+$/.exec(roll)?.[0] ?? 0);
  for (const save of ['save-str', 'save-wis', 'save-int']) assert.equal(added(dice(cloak)[save]), added(dice(fighter('bag-of-holding'))[save]) + 1, save);
  // Gauntlets of Ogre Power: Strength 19 where it was less, and nothing where it was more. A Headband of Intellect: Intelligence 19.
  assert.deepEqual([fighter('gauntlets-of-ogre-power').raw.scores.str, fighter('gauntlets-of-ogre-power').raw.weapon.toHit], [19, 4 + 3]);
  assert.equal(of('fighter', 5, { ...base, scores: '18.14.14.10.10.10', rises: 'str.str', uncommon: 'gauntlets-of-ogre-power' }).raw.scores.str, 20);
  assert.equal(fighter('headband-of-intellect').raw.scores.int, 19);
  // Bracers of Archery: 2 more damage with a Longbow or a Shortbow, and proficiency with them.
  assert.equal(fighter('bracers-of-archery').raw.attacks[1].modifier, plain.attacks[1].modifier + 2);
  assert.equal(of('wizard', 5, { weapon: 'longbow', uncommon: 'bracers-of-archery' }).raw.weapon.trained, true);
  // Mithral Armor: no Strength asked for, and no Disadvantage on Stealth.
  const weak = (uncommon) => of('paladin', 5, { scores: '8.10.14.10.10.15', armor: 'chainMail', uncommon });
  assert.deepEqual([weak('bag-of-holding').raw.speed, weak('mithral-armor').raw.speed], [20, 30]);
  assert.doesNotMatch(weak('mithral-armor').armor, /Stealth|Speed/);
  // A Wand of the War Mage, +1: 1 more to spell attack rolls.
  const mage = (uncommon) => of('wizard', 5, { uncommon }).spells.attackBonus;
  assert.equal(mage('wand-of-the-war-mage-1'), mage('bag-of-holding') + 1);
  // Boots of the Winterlands: Resistance to Cold damage.
  assert.ok(fighter('boots-of-the-winterlands').raw.resistances.includes('Cold'));
});

test('rules: from level 5 nothing is said of gear that is not in the starting equipment', () => {
  assert.match(of('fighter', 4, { armor: 'plate' }).kit, /not in the starting equipment: Plate Armor/);
  assert.doesNotMatch(of('fighter', 5, { armor: 'plate' }).kit, /not in the starting equipment/);
});

// Two classes. Read from the SRD's "Multiclassing" and each class's "As a Multiclass Character" on 2026-12-13.
// `also`: the second class and the level had in it; the level asked for is the two together.
const two = (cls, also, level, kept = {}) => of(cls, level, { also, ...kept });
const counter = (c, id) => toCharacter(c).counters.find((each) => each.id === id)?.max;

test('rules: two classes with Spellcasting share the Multiclass Spellcaster table, by every level of one kind and half, rounded up, of the other', () => {
  const TABLE = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
  const row = (c) => c.raw.slots.filter((n) => n > 0);
  for (let level = 2; level <= 20; level++) assert.deepEqual(row(two('bard', 'wizard.1', level)), TABLE[level - 1], `bard and wizard at ${level}`);
  // The SRD's own example: "a level 4 Ranger / level 3 Sorcerer ... you count as a level 5 character": four level 1 slots, three level 2, two level 3;
  // "you can prepare five level 1 Ranger spells, and you can prepare six Sorcerer spells of level 1 or 2 (as well as four Sorcerer cantrips)".
  const example = two('ranger', 'sorcerer.3', 7);
  assert.deepEqual(row(example), [4, 3, 2]);
  assert.deepEqual([example.spells.classId, example.spells.prepared.map((id) => SPELLS[id].level)], ['ranger', [1, 1, 1, 1, 1]]);
  assert.deepEqual([example.spells2.classId, example.spells2.prepared.length, Math.max(...example.spells2.prepared.map((id) => SPELLS[id].level)), example.spells2.cantrips.length], ['sorcerer', 6, 2, 4]);
  // Half, rounded up: a level 3 paladin counts as 2, and with one level of wizard as 3.
  assert.deepEqual(row(two('paladin', 'wizard.1', 4)), [4, 2]);
  // One class with Spellcasting keeps its own table's slots, whatever the other is.
  assert.deepEqual(row(two('wizard', 'fighter.1', 5)), [4, 3]);
  assert.deepEqual(row(two('fighter', 'paladin.2', 6)), [2]);
  // Each casts with its own ability: the file has the two, and the slots written once.
  const file = toCharacter(example);
  assert.deepEqual(file.spellcasting.slice(0, 2).map((from) => [from.source, from.ability, !!from.slots]), [['Ranger', 'wis', true], ['Sorcerer', 'cha', false]]);
});

test('rules: Pact Magic is beside the spell slots, each its own counters', () => {
  const c = two('cleric', 'warlock.2', 6), file = toCharacter(c);
  assert.deepEqual([c.raw.slots.filter((n) => n > 0), c.raw.pact, c.raw.pactSlots.filter((n) => n > 0)], [[4, 3], false, [2]]);
  assert.deepEqual(file.counters.filter((each) => /slots/.test(each.id)).map((each) => [each.id, each.max, each.rest]), [['spell-slots-1', 4, 'long'], ['spell-slots-2', 3, 'long'], ['pact-slots', 2, 'short']]);
  assert.deepEqual(file.spellcasting.filter((from) => from.slots).map((from) => [from.source, from.slotsAre]), [['Cleric', 'spell'], ['Warlock', 'pact']]);
});

test('rules: with two classes the Proficiency Bonus is by the whole level, and Hit Point Dice are each class\'s own', () => {
  // "If you are a level 3 Fighter / level 2 Rogue, you have the Proficiency Bonus of a level 5 character, which is +3."
  assert.equal(two('fighter', 'rogue.2', 5).raw.proficiency, 3);
  // "If you are a level 5 Fighter / level 5 Paladin, you have ten d10 Hit Dice ... a level 5 Cleric / level 5 Paladin ... five d8 Hit Dice and five d10".
  const dice = (c) => toCharacter(c).counters.filter((each) => each.id.startsWith('hit-dice-')).map((each) => [each.id, each.max]);
  assert.deepEqual(dice(two('fighter', 'paladin.5', 10)), [['hit-dice-d10', 10]]);
  assert.deepEqual(dice(two('cleric', 'paladin.5', 10)), [['hit-dice-d8', 5], ['hit-dice-d10', 5]]);
  // "You gain the level 1 Hit Points for a class only when your total character level is 1": a fighter 3 / wizard 2 with Constitution 14
  // has 10 + 2, then two levels of 6 + 2 and two of 4 + 2.
  assert.equal(two('fighter', 'wizard.2', 5).raw.hitPoints, 12 + 2 * 8 + 2 * 6);
  assert.equal(two('wizard', 'fighter.3', 5).raw.hitPoints, 8 + 6 + 3 * 8);
  // Rolled, each roll is of its own level's die: the first class's levels, then the second's.
  assert.deepEqual(two('fighter', 'wizard.2', 5, { hp: '10.10.6.7' }).hp.wrong, [7]);
});

test('rules: a second class gives only what its "As a Multiclass Character" says', () => {
  const wizard = { class: 'wizard', species: 'orc', background: 'acolyte', scores: '15.10.14.10.10.10', level: 5 };
  const made = (kept, level = 5) => generate({ brawn: 1 }, 1, 7, kept, level);
  // Fighter: Martial weapons, Light and Medium armor and Shields: not Heavy armor, and no saving throws.
  const fighting = made({ ...wizard, also: 'fighter.1', weapon: 'longsword', armor: 'half-plate' });
  assert.deepEqual([fighting.raw.weapon.trained, fighting.raw.armorTrained, fighting.raw.saves], [true, true, ['int', 'wis']]);
  assert.equal(made({ ...wizard, also: 'fighter.1', armor: 'plate' }).raw.armorTrained, false);
  assert.equal(made({ class: 'fighter', species: 'orc', background: 'acolyte', also: 'wizard.1', armor: 'plate' }).raw.armorTrained, true);
  // Barbarian: Martial weapons and Shields, no armor. Warlock: Light armor. Monk, sorcerer and wizard: nothing.
  assert.deepEqual([made({ ...wizard, also: 'barbarian.1', armor: 'leather' }).raw.armorTrained, made({ ...wizard, also: 'barbarian.1', weapon: 'greataxe' }).raw.weapon.trained], [false, true]);
  assert.deepEqual([made({ ...wizard, also: 'warlock.1', armor: 'leather' }).raw.armorTrained, made({ ...wizard, also: 'warlock.1', weapon: 'longsword' }).raw.weapon.trained], [true, false]);
  for (const none of ['monk', 'sorcerer']) assert.deepEqual([made({ ...wizard, also: `${none}.1`, armor: 'leather' }).raw.armorTrained, made({ ...wizard, also: `${none}.1`, weapon: 'longsword' }).raw.weapon.trained], [false, false], none);
  // A skill: one more for a bard (any), a ranger or a rogue (their own list); none for the others. A rogue's Thieves' Tools; a bard's one instrument.
  const places = (also) => made({ ...wizard, ...(also ? { also } : {}) }).skillChoice.allowed;
  assert.deepEqual(['bard.1', 'ranger.1', 'rogue.1', 'fighter.1', 'cleric.1'].map((also) => places(also) - places('')), [1, 1, 1, 0, 0]);
  assert.ok(made({ ...wizard, also: 'rogue.1' }).raw.tools.includes('Thieves’ Tools'));
  assert.equal(made({ ...wizard, also: 'bard.1' }).picks.find((pick) => pick.id === 'instruments').count, 1);
  assert.equal(made({ ...wizard, class: 'bard', also: 'wizard.1' }).picks.find((pick) => pick.id === 'instruments').count, 3);
});

test('rules: what a class gives comes by the level had in that class', () => {
  // Extra Attack at fighter 5, not at character level 5; and from two classes it is still two attacks.
  const attacks = (c) => c.raw.numbers.find((each) => each.id === 'attacks')?.value;
  assert.deepEqual([attacks(two('fighter', 'rogue.1', 5)), attacks(two('fighter', 'rogue.1', 6)), attacks(two('fighter', 'barbarian.5', 10))], [undefined, '2', '2']);
  // Sneak Attack by rogue levels, Second Wind's Hit Points by fighter levels, Rage by barbarian levels, Focus Points by monk levels.
  const c = two('fighter', 'rogue.3', 8), roll = (made, id) => toCharacter(made).rolls.find((each) => each.id === id)?.dice;
  assert.deepEqual([roll(c, 'sneak-attack'), roll(c, 'second-wind')], ['2d6', '1d10+5']);
  assert.deepEqual([counter(two('barbarian', 'monk.2', 6), 'rage'), counter(two('barbarian', 'monk.2', 6), 'focus-points')], [3, 2]);
  // A subclass at each class's own level 3; an Ability Score Improvement at each class's own level 4.
  assert.deepEqual(two('fighter', 'rogue.3', 5).raw.classes.map((each) => each.subclass), ['', 'Thief']);
  assert.deepEqual([two('fighter', 'rogue.3', 6).improvements.levels, two('fighter', 'rogue.4', 8).improvements.levels], [[], [4, 4]]);
  // A cantrip's damage and a dragonborn's breath are by the whole level; a subclass's spells by the class's.
  assert.deepEqual(two('cleric', 'fighter.2', 5).extras.find((extra) => extra.source === 'Life Domain').spells.length, 4);
});

test('rules: of two ways to work out Armor Class, the better; and a 13 is asked for in each class\'s Primary Ability', () => {
  // A barbarian (Constitution) who is a monk too (Wisdom), in no armor: 10, Dexterity and the better of the two.
  const con = of('barbarian', 2, { also: 'monk.1', scores: '10.14.16.10.12.10', armor: 'none', shield: 'none' }), wis = of('barbarian', 2, { also: 'monk.1', scores: '10.14.12.10.16.10', armor: 'none', shield: 'none' });
  assert.deepEqual([con.raw.armorClass, wis.raw.armorClass], [10 + 2 + 3, 10 + 2 + 3]);
  // (The background raises Intelligence by 2 at most here: 8 stays under 13.)
  // "A score of at least 13 in the primary ability of the new class and your current classes": said where it is not so, and the class is had all the same.
  const wrong = (cls, also, scores) => of(cls, 2, { also, scores }).multiclass.wrong.length;
  assert.deepEqual([wrong('fighter', 'wizard.1', '15.10.14.13.10.10'), wrong('fighter', 'wizard.1', '15.10.14.8.10.10'), wrong('fighter', 'wizard.1', '10.14.14.13.10.10'), wrong('fighter', 'wizard.1', '10.10.14.13.10.10')], [0, 1, 0, 1]);
  // A monk's and a paladin's are two abilities each.
  assert.equal(wrong('monk', 'paladin.1', '10.10.14.10.10.10'), 4);
  // A second class the same as the first, or at level 1, is no second class.
  assert.deepEqual([of('fighter', 5, { also: 'fighter.2' }).multiclass, of('fighter', 1, { also: 'wizard.1' }).multiclass], [null, null]);
  // One asked for at more levels than there are leaves the first class one.
  assert.deepEqual(of('fighter', 4, { also: 'wizard.9' }).raw.classes.map((each) => each.level), [1, 3]);
});

test('rules: a spell both classes\' subclasses give is had from each, with each class\'s own ability', () => {
  // A Fiend warlock and a druid of the Arid Land both have Burning Hands always prepared ("Druid Level 3: Blur, Burning Hands, Fire Bolt").
  const c = two('warlock', 'druid.3', 7, { land: 'arid' });
  const from = (source) => c.extras.find((extra) => extra.source.startsWith(source));
  assert.deepEqual([from('Fiend Patron').spells.includes('burning-hands'), from('Fiend Patron').abilityId], [true, 'cha']);
  assert.deepEqual([[...from('Circle of the Land').spells].sort(), from('Circle of the Land').abilityId, from('Circle of the Land').twice], [['blur', 'burning-hands', 'fire-bolt'], 'wis', ['burning-hands']]);
});

test('rules: a wizard\'s spellbook holds no more spells of a level than it could have gathered', () => {
  // "It starts with six level 1 Wizard spells"; two more a level, "of a level for which you have spell slots"; an Evoker's two Evocation
  // spells of level 2 or lower at level 3, and one more with each new level of slots. So at wizard 5: at least 8 of level 1 (the six,
  // and the two of level 2), and at most 3 of level 3 (the two of level 5, and the Savant's one).
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const c = generate({ arcane: 1 }, 1, seed, { class: 'wizard' }, 5), levels = [...c.spells.prepared, ...c.spells.book].map((id) => SPELLS[id].level);
    assert.equal(levels.length, 6 + 2 * 4 + 3, `seed ${seed}`);
    assert.ok(levels.filter((l) => l === 1).length >= 8 && levels.filter((l) => l === 3).length <= 3, `seed ${seed}: ${levels}`);
    // At wizard 2 every spell is of level 1; at 3 and 4, with the Savant's two, at most 4 and 6 of level 2.
    const at = (level) => { const made = generate({ arcane: 1 }, 1, seed, { class: 'wizard' }, level); return [...made.spells.prepared, ...made.spells.book].filter((id) => SPELLS[id].level === 2).length; };
    assert.ok(at(2) === 0 && at(3) <= 4 && at(4) <= 6, `seed ${seed}: ${at(2)}, ${at(3)}, ${at(4)}`);
  }
  // The same by the level in the class, for one with another class too.
  const two5 = two('cleric', 'wizard.5', 10), levels = [...two5.spells2.prepared, ...two5.spells2.book].map((id) => SPELLS[id].level);
  assert.ok(levels.filter((l) => l === 1).length >= 8 && levels.filter((l) => l >= 3).length <= 3, String(levels));
});

test('rules: a Thaumaturge who is a Magician too has each order\'s bonus to Arcana', () => {
  // Thaumaturge: "a bonus to your Intelligence (Arcana or Religion) checks. The bonus equals your Wisdom modifier (minimum of +1)"; Magician: the same to Arcana or Nature.
  const c = generate({}, 1, 7, { class: 'cleric', also: 'druid.1', species: 'orc', background: 'acolyte', order: 'thaumaturge.magician', scores: '10.10.10.10.14.10', raise: 'wis.cha' }, 3);
  const { mods, proficiency, skills, skillBonuses } = c.raw, has = (skill) => (skills.includes(skill) ? proficiency : 0);
  assert.equal(mods.wis, 3);
  assert.deepEqual([skillBonuses.Arcana, skillBonuses.Religion, skillBonuses.Nature], [mods.int + has('Arcana') + 6, mods.int + has('Religion') + 3, mods.int + has('Nature') + 3]);
});
