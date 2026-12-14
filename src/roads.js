/**
 * The roads in and out of the page that are not the ring: a file opened, a character kept so that it
 * can be fetched again, the way back to a table, and the sheet on paper. What may be opened and kept is
 * decided in `read.js` and `keep/core.js`, and what a table's link may say in `arrive.js`; this file
 * only reads what was pressed, asks them, and shows what they answer.
 */
import { TABLES, KEEP } from './settings.js';
import { arrival, knownTables, returnTo } from './arrive.js';
import { readCharacter, remade } from './read.js';
import { fileName } from './format.js';
import { sheet } from './sheet.js';
import { serialize, parse } from './state.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const say = (/** @type {string} */ id, /** @type {string} */ text) => { $(id).textContent = text; };

/** What is fetched once and then had: the sheet's styles, the format's schema, every spell's words. */
const styles = fetch(new URL('./sheet.css', import.meta.url)).then((got) => got.text());
let tools;
const reading = () => (tools ??= Promise.all([
  fetch(new URL('../docs/character.schema.json', import.meta.url)).then((got) => got.json()),
  import('./spell-text.js'),
]).then(([schema, { SPELL_TEXT }]) => ({ schema, texts: SPELL_TEXT })));

/** The characters kept from this browser, newest first: a convenience of this browser and no more. */
const MOST_KEPT = 30;
function keptHere() {
  try {
    const list = JSON.parse(localStorage.getItem('kept') ?? '[]');
    return Array.isArray(list) ? list.filter((each) => each && typeof each.url === 'string' && typeof each.name === 'string').slice(0, MOST_KEPT) : [];
  } catch { return []; }
}
function remember(/** @type {{ name: string, line: string, url: string, link?: string }} */ entry) {
  try { localStorage.setItem('kept', JSON.stringify([entry, ...keptHere().filter((each) => each.url !== entry.url)].slice(0, MOST_KEPT))); } catch { /* A browser that keeps nothing: the address was still given. */ }
}

/**
 * @param {{
 *   state: () => import('./state.js').State,
 *   file: (texts?: Record<string, string>) => any,
 *   open: (state: import('./state.js').State) => void,
 *   at: (place: string) => void,
 * }} page what the page lends: its state now, its character as a file, a way to open another, a way to open at a place
 */
