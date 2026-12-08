import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, SPECIES, ALIGNMENTS } from '../src/srd.js';
import { BAG } from '../src/flavor.js';
import { LEANINGS, ALIGNMENT_LEAN } from '../src/flavor.js';
import { deal, pulls, blend, generate, keepable } from '../src/make.js';

const ring = deal(7, [], []);
const made = (level, kept = {}) => generate(blend(ring, pulls(0.3, -0.2)), 1, 7, kept, level);

test('the ring is eight different things from the bag', () => {
  assert.equal(new Set(ring).size, 8);
  for (const id of ring) assert.ok(BAG[id], id);
});

test('the same ring, point and seed make the same character', () => {
  assert.deepEqual(made(5), made(5));
});

test('every class and species makes a whole character at every level', () => {
  for (const cls of Object.keys(CLASSES)) for (const species of Object.keys(SPECIES)) for (let level = 1; level <= 20; level++) {
    const c = made(level, { class: cls, species });
    assert.equal(c.chosen.class, cls);
    assert.equal(c.chosen.species, species);
    assert.equal(c.level, level);
    assert.ok(c.name && c.hitPoints && c.armorClass, `${cls} ${species} ${level}`);
    assert.doesNotMatch(JSON.stringify(c), /undefined|NaN/, `${cls} ${species} ${level}`);
  }
});

test('an alignment is chosen by the leaning, and one kept by hand holds', () => {
  assert.deepEqual(Object.keys(ALIGNMENT_LEAN), Object.keys(ALIGNMENTS));
  assert.ok(ALIGNMENTS[made(1).chosen.alignment]);
  assert.equal(generate({ faith: 1 }, 1, 7).chosen.alignment, 'lg');
  // A bit of everything, as in the middle of the ring, is Neutral.
  assert.equal(generate(Object.fromEntries(LEANINGS.map((l) => [l, 1])), 0, 7).chosen.alignment, 'n');
  assert.equal(made(1, { alignment: 'ce' }).chosen.alignment, 'ce');
  assert.deepEqual(keepable({ alignment: 'ce' }), { alignment: 'ce' });
  assert.deepEqual(keepable({ alignment: 'nice' }), {});
  // It changes nothing else.
  const rest = ({ chosen: _c, alignmentGist: _g, raw, ...others }) => ({ ...others, raw: { ...raw, names: { ...raw.names, alignment: '' } } });
  assert.deepEqual(rest(made(5, { alignment: 'lg' })), rest(made(5, { alignment: 'ce' })));
});

test('no spell is listed twice, wherever the marker is', () => {
  for (const thing of Object.keys(BAG)) for (const cls of Object.keys(CLASSES)) for (const species of Object.keys(SPECIES)) for (const level of [1, 3, 5, 11, 20]) {
    const c = generate(BAG[thing].lean, 1, 7, { class: cls, species }, level);
    const all = [...(c.spells ? [...c.spells.cantrips, ...c.spells.prepared, ...c.spells.book] : []), ...c.extras.flatMap((e) => e.spells)];
    assert.equal(new Set(all).size, all.length, `${thing} ${cls} ${species} ${level}`);
  }
});

test('a spell kept by hand that is had anyway is said to be', () => {
  const first = generate({ faith: 1 }, 1, 7, { class: 'cleric', species: 'human' }, 1);
  assert.ok(first.chosen.spells.split('.').includes('bless'));
  assert.deepEqual(first.spells.twice, []);
  const later = generate({ faith: 1 }, 1, 7, { class: 'cleric', species: 'human', spells: first.chosen.spells }, 3);
  assert.deepEqual(later.spells.twice, ['bless']);
});

test('a lineage kept by hand holds for its own species only', () => {
  const tiefling = (kept = {}) => generate({ arcane: 1 }, 1, 7, { species: 'tiefling', class: 'fighter', ...kept }, 5);
  assert.deepEqual(tiefling().lineage.options.map((o) => o.id), ['abyssal', 'chthonic', 'infernal']);
  for (const id of ['abyssal', 'chthonic', 'infernal']) {
    const c = tiefling({ lineage: id });
    assert.equal(c.chosen.lineage, id);
    assert.equal(c.lineage.byHand, true);
  }
  assert.ok(tiefling({ lineage: 'abyssal' }).extras.some((e) => e.source === 'Fiendish Legacy: Abyssal' && e.spells.includes('hold-person')));
  // An elf's lineage means nothing to a tiefling, and nothing to a human, who has none.
  assert.equal(tiefling({ lineage: 'drow' }).chosen.lineage, tiefling().chosen.lineage);
  assert.equal(tiefling({ lineage: 'drow' }).lineage.byHand, false);
  assert.equal(generate({ arcane: 1 }, 1, 7, { species: 'human', lineage: 'drow' }, 5).lineage, null);
  assert.deepEqual(keepable({ lineage: 'drow' }), { lineage: 'drow' });
  assert.deepEqual(keepable({ lineage: 'sea' }), {});
});

