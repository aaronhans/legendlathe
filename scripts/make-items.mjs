/**
 * Write `src/items.js`: the Common and Uncommon magic items of the SRD 5.2.1 ("Magic Items A–Z"), each
 * with its kind, its rarity, who may attune to it and what it does, in the SRD's own words.
 *
 *   node scripts/make-items.mjs <srd.txt>
 *
 * What is done by hand here, and why:
 * - Two items at the head of the list are printed side by side and come out of the PDF woven together
 *   (`FIXED`).
 * - An item whose rarity varies is written once for each form a character of these levels may have
 *   (`FORMS`): a Potion of Healing, a +1 weapon. Four are left out, each a long list of kinds of its
 *   own: the Feather Token, the Figurine of Wondrous Power, the Ioun Stone and the Belt of Giant Strength.
 * - A long entry is cut at the end of a sentence (`LONG` words), and marked `more`: many of the long
 *   ones end in a table, which the PDF's text does not keep in its columns.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const KIND = '(Armor|Potion|Ring|Rod|Scroll|Staff|Wand|Weapon|Wondrous Item)';
const RARITY = '(Common|Uncommon|Rare|Very Rare|Legendary|Artifact|Rarity Varies)';
const LONG = 110;

const FIXED = {
  'Adamantine Armor': { type: 'Armor (Any Medium or Heavy, Except Hide Armor), Uncommon', text: 'This suit of armor is reinforced with adamantine, one of the hardest substances in existence. While you’re wearing it, any Critical Hit against you becomes a normal hit.' },
  'Amulet of Proof against Detection and Location': { type: 'Wondrous Item, Uncommon (Requires Attunement)', text: 'While wearing this amulet, you can’t be targeted by Divination spells or perceived through magical scrying sensors unless you allow it.' },
};
/** The forms of an item whose rarity varies: the SRD's name for the entry, then each form's name, rarity and what its line of the table says. */
const FORMS = {
  'Potions of Healing': [['Potion of Healing', 'Common', 'HP Regained: 2d4 + 2.'], ['Potion of Healing (greater)', 'Uncommon', 'HP Regained: 4d4 + 4.']],
  'Potion of Giant Strength': [['Potion of Giant Strength (hill)', 'Uncommon', 'Strength: 21.']],
  'Spell Scroll': [['Spell Scroll (Cantrip)', 'Common', 'Save DC 13, attack bonus +5.'], ['Spell Scroll (Level 1)', 'Common', 'Save DC 13, attack bonus +5.'], ['Spell Scroll (Level 2)', 'Uncommon', 'Save DC 13, attack bonus +5.'], ['Spell Scroll (Level 3)', 'Uncommon', 'Save DC 15, attack bonus +7.']],
  'Ammunition, +1, +2, or +3': [['Ammunition, +1', 'Uncommon', 'Bonus: +1.']],
  'Shield, +1, +2, or +3': [['Shield, +1', 'Uncommon', 'Bonus: +1.']],
  'Wand of the War Mage, +1, +2, or +3': [['Wand of the War Mage, +1', 'Uncommon', 'Bonus: +1.']],
  'Weapon, +1, +2, or +3': [['Weapon, +1', 'Uncommon', 'Bonus: +1.']],
};
const LEFT_OUT = ['Feather Token', 'Figurine of Wondrous Power', 'Ioun Stone', 'Belt of Giant Strength'];

