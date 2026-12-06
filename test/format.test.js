import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLASSES, SPECIES } from '../src/srd.js';
import { generate } from '../src/make.js';
import { toCharacter, fileName, FORMAT, VERSION } from '../src/format.js';

const schema = JSON.parse(readFileSync(new URL('../docs/character.schema.json', import.meta.url), 'utf8'));

/** What is wrong with a value by a schema: only the few keywords the schema uses. Unknown keys pass. */
function wrong(value, rule, at = '$') {
  if (rule.$ref) return wrong(value, schema.$defs[rule.$ref.split('/').pop()], at);
  if ('const' in rule) return value === rule.const ? [] : [`${at} is not ${rule.const}`];
  if (rule.enum) return rule.enum.includes(value) ? [] : [`${at}: ${value} is not one of ${rule.enum}`];
  const type = Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;
  if (rule.type && rule.type !== type) return [`${at} is ${type}, not ${rule.type}`];
  if (type === 'array') return value.flatMap((item, i) => wrong(item, rule.items ?? {}, `${at}[${i}]`));
  if (type !== 'object') return [];
  return [
    ...(rule.required ?? []).filter((key) => !(key in value)).map((key) => `${at}.${key} is missing`),
    ...Object.entries(rule.properties ?? {}).flatMap(([key, sub]) => (key in value ? wrong(value[key], sub, `${at}.${key}`) : [])),
  ];
}

test('every class and species, at levels 1, 5 and 20, is a character by the schema', () => {
  for (const cls of Object.keys(CLASSES)) for (const species of Object.keys(SPECIES)) for (const level of [1, 5, 20]) {
    const character = toCharacter(generate({ arcane: 1, brawn: 0.5 }, 1, 7, { class: cls, species }, level));
    assert.deepEqual(wrong(character, schema), [], `${species} ${cls} ${level}`);
    // It is plain JSON: writing it out and reading it back loses nothing.
    assert.deepEqual(JSON.parse(JSON.stringify(character)), character);
  }
});

test('the schema catches a file that is not a character', () => {
  const good = toCharacter(generate({ brawn: 1 }, 1, 7));
  assert.ok(wrong({ ...good, format: 'something-else' }, schema).length);
  assert.ok(wrong({ ...good, name: 7 }, schema).length);
  const { classes: _c, ...less } = good;
  assert.ok(wrong(less, schema).length);
});

test('a character says what it is, and what a tabletop needs of it', () => {
  const c = toCharacter(generate({ grace: 1 }, 1, 7, { class: 'rogue', species: 'halfling', name: 'Pip' }, 3), { seed: '7' });
  assert.equal(c.format, FORMAT);
  assert.equal(c.version, VERSION);
  assert.equal(c.name, 'Pip');
  assert.equal(c.size, 'Small');
  assert.equal(c.species.name, 'Halfling');
  assert.deepEqual(c.classes.map((each) => [each.name, each.level, each.subclass]), [['Rogue', 3, 'Thief']]);
  assert.deepEqual(c.madeWith, { tool: 'Legend Lathe', recipe: { seed: '7' } });
  assert.equal(fileName(c), 'pip.character.json');
  assert.equal(fileName({ name: '!!!' }), 'character.json'.replace(/^/, 'character.'));
});

test('the numbers written down are the numbers on the sheet', () => {
  const made = generate({ arcane: 1, wits: 1 }, 1, 7, { class: 'wizard', species: 'elf', scores: '8.14.15.15.12.10', raise: 'int.con' }, 5);
  const c = toCharacter(made);
  assert.deepEqual(c.abilities.int, { name: 'Intelligence', score: 19, modifier: 4 });
  assert.equal(String(c.hitPoints.max), made.hitPoints);
  assert.equal(String(c.armorClass), made.armorClass);
  assert.equal(c.proficiencyBonus, 3);
  assert.deepEqual(c.proficiencies.savingThrows, ['int', 'wis']);
  const own = c.spellcasting[0];
  assert.deepEqual([own.source, own.ability, own.saveDC, own.attackBonus], ['Wizard', 'int', 15, 7]);
  assert.deepEqual(own.slots.slice(0, 3), [4, 3, 2]);
  assert.deepEqual(own.cantrips.map((s) => s.id), made.spells.cantrips);
  assert.ok(own.spellbook.length > 0);
  // Every spell from every source, none twice.
  const all = c.spellcasting.flatMap((s) => [...s.cantrips, ...s.prepared, ...(s.spellbook ?? [])].map((each) => each.id));
  assert.equal(new Set(all).size, all.length);
});

test('a character is written fresh from a Long Rest, with a place for all that changes in play', () => {
  const made = generate({ arcane: 1 }, 1, 7, { class: 'wizard', species: 'human' }, 5);
  const c = toCharacter(made);
  assert.deepEqual(c.hitPoints, { max: Number(made.hitPoints), current: Number(made.hitPoints), temporary: 0 });
  assert.equal(c.classes[0].hitDiceSpent, 0);
  assert.deepEqual(c.spellcasting[0].slotsSpent, c.spellcasting[0].slots.map(() => 0));
  assert.deepEqual(c.inPlay, { conditions: [], exhaustion: 0, heroicInspiration: true, deathSaves: { successes: 0, failures: 0 } });
  assert.equal(toCharacter(generate({ brawn: 1 }, 1, 7, { species: 'orc' })).inPlay.heroicInspiration, false);
  // A file from the middle of a game, and one with none of this, are both characters by the schema.
  const hurt = { ...c, hitPoints: { max: c.hitPoints.max, current: 3, temporary: 5 }, inPlay: { ...c.inPlay, conditions: ['Poisoned'], exhaustion: 2 } };
  assert.deepEqual(wrong(hurt, schema), []);
  const { inPlay: _p, ...bare } = { ...c, hitPoints: { max: c.hitPoints.max } };
  assert.deepEqual(wrong(bare, schema), []);
  assert.ok(wrong({ ...c, hitPoints: { max: 10, current: 'low' } }, schema).length);
});

test('the example in format.html is what the code writes for its own recipe, and every key is described', async () => {
  const { blend, pulls, keepable, LIMIT } = await import('../src/make.js');
  const page = readFileSync(new URL('../format.html', import.meta.url), 'utf8');
  const text = page.split('<pre id="example"><code>')[1].split('</code></pre>')[0].replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const example = JSON.parse(text);
  assert.deepEqual(wrong(example, schema), []);
  const { ring, at, seed, level, ...kept } = example.madeWith.recipe;
  const [x, y] = at.split(',').map(Number);
  const made = generate(blend(ring.split('.'), pulls(x, y)), Math.hypot(x, y) / LIMIT, parseInt(seed, 16), keepable(kept), Number(level));
  assert.deepEqual(toCharacter(made, example.madeWith.recipe), example);
  // Every key of the schema, at the top and one step down, is named somewhere on the page.
  const words = page.split('<pre id="example">')[0];
  for (const [key, rule] of Object.entries(schema.properties)) {
    assert.ok(words.includes(`<code>${key}</code>`), key);
    for (const sub of Object.keys(rule.properties ?? rule.items?.properties ?? {})) assert.ok(words.includes(sub), `${key}.${sub}`);
  }
});