test("the Magic Initiate feat's spells can be kept by hand", () => {
  const acolyte = (kept = {}, level = 1) => generate({ faith: 1 }, 1, 7, { species: 'dwarf', class: 'cleric', background: 'acolyte', ...kept }, level);
  const feat = (c) => c.extras.find((e) => e.list);
  const first = acolyte();
  assert.equal(feat(first).source, 'Magic Initiate (Cleric)');
  assert.equal(feat(first).byHand, false);
  assert.equal(first.chosen.initiate, feat(first).spells.join('.'));
  const mine = acolyte({ initiate: 'light.mending.command' });
  assert.deepEqual(feat(mine).spells, ['light', 'mending', 'command']);
  assert.equal(feat(mine).byHand, true);
  // The class does not choose what the feat has given.
  for (const id of ['light', 'mending', 'command']) assert.ok(![...mine.spells.cantrips, ...mine.spells.prepared].includes(id), id);
  // Chosen by hand in both places, or had from the subclass: said.
  assert.deepEqual(acolyte({ initiate: 'light.mending.command', spells: 'light.guidance.bless' }).spells.twice, ['light']);
  assert.deepEqual(feat(acolyte({ initiate: 'light.mending.bless' }, 3)).twice, ['bless']);
  // Spells not on the feat's list mean nothing to it; nor does any of this to someone without the feat.
  assert.equal(feat(acolyte({ initiate: 'fire-bolt.light.command' })).byHand, false);
  assert.equal(feat(generate({ brawn: 1 }, 1, 7, { species: 'orc', class: 'fighter', background: 'soldier', initiate: 'light.mending.command' })), undefined);
  assert.deepEqual(keepable({ initiate: 'light.fireball.nonsense' }), { initiate: 'light' });
});

test('ability scores set by hand are used as they are, and the background raises what is asked', () => {
  const soldier = (kept = {}, level = 1) => generate({ brawn: 1 }, 1, 7, { species: 'orc', class: 'fighter', background: 'soldier', ...kept }, level);
  const auto = soldier();
  assert.equal(auto.scoring.byHand, false);
  assert.equal(auto.scoring.array, true);
  assert.equal(auto.scoring.cost, 27);
  // Kept as they are on show, nothing changes.
  const { chosen: _c, scoring: _s, ...same } = soldier({ scores: auto.chosen.scores, raise: auto.chosen.raise });
  const { chosen: _d, scoring: _t, ...before } = auto;
  assert.deepEqual(same, before);
  // Strength first; two more to the first raised and one to the second.
  const mine = soldier({ scores: '15.14.13.12.10.8', raise: 'con.str' });
  assert.deepEqual(mine.abilities, { str: '16 (+3)', dex: '14 (+2)', con: '15 (+2)', int: '12 (+1)', wis: '10 (+0)', cha: '8 (−1)' });
  // A fighter's d10: 10 and Constitution at level 1.
  assert.equal(mine.hitPoints, '12');
  assert.equal(soldier({ scores: '15.14.13.12.10.8', raise: 'str.dex.con' }).abilities.con, '14 (+2)');
  // A raise the background cannot give means nothing to it.
  assert.equal(soldier({ raise: 'int.cha' }).scoring.raiseByHand, false);
  // Rolled scores are neither the array nor bought; point buy is counted.
  assert.equal(soldier({ scores: '18.16.9.8.7.3' }).scoring.cost, null);
  const bought = soldier({ scores: '15.15.15.8.8.8' }).scoring;
  assert.deepEqual([bought.array, bought.cost], [false, 27]);
  assert.deepEqual(keepable({ scores: '15.14.13.12.10.8', raise: 'str.con' }), { scores: '15.14.13.12.10.8', raise: 'str.con' });
  assert.deepEqual(keepable({ scores: '15.14.13.12.10', raise: 'str.str' }), {});
  assert.deepEqual(keepable({ scores: '19.14.13.12.10.8', raise: 'str.luck' }), {});
});