const furniture = (/** @type {string} */ line) => line.startsWith('=== PAGE') || /^\d{1,3}$/.test(line) || line === 'System Reference Document 5.2.1';
/** Lines put back into running words: a word broken at a line's end is made whole. @param {string[]} lines */
function join(lines) {
  let out = '';
  for (const line of lines) {
    if (out.endsWith('—')) out += line;
    else if (out.endsWith('-') && !out.endsWith(' -')) out = out.slice(0, -1) + line;
    else out = `${out} ${line}`.trim();
  }
  return out;
}
/** No longer than `LONG` words, cut at a sentence's end. @param {string} text @returns {{ text: string, more?: true }} */
function brief(text) {
  if (text.split(' ').length <= LONG) return { text };
  const sentences = text.match(/[^.!?]+[.!?]+(?:[”)])?(?= |$)/g) ?? [text];
  let kept = '';
  for (const sentence of sentences) {
    if (kept && `${kept}${sentence}`.split(' ').length > LONG) break;
    kept += sentence;
  }
  return { text: kept.trim(), more: true };
}
const slug = (/** @type {string} */ name) => name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The items, from the text of the SRD. @param {string} srd */
export function items(srd) {
  const all = srd.split('\n').map((line) => line.replaceAll('­ ', '').replaceAll('­', '').trim());
  const from = all.findIndex((line, i) => line === 'Magic Items A–Z' && i > 1000);
  const to = all.findIndex((line, i) => line === 'Monsters' && i > from + 1000);
  const lines = all.slice(from, to).filter((line) => line && !furniture(line) && line !== '•');
  const typed = new RegExp(`^${KIND}\\b[^.]*?, ${RARITY}\\b`);
  // A kind that runs on to a second line ("Armor (Any Medium or Heavy, Except Hide Armor)," then "Uncommon").
  const typeAt = (/** @type {number} */ k) => (typed.test(lines[k]) ? lines[k] : new RegExp(`^${KIND}\\b[^.]*,$`).test(lines[k]) && new RegExp(`^${RARITY}\\b`).test(lines[k + 1] ?? '') ? `${lines[k]} ${lines[k + 1]}` : '');
  const heads = [];
  for (let k = 1; k < lines.length; k++) if (typeAt(k) && !/[.:,]$/.test(lines[k - 1]) && lines[k - 1].length < 60 && !typeAt(k - 1)) heads.push(k - 1);
  /** @type {Record<string, { name: string, kind: string, rarity: string, attune?: true | 'spellcaster' | string[], text: string, more?: true }>} */
  const out = {};
  const add = (/** @type {string} */ name, /** @type {string} */ type, /** @type {string} */ rarity, /** @type {string} */ text, /** @type {{ text: string, more?: true }} */ said = brief(text)) => {
    if (rarity !== 'Common' && rarity !== 'Uncommon') return;
    const by = /Requires Attunement(?: by an? ([^)]+))?\)/.exec(type);
    const attune = !by ? undefined : !by[1] ? true : /spellcaster/i.test(by[1]) ? 'spellcaster' : by[1].replace(/,? or /g, ', ').split(', ').map((cls) => cls.trim().toLowerCase());
    out[slug(name)] = { name, kind: /** @type {string} */ (new RegExp(`^${KIND}`).exec(type)?.[1]), rarity: rarity.toLowerCase(), ...(attune ? { attune } : {}), ...said };
  };
  heads.forEach((k, n) => {
    const name = lines[k];
    if (LEFT_OUT.includes(name) || name in FIXED || !/^[A-Z]/.test(name)) return;
    let type = typeAt(k + 1), at = k + 1 + (typed.test(lines[k + 1]) ? 1 : 2);
    // And one that runs on after its rarity ("Uncommon (+1), Rare (+2)," then "or Very Rare (+3)").
    while (/,$/.test(type) || type.split('(').length > type.split(')').length || /^(\(|or |Rare \(|Very Rare \()/.test(lines[at] ?? '')) type += ` ${lines[at++]}`;
    const text = join(lines.slice(at, heads[n + 1] ?? lines.length));
    if (name in FORMS) {
      // Of an entry with a table of its forms, the words before the table; then the form's own line of it.
      const words = text.split(/ (?=Potion HP Regained|Potion Str\. Rarity|Spell Level|Level Rarity)/)[0];
      for (const [form, rarity, line] of FORMS[/** @type {keyof typeof FORMS} */ (name)]) { const cut = brief(words); add(form, type, rarity, '', { ...cut, text: `${cut.text} ${line}` }); }
      return;
    }
    add(name, type, /** @type {string} */ (new RegExp(`, ${RARITY}\\b`).exec(type)?.[1]), text);
  });
  for (const [name, { type, text }] of Object.entries(FIXED)) add(name, type, 'Uncommon', text);
  return Object.fromEntries(Object.entries(out).sort(([, a], [, b]) => a.name.localeCompare(b.name)));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop() ?? '')) {
  const [file] = process.argv.slice(2);
  if (!file) throw new Error('node scripts/make-items.mjs <srd.txt>');
  const made = items(readFileSync(file, 'utf8'));
  writeFileSync(new URL('../src/items.js', import.meta.url), `/**
 * The Common and Uncommon magic items of the SRD 5.2.1 (Creative Commons Attribution 4.0), in its own words.
 * Made by \`node scripts/make-items.mjs <srd.txt>\`; do not edit by hand.
 *
 * \`kind\`: Armor, Potion, Ring, Rod, Scroll, Staff, Wand, Weapon or Wondrous Item. \`rarity\`: common or uncommon.
 * \`attune\`: it must be attuned to: by anyone (true), by a spellcaster, or by one of the classes listed.
 * \`more\`: the SRD says more of it than is here (a long entry is cut at a sentence's end).
 * @type {Record<string, { name: string, kind: string, rarity: string, attune?: true | 'spellcaster' | string[], text: string, more?: true }>}
 */
export const ITEMS = ${JSON.stringify(made, null, 2)};
`);
  const count = (/** @type {string} */ rarity) => Object.values(made).filter((item) => item.rarity === rarity).length;
  console.log(`${count('common')} Common and ${count('uncommon')} Uncommon magic items are written into src/items.js.`);
}
