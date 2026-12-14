/**
 * The state of the page, and every way it changes. Pure: no DOM, nothing random
 * that is not handed in. The page (`page.js`) reads what a person did, asks
 * `step` for the state that follows, and draws it; so all that can happen to a
 * character on the page can be tried here by the thousand, with no browser.
 *
 * The state is `{ ring, held, at, seed, kept, level, plain, pass }`, and all of
 * it is in the link: `parse` and `serialize` are each other's way back.
 */

import { BAG } from './flavor.js';
import { ABILITIES, ARRAY, POINT_COST, POINTS, BACKGROUNDS, TOP_LEVEL } from './srd.js';
import { SLOTS, LIMIT, pulls, blend, deal, generate, keepable, CHOICE_TABLES } from './make.js';

/** @typedef {import('./make.js').Kept} Kept */
/**
 * `plain`: the ring is put away, and the character is made from the form alone.
 * `pass`: 1 while the character is roughed out; 2 once who they are is kept and the ring turns only the details; 3 when they are done.
 * @typedef {{ ring: string[], held: string[], at: [number, number], seed: number, kept: Kept, level: number, plain: boolean, pass: number }} State
 */

/** The ring a fresh page starts on. */
export const START = ['mirror', 'wraps', 'bow', 'spellbook', 'beads', 'pelt', 'key', 'hammer'];
/** The parts of a link that are choices kept by hand. */
const PARTS = ['name', 'species', 'class', 'background', 'alignment', 'weapon', 'also', 'spells', 'spells2', 'lineage', 'initiate', 'scores', 'raise', 'skills', 'feat', 'method', 'rises', 'boon', 'hp', ...Object.keys(CHOICE_TABLES)];

/**
 * A place for the marker: no further out than it may go, and no finer than the link can say,
 * so that the character on show is the one the link gives back.
 * @param {number} x @param {number} y @returns {[number, number]}
 */
export function within(x, y) {
  const r = Math.hypot(x, y);
  // (And never a nought with a minus sign, which a link writes as "-0.00" and reads back as plain nought.)
  const round = (/** @type {number} */ n) => Number(n.toFixed(2)) || 0;
  // Pulled in to the limit; and a hair more, as often as rounding would put it back outside.
  let [px, py] = r > LIMIT ? [(x / r) * LIMIT, (y / r) * LIMIT] : [x, y];
  while (Math.hypot(round(px), round(py)) > LIMIT) [px, py] = [px * 0.995, py * 0.995];
  return [round(px), round(py)];
}

/**
 * What a link says, where it makes sense; otherwise a ring to start on, with the marker
 * somewhere new each time, so somebody new turns up.
 * @param {string} text the link's part after the `#` @param {() => number} [random] @returns {State}
 */
export function parse(text, random = Math.random) {
  const given = new URLSearchParams(text);
  const ids = (/** @type {string} */ name) => [...new Set((given.get(name) ?? '').split('.').filter((id) => Object.hasOwn(BAG, id)))];
  const ring = ids('ring');
  const at = (given.get('at') ?? '').split(',').map(Number);
  const seed = parseInt(given.get('seed') ?? '', 16);
  const kept = keepable(Object.fromEntries(PARTS.map((part) => [part, given.get(part)])));
  const level = Math.min(TOP_LEVEL, Math.max(1, parseInt(given.get('level') ?? '', 10) || 1));
  const plain = given.get('mode') === 'plain';
  const pass = Number({ 2: 2, 3: 3 }[given.get('pass') ?? ''] ?? 1);
  if (ring.length !== SLOTS) {
    const angle = random() * 2 * Math.PI, far = Math.sqrt(random()) * LIMIT;
    return { ring: [...START], held: [], at: within(far * Math.cos(angle), far * Math.sin(angle)), seed: 7, kept, level, plain, pass };
  }
  return {
    ring,
    held: ids('held').filter((id) => ring.includes(id)),
    at: at.length === 2 && at.every(Number.isFinite) ? within(at[0], at[1]) : [0, 0],
    seed: Number.isFinite(seed) ? seed >>> 0 : 7,
    kept,
    level,
    plain,
    pass,
  };
}

/** What makes the character: the parts of the link that the generator reads. @param {State} state @returns {Record<string, string>} */
export const recipe = (state) => ({
  ring: state.ring.join('.'),
  at: state.at.map((n) => n.toFixed(2)).join(','),
  seed: state.seed.toString(16),
  level: String(state.level),
  ...state.kept,
});