test('skills chosen by hand are had with the background\'s, and any there is no place for are said', () => {
  const sage = (kept = {}) => generate({ wits: 1 }, 1, 7, { species: 'elf', class: 'wizard', background: 'sage', ...kept });
  const auto = sage();
  // A wizard's two and an elf's one, besides Arcana and History.
  assert.deepEqual([auto.skillChoice.allowed, auto.skillChoice.own.length, auto.skillChoice.unplaced.length, auto.skillChoice.byHand], [3, 3, 0, false]);
  const mine = sage({ skills: 'insight.religion.perception' });
  assert.deepEqual(mine.raw.skills, ['Arcana', 'History', 'Insight', 'Perception', 'Religion']);
  assert.deepEqual(mine.skillChoice.unplaced, []);
  // Stealth is on neither a wizard's list nor an elf's.
  assert.deepEqual(sage({ skills: 'insight.religion.stealth' }).skillChoice.unplaced, ['Stealth']);
  // Survival can only be the elf's, so Perception has no place: a wizard has neither.
  assert.equal(sage({ skills: 'survival.perception.religion' }).skillChoice.unplaced.length, 1);
  // The background's own are not counted among those chosen.
  assert.deepEqual(sage({ skills: 'arcana.insight' }).skillChoice.own, ['Insight']);
  assert.deepEqual(keepable({ skills: 'stealth.swimming.stealth' }), { skills: 'stealth' });
});

test('a human\'s origin feat can be chosen by hand', () => {
  const human = (kept = {}) => generate({ brawn: 1 }, 1, 7, { species: 'human', class: 'fighter', background: 'soldier', ...kept });
  assert.equal(human().feat.byHand, false);
  assert.ok(human().chosen.feat);
  const skilled = human({ feat: 'skilled' });
  assert.equal(skilled.feats, 'Savage Attacker, Skilled');
  // A fighter's two, a human's one, and three for Skilled.
  assert.equal(skilled.skillChoice.allowed, 6);
  assert.equal(skilled.skillChoice.own.length, 6);
  assert.equal(human({ feat: 'magic-initiate-druid' }).extras.find((e) => e.list).source, 'Magic Initiate (Druid)');
  // The background's over again is said; so is a second Magic Initiate.
  assert.equal(human({ feat: 'savage-attacker' }).feat.again, true);
  assert.ok(human({ feat: 'magic-initiate-druid', background: 'sage' }).extras.some((extra) => extra.source === 'Magic Initiate (Druid)' && extra.spells.length === 3));
  // It means nothing to a species that gives no feat.
  assert.equal(generate({ brawn: 1 }, 1, 7, { species: 'orc', feat: 'skilled' }).feat, null);
  assert.deepEqual(keepable({ feat: 'lucky' }), {});
});

test('the page says what every species, class, background, lineage, feat and skill is', async () => {
  const { readFile } = await import('node:fs/promises');
  const { BACKGROUNDS, LINEAGES, ORIGIN_FEATS, SKILLS } = await import('../src/srd.js');
  const { skillId, featId } = await import('../src/make.js');
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const said = (part) => [...page.split(`id="about-${part}"`)[1].split('</dl>')[0].matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(said('species'), Object.keys(SPECIES).sort());
  assert.deepEqual(said('class'), Object.keys(CLASSES).sort());
  assert.deepEqual(said('background'), Object.keys(BACKGROUNDS).sort());
  assert.deepEqual(said('lineage'), Object.values(LINEAGES).flatMap((l) => Object.keys(l.choices)).sort());
  assert.deepEqual(said('feat'), ORIGIN_FEATS.map(featId).sort());
  const { BOONS } = await import('../src/srd.js');
  assert.deepEqual(said('boon'), Object.keys(BOONS).sort());
  const ticks = [...page.split('id="skill-pick"')[1].split('</ul>')[0].matchAll(/value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ticks, SKILLS.map(skillId));
});

test('every thing in the bag has a picture, and every picture a thing', async () => {
  const { PICTURES } = await import('../src/pictures.js');
  assert.deepEqual(Object.keys(PICTURES).sort(), Object.keys(BAG).sort());
});

test('standing at a thing, every class and every species can turn up', () => {
  const at = Object.values(BAG).map((thing) => generate(thing.lean, 1, 7).chosen);
  assert.deepEqual([...new Set(at.map((c) => c.class))].sort(), Object.keys(CLASSES).sort());
  assert.deepEqual([...new Set(at.map((c) => c.species))].sort(), Object.keys(SPECIES).sort());
});

test('the rows for the further choices in the page are what the script would write, and say what each thing is', async () => {
  const { readFile } = await import('node:fs/promises');
  const { withRows } = await import('../scripts/make-choices.mjs');
  const { CHOICE_TABLES } = await import('../src/make.js');
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(withRows(page), page, 'run: node scripts/make-choices.mjs');
  for (const id of Object.keys(CHOICE_TABLES)) assert.ok(page.includes(`id="pick-${id}"`) && page.includes(`id="p-${id}"`) && page.includes(`id="keep-${id}"`), id);
  // Every invocation, Metamagic option, dragon, giant's gift, order and Fighting Style has its words in the page.
  for (const id of ['invocations', 'metamagic', 'ancestry', 'gift', 'order', 'style', 'size']) {
    const said = [...page.split(`id="about-${id}"`)[1].split('</dl>')[0].matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(said, Object.keys(CHOICE_TABLES[id]).sort(), id);
  }
});
