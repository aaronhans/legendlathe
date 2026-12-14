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
  assert.deepEqual([file.format, file.version, file.species.name, file.classes[0].name, file.classes[0].level], ['legend-lathe-character', '0.2', 'Elf', 'Wizard', 5]);
  // The way back: the file's own address opens the same character.
  assert.equal(file.madeWith.url.split('#')[0], page.url().split('#')[0]);
  assert.equal(new URLSearchParams(file.madeWith.url.split('#')[1]).get('class'), 'wizard');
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

test('by hand: a feat in place of an Ability Score Improvement fills the whole of it, and its choices are there to make', async () => {
  const { page, errors, context } = await open('#ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.23,-0.55&seed=7&level=6&class=fighter&species=orc&background=acolyte&scores=15.10.14.10.10.10&raise=str.con&mode=plain');
  await page.click('#change-scores > summary');
  const options = (id) => page.locator(`#${id} option`).evaluateAll((all) => all.map((o) => o.value));
  // A fighter may have a Fighting Style feat there, with the Origin feats and Grappler.
  assert.deepEqual((await options('i-0-0')).slice(6), ['grappler', 'alert', 'magic-initiate-cleric', 'magic-initiate-druid', 'magic-initiate-wizard', 'savage-attacker', 'skilled', 'archery', 'defense', 'great-weapon', 'two-weapon']);
  const strength = await page.textContent('#t-str');
  // Alert at level 4: no point, the second of the two says so and cannot be changed, and the feat is had.
  await page.selectOption('#i-0-0', 'alert');
  assert.deepEqual([await page.inputValue('#i-0-1'), await page.isDisabled('#i-0-1')], ['feat', true]);
  assert.ok(page.url().includes('rises=alert.'), page.url());
  assert.notEqual(await page.textContent('#t-str'), strength, 'the two points are gone from Strength');
  assert.equal(await page.textContent('#improve-warning'), '');
  // Magic Initiate of another list than the background's: its spells are there to choose.
  await page.selectOption('#i-1-0', 'magic-initiate-wizard');
  assert.ok(page.url().includes('rises=alert.feat.magic-initiate-wizard.'), page.url());
  assert.ok(await page.locator('text=Magic Initiate (Wizard)').count() > 0);
  // A list had already is said to be.
  await page.selectOption('#i-1-0', 'magic-initiate-cleric');
  assert.match(await page.textContent('#improve-warning'), /only once/);
  // Back to points: the second is open again, with an ability in it.
  await page.selectOption('#i-0-0', 'con');
  assert.deepEqual([await page.isDisabled('#i-0-1'), ['str', 'dex', 'con', 'int', 'wis', 'cha'].includes(await page.inputValue('#i-0-1'))], [false, true]);
  // A wizard has no Fighting Style feat to take.
  await page.selectOption('#k-class', 'wizard');
  assert.ok(!(await options('i-0-0')).includes('archery'));
  assert.deepEqual(errors, []);
  await context.close();
});

