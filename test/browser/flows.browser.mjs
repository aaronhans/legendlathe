/**
 * The page, driven in a real browser: that what a person does reaches the state, and that
 * what follows is on the sheet. What the state does is tried by the thousand in
 * `test/state.test.js`; here it is the wiring, the layout and the files that come out.
 *
 *   npm run test:browser
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '../../scripts/browser.mjs';
import { serve } from './serve.mjs';
import { rng } from '../../src/make.js';

/** A wood elf wizard of level 5 on a ring of her own, so that every run sees the same character. */
const WIZARD = '#ring=spellbook.brooch.skull.lute.beads.pelt.key.hammer&at=0.10,-0.60&seed=7&level=5&class=wizard&species=elf';
const WAIT = 1500;   // longer than any movement on the page

let site, browser;
before(async () => { site = await serve(); browser = await (await chromium()).launch(); });
after(async () => { await browser?.close(); await site?.close(); });

/** A page at the site, with every error it meets collected. */
async function open(hash = '', options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(`${site.url}/index.html${hash}`);
  await page.waitForSelector('#k-name');
  return { page, errors, context };
}
const who = async (page) => [await page.inputValue('#k-name'), await page.inputValue('#k-species'), await page.inputValue('#k-class'), await page.inputValue('#k-background'), await page.textContent('.scores')].join(' | ');
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
const base = (page) => page.evaluate(() => ['str', 'dex', 'con', 'int', 'wis', 'cha'].map((a) => Number(document.getElementById(`b-${a}`).textContent)));
const adds = (page) => page.evaluate(() => ['str', 'dex', 'con', 'int', 'wis', 'cha'].map((a) => { const s = document.getElementById(`r-${a}`); return s.hidden ? null : Number(s.value); }));