/** The state as a link's part after the `#`. @param {State} state */
export function serialize(state) {
  const { ring, at, seed, level, ...kept } = recipe(state);
  return String(new URLSearchParams({
    ring, held: state.held.join('.'), at, seed, level,
    ...(state.plain ? { mode: 'plain' } : {}),
    ...(state.pass > 1 ? { pass: String(state.pass) } : {}),
    ...kept,
  }));
}

/** The character a state makes. @param {State} state */
export function make(state) {
  const [x, y] = state.at;
  return generate(blend(state.ring, pulls(x, y)), Math.hypot(x, y) / LIMIT, state.seed, state.kept, state.level);
}

/**
 * What a background adds to each of its three abilities, from how it is kept: two named (two more
 * to the first, one to the second) or three (one each).
 * @param {string} raise @returns {Record<string, number>}
 */
export function added(raise) {
  const named = raise.split('.').filter(Boolean);
  return Object.fromEntries(named.map((ability, i) => [ability, named.length === 3 ? 1 : 2 - i]));
}

/**
 * The same after one of the three is set by hand: the other two follow, so that it is always
 * two, one and none, or one each.
 * @param {Record<string, number>} now @param {string[]} three @param {string} ability @param {number} to
 */
export function follow(now, three, ability, to) {
  const [more, less] = three.filter((each) => each !== ability).sort((a, b) => (now[b] ?? 0) - (now[a] ?? 0));
  if (to === 2) return `${ability}.${more}`;
  if (to === 1) return (now[more] ?? 0) === 2 ? `${more}.${ability}` : three.join('.');
  return `${more}.${less}`;
}

/** What six scores cost in point buy; more than can be counted where one cannot be bought. @param {Record<string, number>} base */
export const cost = (base) => ABILITIES.reduce((sum, ability) => sum + (POINT_COST[/** @type {keyof typeof POINT_COST} */ (base[ability])] ?? Infinity), 0);

/**
 * @typedef {{ type: 'move', at: [number, number] }
 *   | { type: 'hold', id: string }
 *   | { type: 'shuffle', seed: number }
 *   | { type: 'level', level: number }
 *   | { type: 'keep', part: string, value?: string }
 *   | { type: 'keepShown', part: string, on: boolean }
 *   | { type: 'method', method: string }
 *   | { type: 'score', ability: string, value: number }
 *   | { type: 'buy', ability: string, by: number }
 *   | { type: 'rolled', values: number[] }
 *   | { type: 'typed', values: number[] }
 *   | { type: 'raise', ability: string, to: number }
 *   | { type: 'keepScores', on: boolean }
 *   | { type: 'refine', seed: number }
 *   | { type: 'rough', was?: State | null }
 *   | { type: 'done' } | { type: 'undone' } | { type: 'tweak' } | { type: 'form' } | { type: 'afresh' }
 *   | { type: 'open', state: State }} Action
 */

/**
 * The state that follows when something is done. The state given is not changed.
 * @param {State} state @param {Action} action @returns {State}
 */