test('by hand: a second class takes some of the levels, says what the SRD asks of it, and has spells of its own to choose', async () => {
  const { page, errors, context } = await open('#ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.23,-0.55&seed=7&level=6&class=fighter&species=orc&background=acolyte&scores=15.10.14.10.10.10&raise=str.con&mode=plain');
  // None to begin with, and the first class is not offered again.
  assert.deepEqual([await page.inputValue('#also-class'), await page.isDisabled('#also-level'), await page.locator('#also-class option[value=fighter]').isDisabled()], ['', true, true]);
  await page.selectOption('#also-class', 'wizard');
  assert.ok(page.url().includes('also=wizard.1'), page.url());
  // One level of it, the rest the fighter's; and Intelligence 10 is under the 13 asked for: said, not refused.
  assert.match(await page.textContent('#also-warning'), /Fighter 5, Wizard 1\..*Wizard needs Intelligence 13/);
  await page.selectOption('#also-level', '3');
  assert.ok(page.url().includes('also=wizard.3'), page.url());
  assert.match(await page.textContent('#f-summary'), /orc fighter and wizard/i);
  // The wizard's spells are the character's own spells: a fighter has none. A level 3 wizard's slots.
  assert.match(await page.textContent('#f-casting'), /Intelligence.*4 of level 1, 2 of level 2/);
  assert.equal(await page.isHidden('#own-spells2'), true);
  // The level in it cannot be the whole level.
  assert.equal(await page.locator('#also-level option[value="6"]').isDisabled(), true);
  // Begun as a cleric instead: two that cast, each named, sharing one table of slots (cleric 3 and wizard 3 count as 6).
  await page.selectOption('#k-class', 'cleric');
  assert.match(await page.textContent('#f-casting'), /^Cleric: Wisdom.*4 of level 1, 3 of level 2, 3 of level 3/);
  assert.match(await page.textContent('#f-casting2'), /^Wizard: Intelligence.*4 of level 1, 3 of level 2, 3 of level 3/);
  // The second class's spells are chosen in a list of their own, and kept in the link apart from the first's.
  await page.click('#change-spells2 > summary');
  await page.locator('#pick2 input').first().check();
  assert.ok(/spells2=[a-z-]+/.test(page.url()) && !/[&#]spells=/.test(page.url()), page.url());
  assert.match(await page.textContent('#spell-warning2'), /A level 3 wizard has/);
  // At level 1 there is no second class, and it is said why.
  await page.selectOption('#level', '1');
  assert.match(await page.textContent('#also-warning'), /level of 2 or more/);
  assert.equal(await page.isHidden('#own-spells2'), true);
  // The file has both classes.
  await page.selectOption('#level', '6');
  assert.equal(await wide(page), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('by hand: Ability Score Improvements point by point, and the Epic Boon', async () => {
  const { page, errors, context } = await open('#ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.23,-0.55&seed=7&level=19&class=wizard&species=orc&background=acolyte&scores=15.10.14.10.10.10&raise=wis.cha&mode=plain&common=potion-of-healing&common2=potion-of-healing&uncommon=bag-of-holding&uncommon2=bag-of-holding&uncommon3=bag-of-holding&uncommon4=bag-of-holding');
  await page.click('#change-scores > summary');
  const final = (ability) => page.textContent(`#t-${ability}`);
  // A wizard's four improvements, at 4, 8, 12 and 16; left alone they go to the highest score until it is 20.
  assert.deepEqual(await page.locator('#improve-list .at').allTextContents(), ['Level 4', 'Level 8', 'Level 12', 'Level 16']);
  assert.equal(await page.inputValue('#i-0-0'), 'str');
  // One point each to Dexterity and Constitution at level 4.
  assert.equal(await final('dex'), '10 (+0)');
  await page.selectOption('#i-0-0', 'dex');
  await page.selectOption('#i-0-1', 'con');
  assert.equal(await final('dex'), '11 (+0)');
  assert.ok(page.url().includes('rises=dex.con.'));
  // The boon: Spell Recall, whose point may go only to Intelligence, Wisdom or Charisma.
  assert.ok(await page.isVisible('#k-boon'));
  await page.selectOption('#k-boon', 'recall');
  assert.deepEqual(await page.locator('#k-boon-to option').evaluateAll((all) => all.map((o) => o.value)), ['int', 'wis', 'cha']);
  const was = await final('int');
  await page.selectOption('#k-boon-to', 'int');
  assert.match(await page.textContent('#d-boon'), /Free Casting/);
  assert.match(await page.textContent('#f-features'), /Epic Boon: Boon of Spell Recall/);
  assert.equal(parseInt(await final('int'), 10), 11, `Intelligence was ${was}`);
  // At a lower level there is no boon, and fewer improvements.
  await page.selectOption('#level', '5');
  assert.equal(await page.isVisible('#k-boon'), false);
  assert.equal(await page.locator('#improve-list li').count(), 1);
  assert.equal(await page.inputValue('#i-0-0'), 'dex', 'what was chosen at level 4 holds');
  await page.selectOption('#level', '3');
  assert.equal(await page.isVisible('#improve-part'), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('by hand: the further choices are there for those who have them, change the sheet, and are in the file', async () => {
  const ring = '#ring=mirror.wraps.bow.spellbook.beads.pelt.key.hammer&at=0.23,-0.55&seed=7';
  const { page, errors, context } = await open(`${ring}&level=6&class=rogue&species=dragonborn&background=soldier&mode=plain`);
  const shown = async () => page.evaluate(() => [...document.querySelectorAll('dd.chosen-row')].filter((row) => !row.hidden).map((row) => row.id.replace('pick-', '')));
  assert.deepEqual(await shown(), ['ancestry', 'armor', 'shield', 'carried', 'common', 'uncommon', 'expertise', 'mastery', 'languages', 'gaming']);
  // One of a list: a dragonborn's dragon, with what it means beside it.
  await page.selectOption('#p-ancestry', 'silver');
  assert.match(await page.textContent("#d-ancestry"), /Damage Type: Cold/);
  assert.ok(page.url().includes('ancestry=silver'));
  // Several to tick: Expertise, four for a rogue of level 6, from the skills they have.
  await page.click('#change-expertise > summary');
  assert.match(await page.textContent('#c-expertise'), /Chosen: 4 of 4/);
  await page.locator('#p-expertise input:checked').first().uncheck();
  assert.match(await page.textContent('#c-expertise'), /Chosen: 3 of 4/);
  assert.match(await page.textContent('#w-expertise'), /has 4, not 3/);
  assert.equal(((await page.textContent('#f-skills')).match(/Expertise/g) ?? []).length, 3);
  // Languages: Common and Thieves' Cant are always there; a rare one is open to a rogue, who has one more.
  assert.match(await page.textContent('#f-pick-languages'), /^Common, .*Thieves’ Cant$/);
  // A soldier's gaming set is among the tools.
  await page.selectOption('#p-gaming', 'dragonchess');
  assert.match(await page.textContent('#f-tools'), /Gaming Set \(Dragonchess\), Thieves’ Tools/);
  // A magic item: one of its rarity, with the SRD's words beside it; and what it adds is in the numbers.
  await page.selectOption('#p-armor', 'leather');
  const before = Number(await page.textContent('#f-armorClass'));
  await page.selectOption('#p-uncommon', 'cloak-of-protection');
  assert.match(await page.textContent('#d-uncommon'), /Requires Attunement.*\+1 bonus to Armor Class and saving throws/);
  assert.equal(Number(await page.textContent('#f-armorClass')), before + 1);
  // Armor: any of the table, and what it does to one not trained with it is said, not refused.
  await page.selectOption('#p-armor', 'plate');
  assert.match(await page.textContent('#w-armor'), /Not open to this character/);
  assert.match(await page.textContent('#f-armor'), /No training with Heavy armor/);
  assert.equal(await page.textContent('#f-armorClass'), '19');
  // Weapons carried: each in the list with this character's own numbers; one more ticked is one more attack.
  await page.click('#change-carried > summary');
  assert.match(await page.locator('#p-carried li', { hasText: 'Halberd' }).textContent(), /Halberd: [+−]\d+ to hit, 1d10.*not trained/);
  const carriedBefore = await page.locator('#p-carried input:checked').count();
  await page.locator('#p-carried li', { hasText: 'Halberd' }).locator('input').check();
  assert.match(await page.textContent('#f-pick-carried'), /Halberd: /);
  // The file has them all.
  await page.goto(`${page.url()}&pass=3`.replace('mode=plain&', ''));
  await page.reload();
  await page.waitForSelector('#save');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
  const file = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.deepEqual(file.choices.find((choice) => choice.id === 'ancestry').chosen, [{ id: 'silver', name: 'Silver (Cold)' }]);
  assert.equal(file.proficiencies.expertise.length, 3);
  assert.ok(file.languages.includes('Common') && file.languages.includes('Thieves’ Cant'));
  assert.ok(file.proficiencies.tools.includes('Gaming Set (Dragonchess)'));
  assert.equal(file.weaponMasteries.length, 2);
  assert.deepEqual([file.armor.id, file.armor.trained, file.armorClass], ['plate', false, 19]);
  assert.ok(file.magicItems.some((item) => item.id === 'cloak-of-protection' && item.attunement));
  assert.equal(file.attacks.length, carriedBefore + 1);
  assert.ok(file.attacks.some((attack) => attack.weapon === 'halberd' && !attack.proficient) && file.rolls.some((roll) => roll.id === 'damage-halberd'));

  // A warlock: an invocation that needs another is said to, not refused.
  await page.goto(`${site.url}/index.html${ring}&level=5&class=warlock&species=human&background=sage&mode=plain&invocations=thirsting-blade.eldritch-mind`);
  await page.reload();
  await page.waitForSelector('#k-name');
  assert.match(await page.textContent('#w-invocations'), /has 5, not 2.*Not open.*Thirsting Blade/);
  assert.equal(await page.isVisible('#p-size'), true, 'a human is Medium or Small');
  await page.selectOption('#p-size', 'small');
  assert.ok(page.url().includes('size=small'));
  // A cleric: a Thaumaturge has one more cantrip than a Protector.
  await page.goto(`${site.url}/index.html${ring}&level=1&class=cleric&species=orc&background=acolyte&mode=plain&order=protector`);
  await page.reload();
  await page.waitForSelector('#k-name');
  const cantrips = await page.locator('#s-cantrips li').count();
  await page.selectOption('#p-order', 'thaumaturge');
  assert.equal(await page.locator('#s-cantrips li').count(), cantrips + 1);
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

test('a name as long as a name may be is kept whole, and makes nothing wider than the screen', async () => {
  // The owner, 2026-12-13: a long thing is somebody's own choice and is kept; the layout need only not break.
  const long = `${'Wolfeschlegelsteinhausenbergerdorff'.repeat(5)} the ${'Unhyphenated'.repeat(2)}`.slice(0, 200);
  for (const [width, mode] of [[320, ''], [320, '&mode=plain'], [320, '&pass=3'], [1280, '&pass=3']]) {
    const { page, errors, context } = await open(`${WIZARD}&name=${encodeURIComponent(long)}${mode}`, { viewport: { width, height: 740 } });
    assert.equal(await page.inputValue('#k-name'), long, 'kept whole');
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

// How many pages is not held to (Aaron, 2026-12-06: not to be cramped to a page count; it may run on if it must).
// The sheet is one part and the spells begin a page of their own, so a caster's is never less than two.
test('the finished sheet prints, black on white, with the spells on a page of their own', async () => {
  const { page, context } = await open(`${WIZARD}&pass=3`);
  await page.emulateMedia({ media: 'print' });
  await page.waitForFunction(() => document.getElementById('paper').shadowRoot?.querySelector('.spells-page'));
  const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1');
  const pages = (pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  assert.ok(pages >= 2, `${pages} pages`);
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