export function roads(page) {
  const paper = $('paper'), root = paper.attachShadow({ mode: 'open' });
  /** A character opened from a file that its recipe does not make: shown as it is. */
  let opened = /** @type {any} */ (null);
  const line = (/** @type {any} */ c) => `Level ${c.level} ${c.species.name} ${c.classes.map((/** @type {any} */ each) => each.name).join(' / ')}`.trim();

  /** The sheet of whatever is on show, ready for paper (and for the screen, where a file is shown as it is). */
  async function draw() {
    const css = await styles;
    root.innerHTML = `<style>${css}</style>${sheet(opened ?? page.file())}`;
  }

  // --- A file opened: by the button, or dropped anywhere on the page. ---
  function show(/** @type {any} */ character) {
    opened = character;
    document.body.classList.toggle('opened', !!character);
    $('opened').hidden = !character;
    if (character) {
      say('opened-name', character.name);
      say('opened-line', line(character));
      $('opened-name').focus();
    }
    return draw();
  }
  async function take(/** @type {string} */ text, /** @type {string} */ name) {
    let value;
    try { value = JSON.parse(text); } catch { return say('open-said', `${name} is not a character file.`); }
    const { schema, texts } = await reading();
    const read = readCharacter(value, schema, texts);
    if (!read.character) return say('open-said', `${name} could not be opened: ${read.wrong[0]}.`);
    const ours = remade(read.character, schema, texts);
    if (ours) {
      await show(null);
      page.open(ours.state);
      return say('open-said', `Opened ${read.character.name}.`);
    }
    say('open-said', `Opened ${read.character.name}, as the file has them.`);
    return show(read.character);
  }
  const chooser = /** @type {HTMLInputElement} */ ($('open-file'));
  $('open').addEventListener('click', () => chooser.click());
  chooser.addEventListener('change', async () => {
    const [file] = chooser.files ?? [];
    if (file) await take(await file.text(), file.name);
    chooser.value = '';
  });
  document.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', async (e) => {
    const [file] = e.dataTransfer?.files ?? [];
    if (!file) return;
    e.preventDefault();
    await take(await file.text(), file.name);
  });
  $('opened-close').addEventListener('click', () => { show(null); $('open').focus(); });
  $('opened-print').addEventListener('click', () => window.print());
  $('opened-save').addEventListener('click', () => {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([`${JSON.stringify(opened, null, 2)}\n`], { type: 'application/json' })), download: fileName(opened) });
    link.click();
    URL.revokeObjectURL(link.href);
  });

  // --- Kept, so that it can be fetched again: by its recipe if it was made here, whole if it was read from a file. ---
  async function keep() {
    const state = page.state();
    const answer = await fetch(`${KEEP}/keep`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(opened ? { character: opened } : { recipe: page.file().madeWith.recipe }) });
    const { url, error } = await answer.json();
    if (!answer.ok || typeof url !== 'string') throw new Error(error ?? 'no address came back');
    const character = opened ?? page.file();
    remember({ name: character.name, line: line(character), url, ...(opened ? {} : { link: `#${serialize(state)}` }) });
    list();
    return url;
  }
  function list() {
    const kept = keptHere();
    $('kept-part').hidden = !kept.length || !KEEP;
    $('kept').replaceChildren(...kept.map((each) => {
      const item = document.createElement('li'), link = document.createElement('a'), words = document.createElement('span');
      link.textContent = each.name;
      link.href = each.link ?? each.url;
      if (!each.link) link.dataset.kept = each.url;
      words.textContent = ` ${String(each.line ?? '')}`;
      item.append(link, words);
      return item;
    }));
  }
  $('kept').addEventListener('click', async (e) => {
    if (!(e.target instanceof HTMLAnchorElement)) return;
    e.preventDefault();
    const url = e.target.dataset.kept;
    // One made here comes back by its own link, to be changed; one from a file, by its address, as it is.
    if (!url) {
      await show(null);
      page.open(parse(e.target.hash.slice(1)));
      return;
    }
    try { await take(await (await fetch(url)).text(), /** @type {HTMLAnchorElement} */ (e.target).textContent ?? 'It'); } catch { say('open-said', 'It could not be fetched.'); }
    $('opened').scrollIntoView();
  });
  for (const id of ['keep', 'opened-keep']) {
    $(id).hidden = !KEEP;
    $(id).addEventListener('click', async () => {
      const said = id === 'keep' ? 'copied' : 'opened-said';
      say(said, 'Keeping…');
      try { const url = await keep(); say(said, `Kept. Its address: ${url}`); } catch { say(said, 'It could not be kept: the keeping server did not answer.'); }
    });
  }

  // --- For a table: remembered for the tab, shown plainly, and a way back with the character or without. ---
  const known = knownTables(TABLES, location.hostname);
  const came = arrival(location.search, known);
  let table = came;
  try {
    if (came) sessionStorage.setItem('table', JSON.stringify({ back: came.back }));
    else table = arrival(`?for=table&back=${encodeURIComponent(JSON.parse(sessionStorage.getItem('table') ?? '{}').back ?? '')}`, known);
  } catch { /* No storage: the table is known for this page only. */ }
  // The table's words are taken out of the address, so that a link copied later is the character's alone.
  if (location.search) history.replaceState(null, '', `${location.pathname}${location.hash}`);
  if (table && KEEP) {
    const { back } = table;
    $('for-table').hidden = false;
    /** @type {HTMLAnchorElement} */ ($('back-to-table')).href = back;
    $('use').addEventListener('click', async () => {
      say('use-said', 'Keeping…');
      try { location.assign(returnTo(back, await keep())); } catch { say('use-said', 'It could not be kept, so it cannot go to the table yet: the keeping server did not answer.'); }
    });
  }
  // Once the page has drawn itself for the first time.
  if (came?.at) { const { at } = came; setTimeout(() => page.at(at), 0); }

  list();
  window.addEventListener('beforeprint', () => { draw(); });
  return { draw };
}
