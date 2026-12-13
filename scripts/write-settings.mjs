/**
 * Write the site's settings (src/settings.js) for where it is being put up: the tables a
 * visitor may be sent back to, and where characters are kept. The copy in the repository is a
 * developer's own machine; a deploy writes the real one into what it publishes
 * (.github/workflows/deploy.yml), never into the repository.
 *
 *   KEEP=https://… TABLES="https://tinytabletop.ink/" node scripts/write-settings.mjs <file to write>
 *
 * `TABLES` is exact addresses, each ending in "/", with spaces or commas between. `KEEP` has
 * no "/" at its end. Anything else is refused: a wrong address here is a site that sends
 * people nowhere, or to somebody else.
 */
import { writeFileSync } from 'node:fs';

/** The settings file's text, or an Error saying what is wrong with what was given. @param {{ KEEP?: string, TABLES?: string }} env */
export function settingsFrom(env) {
  const tables = (env.TABLES ?? '').split(/[\s,]+/).filter(Boolean);
  const keep = env.KEEP ?? '';
  const address = (/** @type {string} */ text) => { try { return new URL(text); } catch { return null; } };
  if (!tables.length) return new Error('TABLES names no table.');
  for (const table of tables) {
    const at = address(table);
    if (!at || at.protocol !== 'https:' || at.href !== table || at.search || at.hash || !table.endsWith('/')) return new Error(`TABLES: "${table}" is not a table's exact https address ending in "/".`);
  }
  const kept = address(keep);
  if (!kept || kept.protocol !== 'https:' || keep.endsWith('/') || kept.search || kept.hash || kept.origin !== keep) return new Error(`KEEP: "${keep}" is not an https origin with no "/" at its end.`);
  return `/**
 * The addresses of the other sites this one knows, by exact address. Written when the site was
 * put up (scripts/write-settings.mjs): do not edit here.
 *
 * - \`TABLES\`: the tables a visitor may be sent back to (\`arrive.js\`). Any other \`back\` is not honoured.
 * - \`KEEP\`: where characters are kept (\`keep/\`). Empty, and nothing on the page offers to keep one.
 */
export const TABLES = ${JSON.stringify(tables)};
export const KEEP = ${JSON.stringify(keep)};
`;
}

if (process.argv[1] === import.meta.filename) {
  const out = process.argv[2];
  const made = settingsFrom(process.env);
  if (!out || made instanceof Error) {
    console.error(made instanceof Error ? made.message : 'Say which file to write.');
    process.exit(1);
  }
  writeFileSync(out, made);
}
