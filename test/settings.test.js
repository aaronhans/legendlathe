/**
 * The settings a deploy writes into the site (scripts/write-settings.mjs): the tables a visitor
 * may be sent back to, and where characters are kept. A wrong address there is a site that sends
 * people nowhere, or to somebody else, so what is written must be exactly what was given, and
 * anything that is not a plain https address must be refused.
 *
 *   FUZZ=5000 node --test test/settings.test.js     many more
 *   FUZZ_SEED=… FUZZ=1 node --test …                the one case a failure names
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settingsFrom } from '../scripts/write-settings.mjs';

const RUNS = Number(process.env.FUZZ) || 300;
const FIRST = Number(process.env.FUZZ_SEED) || 1;
/** A stream of numbers from a seed (mulberry32). @param {number} seed */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** @param {(rand: () => number) => void | Promise<void>} check */
async function many(check) {
  for (let seed = FIRST; seed < FIRST + RUNS; seed++) {
    try { await check(rng(seed)); } catch (err) { /** @type {Error} */ (err).message = `FUZZ_SEED=${seed} FUZZ=1: ${/** @type {Error} */ (err).message}`; throw err; }
  }
}
const one = (/** @type {() => number} */ rand, /** @type {any[]} */ list) => list[Math.floor(rand() * list.length)];

const GOOD_TABLES = ['https://tinytabletop.ink/', 'https://table.example/', 'https://play.example:8443/'];
const GOOD_KEEPS = ['https://abc123.execute-api.us-east-1.amazonaws.com', 'https://keep.legendlathe.ink', 'https://k.example:8443'];
/** Addresses that must never be written: not https, not exact, with something after them, or not addresses. */
const BAD_TABLES = ['https://tinytabletop.ink', 'http://tinytabletop.ink/', 'https://tinytabletop.ink/?x=1', 'https://tinytabletop.ink/#t', 'https://TinyTabletop.ink/', 'javascript:alert(1)', '//tinytabletop.ink/', 'tinytabletop.ink/', 'https://a.example/"];alert(1);//', 'https://a.example/x'];
const BAD_KEEPS = ['', 'https://k.example/', 'http://k.example', 'https://k.example/keep', 'https://k.example?x=1', 'k.example', 'javascript:alert(1)', 'https://k.example";alert(1);//', 'https://K.example'];

/** What a settings file says, read as the page would read it. @param {string} text */
const read = (text) => import(`data:text/javascript,${encodeURIComponent(text)}`);

test('fuzz: settings written for a deploy say exactly the addresses given, and anything else is refused', async () => {
  await many(async (rand) => {
    const tables = Array.from({ length: 1 + Math.floor(rand() * 3) }, () => one(rand, GOOD_TABLES));
    const keep = one(rand, GOOD_KEEPS);
    const between = one(rand, [' ', ',', ', ', '\n', '  ']);
    const made = settingsFrom({ KEEP: keep, TABLES: tables.join(between) });
    assert.equal(typeof made, 'string', String(made));
    assert.deepEqual(settingsFrom({ KEEP: keep, TABLES: tables.join(between) }), made, 'the same twice');
    const settings = await read(/** @type {string} */ (made));
    assert.deepEqual(settings.TABLES, tables, 'the tables as given, in order');
    assert.equal(settings.KEEP, keep);
    // One bad address among good ones, and nothing is written.
    const badTables = [...tables];
    badTables[Math.floor(rand() * badTables.length)] = one(rand, BAD_TABLES);
    assert.ok(settingsFrom({ KEEP: keep, TABLES: badTables.join(' ') }) instanceof Error, `written with a bad table: ${badTables}`);
    assert.ok(settingsFrom({ KEEP: one(rand, BAD_KEEPS), TABLES: tables.join(' ') }) instanceof Error, 'written with a bad place to keep');
    assert.ok(settingsFrom({ KEEP: keep, TABLES: one(rand, ['', ' ', ','])}) instanceof Error, 'written with no table');
    assert.ok(settingsFrom({}) instanceof Error);
  });
});
