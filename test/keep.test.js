/**
 * Reading a file and keeping a character: what must hold for any character at all, tried on many made-up ones.
 *   FUZZ=20000 npm test      many more;   a failure names its FUZZ_SEED
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEANINGS } from '../src/flavor.js';
import { CLASSES, SPECIES } from '../src/srd.js';
import { rng } from '../src/make.js';
import { START, make, recipe, serialize, parse } from '../src/state.js';
import { toCharacter } from '../src/format.js';
import { SPELL_TEXT } from '../src/spell-text.js';
import { readCharacter, remade, fresh, written, readable } from '../src/read.js';
import { keep } from '../keep/core.js';
import { createHandler } from '../keep/handler.js';
import { sheet, opening } from '../src/sheet.js';
import { arrival, knownTables, returnTo, PLACES } from '../src/arrive.js';

const RUNS = Math.max(20, Math.round((Number(process.env.FUZZ) || 400) / 10));
const FIRST = Number(process.env.FUZZ_SEED) || 1;
const schema = JSON.parse(readFileSync(new URL('../docs/character.schema.json', import.meta.url), 'utf8'));
const SITE = 'https://example.test/';

/** A store that is only a Map, and counts what is put in it. */
const store = () => { const kept = new Map(); return { kept, schema, texts: SPELL_TEXT, site: SITE, has: async (path) => kept.has(path), put: async (path, text) => { kept.set(path, text); } }; };
/** A state as a link might hold it: any ring position, seed, level, and a class and species as often as not. */
function anyState(rand) {
  const one = (list) => list[Math.floor(rand() * list.length)];
  const kept = { ...(rand() < 0.6 ? { class: one(Object.keys(CLASSES)) } : {}), ...(rand() < 0.5 ? { species: one(Object.keys(SPECIES)) } : {}), ...(rand() < 0.5 ? { name: one(['Pip', 'Ålva the Bold', 'Zed <b>']) } : {}) };
  return parse(String(new URLSearchParams({ ring: START.join('.'), at: `${(rand() - 0.5).toFixed(2)},${(rand() - 0.5).toFixed(2)}`, seed: Math.floor(rand() * 2 ** 32).toString(16), level: String(1 + Math.floor(rand() * 20)), ...kept })));
}
async function many(check) {
  for (let seed = FIRST; seed < FIRST + RUNS; seed++) {
    try { await check(rng(seed)); } catch (error) { error.message = `FUZZ_SEED=${seed} FUZZ=10: ${error.message}`; throw error; }
  }
}
const saved = (state) => JSON.parse(JSON.stringify(toCharacter(make(state), recipe(state), `${SITE}#${serialize(state)}`, SPELL_TEXT)));

test('fuzz: a file the page saves is read back whole, is known for what its recipe makes, and is kept at one address however it arrives', async () => {
  await many(async (rand) => {
    const state = anyState(rand), file = saved(state);
    const read = readCharacter(file, schema, SPELL_TEXT);
    assert.equal(read.wrong, undefined);
    // Nothing is lost in the reading: the same character, whatever the order of its keys.
    assert.deepEqual(read.character, file);
    assert.deepEqual(remade(read.character, schema, SPELL_TEXT)?.state, { ...state, held: [] });
    // By its recipe, as a whole file, or as that file in the middle of a game: one address, stored once, and stored fresh.
    const outside = store();
    const hurt = { ...file, hitPoints: { ...file.hitPoints, current: 0, temporary: 4 }, counters: file.counters.map((k) => ({ ...k, current: 0 })), inPlay: { ...file.inPlay, conditions: ['Prone'], exhaustion: 3 } };
    const answers = [await keep({ recipe: file.madeWith.recipe }, outside), await keep({ character: file }, outside), await keep({ character: hurt }, outside)];
    assert.deepEqual(answers.map((a) => a.status), [200, 200, 200]);
    assert.equal(new Set(answers.map((a) => a.path)).size, 1);
    assert.equal(outside.kept.size, 1);
    assert.match(answers[0].path, /^c\/[0-9a-f]{32}\/[a-z0-9-]+\.character\.json$/);
    const [text] = outside.kept.values();
    assert.deepEqual(JSON.parse(text), fresh(written(make(state), recipe(state), `${SITE}#${serialize(state)}`, schema, SPELL_TEXT)));
    assert.ok(text.length <= 256_000);
  });
});

