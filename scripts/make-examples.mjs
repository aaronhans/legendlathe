/**
 * The example files in `docs/examples/`: whole characters in the format, for anyone building a
 * reader to try it on. Each is what the page saves for its link. Run after the format or the
 * generator changes; a test fails if it was not.
 *
 *   node scripts/make-examples.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parse, make, recipe, serialize } from '../src/state.js';
import { toCharacter, fileName } from '../src/format.js';
import { SPELL_TEXT } from '../src/spell-text.js';

/** Where the page is to live: only so that an example has a way back to show. */
const SITE = 'https://legendlathe.ink/';

/** One of each kind a reader should meet: no spells; spell slots; Pact Magic; a Small one with a save bonus at a high level. */
const LINKS = [
  'ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=-0.40,0.30&seed=11&level=1&class=fighter&species=orc&name=Brakka',
  'ring=spellbook.brooch.skull.lute.beads.pelt.key.hammer&at=0.10,-0.60&seed=7&level=5&class=wizard&species=elf&name=Ilverin',
  'ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.30,0.20&seed=2f&level=5&class=warlock&species=tiefling&name=Sable',
  'ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.20,0.40&seed=5c&level=11&class=paladin&species=halfling&name=Merry+Underbough',
];

/** Each example, as its file's name and its text. @returns {[string, string][]} */
export function examples() {
  return LINKS.map((link) => {
    const state = parse(link);
    const character = toCharacter(make(state), recipe(state), `${SITE}#${serialize(state)}`, SPELL_TEXT);
    return [fileName(character), `${JSON.stringify(character, null, 2)}\n`];
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = new URL('../docs/examples/', import.meta.url);
  mkdirSync(folder, { recursive: true });
  for (const [name, text] of examples()) writeFileSync(new URL(name, folder), text);
}
