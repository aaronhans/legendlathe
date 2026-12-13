/**
 * Write into `index.html` the rows of the sheet for the further choices (`src/choices.js`):
 * a place for each, and the words that say what each thing is, as plain HTML that is in
 * the page before any script runs. Run it whenever `choices.js` changes:
 *
 *   node scripts/make-choices.mjs
 *
 * A test holds the page to what this would write, so it cannot fall behind.
 */
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { CHOICE_TABLES, CHOICE_LABELS, ITEM_SLOTS } from '../src/make.js';
import { MASTERIES } from '../src/choices.js';
import { LANDS } from '../src/srd.js';
import { SPELLS } from '../src/spells.js';

const START = '<!-- choices: made by scripts/make-choices.mjs from src/choices.js; do not edit by hand -->';
const END = '<!-- /choices -->';
const text = (/** @type {string} */ words) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** One thing is chosen in these; several in the rest. */
const ONE = [...Object.keys(ITEM_SLOTS), 'size', 'armor', 'shield', 'ancestry', 'gift', 'order', 'land', 'gaming', 'craft', 'strikes', 'fury', 'affinity', 'prey', 'tactics', 'kit', 'castline', 'castfeat', 'cantrip', 'lessons', 'lessons2'];
/** The order of the rows on the sheet. */
const ORDER = ['size', 'ancestry', 'gift', 'order', 'armor', 'shield', 'carried', ...Object.keys(ITEM_SLOTS), 'style', 'land', 'expertise', 'mastery', 'languages', 'gaming', 'instruments', 'craft', 'invocations', 'metamagic', 'arcanum', 'strikes', 'fury', 'affinity', 'lessons', 'lessons2', 'tome', 'discoveries', 'prey', 'tactics', 'warrior', 'cantrip', 'castline', 'initiate2', 'initiate3', 'castfeat', 'book', 'mastered', 'signature', 'kit'];
/** A line under the name of a choice of several, saying what it is. */
const HELP = {
  style: 'A Fighting Style feat. A fighter has one from level 1 and another at 7; a paladin and a ranger have one from level 2.',
  carried: 'Every weapon carried, the one in hand among them. Any may be carried; each is given with this character’s own numbers to hit and for damage.',
  expertise: 'Skills this character has in which the Proficiency Bonus counts twice.',
  mastery: 'Kinds of weapon whose mastery property this character can use. The property is given after each weapon.',
  languages: 'Besides Common. Two of the standard languages, and any a class adds, which may be the rare ones (from Abyssal on).',
  instruments: 'Three kinds of Musical Instrument a bard can play.',
  invocations: 'Some need a warlock level, and some need another invocation first.',
  metamagic: 'Ways for a sorcerer to change a spell as it is cast, each for Sorcery Points.',
  initiate2: 'Two cantrips and one level 1 spell from the list of this Magic Initiate feat.',
  initiate3: 'Two cantrips and one level 1 spell from the list of this Magic Initiate feat.',
  tome: 'Three cantrips and two level 1 spells with the Ritual tag, from any class’s list, that are not prepared already.',
  book: 'The spells in the book that are not prepared today: six spells at level 1 and two more each level, counting those prepared. An Evoker adds two Evocation spells at level 3 and one more with each new level of spell slots.',
  mastered: 'One level 1 and one level 2 spell from the book, each cast with an action: always prepared, and cast at will at their lowest level.',
  signature: 'Two level 3 spells from the book: always prepared, each cast once without a slot between rests.',
  warrior: 'Two cantrips: cleric cantrips for a Blessed Warrior, druid cantrips for a Druidic Warrior.',
  discoveries: 'Two spells from the cleric, druid or wizard list: cantrips, or of a level there are spell slots for. Always prepared.',
  arcanum: 'One warlock spell of level 6 from level 11, and one of level 7, 8 and 9 from levels 13, 15 and 17. Each can be cast once a day without a slot.',
};
/** What each thing is, where there is something to say: an id to a name and a few words. */
const land = (/** @type {keyof typeof LANDS} */ id) => `Always prepared: ${Object.entries(LANDS[id].spells).map(([level, spells]) => `${spells.map((spell) => SPELLS[spell].name).join(', ')} (from level ${level})`).join('; ')}.`;
const ABOUT = {
  size: CHOICE_TABLES.size, armor: CHOICE_TABLES.armor, shield: CHOICE_TABLES.shield, ancestry: CHOICE_TABLES.ancestry, gift: CHOICE_TABLES.gift, order: CHOICE_TABLES.order, style: CHOICE_TABLES.style,
  land: Object.fromEntries(Object.keys(LANDS).map((id) => [id, { name: LANDS[/** @type {keyof typeof LANDS} */ (id)].name, gist: land(/** @type {keyof typeof LANDS} */ (id)) }])),
  mastery: MASTERIES, invocations: CHOICE_TABLES.invocations, metamagic: CHOICE_TABLES.metamagic, arcanum: CHOICE_TABLES.arcanum, strikes: CHOICE_TABLES.strikes, fury: CHOICE_TABLES.fury, affinity: CHOICE_TABLES.affinity, prey: CHOICE_TABLES.prey, tactics: CHOICE_TABLES.tactics, kit: CHOICE_TABLES.kit,
};
/** What opens the list of them all: "All" and what they are (the owner, 2026-12-11). Every choice that is given a list is named here. */
const WHAT = {
  size: 'All sizes', ancestry: 'All draconic ancestries', gift: 'All giant ancestries', order: 'All orders', armor: 'All armor', shield: 'All shields', style: 'All fighting styles', land: 'All lands',
  mastery: 'All mastery properties', invocations: 'All invocations', metamagic: 'All Metamagic options', arcanum: 'All Mystic Arcanum spells', strikes: 'All Blessed Strikes', fury: 'All Elemental Furies',
  affinity: 'All elemental affinities', prey: 'All Hunter’s Prey options', tactics: 'All Defensive Tactics', kit: 'All equipment choices',
};