test('fuzz: a file from anywhere is kept only as it was read: no key of its own, no words of its own for what is ours, nothing past the limits', async () => {
  await many(async (rand) => {
    const file = saved(anyState(rand));
    const long = 'x'.repeat(50_000);
    // A file changed by hand, with things added that are no part of the format, and a spell that is not of the SRD.
    const strange = {
      ...file, name: `${file.name} the Changed`, armorClass: file.armorClass + 1, secret: { anything: long }, __proto__: { polluted: true },
      features: [...file.features, long],
      rolls: [...file.rolls, { name: 'Nonsense', dice: '0d0' }, { name: 'Too many', dice: '500d20' }, { id: 'not an id!', name: 'Odd id', dice: '2d6+1' }],
      spellcasting: [...file.spellcasting.map((from) => ({ ...from, cantrips: from.cantrips.map((spell) => ({ ...spell, description: '<script>alert(1)</script>', extra: 1 })) })),
        { source: 'A book found', ability: 'int', attackBonus: 5, saveDC: 13, cantrips: [], prepared: [{ id: 'star-fall', name: 'Star Fall', level: 3, description: long }] }],
      madeWith: { ...file.madeWith, url: 'javascript:alert(1)' },
    };
    const outside = store();
    const answer = await keep({ character: strange }, outside);
    assert.equal(answer.status, 200);
    const kept = JSON.parse([...outside.kept.values()][0]);
    assert.equal('secret' in kept, false);
    assert.equal(kept.name, strange.name.slice(0, 200));
    assert.equal(kept.armorClass, file.armorClass + 1);
    assert.equal('url' in kept.madeWith, false);
    assert.equal(kept.features.at(-1).length, 200);
    assert.deepEqual(kept.rolls.slice(file.rolls.length), [{ name: 'Odd id', dice: '2d6+1' }]);
    for (const spell of kept.spellcasting.flatMap((from) => from.cantrips)) assert.deepEqual(spell, file.spellcasting.flatMap((from) => from.cantrips).find((each) => each.id === spell.id));
    assert.deepEqual(kept.spellcasting.at(-1).prepared, [{ id: 'star-fall', name: 'Star Fall', level: 3, description: long.slice(0, 10_000) }]);
    assert.ok(!JSON.stringify(kept).includes('<script>'));
    // It is no longer what its recipe makes, so it has an address of its own, and reading what was kept gives it back unchanged.
    assert.notEqual(answer.path, (await keep({ recipe: file.madeWith.recipe }, outside)).path);
    assert.deepEqual(readCharacter(kept, schema, SPELL_TEXT).character, kept);
  });
});

test('what is not a character is refused, and says why', async () => {
  const outside = store(), good = saved(parse(`ring=${START.join('.')}&at=0.1,0.2&seed=7&level=3&class=wizard`));
  const refused = async (body) => { const answer = await keep(body, outside); assert.equal(answer.status, 400, JSON.stringify(body).slice(0, 80)); assert.ok(answer.error); };
  for (const body of [null, 7, 'text', [], {}, { recipe: null }, { recipe: {} }, { recipe: { ring: 'no.such.things' } }, { character: null }, { character: [] }, { character: {} }]) await refused(body);
  await refused({ character: { ...good, format: 'something-else' } });
  await refused({ character: { ...good, version: '9.9' } });
  await refused({ character: { ...good, name: 7 } });
  await refused({ character: { ...good, hitPoints: { max: -5 } } });
  await refused({ character: { ...good, counters: [{ name: 'No id', max: 2 }] } });
  await refused({ character: { ...good, counters: [...good.counters, good.counters[0]] } });
  await refused({ character: { ...good, notes: 'x'.repeat(300_000) } });
  const { classes: _c, ...less } = good;
  await refused({ character: less });
  assert.equal(outside.kept.size, 0);
  // Dice as a roller reads them, and not otherwise.
  for (const dice of ['1d20', 'd20+5', '2d6+1d4-1', '100d1000+10000', '1d1+2']) assert.ok(readable(dice), dice);
  for (const dice of ['', '5', '0d6', 'd0', '101d6', '1d1001', '1d20+10001', '1d20 + 5', '1d20*2', '1d20+1+1+1+1+1+1+1+1', 7]) assert.equal(readable(dice), false, String(dice));
});

