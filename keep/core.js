/**
 * Keeping a character so that it can be fetched again later. All of the logic, with everything outside
 * (where files are put, the site's address) passed in, so that it runs the same on this machine and in a Lambda.
 *
 * What may be kept (the owner, 2026-12-09): nothing arbitrary. Only a character this app has made itself
 * (from a recipe, by running the generator here) or has read fully, so that it conforms to the format
 * (`src/read.js`: what is stored is what the reader gives back, never the file as it came). It is stored
 * as the character is apart from any game: what changes in play is the tabletop's to keep.
 *
 * A kept file never changes. Its address is worked out from its own contents, so the same character has
 * the same address and is stored once, and a generator that is later put right gives a new address.
 */
import { fileName } from '../src/format.js';
import { readCharacter, remade, stateOf, written, fresh, LIMITS } from '../src/read.js';
import { make, recipe, serialize } from '../src/state.js';

/**
 * @typedef {{ schema: any, texts: Record<string, string>, site: string, has: (path: string) => Promise<boolean>, put: (path: string, text: string) => Promise<void> }} Outside
 * `site` is the page's own address (`https://legendlathe.ink/`), for a character's way back; `has` and `put` are where files are kept.
 */

/**
 * Keep what was asked: `{ recipe }`, the parts of a link; or `{ character }`, a whole file.
 * @param {unknown} body the request's JSON, already parsed @param {Outside} outside
 * @returns {Promise<{ status: 200, path: string } | { status: 400, error: string }>}
 */
export async function keep(body, outside) {
  const { schema, texts, site } = outside;
  const asked = /** @type {any} */ (typeof body === 'object' && body !== null ? body : {});
  const back = (/** @type {import('../src/state.js').State} */ state) => `${site}#${serialize(state)}`;
  let character;
  if ('recipe' in asked) {
    const state = stateOf(asked.recipe);
    if (!state) return { status: 400, error: 'not a recipe of ours' };
    character = written(make(state), recipe(state), back(state), schema, texts);
  } else if ('character' in asked) {
    const read = readCharacter(asked.character, schema, texts);
    if (!read.character) return { status: 400, error: read.wrong.join('; ').slice(0, 400) };
    // One that its own recipe still makes is kept as made, with its way back here; any other, as it was read.
    const ours = remade(read.character, schema, texts);
    character = ours ? written(make(ours.state), recipe(ours.state), back(ours.state), schema, texts) : read.character;
  } else return { status: 400, error: 'neither a recipe nor a character' };

  const text = `${JSON.stringify(fresh(character), null, 2)}\n`;
  if (text.length > LIMITS.letters) return { status: 400, error: 'too large' };
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const id = [...new Uint8Array(digest)].slice(0, 16).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const path = `c/${id}/${fileName(character)}`;
  if (!(await outside.has(path))) await outside.put(path, text);
  return { status: 200, path };
}
