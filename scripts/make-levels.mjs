/**
 * Make `src/levels.js` from the text of the System Reference
 * Document 5.2.1: for each class, the features gained at each level, its one
 * subclass and that subclass's features, and (for a class that casts spells)
 * how many cantrips, prepared spells and spell slots it has at each level.
 *
 *   node scripts/make-levels.mjs <srd.txt>
 *
 * The text is made as `make-spells.mjs` says.
 */
import { readFileSync, writeFileSync } from 'fs';

const [file] = process.argv.slice(2);
if (!file) throw new Error('Which file is the text of the SRD?');
const lines = readFileSync(file, 'utf8').split('\n').map((l) => l.trim());

/** In the order the SRD gives them. `tail`: what the last columns of the class's table are. */
const CLASSES = [
  ['barbarian', 'Path of the Berserker'],
  ['bard', 'College of Lore', 'full'],
  ['cleric', 'Life Domain', 'full'],
  ['druid', 'Circle of the Land', 'full'],
  ['fighter', 'Champion'],
  ['monk', 'Warrior of the Open Hand'],
  ['paladin', 'Oath of Devotion', 'half'],
  ['ranger', 'Hunter', 'half'],
  ['rogue', 'Thief'],
  ['sorcerer', 'Draconic Sorcery', 'full'],
  ['warlock', 'Fiend Patron', 'pact'],
  ['wizard', 'Evoker', 'full'],
];
const starts = lines.flatMap((l, i) => (l.startsWith('Primary Ability ') ? [i] : []));
if (starts.length !== CLASSES.length) throw new Error(`Found ${starts.length} classes, not ${CLASSES.length}`);
const end = lines.findIndex((l, i) => i > starts.at(-1) && /^Skill Proficiencies: /.test(l));

const num = (/** @type {string} */ t) => (t === '—' ? 0 : Number(t));
const levels = {};
CLASSES.forEach(([id, subclass, tail], k) => {
  const part = lines.slice(starts[k], starts[k + 1] ?? end);
  if (!part.some((l) => l.includes(subclass.split(' ').at(-1)))) throw new Error(`${id}: no sign of ${subclass}`);

  // Features: each is headed "Level N: Name". The class's own run up to level 20; the subclass's follow.
  /** @type {Record<number, string[]>} */
  const features = {}, sub = {};
  let into = features, seen19 = false;
  for (const l of part) {
    const m = l.match(/^Level (\d+): (.+)$/);
    if (!m) continue;
    const level = Number(m[1]);
    if (seen19 && level < 19) into = sub;
    seen19 ||= level === 19;
    if (/ Subclass$/.test(m[2])) continue;
    (into[level] ??= []).push(m[2]);
  }
  if (!features[1] || !features[19] || !sub[3]) throw new Error(`${id}: features not understood`);
  // The SRD heads Ability Score Improvement once and says in its words when it comes again.
  for (const level of [8, 12, 16, ...(id === 'fighter' ? [6, 14] : id === 'rogue' ? [10] : [])]) (features[level] ??= []).unshift('Ability Score Improvement');
  const made = { subclass: { name: subclass, features: sub }, features };

  // The table's rows, in order: lines that end in the right run of numbers and dashes.
  if (tail) {
    const width = { full: 11, half: 6, pact: 4 }[tail];
    const rows = part.map((l) => l.split(' ')).filter((t) => t.length >= width && t.slice(-width).every((x) => /^(\d+|—)$/.test(x)))
      .map((t) => t.slice(-width).map(num)).slice(0, 20);
    if (rows.length !== 20) throw new Error(`${id}: ${rows.length} rows in its table`);
    made.casting = tail === 'full' ? { cantrips: rows.map((r) => r[0]), prepared: rows.map((r) => r[1]), slots: rows.map((r) => r.slice(2)) }
      : tail === 'half' ? { cantrips: rows.map(() => 0), prepared: rows.map((r) => r[0]), slots: rows.map((r) => r.slice(1)) }
      // A warlock's few slots are all of one level.
      : { cantrips: rows.map((r) => r[0]), prepared: rows.map((r) => r[1]), slots: rows.map((r) => Array.from({ length: 9 }, (_, s) => (s + 1 === r[3] ? r[2] : 0))) };
    const c = made.casting;
    for (let i = 1; i < 20; i++) if (c.prepared[i] < c.prepared[i - 1] || c.cantrips[i] < c.cantrips[i - 1]) throw new Error(`${id}: its table goes down at level ${i + 1}`);
  }
  levels[id] = made;
});

writeFileSync(new URL('../src/levels.js', import.meta.url), `/**
 * What each class gains level by level, from the System Reference Document
 * 5.2.1 (Creative Commons Attribution 4.0). Made by \`scripts/make-levels.mjs\`;
 * do not edit by hand. Lists under \`casting\` are by level, the first entry
 * being level 1; \`slots\` are the slots of spell levels 1 to 9.
 */
export const LEVELS = ${JSON.stringify(levels)};
`);
for (const [id, l] of Object.entries(levels)) console.log(id, Object.values(l.features).flat().length, 'features;', l.subclass.name, Object.keys(l.subclass.features).join(','), l.casting ? `; L5 ${l.casting.cantrips[4]}/${l.casting.prepared[4]}/${l.casting.slots[4].join('')} L20 ${l.casting.prepared[19]}/${l.casting.slots[19].join('')}` : '');