/** The rows, as they are in the page. */
export function rows() {
  const pad = '          ';
  return ORDER.map((id) => {
    const label = CHOICE_LABELS[/** @type {keyof typeof CHOICE_LABELS} */ (id)];
    const about = ABOUT[/** @type {keyof typeof ABOUT} */ (id)];
    const said = !about ? '' : `${pad}    <dl id="about-${id}"__HIDDEN__>
${Object.entries(about).map(([each, thing]) => `${pad}      <dt data-id="${each}">${text(thing.name)}</dt><dd>${text(/** @type {{ gist: string }} */ (thing).gist)}</dd>`).join('\n')}
${pad}    </dl>`;
    // Where there are only two to choose from, there is no list of what each is to open (the owner, 2026-12-11): what the
    // one chosen is, is said beside it, and choosing the other says the other. The words stay in the page, for that.
    const what = !about ? '' : Object.keys(about).length <= 2 ? `\n${said.replace('__HIDDEN__', ' hidden')}` : `
${pad}  <details class="what">
${pad}    <summary>${text(WHAT[/** @type {keyof typeof WHAT} */ (id)])}</summary>
${said.replace('__HIDDEN__', '')}
${pad}  </details>`;
    // The magic items: what each is, is said once for all the places for one, and not as a list to open (there are many, and they are long).
    const items = id !== Object.keys(ITEM_SLOTS)[0] ? '' : `
${pad}  <dl id="about-items" hidden>
${[...new Map(Object.values(ITEM_SLOTS).flatMap((rarity) => Object.entries(CHOICE_TABLES[/** @type {keyof typeof CHOICE_TABLES} */ (Object.keys(ITEM_SLOTS).find((slot) => ITEM_SLOTS[/** @type {keyof typeof ITEM_SLOTS} */ (slot)] === rarity))])))].map(([each, thing]) => `${pad}    <dt data-id="${each}">${text(thing.name)}</dt><dd>${text(/** @type {{ gist: string }} */ (thing).gist)}</dd>`).join('\n')}
${pad}  </dl>`;
    const keep = `<label class="check"><input type="checkbox" id="keep-${id}" data-keep-pick="${id}"> Keep<span class="unseen"> ${text(label.toLowerCase())}</span></label>`;
    if (ONE.includes(id)) {
      return `${pad}<dt class="full chosen-row" id="pick-name-${id}" hidden><label for="p-${id}">${text(label)}</label></dt>
${pad}<dd class="full chosen-row" id="pick-${id}" hidden><span class="choice"><select id="p-${id}" data-pick="${id}" aria-describedby="d-${id} w-${id}"></select> ${keep}</span> <div class="says"><small id="d-${id}"></small> <small class="warn" id="w-${id}" role="status"></small></div>${what}${items}
${pad}</dd>`;
    }
    return `${pad}<dt class="full chosen-row" id="pick-name-${id}" hidden>${text(label)}</dt>
${pad}<dd class="full chosen-row" id="pick-${id}" hidden><span id="f-pick-${id}"></span>
${pad}  <details class="change" id="change-${id}">
${pad}    <summary>Change<span class="unseen"> ${text(label.toLowerCase())}</span></summary>
${pad}    <p class="small">${text(HELP[/** @type {keyof typeof HELP} */ (id)])}</p>
${pad}    <p class="count" id="c-${id}"></p>
${pad}    <fieldset><legend>${text(label)}</legend><ul class="pick-list" id="p-${id}" data-pick="${id}"></ul></fieldset>
${pad}    <p class="warn" id="w-${id}" role="status"></p>
${pad}    <p>${keep}</p>
${pad}  </details>${what}
${pad}</dd>`;
  }).join('\n');
}

/** The page with the rows put in between their two marks. @param {string} page */
export function withRows(page) {
  const from = page.indexOf(START), to = page.indexOf(END);
  if (from < 0 || to < 0) throw new Error('The marks for the choices are not in the page.');
  return `${page.slice(0, from + START.length)}\n${rows()}\n          ${page.slice(to)}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('../index.html', import.meta.url);
  writeFileSync(file, withRows(readFileSync(file, 'utf8')));
  console.log('The rows for the further choices are written into index.html.');
}
