/**
 * Write out what the ring makes, to be read against the SRD (the accuracy pass, first run 2026-12-13):
 * one character of each class at each level, as the character file says it, a file of text for each class.
 *
 *   node scripts/make-sheets.mjs <folder to write into> [first level] [last level]      (levels 1 to 10 if not said)
 *   node scripts/make-sheets.mjs <folder to write into> two                             (characters of two classes)
 *
 * The folder is somewhere outside the repo: these are for reading, not for keeping. Each character is a block
 * that begins `=== LEVEL n`, with the seed and what was kept (so that it can be made again), any choice the
 * generator itself says is wrong, and then the file a line to a part. Spells are their names and levels only,
 * and what is not rules (the format's own name, the link back, what changes in play) is left out.
 *
 * The class is kept and so are the species and the background, which go round so that each is met many times;
 * the rest is the ring's, by a seed that is the level and 100. The same run gives the same sheets.
 *
 * What to read them for, and what was found the first time: `NOW.md`, "Accuracy pass". A fault found is
 * fixed with a test, and a rule nobody had written down is a line in `sound` (`test/fuzz.test.js`).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { generate } from '../src/make.js';
import { toCharacter } from '../src/format.js';
import { CLASSES, SPECIES, BACKGROUNDS } from '../src/srd.js';

/** A leaning that suits each class, so that the ring's choices are ones such a character would have. */
const LEAN = {
  barbarian: { brawn: 1 }, bard: { charm: 1 }, cleric: { faith: 1 }, druid: { wild: 1 }, fighter: { brawn: 1, craft: 0.5 }, monk: { grace: 1 },
  paladin: { faith: 1, brawn: 1 }, ranger: { wild: 1, grace: 1 }, rogue: { shadow: 1 }, sorcerer: { arcane: 1, charm: 1 }, warlock: { shadow: 1, arcane: 1 }, wizard: { wits: 1, arcane: 1 },
};
/** Parts of a file that say nothing of the rules. */
const LEFT_OUT = ['format', 'version', 'rules', 'madeWith', 'inPlay'];

/** A file with each spell as its name and level, and without the parts left out. @param {any} value @returns {any} */
function brief(value) {
  if (Array.isArray(value)) return value.length && value.every((each) => each && typeof each === 'object' && 'school' in each && 'level' in each) ? value.map((spell) => `${spell.name} (L${spell.level})`) : value.map(brief);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => !LEFT_OUT.includes(key)).map(([key, each]) => [key, brief(each)]));
  return value;
}

/**
 * The sheets of one class, as text. `turn` counts characters across the classes, for the species and background that come next.
 * @param {string} cls @param {number} first @param {number} last @param {number} turn
 */
export function sheetsOf(cls, first, last, turn) {
  const species = Object.keys(SPECIES), backgrounds = Object.keys(BACKGROUNDS);
  let text = '';
  for (let level = first; level <= last; level++, turn++) {
    const kept = { class: cls, species: species[turn % species.length], background: backgrounds[turn % backgrounds.length] }, seed = 100 + level;
    const made = generate(LEAN[/** @type {keyof typeof LEAN} */ (cls)] ?? {}, 1, seed, kept, level);
    const warnings = made.picks.filter((pick) => pick.wrong?.length).map((pick) => [pick.id, pick.wrong]);
    text += `=== LEVEL ${level} | seed ${seed} | kept ${JSON.stringify(kept)} | warnings ${JSON.stringify(warnings)}\n`;
    for (const [part, value] of Object.entries(brief(toCharacter(made)))) text += `${part}: ${JSON.stringify(value)}\n`;
    text += '\n';
  }
  return text;
}

/** The level of a character of two classes, and how many of its levels are in the second: a second class just begun, one with a subclass, the two alike. */
const SPLITS = [[3, 1], [5, 2], [7, 3], [9, 4], [10, 5]];

/**
 * The sheets of one class as the class begun in, with five others as the second (every other class is met as a second five times over), as text.
 * The second class and its level are kept (`also`), as a person would choose them; a block says too what the generator says of the 13s the SRD asks for.
 * @param {string} cls
 */
export function sheetsOfTwo(cls) {
  const all = Object.keys(CLASSES), species = Object.keys(SPECIES), backgrounds = Object.keys(BACKGROUNDS), index = all.indexOf(cls);
  let text = '';
  SPLITS.forEach(([level, part], i) => {
    const turn = index * SPLITS.length + i, second = all[(index + 1 + 2 * i) % all.length];
    const kept = { class: cls, also: `${second}.${part}`, species: species[turn % species.length], background: backgrounds[turn % backgrounds.length] }, seed = 200 + level;
    const made = generate(LEAN[/** @type {keyof typeof LEAN} */ (cls)] ?? {}, 1, seed, kept, level);
    const warnings = made.picks.filter((pick) => pick.wrong?.length).map((pick) => [pick.id, pick.wrong]);
    text += `=== LEVEL ${level}: ${cls} ${level - part} and ${second} ${part} | seed ${seed} | kept ${JSON.stringify(kept)} | warnings ${JSON.stringify(warnings)} | of two classes ${JSON.stringify(made.multiclass?.wrong ?? [])}\n`;
    for (const [part2, value] of Object.entries(brief(toCharacter(made)))) text += `${part2}: ${JSON.stringify(value)}\n`;
    text += '\n';
  });
  return text;
}

if (process.argv[1] === import.meta.filename && process.argv[3] === 'two') {
  const folder = process.argv[2];
  mkdirSync(folder, { recursive: true });
  for (const cls of Object.keys(CLASSES)) writeFileSync(`${folder}/${cls}.txt`, sheetsOfTwo(cls));
  console.log(`${Object.keys(CLASSES).length} classes, each with five second classes, in ${folder}`);
} else if (process.argv[1] === import.meta.filename) {
  const [folder, first = '1', last = '10'] = process.argv.slice(2);
  const from = Number(first), to = Number(last);
  if (!folder || !(from >= 1 && to <= 20 && from <= to)) {
    console.error('node scripts/make-sheets.mjs <folder to write into> [first level] [last level]');
    process.exit(1);
  }
  mkdirSync(folder, { recursive: true });
  let turn = 0;
  for (const cls of Object.keys(CLASSES)) {
    writeFileSync(`${folder}/${cls}.txt`, sheetsOf(cls, from, to, turn));
    turn += to - from + 1;
  }
  console.log(`${Object.keys(CLASSES).length} classes, levels ${from} to ${to}, in ${folder}`);
}
