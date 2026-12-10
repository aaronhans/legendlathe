/**
 * Make `src/spells.js` from the text of the System Reference
 * Document 5.2.1: every spell up to a level, with who can cast it and the
 * opening of its description; and `src/spell-text.js`, each spell's whole
 * description as plain text, a new line between paragraphs.
 *
 *   node scripts/make-spells.mjs <srd.txt> [highest level, 1 by default]
 *
 * Beside `srd.txt` there must be `srd-x.txt`, which says where each of its lines begins across the
 * page (`swift scripts/srd-text.swift <SRD.pdf> srd-x.txt > srd.txt` makes both): a paragraph's
 * first line is set in, and that is the only mark of where one begins.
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
const raw = readFileSync(file, 'utf8').split('\n').map((l) => l.trim());
const kept = raw.map((l, i) => i).filter((i) => raw[i] && !/^=== PAGE \d+ ===$/.test(raw[i]) && raw[i] !== 'System Reference Document 5.2.1' && !/^\d{1,3}$/.test(raw[i]));
const lines = kept.map((i) => raw[i]);

// How far each line is set in from the edge of its column, in points. A page has two columns; a column's
// edge is the furthest left that at least three of its lines begin (most lines do, but not on a page that is
// mostly a list whose entries hang; and a page number stands alone further left still).
const across = readFileSync(file.replace(/[^/]*$/, 'srd-x.txt'), 'utf8').split('\n').map((x) => (x === '' ? NaN : Number(x)));
if (across.length !== raw.length + (raw.at(-1) === '' ? 0 : 1) && across.length !== raw.length) throw new Error('srd-x.txt is not of the same text as srd.txt: make them together');
const MIDDLE = 300;
/** @type {number[]} */ const setIn = new Array(raw.length).fill(NaN);
for (let from = 0; from < raw.length;) {
  let to = from + 1;
  while (to < raw.length && !/^=== PAGE \d+ ===$/.test(raw[to])) to++;
  for (const side of [0, 1]) {
    const here = []; for (let i = from; i < to; i++) if (!Number.isNaN(across[i]) && (across[i] >= MIDDLE) === !!side) here.push(i);
    /** @type {Map<number, number>} */ const count = new Map();
    for (const i of here) count.set(across[i], (count.get(across[i]) ?? 0) + 1);
    const edge = [...count].filter(([, n]) => n >= 3).sort((a, b) => a[0] - b[0])[0]?.[0] ?? [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
    for (const i of here) setIn[i] = across[i] - /** @type {number} */ (edge);
  }
  from = to;
}
/** For each line kept, how far it is set in. */
const dents = kept.map((i) => setIn[i]);
/** A paragraph's first line is set in by 8 points; the words of a bulleted item by 12. */
const PARAGRAPH = (/** @type {number} */ d) => d >= 6 && d <= 10, FLUSH = (/** @type {number} */ d) => Math.abs(d) <= 2;

const HEAD = /^(?:Level (\d) )?(Abjuration|Conjuration|Divination|Enchantment|Evocation|Illusion|Necromancy|Transmutation)( Cantrip)? \((.*)$/;
/** Lines joined as running text: a word broken over a line is mended, a real hyphen kept. */
const run = (/** @type {string[]} */ ls) => ls.join('\n').replace(/([a-z])-\n([a-z])/g, '$1$2').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();

// Whole descriptions. The text has no mark where a paragraph begins and none for a word broken over a line,
// so both are worked out; and where the PDF's tables came out scrambled, they are set right by hand below.

/** Every word in the SRD, to tell a word broken over a line (`teleporta-` `tion`) from a real hyphen (`foot-` `radius`). */
const WORDS = new Set(readFileSync(file, 'utf8').toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g));
/** Real hyphens that fall at a line's end and are found nowhere else in the text, so nothing but a reader can tell. */
const HYPHENS = new Set(['long-dead', 'nine-course']);
/** Lines as running text, each break mended as the SRD's own words say it should be. */
const join = (/** @type {string[]} */ ls) => ls.reduce((text, line) => {
  const broken = /([A-Za-z]+)-$/.exec(text), head = /^[a-z]+/.exec(line)?.[0];
  if (!text) return line;
  // A dash joins what is on either side of it; so does the hyphen of a measure (`10-` `foot`, `by-` `10-foot`).
  if (text.endsWith('—') || /\d-$/.test(text) || (text.endsWith('-') && /^\d/.test(line))) return text + line;
  if (!broken || !head) return `${text} ${line}`;
  const [whole, hyphened] = [broken[1] + head, `${broken[1]}-${head}`].map((w) => w.toLowerCase());
  return (!HYPHENS.has(hyphened) && (WORDS.has(whole) || !WORDS.has(hyphened)) ? text.slice(0, -1) : text) + line;
}, '');

/**
 * Lines as paragraphs, by where each line begins across the page.
 * - A line set in as a paragraph's first line is, after a line that is not and that ends a sentence, begins one.
 *   (Both are asked because a few entries hang the other way, the first line at the edge and the rest set in.)
 * - A line that opens with a run-in heading ("Using a Higher-Level Spell Slot.") after the end of a sentence begins one.
 * - So does a line at the edge after two or more that were set in and the end of a sentence: the text after a hanging entry.
 * - A lone bullet opens an item, whose words are set in further; the item ends at the first line that is not.
 * @param {({ text: string, dent: number } | { fixed: string })[]} body
 */
function paragraphs(body) {
  /** @type {string[]} */ const out = [];
  /** @type {{ text: string, dent: number }[]} */ let cur = [];
  let bullet = false;
  const flush = () => { if (cur.length) out.push((bullet ? '• ' : '') + join(cur.map((each) => each.text))); cur = []; };
  for (const l of body) {
    if ('fixed' in l) { flush(); bullet = false; out.push(l.fixed); continue; }
    if (l.text === '•') { flush(); bullet = true; continue; }
    if (cur.length) {
      const prev = /** @type {{ text: string, dent: number }} */ (cur.at(-1));
      const ended = /[.!?:”)]$/.test(prev.text), heading = /^[A-Z][A-Za-z’' -]{1,40}\. [A-Z“]/.test(l.text);
      const hung = FLUSH(l.dent) && PARAGRAPH(prev.dent) && PARAGRAPH(cur.at(-2)?.dent ?? NaN);
      const begins = (PARAGRAPH(l.dent) && FLUSH(prev.dent) && ended) || (hung && ended);
      if (bullet ? l.dent < 11 : begins || (ended && heading)) { flush(); bullet = false; }
    }
    cur.push(l);
  }
  flush();
  return out;
}

/** A creature's stat block, which ends a few spells, as plain lines. @param {string[]} ls */
function statBlock(ls) {
  const KEY = /^(AC|HP|Speed|Skills|Vulnerabilities|Resistances|Immunities|Gear|Senses|Languages|CR) /, SECTION = /^(Traits|Actions|Bonus Actions|Reactions)$/;
  /** @type {string[]} */ const out = [ls[0], ls[1]];
  /** @type {string[]} */ let cur = [], scores = [];
  let inSection = false;
  const flush = () => { if (cur.length) out.push(join(cur)); cur = []; };
  for (const l of ls.slice(2)) {
    if (l.startsWith('MOD SAVE')) { flush(); continue; }
    if (/^(Str|Int) \d/.test(l)) {
      scores.push(...[...l.matchAll(/(Str|Dex|Con|Int|Wis|Cha) (\d+) ([+−]\d+) ([+−]\d+)/g)].map((m) => `${m[1]} ${m[2]} (${m[3]}, save ${m[4]})`));
      if (scores.length === 6) out.push(scores.join('; '));
      continue;
    }
    if (SECTION.test(l)) { flush(); out.push(l); inSection = true; continue; }
    const opens = inSection ? !cur.length || (/\.$/.test(/** @type {string} */ (cur.at(-1))) && /^[A-Z][A-Za-z’' -]*( \(|\. )/.test(l)) : KEY.test(l);
    if (opens) flush();
    cur.push(l);
  }
  flush();
  if (scores.length !== 6) throw new Error(`${ls[0]}: a stat block without its six scores`);
  return out;
}

/** Rows that each begin with a number or a range of them, however their lines were broken. @param {string[]} ls */
const numbered = (ls) => {
  /** @type {string[][]} */ const rows = [];
  for (const l of ls) (/^\d+(–\d+)? /.test(l) ? rows.push([l]) : rows.at(-1)?.push(l));
  return rows.map((row) => join(row).replace(/^(\S+) /, '$1 | '));
};
/**
 * Where the PDF's text came out in the wrong order: from the line that is `from` up to the line that is `to`
 * (or the end), these lines instead. Each was read against the PDF. A marker that is not found stops the run.
 * @type {Record<string, { from: string, to?: string, lines: string[] | ((ls: string[]) => string[]) }>}
 */
const FIXES = {
  augury: { from: 'Omens', to: 'The spell doesn’t account for circumstances, such as', lines: ['Omens', 'Omen | For Results That Will Be …', 'Weal | Good', 'Woe | Bad', 'Weal and woe | Good and bad', 'Indifference | Neither good nor bad'] },
  confusion: { from: '1d10 Behavior for the Turn', to: 'At the end of each of its turns, an affected target', lines: [
    '1d10 | Behavior for the Turn',
    '1 | The target doesn’t take an action, and it uses all its movement to move. Roll 1d4 for the direction: 1, north; 2, east; 3, south; or 4, west.',
    '2–6 | The target doesn’t move or take actions.',
    '7–8 | The target doesn’t move, and it takes the Attack action to make one melee attack against a random creature within reach. If none are within reach, the target takes no action.',
    '9–10 | The target chooses its behavior.'] },
  'control-weather': { from: 'Precipitation', lines: [
    'Precipitation', 'Stage | Condition', '1 | Clear', '2 | Light clouds', '3 | Overcast or ground fog', '4 | Rain, hail, or snow', '5 | Torrential rain, driving hail, or blizzard',
    'Temperature', 'Stage | Condition', '1 | Heat wave', '2 | Hot', '3 | Warm', '4 | Cool', '5 | Cold', '6 | Freezing',
    'Wind', 'Stage | Condition', '1 | Calm', '2 | Moderate wind', '3 | Strong wind', '4 | Gale', '5 | Storm'] },
  creation: { from: 'Materials', to: 'Using a Higher-Level Spell Slot. The Cube in-', lines: ['Materials', 'Material | Duration', 'Vegetable matter | 24 hours', 'Stone or crystal | 12 hours', 'Precious metals | 1 hour', 'Gems | 10 minutes', 'Adamantine or mithral | 1 minute'] },
  'divine-word': { from: 'Divine Word Effects', lines: (ls) => ['Divine Word Effects', 'Hit Points | Effect', ...numbered(ls.slice(2))] },
  'guards-and-wards': { from: '•', lines: [
    '• Dancing Lights in four corridors, with a simple program that the lights repeat as long as Guards and Wards lasts',
    '• Magic Mouth in two locations',
    '• Stinking Cloud in two locations (the vapors return within 10 minutes if dispersed while Guards and Wards lasts)',
    '• Gust of Wind in one corridor or room (the wind blows continuously while the spell lasts)',
    '• Suggestion in one 5-foot square; any creature that enters that square receives the suggestion mentally'] },
  'prismatic-spray': { from: 'Prismatic Rays', lines: (ls) => ['Prismatic Rays', '1d8 | Ray', ...numbered(ls.filter((l) => l !== '1d8 Ray').slice(1))] },
  'prismatic-wall': { from: 'Prismatic Layers', lines: (ls) => ['Prismatic Layers', 'Order | Effects', ...numbered(ls.slice(2))] },
  reincarnate: { from: '1d10 Species 1d10 Species', to: 'The reincarnated creature makes any choices that', lines: ['1d10 | Species', '1 | Roll again.', '2 | Dragonborn', '3 | Dwarf', '4 | Elf', '5 | Gnome', '6 | Goliath', '7 | Halfling', '8 | Human', '9 | Orc', '10 | Tiefling'] },
  scrying: { from: 'Your Knowledge of the Target Is … Secondhand (heard of the target) Firsthand (met the target) +0', to: 'On a successful save, the target isn’t affected, and', lines: [
    'Your Knowledge of the Target Is … | Save Modifier', 'Secondhand (heard of the target) | +5', 'Firsthand (met the target) | +0', 'Extensive (know the target well) | −5',
    'You Have the Target’s … | Save Modifier', 'Picture or other likeness | −2', 'Garment or other possession | −4', 'Body part, lock of hair, or bit of nail | −10'] },
  teleport: { from: 'Teleportation Outcome', to: 'Familiarity. Here are the meanings of the terms', lines: [
    'Teleportation Outcome', 'Familiarity | Mishap | Similar Area | Off Target | On Target',
    'Permanent circle | — | — | — | 01–00', 'Linked object | — | — | — | 01–00', 'Very familiar | 01–05 | 06–13 | 14–24 | 25–00',
    'Seen casually | 01–33 | 34–43 | 44–53 | 54–00', 'Viewed once or described | 01–43 | 44–53 | 54–73 | 74–00', 'False destination | 01–50 | 51–00 | — | —'] },
  // The last spell of all: what follows it is the next chapter.
  'zone-of-truth': { from: 'Rules Glossary', lines: [] },
};

/** A spell's whole description from its lines, and how far each is set in. @param {string} id @param {string[]} body @param {number[]} dent */
function describe(id, body, dent) {
  /** @type {({ text: string, dent: number } | { fixed: string })[]} */ let prose = body.map((text, k) => ({ text, dent: dent[k] }));
  const fix = FIXES[id];
  if (fix) {
    const from = body.indexOf(fix.from), to = fix.to ? body.indexOf(fix.to) : body.length;
    if (from < 0 || to < from) throw new Error(`${id}: the lines to set right were not found`);
    const lines = typeof fix.lines === 'function' ? fix.lines(body.slice(from, to)) : fix.lines;
    prose = [...prose.slice(0, from), ...lines.map((fixed) => ({ fixed })), ...prose.slice(to)];
  }
  /** @type {string[]} */ let stats = [];
  const text = (/** @type {number} */ k) => { const l = prose[k]; return l && 'text' in l ? l.text : ''; };
  const block = prose.findIndex((_, k) => text(k + 2).startsWith('AC ') && /, /.test(text(k + 1)));
  if (block >= 0) { stats = statBlock(prose.slice(block).map((_, k) => text(block + k))); prose = prose.slice(0, block); }
  return [...paragraphs(prose), ...stats].join('\n');
}

/** @type {Record<string, string>} */
const texts = {};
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
  texts[id] = describe(id, lines.slice(i, end), dents.slice(i, end));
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
for (const id of Object.keys(FIXES)) if (!(id in texts)) throw new Error(`${id}: set right, but not a spell`);
writeFileSync(new URL('../src/spell-text.js', import.meta.url), `/**
 * Each spell's whole description, from the System Reference Document 5.2.1 (Creative
 * Commons Attribution 4.0), as plain text with a new line between paragraphs. Made by
 * \`scripts/make-spells.mjs\`; do not edit by hand. Kept apart from \`spells.js\` because it
 * is large and only wanted when a character is written out as a file.
 */
export const SPELL_TEXT = ${JSON.stringify(texts, null, 1)};
`);
const sizes = Object.entries(texts).map(([id, text]) => [id, text.length]).sort((a, b) => b[1] - a[1]);
console.log(`whole descriptions: ${sizes.reduce((sum, [, n]) => sum + n, 0)} letters in all; longest ${sizes.slice(0, 3).map(([id, n]) => `${id} ${n}`).join(', ')}; shortest ${sizes.at(-1).join(' ')}`);
const all = Object.values(spells);
console.log(`${all.length} spells: ${all.filter((s) => !s.level).length} cantrips, ${all.filter((s) => s.level === 1).length} of level 1`);
