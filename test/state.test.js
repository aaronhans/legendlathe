/**
 * The page's state: the link there and back, and long made-up runs of everything a person
 * can do, with what must hold after every step. Seeds as in `fuzz.test.js`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ABILITIES, ARRAY, POINTS, BACKGROUNDS, SPECIES, CLASSES, ALIGNMENTS, WEAPONS, SKILLS } from '../src/srd.js';
import { BAG } from '../src/flavor.js';
import { rng, LIMIT, skillId, FEAT_CHOICES, CHOICE_TABLES } from '../src/make.js';
import { parse, serialize, make, step, added, follow, cost, within, START } from '../src/state.js';

const RUNS = Number(process.env.FUZZ) || 150;
const FIRST = Number(process.env.FUZZ_SEED) || 1;
const whole = (rand, below) => Math.floor(rand() * below);
const one = (rand, list) => list[whole(rand, list.length)];

test('a fresh page starts on the same ring with the marker somewhere it may be; a link gives its own state back', () => {
  const fresh = parse('', rng(3));
  assert.deepEqual(fresh.ring, START);
  assert.ok(Math.hypot(...fresh.at) <= LIMIT);
  assert.deepEqual([fresh.pass, fresh.plain, fresh.level, fresh.kept], [1, false, 1, {}]);
  const state = parse('ring=bow.brooch.moon.compass.herbs.pelt.key.lute&held=bow.nothing&at=0.10,-0.55&seed=2a&level=3&class=ranger&mode=plain&pass=2&junk=1');
  assert.deepEqual(state, { ring: ['bow', 'brooch', 'moon', 'compass', 'herbs', 'pelt', 'key', 'lute'], held: ['bow'], at: [0.1, -0.55], seed: 42, kept: { class: 'ranger' }, level: 3, plain: true, pass: 2 });
  assert.deepEqual(parse(serialize(state)), state);
  // Nonsense is a fresh page, not an error; and the marker is never further out than it may go.
  assert.deepEqual(parse('ring=a.b&at=x&seed=zz&level=99&pass=7', rng(3)).level, 20);
  assert.ok(Math.hypot(...parse(`ring=${START.join('.')}&at=5,5`).at) <= LIMIT);
  for (const [x, y] of [[3, 4], [-0.82, 0], [0.58, 0.58], [0.123456, -0.2]]) assert.ok(Math.hypot(...within(x, y)) <= LIMIT, `${x},${y}`);
});

test('what the background adds follows the one that is set, and is always two, one and none, or one each', () => {
  const three = ['str', 'dex', 'con'];
  assert.deepEqual(added('str.con'), { str: 2, con: 1 });
  assert.deepEqual(added('str.dex.con'), { str: 1, dex: 1, con: 1 });
  for (const start of ['str.dex', 'dex.con', 'con.str', 'str.dex.con']) for (const ability of three) for (const to of [0, 1, 2]) {
    const after = added(follow(added(start), three, ability, to));
    assert.equal(after[ability] ?? 0, to, `${start}: ${ability} to ${to}`);
    assert.deepEqual(three.map((a) => after[a] ?? 0).sort().join(''), to === 1 && Object.keys(after).length === 3 ? '111' : '012', `${start}: ${ability} to ${to}`);
  }
});

/** Something a person might do next, in any state. */
function anything(rand, state) {
  const made = make(state);
  const kept = (part, value) => ({ type: 'keep', part, value });
  return one(rand, [
    () => ({ type: 'move', at: [rand() * 2.4 - 1.2, rand() * 2.4 - 1.2] }),
    () => ({ type: 'hold', id: one(rand, [...state.ring, 'nothing']) }),
    () => ({ type: 'shuffle', seed: whole(rand, 2 ** 32) }),
    () => ({ type: 'level', level: 1 + whole(rand, 20) }),
    () => kept(one(rand, ['species', 'class', 'background', 'alignment', 'weapon']), undefined),
    () => kept('species', one(rand, Object.keys(SPECIES))),
    () => kept('class', one(rand, Object.keys(CLASSES))),
    () => kept('background', one(rand, Object.keys(BACKGROUNDS))),
    () => kept('alignment', one(rand, Object.keys(ALIGNMENTS))),
    () => kept('weapon', one(rand, Object.keys(WEAPONS))),
    () => kept('feat', one(rand, Object.keys(FEAT_CHOICES))),
    () => kept('name', one(rand, ['Pip', '', '  Zed  ', undefined])),
    // One of the further choices: something from its table, or let go; or kept as it is on show.
    () => { const choice = one(rand, Object.keys(CHOICE_TABLES)); return kept(choice, rand() < 0.2 ? undefined : [...Object.keys(CHOICE_TABLES[choice])].sort(() => rand() - 0.5).slice(0, 1 + whole(rand, 3)).join('.')); },
    () => ({ type: 'keepShown', part: one(rand, Object.keys(CHOICE_TABLES)), on: rand() < 0.7 }),
    () => kept('skills', [...SKILLS].sort(() => rand() - 0.5).slice(0, whole(rand, 7)).map(skillId).join('.') || undefined),
    () => ({ type: 'keepShown', part: one(rand, ['name', 'species', 'class', 'background', 'alignment', 'weapon', 'spells', 'lineage', 'initiate', 'skills', 'feat']), on: rand() < 0.6 }),
    () => ({ type: 'method', method: one(rand, ['array', 'buy', 'roll']) }),
    () => ({ type: 'score', ability: one(rand, ABILITIES), value: one(rand, Object.values(made.scoring.base)) }),
    () => ({ type: 'buy', ability: one(rand, ABILITIES), by: one(rand, [-1, 1]) }),
    () => ({ type: 'rolled', values: ABILITIES.map(() => 3 + whole(rand, 16)) }),
    () => ({ type: 'typed', values: ABILITIES.map(() => 3 + whole(rand, 16)) }),
    () => ({ type: 'raise', ability: one(rand, ABILITIES), to: whole(rand, 3) }),
    () => ({ type: 'keepScores', on: rand() < 0.5 }),
    () => ({ type: 'refine', seed: whole(rand, 2 ** 32) }),
    () => ({ type: 'rough' }),
    () => ({ type: 'done' }), () => ({ type: 'undone' }), () => ({ type: 'tweak' }), () => ({ type: 'form' }), () => ({ type: 'afresh' }),
    // A file opened: some other character altogether, as a link might name it.
    () => ({ type: 'open', state: parse(`ring=${START.join('.')}&at=${(rand() - 0.5).toFixed(2)},${(rand() - 0.5).toFixed(2)}&seed=${whole(rand, 2 ** 32).toString(16)}&level=${1 + whole(rand, 20)}&class=${one(rand, Object.keys(CLASSES))}`) }),
  ])();
}