test('fuzz: the sheet is drawn from any character the reader gives, with every word of the file as words and never as markup', async () => {
  await many(async (rand) => {
    const file = saved(anyState(rand));
    const nasty = '<img src=x onerror=alert(1)>"&';
    const strange = { ...file, name: nasty, features: [...file.features, nasty], equipment: [nasty], languages: [nasty], counters: [...file.counters, { id: 'luck', name: nasty, max: 3 }],
      spellcasting: [...file.spellcasting, { source: nasty, ability: 'int', attackBonus: 5, saveDC: 13, cantrips: [], prepared: [{ id: 'not-ours', name: nasty, level: 1, school: nasty, description: `${nasty} It does a thing. `.repeat(40) }] }] };
    for (const character of [file, readCharacter(strange, schema, SPELL_TEXT).character]) {
      const html = sheet(character);
      assert.ok(!/<img|<script|onerror=alert\(1\)>/.test(html), 'markup from the file is in the sheet');
      assert.ok(html.includes('class="front"') && html.includes(character.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')));
      assert.equal(html.includes('class="spells-page"'), character.spellcasting.length > 0);
      for (const skill of Object.keys(character.skillModifiers)) assert.ok(html.includes(`<span>${skill}</span>`), skill);
      assert.equal((html.match(/<div class="box">/g) ?? []).length, 6);
    }
  });
  // A file with only what the format requires is a sheet too.
  const { rolls: _r, counters: _c, skillModifiers: _s, initiative: _i, senses: _n, resistances: _e, inPlay: _p, ...bare } = saved(parse(`ring=${START.join('.')}&at=0.1,0.2&seed=7&level=3&class=fighter`));
  assert.ok(sheet(readCharacter(bare, schema, SPELL_TEXT).character).includes('Athletics'));
  assert.deepEqual(opening('One. Two!  Three?\nFour.'), { said: 'One. Two! Three? Four.', more: false });
  assert.equal(opening('A sentence. '.repeat(100)).more, true);
});

test('fuzz: a table is gone back to only if it is exactly one that is known, and a character opens only at a place that is known', async () => {
  const known = ['https://table.example/', 'http://localhost:5174/'];
  await many(async (rand) => {
    const one = (list) => list[Math.floor(rand() * list.length)];
    const back = one([...known, 'https://table.example', 'https://table.example/x', 'https://evil.example/', 'https://table.example/@evil.example', 'javascript:alert(1)', '', '//table.example/']);
    const at = one([...PLACES, 'items', '', '<b>', 'LEVEL']);
    const said = arrival(`?${new URLSearchParams({ for: one(['table', 'table', 'map', '']), back, at })}`, known);
    if (said) {
      assert.ok(known.includes(said.back) && said.back === back);
      assert.equal(said.at, PLACES.includes(at) ? at : undefined);
      const there = new URL(returnTo(said.back, 'https://kept.example/c/1/a b.character.json?x=1&y=2#z'));
      assert.equal(there.origin + there.pathname, said.back);
      assert.deepEqual([...there.searchParams], [['add', 'https://kept.example/c/1/a b.character.json?x=1&y=2#z']]);
    } else assert.ok(!known.includes(back) || !new URLSearchParams(`for=${''}`).has('x'));
  });
  assert.equal(arrival('?back=https%3A%2F%2Ftable.example%2F', known), null);
  assert.equal(arrival('', known), null);
  // A developer's own table is known only to a site on a developer's machine.
  assert.deepEqual(knownTables([...known, 'nonsense'], 'legendlathe.example'), ['https://table.example/']);
  assert.deepEqual(knownTables(known, 'localhost'), known);
  assert.deepEqual(knownTables(known, '127.0.0.1'), known);
});

test('the keeping function answers a request as AWS hands it one: only to those who may ask, only to POST /keep, and never with more than it should', async () => {
  const outside = store();
  const handler = createHandler({ ...outside, kept: 'https://kept.example', mayAsk: ['https://lathe.example'] });
  const ask = (method, path, body, headers = { origin: 'https://lathe.example' }, more = {}) => handler({ rawPath: path, headers, body, isBase64Encoded: false, requestContext: { http: { method } }, ...more });
  const good = { recipe: saved(parse(`ring=${START.join('.')}&at=0.1,0.2&seed=7&level=3&class=bard&name=Pip`)).madeWith.recipe };

  const kept = await ask('POST', '/keep', JSON.stringify(good));
  assert.equal(kept.statusCode, 200);
  assert.match(JSON.parse(kept.body).url, /^https:\/\/kept\.example\/c\/[0-9a-f]{32}\/pip\.character\.json$/);
  assert.equal(kept.headers['access-control-allow-origin'], 'https://lathe.example');
  assert.equal(outside.kept.size, 1);
  // The same again, as AWS sometimes sends a body; and it is still one file.
  const again = await ask('POST', '/keep', Buffer.from(JSON.stringify(good)).toString('base64'), { origin: 'https://lathe.example' }, { isBase64Encoded: true });
  assert.equal(again.body, kept.body);
  assert.equal(outside.kept.size, 1);
  // A page elsewhere is answered, but not in a way its browser will let it read.
  const stranger = await ask('POST', '/keep', JSON.stringify(good), { origin: 'https://evil.example' });
  assert.equal('access-control-allow-origin' in stranger.headers, false);
  assert.deepEqual([(await ask('OPTIONS', '/keep')).statusCode, (await ask('GET', '/keep')).statusCode, (await ask('POST', '/other', '{}')).statusCode, (await ask('GET', '/')).statusCode], [204, 405, 404, 404]);
  assert.deepEqual([(await ask('POST', '/keep', 'not json')).statusCode, (await ask('POST', '/keep', '{}')).statusCode, (await ask('POST', '/keep', undefined)).statusCode, (await ask('POST', '/keep', JSON.stringify({ character: { notes: 'x'.repeat(400_000) } }))).statusCode], [400, 400, 400, 413]);
  // A request with nothing AWS would send is still answered.
  assert.equal((await handler({})).statusCode, 404);
  // If the store fails, the answer says so and no more.
  const broken = createHandler({ ...store(), kept: 'https://kept.example', mayAsk: [], has: async () => { throw new Error('the bucket is gone'); } });
  const was = console.error; console.error = () => {};
  try { assert.deepEqual(JSON.parse((await broken({ rawPath: '/keep', headers: {}, body: JSON.stringify(good), requestContext: { http: { method: 'POST' } } })).body), { error: 'it could not be kept' }); } finally { console.error = was; }
});
