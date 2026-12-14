/**
 * Reading a character file: anybody's, from anywhere. Pure, no DOM; the schema and the spells' words are handed in.
 *
 * What comes out is never the file as it came. It is read into the format's own shape and nothing else is
 * kept: a key the format does not name is left behind, text is cut to length, and wherever a thing is one
 * of ours by its id (a spell of the SRD), its words are ours and not the file's. So whatever this gives
 * back conforms to the format by the way it was made, and that is all that is ever stored (`keep/core.js`).
 */
import { FORMAT, VERSION, toCharacter, spellWith } from './format.js';
import { SPELLS } from './spells.js';
import { wrong, only } from './schema.js';
import { parse, make, recipe, serialize } from './state.js';

/** What every reader takes (`format.html`): past these a file is refused, or the thing is left out. */
export const LIMITS = { letters: 256_000, rolls: 100, counters: 40, spells: 120, most: 9_999, numbers: 40 };
const ID = /^[A-Za-z0-9_-]{1,64}$/;
/** Dice as any roller reads them: at most 60 letters and 8 terms, 1 to 100 dice of 1 to 1,000 sides (a blowgun's plain 1 is `1d1`), a number up to 10,000. */
export function readable(/** @type {unknown} */ dice) {
  if (typeof dice !== 'string' || dice.length > 60 || !/^\d*d\d+([+-](\d*d\d+|\d+)){0,7}$/.test(dice)) return false;
  return dice.split(/[+-]/).every((term) => {
    const [count, sides] = term.split('d');
    return sides === undefined ? Number(term) <= 10_000 : (count === '' || (Number(count) >= 1 && Number(count) <= 100)) && Number(sides) >= 1 && Number(sides) <= 1_000;
  });
}

/**
 * A file as a character in the format, or what is wrong with it.
 * @param {unknown} file the file's JSON, already parsed
 * @param {any} schema `docs/character.schema.json`
 * @param {Record<string, string>} [texts] each spell's whole description by its id (`SPELL_TEXT`)
 * @returns {{ character: ReturnType<typeof toCharacter>, wrong?: undefined } | { wrong: string[], character?: undefined }}
 */