export function step(state, action) {
  /** The choices of the character as it stands, kept or not. */
  const chosen = () => /** @type {Record<string, string>} */ (make(state).chosen);
  const base = () => { const scores = chosen().scores.split('.').map(Number); return Object.fromEntries(ABILITIES.map((ability, i) => [ability, scores[i]])); };
  /** Six scores given out so the ability that was highest gets the highest, and so on down. */
  const givenOut = (/** @type {number[]} */ scores) => {
    const now = base(), order = [...ABILITIES].sort((a, b) => now[b] - now[a]), sorted = [...scores].sort((a, b) => b - a);
    return Object.fromEntries(order.map((ability, i) => [ability, sorted[i]]));
  };
  const withKept = (/** @type {Record<string, unknown>} */ kept) => ({ ...state, kept: keepable(kept) });
  const withScores = (/** @type {Record<string, number>} */ scores, /** @type {string} */ method) => withKept({ ...state.kept, scores: ABILITIES.map((ability) => scores[ability]).join('.'), method });
  const without = (/** @type {string[]} */ parts) => Object.fromEntries(Object.entries(state.kept).filter(([part]) => !parts.includes(part)));

  switch (action.type) {
    case 'move': return { ...state, at: within(action.at[0], action.at[1]) };
    case 'hold': {
      if (!state.ring.includes(action.id)) return state;
      return { ...state, held: state.held.includes(action.id) ? state.held.filter((id) => id !== action.id) : [...state.held, action.id] };
    }
    case 'shuffle': {
      const ring = deal(action.seed, state.held, state.ring);
      return { ...state, ring, held: state.held.filter((id) => ring.includes(id)) };
    }
    case 'level': return { ...state, level: Math.min(TOP_LEVEL, Math.max(1, Math.round(action.level) || 1)) };
    // Keep a part as given, or with nothing given let the ring choose it again.
    case 'keep': return withKept(action.value === undefined ? without([action.part]) : { ...state.kept, [action.part]: action.value });
    // Keep a part as it is on show, or let it go.
    case 'keepShown': return withKept(action.on ? { ...state.kept, [action.part]: chosen()[action.part] } : without([action.part]));

    // Ability scores, three ways. To the array: the array. To point buy: what is there if points can buy it, else the array (which costs all 27).
    case 'method': {
      if (action.method === 'array') return withScores(givenOut(ARRAY), 'array');
      if (action.method === 'buy') return withScores(cost(base()) <= POINTS ? base() : givenOut(ARRAY), 'buy');
      return withScores(base(), 'roll');
    }
    // A score chosen for an ability changes places with the ability that had it.
    case 'score': {
      const scores = base(), made = make(state);
      const other = ABILITIES.find((each) => each !== action.ability && scores[each] === action.value);
      if (!other || !(action.ability in scores)) return state;
      scores[other] = scores[action.ability];
      scores[action.ability] = action.value;
      return withScores(scores, made.scoring.method);
    }
    // Point buy: a step down or up, from 8 to 15, and never more than there are points for.
    case 'buy': {
      const scores = base();
      // Only where points are the way of it, and only scores that points can buy: dice are not bought down.
      if (make(state).scoring.method !== 'buy' || !(action.ability in scores) || Object.values(scores).some((score) => score < 8 || score > 15)) return state;
      const next = { ...scores, [action.ability]: Math.min(15, Math.max(8, scores[action.ability] + Math.sign(action.by))) };
      return cost(next) > POINTS && action.by > 0 ? state : withScores(next, 'buy');
    }
    // Dice rolled on the page are given out by rank; dice typed are for the abilities they were typed against.
    case 'rolled': return withScores(givenOut(action.values), 'roll');
    case 'typed': return withScores(Object.fromEntries(ABILITIES.map((ability, i) => [ability, action.values[i]])), 'roll');
    case 'raise': {
      const three = BACKGROUNDS[/** @type {keyof typeof BACKGROUNDS} */ (chosen().background)].abilities;
      if (!three.includes(/** @type {any} */ (action.ability)) || ![0, 1, 2].includes(action.to)) return state;
      return withKept({ ...state.kept, raise: follow(added(chosen().raise), [...three], action.ability, action.to) });
    }
    // One tick keeps both the scores and what the background raises, or lets both go.
    case 'keepScores': return withKept(action.on ? { ...without(['method']), scores: chosen().scores, raise: chosen().raise, rises: chosen().rises, boon: chosen().boon } : without(['scores', 'raise', 'method', 'rises', 'boon']));

    // The second pass. Who they are (class, species, background, ability scores and all that raises them) is kept as it stands, the ring is
    // dealt anew with nothing held and the marker in the middle, and from there it turns only the details.
    case 'refine': {
      const now = chosen();
      return {
        ...state, pass: 2, at: [0, 0], held: [], ring: deal(action.seed, [], state.ring),
        kept: keepable({ ...state.kept, class: now.class, species: now.species, background: now.background, scores: now.scores, raise: now.raise, rises: now.rises, boon: now.boon }),
      };
    }
    // Back: as it was before, where that is still known; otherwise those are let go again.
    case 'rough': return action.was ? { ...action.was, plain: state.plain } : { ...state, pass: 1, kept: keepable(without(['class', 'species', 'background', 'scores', 'raise', 'rises', 'boon'])) };
    case 'done': return { ...state, pass: 3 };
    case 'undone': return { ...state, pass: 2 };
    // From the finished sheet to the form: back from there is to refining.
    case 'tweak': return { ...state, pass: 2, plain: true };
    case 'form': return { ...state, plain: !state.plain };
    case 'afresh': return { ...state, kept: {} };
    // A character opened from a file its own recipe still makes: that character, whole, to read; what was on the page gives way.
    case 'open': return { ...action.state, held: [], pass: 3, plain: false };
    default: return state;
  }
}
