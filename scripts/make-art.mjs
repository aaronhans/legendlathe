/**
 * Cut two sheets of drawings (dark lines on white or on nothing, the weapons in the order of the SRD's
 * Weapons table and the armor in the order of its Armor table) into a picture for each thing, in `art/`,
 * and write `src/art.js`, which says what has a picture.
 *
 *   node scripts/make-art.mjs <weapons.png> <armor.png>
 *
 * Each picture is the lines alone, white, on nothing: how dark a place was is how solid it is now, so
 * white paper goes with the background. The page colors them (`byhand.css`): no color is in the files.
 * It is done in a headless browser's canvas, there being no packages here.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { chromium } from './browser.mjs';

/** The things on each sheet, row by row. `null`: drawn there, and not kept (a net is no weapon of the table). */
const SHEETS = {
  weapons: [
    ['club', 'dagger', 'greatclub', 'handaxe', 'javelin', 'lightHammer'],
    ['mace', 'quarterstaff', 'sickle', 'spear', 'lightCrossbow', 'dart'],
    ['shortbow', 'sling', 'battleaxe', 'flail', 'glaive', 'greataxe'],
    ['greatsword', 'halberd', 'lance', 'longsword', 'maul', 'morningstar'],
    ['pike', 'rapier', 'scimitar', 'shortsword', 'trident', 'warPick'],
    ['warhammer', 'whip', 'blowgun', 'handCrossbow', 'heavyCrossbow', 'longbow'],
    [null],
  ],
  armor: [
    ['padded', 'leather', 'studded'],
    ['hide', 'chainShirt', 'scaleMail'],
    ['breastplate', 'halfPlate', 'ringMail'],
    ['chainMail', 'splint', 'plate', 'shield'],
  ],
};
/** The side of each picture, in pixels: enough for a picture a few lines of text high on a sharp screen. */
const SIDE = 192;

/** In the page: find each drawing on the sheet, and give each back as a PNG. */
function cut({ rows, side }) {
  const img = /** @type {HTMLImageElement} */ (document.querySelector('img'));
  const w = img.naturalWidth, h = img.naturalHeight;
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  g.drawImage(img, 0, 0);
  const sheet = g.getImageData(0, 0, w, h), d = sheet.data;
  // White lines, as solid as the place was dark.
  for (let i = 0; i < d.length; i += 4) {
    const dark = 1 - (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    d[i] = d[i + 1] = d[i + 2] = 255;
    d[i + 3] = Math.round(d[i + 3] * dark);
  }
  g.putImageData(sheet, 0, 0);
  const inked = (/** @type {number} */ x, /** @type {number} */ y) => d[(y * w + x) * 4 + 3] > 48;
  /** Runs of lines or columns with ink in them, with gaps smaller than `gap` passed over. */
  const runs = (/** @type {number} */ length, /** @type {(i: number) => boolean} */ has, /** @type {number} */ gap) => {
    /** @type {[number, number][]} */
    const found = [];
    for (let i = 0; i < length; i++) {
      if (!has(i)) continue;
      const last = found.at(-1);
      if (last && i - last[1] <= gap) last[1] = i; else found.push([i, i]);
    }
    // A speck is no drawing.
    return found.filter(([from, to]) => to - from > 12);
  };
  const bands = runs(h, (y) => { for (let x = 0; x < w; x += 2) if (inked(x, y)) return true; return false; }, 14);
  if (bands.length !== rows.length) return { error: `${bands.length} rows found, not ${rows.length}` };
  /** @type {Record<string, string>} */
  const pictures = {};
  for (const [r, [top, bottom]] of bands.entries()) {
    const across = runs(w, (x) => { for (let y = top; y <= bottom; y += 2) if (inked(x, y)) return true; return false; }, 30);
    if (across.length !== rows[r].length) return { error: `row ${r + 1}: ${across.length} drawings found, not ${rows[r].length}` };
    for (const [c, [left, right]] of across.entries()) {
      const id = rows[r][c];
      if (!id) continue;
      // The drawing's own top and bottom within its row.
      let from = bottom, to = top;
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) if (inked(x, y)) { from = Math.min(from, y); to = Math.max(to, y); }
      const bw = right - left + 1, bh = to - from + 1, scale = (side - 8) / Math.max(bw, bh);
      const out = Object.assign(document.createElement('canvas'), { width: side, height: side });
      const o = /** @type {CanvasRenderingContext2D} */ (out.getContext('2d'));
      o.imageSmoothingQuality = 'high';
      o.drawImage(canvas, left, from, bw, bh, (side - bw * scale) / 2, (side - bh * scale) / 2, bw * scale, bh * scale);
      pictures[id] = out.toDataURL('image/png').split(',')[1];
    }
  }
  return { pictures };
}

const [weapons, armor] = process.argv.slice(2);
if (!weapons || !armor) throw new Error('node scripts/make-art.mjs <weapons.png> <armor.png>');
const root = new URL('../', import.meta.url);
const browser = await (await chromium()).launch();
/** @type {Record<string, string[]>} */
const made = {};
for (const [kind, file] of Object.entries({ weapons, armor })) {
  const page = await browser.newPage();
  await page.setContent(`<img src="data:image/png;base64,${readFileSync(file).toString('base64')}">`);
  await page.waitForFunction(() => /** @type {HTMLImageElement} */ (document.querySelector('img')).naturalWidth > 0);
  const { pictures, error } = await page.evaluate(cut, { rows: SHEETS[/** @type {keyof typeof SHEETS} */ (kind)], side: SIDE });
  if (error || !pictures) throw new Error(`${kind}: ${error}`);
  const folder = new URL(`art/${kind}/`, root);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  for (const [id, png] of Object.entries(pictures)) writeFileSync(new URL(`${id}.png`, folder), Buffer.from(png, 'base64'));
  made[kind] = Object.keys(pictures);
  await page.close();
}
await browser.close();

writeFileSync(new URL('src/art.js', root), `/**
 * The things that have a picture in \`art/\`: weapons and armor by their ids in \`srd.js\`, and a Shield.
 * Made by \`node scripts/make-art.mjs <weapons.png> <armor.png>\`; do not edit by hand.
 */
export const ART = {
  weapons: ${JSON.stringify(made.weapons)},
  armor: ${JSON.stringify(made.armor)},
};

/** Where a thing's picture is, or nothing where it has none. @param {keyof typeof ART} kind @param {string} id */
export const artOf = (kind, id) => (ART[kind].includes(id) ? \`art/\${kind}/\${id}.png\` : '');
`);
console.log(`${made.weapons.length} weapons and ${made.armor.length} pieces of armor are in art/, and listed in src/art.js.`);