test('fuzz: whatever is done on the page, in whatever order, the state stays sound and the link gives it back', () => {
  for (let seed = FIRST; seed < FIRST + RUNS; seed++) {
    const rand = rng(seed);
    let state = parse('', rand);
    const done = [];
    try {
      for (let n = 0; n < 60; n++) {
        const action = anything(rand, state), before = structuredClone(state), was = make(state);
        done.push(action);
        state = step(state, action);
        assert.deepEqual(before, step(before, { type: 'nothing' }), 'the state given was changed');
        const made = make(state), { scoring } = made;
        const base = ABILITIES.map((a) => scoring.base[a]);

        // The state is of the right shape, and the link gives it back, with the same character.
        assert.equal(new Set(state.ring).size, 8);
        for (const id of state.ring) assert.ok(BAG[id], id);
        for (const id of state.held) assert.ok(state.ring.includes(id), `held ${id} is not on the ring`);
        assert.ok(Math.hypot(...state.at) <= LIMIT, `the marker is at ${state.at}`);
        assert.ok([1, 2, 3].includes(state.pass) && state.level >= 1 && state.level <= 20);
        assert.deepEqual(parse(serialize(state)), state, 'the link does not give the state back');
        assert.deepEqual(make(parse(serialize(state))), made, 'the link gives another character');

        // Ability scores, by the way they are set.
        if (state.kept.method === 'array' && state.kept.scores) assert.deepEqual([...base].sort((a, b) => b - a), ARRAY, 'not the standard array');
        if (state.kept.method === 'buy' && state.kept.scores) {
          for (const score of base) assert.ok(score >= 8 && score <= 15, `bought a ${score}`);
          assert.ok(cost(scoring.base) <= POINTS, `spent ${cost(scoring.base)} points`);
        }
        // What the background adds: to its own three only; two, one and none, or one each.
        const adds = added(made.chosen.raise), three = BACKGROUNDS[made.chosen.background].abilities;
        for (const ability of Object.keys(adds)) assert.ok(three.includes(ability), `the background raised ${ability}`);
        assert.ok(['12', '111'].includes(Object.values(adds).sort().join('')), `the background adds ${JSON.stringify(adds)}`);

        // Steps that are for one thing leave the rest alone.
        const who = (c) => [c.chosen.species, c.chosen.class, c.chosen.background, c.chosen.scores, c.chosen.raise, c.level].join();
        if (['hold', 'done', 'undone', 'tweak', 'form'].includes(action.type)) assert.equal(who(made), who(was), `${action.type} changed who they are`);
        if (action.type === 'open') {
          assert.deepEqual(state, { ...action.state, held: [], pass: 3, plain: false }, 'opening did not give that character, whole, to read');
          assert.deepEqual(made, make(action.state), 'opening gave another character');
        }
        if (action.type === 'refine') {
          assert.equal(who(made), who(was), 'refining changed who they are');
          assert.deepEqual([state.pass, state.at, state.held], [2, [0, 0], []]);
        }
        // Changing places, or what the background adds, leaves the six scores the six they were.
        const six = (c) => ABILITIES.map((a) => c.scoring.base[a]).sort().join();
        if (action.type === 'score' || action.type === 'raise') assert.equal(six(made), six(was), `${action.type} changed the six scores`);
      }
      // Once refined, dragging and shuffling turn the details and leave who they are alone.
      const who = (c) => [c.chosen.species, c.chosen.class, c.chosen.background, c.chosen.scores, c.chosen.raise, c.level].join();
      let fine = step(state, { type: 'refine', seed: whole(rand, 2 ** 32) });
      const settled = who(make(fine));
      for (let n = 0; n < 12; n++) {
        fine = step(fine, one(rand, [{ type: 'move', at: [rand() * 2 - 1, rand() * 2 - 1] }, { type: 'shuffle', seed: whole(rand, 2 ** 32) }, { type: 'hold', id: one(rand, fine.ring) }]));
        assert.equal(who(make(fine)), settled, 'who they are changed while refining');
      }
      // Back from refining to what was roughed out is exactly that.
      const roughed = structuredClone(state);
      const back = step(step(roughed, { type: 'refine', seed: 5 }), { type: 'rough', was: roughed });
      assert.deepEqual(back, roughed);
    } catch (error) {
      error.message = `FUZZ_SEED=${seed} FUZZ=1 after ${done.length} steps, the last ${JSON.stringify(done.at(-1))}: ${error.message}`;
      throw error;
    }
  }
});

test('fuzz: once refined, the six scores on the sheet do not move with the marker', () => {
  for (let seed = FIRST; seed < FIRST + RUNS; seed++) {
    const rand = rng(seed);
    let state = step(step(parse('', rand), { type: 'level', level: 1 + whole(rand, 20) }), { type: 'refine', seed: whole(rand, 2 ** 32) });
    const settled = JSON.stringify(make(state).abilities);
    for (let n = 0; n < 8; n++) {
      state = step(state, one(rand, [{ type: 'move', at: [rand() * 2 - 1, rand() * 2 - 1] }, { type: 'shuffle', seed: whole(rand, 2 ** 32) }]));
      assert.equal(JSON.stringify(make(state).abilities), settled, `FUZZ_SEED=${seed}: level ${state.level}`);
    }
  }
});
