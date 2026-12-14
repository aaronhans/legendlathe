/**
 * The example files in `docs/examples/`: whole characters in the format, for anyone building a
 * reader to try it on. Each is what the page saves for its link. Run after the format or the
 * generator changes; a test fails if it was not. It writes the example in `format.html` again too:
 * the same recipe as is there, as the code now makes it.
 *
 *   node scripts/make-examples.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse, make, recipe, serialize } from '../src/state.js';
import { toCharacter, fileName } from '../src/format.js';
import { SPELL_TEXT } from '../src/spell-text.js';
import { generate, blend, pulls, keepable, LIMIT } from '../src/make.js';

/** Where the page is to live: only so that an example has a way back to show. */
const SITE = 'https://legendlathe.ink/';

/** One of each kind a reader should meet: no spells; spell slots; Pact Magic; a Small one with a save bonus at a high level; one of two classes. */
const LINKS = [
  'ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=-0.40,0.30&seed=11&level=1&class=fighter&species=orc&name=Brakka',
  'ring=spellbook.brooch.skull.lute.beads.pelt.key.hammer&at=0.10,-0.60&seed=7&level=5&class=wizard&species=elf&name=Ilverin',
  'ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.30,0.20&seed=2f&level=5&class=warlock&species=tiefling&name=Sable',
  'ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.20,0.40&seed=5c&level=11&class=paladin&species=halfling&name=Merry+Underbough',
  'ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=-0.20,-0.30&seed=3a&level=8&class=fighter&also=wizard.3&species=human&scores=15.12.14.13.10.8&name=Corwin',
];

/** Each example, as its file's name and its text. @returns {[string, string][]} */
export function examples() {
  return LINKS.map((link) => {
    const state = parse(link);
    const character = toCharacter(make(state), recipe(state), `${SITE}#${serialize(state)}`, SPELL_TEXT);
    return [fileName(character), `${JSON.stringify(character, null, 2)}\n`];
  });
}

/**
 * A page of `format.html` with its example file (`<pre id="example-file">`) as the code now writes it for the recipe it holds.
 * @param {string} page
 */
export function withExample(page) {
  const open = '<pre id="example-file"><code>', at = page.indexOf(open) + open.length, end = page.indexOf('</code></pre>', at);
  const was = page.slice(at, end);
  const { recipe: given } = JSON.parse(was.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')).madeWith;
  const { ring, at: place, seed, level, ...kept } = given;
  const [x, y] = place.split(',').map(Number);
  const made = generate(blend(ring.split('.'), pulls(x, y)), Math.hypot(x, y) / LIMIT, parseInt(seed, 16), keepable(kept), Number(level));
  const text = JSON.stringify(toCharacter(made, given, undefined, SPELL_TEXT), null, 2).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return page.slice(0, at) + was.replace(was.trim(), text) + page.slice(end);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const page = new URL('../format.html', import.meta.url);
  writeFileSync(page, withExample(readFileSync(page, 'utf8')));
  const folder = new URL('../docs/examples/', import.meta.url);
  mkdirSync(folder, { recursive: true });
  for (const [name, text] of examples()) writeFileSync(new URL(name, folder), text);
}
