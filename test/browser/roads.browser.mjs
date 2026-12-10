/**
 * The roads in and out of the page that are not the ring, in a real browser: a file opened, a character
 * kept, and the trip from a table and back. The keeping server and the table are stood in for here, so
 * that nothing but this site is running: the keeping is done by `keep/core.js` itself.
 *
 *   npm run test:browser
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from '../../scripts/browser.mjs';
import { serve } from './serve.mjs';
import { keep } from '../../keep/core.js';
import { SPELL_TEXT } from '../../src/spell-text.js';

const schema = JSON.parse(readFileSync(new URL('../../docs/character.schema.json', import.meta.url), 'utf8'));
const example = (name) => JSON.parse(readFileSync(new URL(`../../docs/examples/${name}.character.json`, import.meta.url), 'utf8'));
const asFile = (character, name = 'a.character.json') => ({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(character)) });
const KEEP = 'http://localhost:5176', TABLE = 'http://localhost:5174/';
const WIZARD = '#ring=spellbook.brooch.skull.lute.beads.pelt.key.hammer&at=0.10,-0.60&seed=7&level=5&class=wizard&species=elf&name=Ilverin&pass=3';

let site, browser;
before(async () => { site = await serve(); browser = await (await chromium()).launch(); });
after(async () => { await browser?.close(); await site?.close(); });

/** A page at the site, with the keeping server and the table stood in for, and every error collected. */
async function open(address = '') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const kept = new Map(), errors = [], visits = [];
  const outside = { schema, texts: SPELL_TEXT, site: `${site.url}/index.html`, has: async (path) => kept.has(path), put: async (path, text) => { kept.set(path, text); } };
  await context.route(`${KEEP}/**`, async (route) => {
    const request = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' };
    const path = new URL(request.url()).pathname.slice(1);
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (request.method() === 'GET') return kept.has(path) ? route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: kept.get(path) }) : route.fulfill({ status: 404, headers: cors });
    const answer = await keep(JSON.parse(request.postData() ?? 'null'), outside);
    return route.fulfill({ status: answer.status, headers: cors, contentType: 'application/json', body: JSON.stringify(answer.status === 200 ? { url: `${KEEP}/${answer.path}` } : { error: answer.error }) });
  });
  await context.route(`${TABLE}**`, (route) => { visits.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>The table</title>' }); });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(`${site.url}/index.html${address}`);
  await page.waitForSelector('#k-name');
  return { page, context, kept, errors, visits };
}
const onPaper = (page) => page.evaluate(() => document.getElementById('paper').shadowRoot?.textContent ?? '');

test('a file the page saved opens as that character, ready to be changed', async () => {
  const { page, context, errors } = await open();
  await page.setInputFiles('#open-file', asFile(example('ilverin')));
  await page.waitForFunction(() => document.body.classList.contains('done'));
  assert.equal(await page.inputValue('#k-name'), 'Ilverin');
  assert.deepEqual([await page.inputValue('#k-class'), await page.inputValue('#level')], ['wizard', '5']);
  assert.equal(new URLSearchParams(page.url().split('#')[1]).get('pass'), '3');
  assert.equal(await page.isVisible('#opened'), false);
  assert.match(await page.textContent('#open-said'), /Opened Ilverin/);
  // And is theirs to change from there.
  await page.click('#tweak');
  assert.equal(await page.isEnabled('#k-class'), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test('a file changed by hand is shown as it is, on a sheet of its own, and what is not a character is refused in words', async () => {
  const { page, context, errors } = await open();
  const changed = { ...example('merry-underbough'), name: 'Merry <i>the Bold</i>', armorClass: 25 };
  await page.setInputFiles('#open-file', asFile(changed));
  await page.waitForSelector('#opened:not([hidden])');
  assert.equal(await page.textContent('#opened-name'), 'Merry <i>the Bold</i>');
  assert.equal(await page.isVisible('#pad'), false);
  assert.equal(await page.isVisible('#paper'), true);
  const paper = await onPaper(page);
  assert.ok(paper.includes('Merry <i>the Bold</i>') && paper.includes('25') && paper.includes('Oath of Devotion'));
  assert.equal(await page.evaluate(() => document.getElementById('paper').shadowRoot.querySelectorAll('.box').length), 6);
  // It saves as the file it is, and closes back to the page that was there.
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#opened-save')]);
  assert.equal(download.suggestedFilename(), 'merry-i-the-bold-i.character.json');
  await page.click('#opened-close');
  assert.equal(await page.isVisible('#pad'), true);
  assert.equal(await page.isVisible('#paper'), false);
  for (const [file, said] of [[{ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('not json at all') }, /not a character file/], [asFile({ format: 'something-else' }, 'map.json'), /could not be opened/], [asFile({ ...example('brakka'), version: '9.9' }, 'new.json'), /only 0\.2 is read/]]) {
    await page.setInputFiles('#open-file', file);
    await page.waitForFunction((want) => new RegExp(want).test(document.getElementById('open-said').textContent), said.source);
    assert.equal(await page.isVisible('#opened'), false);
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('an opened file prints as its own sheet, black on white, on a page on its side', async () => {
  const { page, context } = await open();
  await page.setInputFiles('#open-file', asFile({ ...example('sable'), name: 'Sable Changed' }));
  await page.waitForSelector('#opened:not([hidden])');
  await page.emulateMedia({ media: 'print' });
  const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1');
  assert.ok((pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length >= 2);
  assert.match(pdf, /\/MediaBox\s*\[\s*0\s+0\s+79[12]/);   // eleven inches across
  assert.equal(await page.isVisible('#opened-print'), false);
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('paper')).getPropertyValue('--plate').trim()), '#000');
  await context.close();
});

test('from a table: the word is shown, the character is kept, and the table gets its address; nobody else can be sent to', async () => {
  const { page, context, kept, errors, visits } = await open(`?for=table&back=${encodeURIComponent(TABLE)}${WIZARD}`);
  assert.equal(await page.isVisible('#for-table'), true);
  assert.equal(await page.getAttribute('#back-to-table', 'href'), TABLE);
  assert.equal(new URL(page.url()).search, '', 'the table’s words are still in the address');
  // Still known after moving about the page and loading it again.
  await page.reload();
  await page.waitForSelector('#k-name');
  assert.equal(await page.isVisible('#for-table'), true);
  await Promise.all([page.waitForURL(`${TABLE}?add=*`), page.click('#use')]);
  const added = new URL(page.url()).searchParams.get('add');
  assert.match(added, /^http:\/\/localhost:5176\/c\/[0-9a-f]{32}\/ilverin\.character\.json$/);
  assert.equal(kept.size, 1);
  const file = JSON.parse([...kept.values()][0]);
  assert.deepEqual([file.name, file.classes[0].name, file.level, file.hitPoints.current], ['Ilverin', 'Wizard', 5, file.hitPoints.max]);
  assert.ok(file.spellcasting[0].cantrips[0].description.length > 40);
  assert.equal(visits.length, 1);
  assert.deepEqual(errors, []);
  await context.close();

  for (const query of [`?for=table&back=${encodeURIComponent('https://evil.example/')}`, `?for=table&back=${encodeURIComponent(`${TABLE}x`)}`, `?back=${encodeURIComponent(TABLE)}`]) {
    const other = await open(`${query}${WIZARD}`);
    assert.equal(await other.page.isVisible('#for-table'), false, query);
    await other.context.close();
  }
});

test('from a table, to change one thing: the form opens at the level, or at the spells', async () => {
  const level = await open(`?for=table&back=${encodeURIComponent(TABLE)}&at=level${WIZARD}`);
  await level.page.waitForFunction(() => document.body.classList.contains('plain') && !document.body.classList.contains('done'));
  await level.page.waitForFunction(() => document.activeElement?.id === 'level');
  assert.equal(await level.page.isVisible('#for-table'), true);
  await level.context.close();
  const spells = await open(`?for=table&back=${encodeURIComponent(TABLE)}&at=spells${WIZARD}`);
  await spells.page.waitForFunction(() => document.body.classList.contains('plain') && !document.body.classList.contains('done'));
  assert.ok(await spells.page.evaluate(() => { const box = document.getElementById('spells-part').getBoundingClientRect(); return box.top < innerHeight && box.bottom > 0; }));
  // A place that is not known opens the character as usual.
  const other = await open(`?for=table&back=${encodeURIComponent(TABLE)}&at=items${WIZARD}`);
  assert.equal(await other.page.evaluate(() => document.body.classList.contains('done')), true);
  assert.deepEqual([...level.errors, ...spells.errors, ...other.errors], []);
  await spells.context.close();
  await other.context.close();
});

test('a character kept here is listed in this browser, and comes back from the list: one made here by its link, one from a file by its address', async () => {
  const { page, context, kept, errors } = await open(WIZARD);
  await page.click('#keep');
  await page.waitForFunction(() => /^Kept\. Its address: http/.test(document.getElementById('copied').textContent));
  await page.setInputFiles('#open-file', asFile({ ...example('brakka'), name: 'Brakka Changed' }));
  await page.waitForSelector('#opened:not([hidden])');
  await page.click('#opened-keep');
  await page.waitForFunction(() => /^Kept\./.test(document.getElementById('opened-said').textContent));
  assert.equal(kept.size, 2);
  await page.goto(`${site.url}/index.html`);
  await page.waitForSelector('#kept-part:not([hidden])');
  assert.deepEqual(await page.locator('#kept a').allTextContents(), ['Brakka Changed', 'Ilverin']);
  await page.click('#kept a >> text=Brakka Changed');
  await page.waitForSelector('#opened:not([hidden])');
  assert.ok((await onPaper(page)).includes('Brakka Changed'));
  await page.click('#opened-close');
  await page.click('#kept a >> text=Ilverin');
  await page.waitForFunction(() => document.getElementById('k-name').value === 'Ilverin');
  assert.deepEqual(errors, []);
  await context.close();
});
