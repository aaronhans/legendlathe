/**
 * Coming here from a table, and going back to it with a character. Pure: no DOM. The whole of the
 * agreement is the table's `docs/handshake.md`; what this app does of it is here.
 *
 * A table sends a visitor with `?for=table&back=<its address>`, and perhaps `at=<where to open>`, before
 * the `#` (which names a character, if they have one). `back` is honoured only if it is exactly one of
 * the tables this site knows: that is what stops the link being used to send people somewhere else.
 */

/** Where a character may be opened at: its level, or its spells. Anything else opens it as usual. */
export const PLACES = ['level', 'spells'];

/** The tables known here: those of a developer's own machine only when this site is on one too. @param {string[]} tables @param {string} host this site's own host name */
export const knownTables = (tables, host) => tables.filter((table) => {
  const local = (/** @type {string} */ name) => name === 'localhost' || name === '127.0.0.1';
  try { return !local(new URL(table).hostname) || local(host); } catch { return false; }
});

/**
 * What an address says of a table, if it says it rightly; and nothing otherwise.
 * @param {string} search the address's query, `?…` @param {string[]} known tables, by exact address
 * @returns {{ back: string, at?: string } | null}
 */
export function arrival(search, known) {
  const given = new URLSearchParams(search);
  const back = given.get('back') ?? '';
  if (given.get('for') !== 'table' || !known.includes(back)) return null;
  const at = given.get('at') ?? '';
  return PLACES.includes(at) ? { back, at } : { back };
}

/** The address that takes a kept character back to its table. @param {string} back @param {string} url the kept file's address */
export const returnTo = (back, url) => `${back}?add=${encodeURIComponent(url)}`;
