/**
 * Make `src/spells.js` from the text of the System Reference
 * Document 5.2.1: every spell up to a level, with who can cast it and the
 * opening of its description.
 *
 *   node scripts/make-spells.mjs <srd.txt> [highest level, 1 by default]
 *
 * The text is the SRD's PDF (https://www.dndbeyond.com/srd) with each page's
 * words in reading order; it was made on a Mac with PDFKit's `PDFDocument.string`.
 * To take characters past level 1, run this again with a higher level.
 */
import { readFileSync, writeFileSync } from 'fs';

const [file, top = '1'] = process.argv.slice(2);
if (!file) throw new Error('Which file is the text of the SRD?');
const highest = Number(top);

// Page furniture out, so a spell that runs over a page reads straight through.
const lines = readFileSync(file, 'utf8').split('\n').map((l) => l.trim())
  .filter((l) => l && !/^=== PAGE \d+ ===$/.test(l) && l !== 'System Reference Document 5.2.1' && !/^\d{1,3}$/.test(l));

const HEAD = /^(?:Level (\d) )?(Abjuration|Conjuration|Divination|Enchantment|Evocation|Illusion|Necromancy|Transmutation)( Cantrip)? \((.*)$/;
/** Lines joined as running text: a word broken over a line is mended, a real hyphen kept. */
const run = (/** @type {string[]} */ ls) => ls.join('\n').replace(/([a-z])-\n([a-z])/g, '$1$2').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();

const starts = [];
lines.forEach((l, i) => { if (HEAD.test(l) && lines[i + 1 + (l.endsWith(')') ? 0 : 1)]?.startsWith('Casting Time:')) starts.push(i); });

const spells = {};
starts.forEach((at, n) => {
  let head = lines[at], i = at + 1;
  if (!head.endsWith(')')) head += ' ' + lines[i++];
  const m = /** @type {RegExpMatchArray} */ (head.match(HEAD));
  const level = m[3] ? 0 : Number(m[1]);
  if (level > highest) return;
  // The PDF's headings come out with stray capitals now and then ("Acid SplASh"): set them again.
  const name = lines[at - 1].split(' ').map((w, k) => (k && /^(and|or|of|the|with|from|without)$/i.test(w)
    ? w.toLowerCase() : w.replace(/[A-Za-z]+/g, (part, at) => (at && w[at - 1] !== '/' ? part.toLowerCase() : part[0].toUpperCase() + part.slice(1).toLowerCase())))).join(' ');
  const end = n + 1 < starts.length ? starts[n + 1] - 1 : lines.length;
  // The four facts, which may run over lines or share one; then the words.
  let last = i;
  while (!lines[last].includes('Duration:')) if (++last > i + 8) throw new Error(`${name}: no Duration`);
  if (/(,|up to)$/.test(lines[last])) last++;
  const told = run(lines.slice(i, last + 1)).match(/^Casting Time: (.*?) Range: (.*?) Components?: (.*?) Duration: (.*)$/);
  if (!told) throw new Error(`${name}: facts not understood`);
  const facts = { 'Casting Time': told[1], Range: told[2], Duration: told[4] };
  i = last + 1;
  const words = run(lines.slice(i, end)).split(/ (?:Using a Higher-Level Spell Slot|Cantrip Upgrade)\. /)[0];
  // The opening: whole sentences, about three hundred letters of them.
  let gist = '';
  for (const sentence of words.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [words]) {
    if (gist && (gist + sentence).length > 320) break;
    gist += sentence;
  }
  const id = name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  spells[id] = {
    name, level, school: m[2],
    classes: m[4].replace(/\)$/, '').split(',').map((c) => c.trim().toLowerCase()),
    time: facts['Casting Time'], range: facts.Range, duration: facts.Duration,
    gist: gist.trim(), more: gist.trim().length < words.length,
  };
});

const out = `/**
 * Spells up to level ${highest}, from the System Reference Document 5.2.1 (Creative
 * Commons Attribution 4.0). Made by \`scripts/make-spells.mjs\`; do not edit by
 * hand. \`gist\` is the opening of the spell's description in the SRD's own
 * words, and \`more\` says there is more to it than that.
 */
export const SPELLS = ${JSON.stringify(spells, null, 1).replace(/\n\s+(?=[^"}\n]|"(?:name|level|school|classes|time|range|duration|gist|more)")/g, ' ').replace(/\[\s+/g, '[').replace(/\s+\]/g, ']')};
`;
writeFileSync(new URL('../src/spells.js', import.meta.url), out);
const all = Object.values(spells);
console.log(`${all.length} spells: ${all.filter((s) => !s.level).length} cantrips, ${all.filter((s) => s.level === 1).length} of level 1`);
