/**
 * The numbers, held to the book. Every figure expected here was read from the text of the
 * SRD 5.2.1 (the class tables, "Gaining a Level" and the features named) on 2026-12-05, not
 * from this code: if one of these fails, the code is wrong or the book has been misread.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../src/make.js';
import { SPELLS } from '../src/spells.js';

/** A character of a class at a level, with Constitution 14 and nothing that raises it: an orc acolyte whose Strength, the highest, takes the Ability Score Improvements. */
// (A cleric here is a Protector and a druid a Warden, the orders that add no cantrip, so that the class tables are met as they stand.)
const of = (cls, level, kept = {}) => generate({ brawn: 1 }, 1, 7, { class: cls, species: 'orc', background: 'acolyte', scores: '15.10.14.10.10.10', ...(cls === 'cleric' ? { order: 'protector' } : cls === 'druid' ? { order: 'warden' } : {}), ...kept }, level);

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

test('rules: starting equipment may be gold in its place', () => {
  assert.deepEqual(of('wizard', 1, { kit: 'b', pack: 'b' }).raw.kit, ['55 GP', '50 GP']);
  assert.equal(of('fighter', 1, { kit: 'c' }).raw.kit[0], '155 GP');
  assert.ok(of('fighter', 1, { kit: 'b' }).raw.kit[0].startsWith('Studded Leather Armor'));
  // Only a fighter has a C: for another it is not taken.
  assert.ok(of('wizard', 1, { kit: 'c' }).raw.kit[0].startsWith('2 Daggers'));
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