test('a fresh page shows a ring of eight things and a character, with nothing gone wrong', async () => {
  const { page, errors, context } = await open();
  assert.equal(await page.locator('.thing').count(), 8);
  assert.ok((await page.inputValue('#k-name')).length > 0);
  assert.ok(await page.isVisible('#refine'));
  assert.equal(await wide(page), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('rough out, refine, done: who they are holds, the details turn, and the file saved is the character on the sheet', async () => {
  const { page, errors, context } = await open(WIZARD);
  const was = await who(page);
  await page.click('#refine');
  await page.waitForTimeout(WAIT);
  assert.ok(page.url().includes('pass=2'));
  assert.equal(await page.isVisible('#k-class'), false, 'the class is not to be changed while refining');
  assert.ok(await page.isVisible('#k-alignment'));
  // Drag about: the details turn, who they are does not.
  const pad = await (await page.$('#pad')).boundingBox();
  const details = new Set();
  for (const [x, y] of [[0.5, 0.2], [0.8, 0.5], [0.5, 0.8], [0.2, 0.5]]) {
    await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2);
    await page.mouse.down();
    await page.mouse.move(pad.x + pad.width * x, pad.y + pad.height * y, { steps: 4 });
    await page.mouse.up();
    details.add(await page.textContent('#f-allSpells') + await page.textContent('#f-skills'));
  }
  assert.ok(details.size > 1, 'dragging while refining changed nothing');
  await page.click('#done');
  await page.waitForTimeout(WAIT);
  assert.equal(await who(page), was);
  assert.ok(page.url().includes('pass=3'));
  assert.equal(await page.isVisible('#pad'), false);
  assert.ok(await page.isDisabled('#k-class'), 'the finished sheet is to read, not to change');
  // The file.
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
  const file = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.equal(download.suggestedFilename(), `${file.name.toLowerCase()}.character.json`);
  assert.deepEqual([file.format, file.version, file.species.name, file.classes[0].name, file.classes[0].level], ['legend-lathe-character', '0.1', 'Elf', 'Wizard', 5]);
  assert.equal(String(file.hitPoints.max), await page.textContent('#f-hitPoints'));
  assert.equal(file.name, await page.inputValue('#k-name'));
  // The link, opened elsewhere, is the same finished sheet.
  const other = await context.newPage();
  await other.goto(page.url());
  await other.waitForSelector('#copy');
  assert.equal(await who(other), was);
  // Back, and back again, to where it began.
  await page.click('#undone');
  await page.waitForTimeout(WAIT);
  await page.click('#unrefine');
  await page.waitForTimeout(WAIT);
  assert.ok(await page.isVisible('#refine'));
  assert.equal(await who(page), was);
  assert.deepEqual(errors, []);
  await context.close();
});

test('by hand: the three ways to set ability scores, and what the background adds', async () => {
  const { page, errors, context } = await open('#ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.23,-0.55&seed=7&class=fighter&species=orc&background=soldier&mode=plain');
  assert.equal(await page.isVisible('#pad'), false);
  await page.click('#change-scores > summary');
  const sorted = async () => (await base(page)).sort((a, b) => b - a).join();
  // The standard array: a score chosen changes places.
  assert.equal(await sorted(), '15,14,13,12,10,8');
  await page.selectOption('#a-dex', '15');
  assert.equal((await base(page))[1], 15);
  assert.equal(await sorted(), '15,14,13,12,10,8');
  // Point buy: steps, and no more than 27 points.
  await page.check('input[name="method"][value="buy"]');
  assert.match(await page.textContent('#score-count'), /Points left: 0 of 27/);
  assert.ok(await page.isDisabled('.by-buy button[data-ability="dex"][data-step="1"]'));
  await page.click('.by-buy button[data-ability="dex"][data-step="-1"]');
  assert.match(await page.textContent('#score-count'), /Points left: 2 of 27/);
  // Rolled: six from 3 to 18, and the dice shown.
  await page.check('input[name="method"][value="roll"]');
  await page.click('#roll');
  assert.equal(await page.locator('#dice li').count(), 6);
  for (const score of await base(page)) assert.ok(score >= 3 && score <= 18, String(score));
  // What the background adds: a soldier's Strength, Dexterity and Constitution; set one and the others follow.
  assert.deepEqual((await adds(page)).slice(3), [null, null, null]);
  for (const [ability, to] of [['dex', '2'], ['dex', '1'], ['str', '0'], ['con', '0']]) {
    await page.selectOption(`#r-${ability}`, to);
    const now = (await adds(page)).slice(0, 3);
    assert.equal(now.reduce((sum, n) => sum + n, 0), 3, `${ability} to ${to}: ${now}`);
    assert.equal(now[['str', 'dex', 'con'].indexOf(ability)], Number(to));
  }
  // The link gives it all back.
  const sheet = await who(page) + (await base(page)) + (await adds(page));
  await page.reload();
  await page.waitForSelector('#k-name');
  assert.equal(await who(page) + (await base(page)) + (await adds(page)), sheet);
  assert.deepEqual(errors, []);
  await context.close();
});

test('on a phone nothing is wider than the screen, by the ring, by hand, or done', async () => {
  for (const width of [320, 375]) for (const mode of ['', '&pass=2', '&mode=plain', '&pass=3']) {
    const { page, errors, context } = await open(WIZARD + mode, { viewport: { width, height: 740 }, isMobile: true, hasTouch: true });
    for (const id of ['change-scores', 'change-skills', 'change-spells']) await page.evaluate((i) => { document.getElementById(i).open = true; }, id);
    assert.equal(await wide(page), false, `${width} wide, ${mode || 'by the ring'}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test('everything that can be filled in or chosen has a name, in every view', async () => {
  for (const mode of ['', '&pass=2', '&mode=plain', '&pass=3']) {
    const { page, context } = await open(WIZARD + mode);
    for (const id of ['change-scores', 'change-skills', 'change-spells']) await page.evaluate((i) => { document.getElementById(i).open = true; }, id);
    const nameless = await page.evaluate(() => [...document.querySelectorAll('input, select, textarea, button')]
      .filter((el) => el.getClientRects().length)
      .filter((el) => !(el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.tagName === 'BUTTON' && el.textContent.trim())))
      .map((el) => el.outerHTML.slice(0, 80)));
    assert.deepEqual(nameless, [], mode || 'by the ring');
    await context.close();
  }
});

test('asked for less movement, the page goes straight to what follows', async () => {
  const { page, errors, context } = await open(WIZARD, { reducedMotion: 'reduce' });
  await page.click('#refine');
  assert.ok(await page.isVisible('#unrefine'));
  await page.click('#shuffle');
  assert.equal(await page.locator('.thing').count(), 8);
  assert.deepEqual(errors, []);
  await context.close();
});

test('the finished sheet prints on two pages, black on white', async () => {
  const { page, context } = await open(`${WIZARD}&pass=3`);
  await page.emulateMedia({ media: 'print' });
  const pdf = (await page.pdf({ format: 'Letter' })).toString('latin1');
  assert.equal((pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length, 2);
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)');
  assert.equal(await page.isVisible('#print'), false);
  await context.close();
});

test('the page that describes the format has no dead ends', async () => {
  const { page, errors, context } = await open();
  await page.goto(`${site.url}/format.html`);
  for (const href of await page.locator('a[href^="#"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')))) assert.equal(await page.locator(href).count(), 1, href);
  assert.equal((await page.request.get(`${site.url}/docs/character.schema.json`)).status(), 200);
  assert.equal(await wide(page), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('fuzz: a long run of pressing whatever is there breaks nothing, and the link still gives the sheet back', async () => {
  const seed = Number(process.env.FUZZ_SEED) || 1;
  const rand = rng(seed);
  const { page, errors, context } = await open('', { reducedMotion: 'reduce' });
  const done = [];
  for (let n = 0; n < (Number(process.env.FUZZ) || 80); n++) {
    // Whatever can be pressed or chosen now, but for what leaves the page or opens the system's own windows.
    const things = await page.locator('button:visible:not(#print):not(#save):not(#copy), select:visible, input[type="checkbox"]:visible, input[type="radio"]:visible, summary:visible').all();
    if (!things.length) break;
    const thing = things[Math.floor(rand() * things.length)];
    const tag = await thing.evaluate((el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.dataset.id ? `[${el.dataset.id}]` : ''}`);
    done.push(tag);
    if (tag.startsWith('select')) {
      const options = await thing.locator('option').evaluateAll((all) => all.map((o) => o.value));
      if (options.length && !(await thing.isDisabled())) await thing.selectOption(options[Math.floor(rand() * options.length)]);
    } else if (!(await thing.isDisabled())) {
      await thing.click({ timeout: 2000 }).catch(() => {});
    }
    assert.deepEqual(errors, [], `FUZZ_SEED=${seed}, after ${done.slice(-6).join(', ')}`);
    assert.equal(await wide(page), false, `wider than the screen after ${done.slice(-6).join(', ')}`);
  }
  // The link gives the same sheet back.
  const sheet = await who(page);
  await page.reload();
  await page.waitForSelector('#k-name');
  assert.equal(await who(page), sheet, `FUZZ_SEED=${seed}: the link gave another character`);
  await context.close();
});
