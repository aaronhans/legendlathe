import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLASSES, SPECIES } from '../src/srd.js';
import { generate } from '../src/make.js';
import { toCharacter, fileName, FORMAT, VERSION } from '../src/format.js';
import { wrong as wrongBy } from './schema.js';
import { SPELLS } from '../src/spells.js';
import { SPELL_TEXT } from '../src/spell-text.js';

const schema = JSON.parse(readFileSync(new URL('../docs/character.schema.json', import.meta.url), 'utf8'));
const wrong = (value, rule) => wrongBy(value, rule, schema);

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
  // The way back to its own page, where the tool is told its address; and what a tabletop rolls, already worked out.
  assert.deepEqual(toCharacter(generate({ grace: 1 }, 1, 7), undefined, 'https://example.test/#seed=7').madeWith, { tool: 'Legend Lathe', url: 'https://example.test/#seed=7' });
  assert.deepEqual(c.rolls.slice(0, 3).map((roll) => roll.kind), ['initiative', 'attack', 'damage']);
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
  // (After them come the uses of its features: a wizard's Arcane Recovery.)
  assert.deepEqual(c.counters.filter((k) => /-slots|^hit-dice/.test(k.id)), [
    { id: 'spell-slots-1', name: 'Level 1 spell slots', max: 4, current: 4, rest: 'long' },
    { id: 'spell-slots-2', name: 'Level 2 spell slots', max: 3, current: 3, rest: 'long' },
    { id: 'spell-slots-3', name: 'Level 3 spell slots', max: 2, current: 2, rest: 'long' },
    { id: 'hit-dice-d6', name: 'Hit Point Dice (d6)', max: 5, current: 5, rest: 'long' },
  ]);
  // A rest that is neither, or a Short Rest that brings back none, is not one by the schema.
  assert.ok(wrong({ ...c, counters: [{ id: 'x', name: 'X', max: 1, rest: 'nap' }] }, schema).length);
  assert.ok(wrong({ ...c, counters: [{ id: 'x', name: 'X', max: 1, rest: 'long', shortRest: 0 }] }, schema).length);
  // A warlock's slots are one counter, at their own level, and by another name.
  assert.deepEqual(toCharacter(generate({ arcane: 1 }, 1, 7, { class: 'warlock' }, 5)).counters[0], { id: 'pact-slots', name: 'Pact Magic slots (level 3)', max: 2, current: 2, rest: 'short' });
  // The schema holds what is counted to 0 or more, asks every counter for an id, and takes a kind of roll it has not heard of.
  assert.ok(wrong({ ...c, hitPoints: { max: 10, current: -1 } }, schema).length);
  assert.ok(wrong({ ...c, counters: [{ id: 'x', name: 'X', max: -1 }] }, schema).length);
  assert.ok(wrong({ ...c, counters: [{ name: 'X', max: 1 }] }, schema).length);
  assert.deepEqual(wrong({ ...c, rolls: [{ name: 'Hit Point Die', dice: '1d6+2', kind: 'healing' }] }, schema), []);
  assert.deepEqual(c.inPlay, { conditions: [], exhaustion: 0, heroicInspiration: true, deathSaves: { successes: 0, failures: 0 } });
  assert.equal(toCharacter(generate({ brawn: 1 }, 1, 7, { species: 'orc' })).inPlay.heroicInspiration, false);
  // A file from the middle of a game, and one with none of this, are both characters by the schema.
  const hurt = { ...c, hitPoints: { max: c.hitPoints.max, current: 3, temporary: 5 }, inPlay: { ...c.inPlay, conditions: ['Poisoned'], exhaustion: 2 } };
  assert.deepEqual(wrong(hurt, schema), []);
  const { inPlay: _p, rolls: _r, counters: _n, ...bare } = { ...c, hitPoints: { max: c.hitPoints.max } };
  assert.deepEqual(wrong(bare, schema), []);
  assert.ok(wrong({ ...c, hitPoints: { max: 10, current: 'low' } }, schema).length);
});

test('the example in format.html is what the code writes for its own recipe, and every key is described', async () => {
  const { blend, pulls, keepable, LIMIT } = await import('../src/make.js');
  const page = readFileSync(new URL('../format.html', import.meta.url), 'utf8');
  const text = page.split('<pre id="example-file"><code>')[1].split('</code></pre>')[0].replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const example = JSON.parse(text);
  assert.deepEqual(wrong(example, schema), []);
  const { ring, at, seed, level, ...kept } = example.madeWith.recipe;
  const [x, y] = at.split(',').map(Number);
  const made = generate(blend(ring.split('.'), pulls(x, y)), Math.hypot(x, y) / LIMIT, parseInt(seed, 16), keepable(kept), Number(level));
  assert.deepEqual(toCharacter(made, example.madeWith.recipe, undefined, SPELL_TEXT), example);
  // Every key of the schema, at the top and one step down, is named somewhere on the page.
  const words = page.split('<pre id="example-file">')[0];
  for (const [key, rule] of Object.entries(schema.properties)) {
    assert.ok(words.includes(`<code>${key}</code>`), key);
    for (const sub of Object.keys(rule.properties ?? rule.items?.properties ?? {})) assert.ok(words.includes(sub), `${key}.${sub}`);
  }
});

test('the example files are what the page saves for their links, and each is a character by the schema', async () => {
  const { examples } = await import('../scripts/make-examples.mjs');
  for (const [name, text] of examples()) {
    assert.equal(readFileSync(new URL(`../docs/examples/${name}`, import.meta.url), 'utf8'), text, `${name}: run node scripts/make-examples.mjs`);
    assert.deepEqual(wrong(JSON.parse(text), schema), [], name);
  }
});

test('every spell has its whole description: plain text that opens as the spell does and stops where it ends', () => {
  const letters = (text) => text.replace(/[^A-Za-z0-9]/g, '');
  assert.deepEqual(Object.keys(SPELL_TEXT).sort(), Object.keys(SPELLS).sort());
  for (const [id, text] of Object.entries(SPELL_TEXT)) {
    // The opening already on the page is the opening of the whole; where there is said to be more, there is.
    assert.ok(letters(text).startsWith(letters(SPELLS[id].gist).slice(0, 60)), `${id} does not open as its gist does`);
    assert.ok(text.length >= SPELLS[id].gist.length && (!SPELLS[id].more || text.length > SPELLS[id].gist.length + 5), `${id}: said to have more, and has not`);
    assert.ok(text.length <= 10_000 && !/[<>]|\n\n|^\s|\s$|  |-\s|System Reference|Rules Glossary|MOD SAVE/.test(text), `${id} is not clean`);
    for (const line of text.split('\n')) assert.ok(/^[A-Z0-9•“+]/.test(line), `${id}: a paragraph that begins oddly: ${line.slice(0, 40)}`);
  }
  // In a file where the text is given, and not where it is not.
  const made = generate({ arcane: 1 }, 1, 7, { class: 'wizard', species: 'elf' }, 5);
  const [first] = toCharacter(made, undefined, undefined, SPELL_TEXT).spellcasting[0].cantrips;
  assert.equal(first.description, SPELL_TEXT[first.id]);
  assert.equal('description' in toCharacter(made).spellcasting[0].cantrips[0], false);
});
