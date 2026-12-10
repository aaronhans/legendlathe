/**
 * The addresses of the other sites this one knows, by exact address. They are settings, given when the
 * site is put up, and not part of the code: what is here is a developer's own machine, and putting the
 * site up writes this file again.
 *
 * - `TABLES`: the tables a visitor may be sent back to (`arrive.js`). Any other `back` is not honoured.
 * - `KEEP`: where characters are kept (`keep/`). Empty, and nothing on the page offers to keep one.
 */
export const TABLES = ['http://localhost:5174/'];
export const KEEP = 'http://localhost:5176';