export function readCharacter(file, schema, texts) {
  if (typeof file !== 'object' || file === null || Array.isArray(file)) return { wrong: ['not a character file'] };
  let letters = 0;
  try { letters = JSON.stringify(file).length; } catch { return { wrong: ['not plain JSON'] }; }
  if (letters > LIMITS.letters) return { wrong: [`larger than ${LIMITS.letters} letters`] };
  const f = /** @type {any} */ (file);
  if (f.format !== FORMAT) return { wrong: [`not a ${FORMAT}`] };
  if (f.version !== VERSION) return { wrong: [`version ${String(f.version).slice(0, 12)}: only ${VERSION} is read`] };
  const amiss = wrong(file, schema, schema);
  if (amiss.length) return { wrong: amiss.slice(0, 20) };

  const c = only(file, schema, schema);
  // Rolls: one that no roller could read is left out; an id that is not one is taken off.
  if (c.rolls) c.rolls = c.rolls.filter((/** @type {any} */ roll) => readable(roll.dice)).slice(0, LIMITS.rolls).map((/** @type {any} */ { id, ...roll }) => (ID.test(id ?? '') ? { id, ...roll } : roll));
  // Counters: each must have an id, since what is left is carried by it; and holds no more than its most.
  if (c.counters) {
    if (c.counters.length > LIMITS.counters || c.counters.some((/** @type {any} */ k) => !ID.test(k.id) || k.max > LIMITS.most)) return { wrong: ['a counter without a plain id, or too many, or too great'] };
    if (new Set(c.counters.map((/** @type {any} */ k) => k.id)).size !== c.counters.length) return { wrong: ['two counters with one id'] };
    c.counters = c.counters.map((/** @type {any} */ k) => ('current' in k ? { ...k, current: Math.min(k.current, k.max) } : k));
  }
  if ('current' in c.hitPoints) c.hitPoints.current = Math.min(c.hitPoints.current, c.hitPoints.max);
  // Numbers to show: no more than a reader takes.
  if (c.numbers) c.numbers = c.numbers.slice(0, LIMITS.numbers);
  // Spells: one of ours by its id is ours in every word; any other keeps what it came with, cut to length.
  const ours = spellWith(texts);
  let spells = 0;
  for (const from of c.spellcasting) {
    for (const list of ['cantrips', 'prepared', 'spellbook']) {
      if (!from[list]) continue;
      from[list] = from[list].map((/** @type {any} */ spell) => (Object.hasOwn(SPELLS, spell.id) ? ours(spell.id) : spell));
      spells += from[list].length;
    }
  }
  if (spells > LIMITS.spells) return { wrong: [`more than ${LIMITS.spells} spells`] };
  // The way back, only where it is an address; what made it, only as plain words.
  if (c.madeWith.url && !/^https?:\/\//.test(c.madeWith.url)) delete c.madeWith.url;
  return { character: c };
}

/**
 * The character as they are apart from any game: every hit point, nothing spent, no conditions. What changes
 * in play is the tabletop's to keep; what is stored here is who the character is (the owner, 2026-12-09).
 * @template {{ hitPoints: { max: number }, species: { id: string }, counters?: { max: number }[] }} C
 * @param {C} character @returns {C}
 */
export function fresh(character) {
  return {
    ...character,
    hitPoints: { ...character.hitPoints, current: character.hitPoints.max, temporary: 0 },
    ...(character.counters ? { counters: character.counters.map((k) => ({ ...k, current: k.max })) } : {}),
    inPlay: { conditions: [], exhaustion: 0, heroicInspiration: character.species.id === 'human', deathSaves: { successes: 0, failures: 0 } },
  };
}

/**
 * The page's state for a recipe, where the recipe is one of ours: a whole ring of things we know.
 * @param {unknown} given a file's `madeWith.recipe` @returns {import('./state.js').State | null}
 */
export function stateOf(given) {
  if (typeof given !== 'object' || given === null) return null;
  const parts = Object.entries(given).filter(([key, value]) => typeof value === 'string' && key.length <= 40 && value.length <= 600).slice(0, 80);
  const state = parse(String(new URLSearchParams(/** @type {[string, string][]} */ (parts))), () => 0);
  return state.ring.join('.') === /** @type {any} */ (given).ring ? state : null;
}

/**
 * A character just as the writer gives it, in the reader's own order of keys: the one form in which two
 * characters are compared and a character is stored.
 * @param {ReturnType<typeof import('./make.js').generate>} made @param {Record<string, string>} given the recipe
 * @param {string | undefined} url @param {any} schema @param {Record<string, string>} [texts]
 */
export function written(made, given, url, schema, texts) {
  const read = readCharacter(JSON.parse(JSON.stringify(toCharacter(made, given, url, texts))), schema, texts);
  if (!read.character) throw new Error(`the writer wrote what the reader will not read: ${read.wrong.join('; ')}`);
  return read.character;
}

/**
 * Whether a character that was read is just what its own recipe makes here today. If so, it can be opened
 * on the page and changed; if not (made elsewhere, changed by hand, or made by an older generator), it is
 * a character all the same, to keep and to use as it is.
 * @param {ReturnType<typeof toCharacter>} character as `readCharacter` gave it
 * @param {any} schema @param {Record<string, string>} [texts]
 * @returns {{ state: import('./state.js').State, character: ReturnType<typeof toCharacter> } | null}
 */
export function remade(character, schema, texts) {
  const state = stateOf(character.madeWith.recipe);
  if (!state) return null;
  const made = written(make(state), recipe(state), character.madeWith.url, schema, texts);
  const apart = (/** @type {any} */ { madeWith: _m, ...rest }) => JSON.stringify(fresh(rest));
  return apart(made) === apart(character) ? { state, character: made } : null;
}

export { serialize };
