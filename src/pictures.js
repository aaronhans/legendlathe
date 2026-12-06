/**
 * Our own pictures for the things on the ring, one for every thing in the bag
 * (`flavor.js`). Each is the inside of an SVG on a 48 by 48 sheet, built from
 * four kinds of mark, which `pictures.css` colors:
 *
 *   b  a body: filled, with an edge      l  a line
 *   d  a dot or small solid shape        w  a wash of shade
 */

/** Beads round a loop. */
const loop = Array.from({ length: 13 }, (_, i) => {
  const a = (i / 13) * Math.PI * 2 + 0.24;
  return `<circle class="b" cx="${(24 + 13 * Math.sin(a)).toFixed(1)}" cy="${(18 - 12 * Math.cos(a)).toFixed(1)}" r="2.6"/>`;
}).join('');

/** @type {Record<string, string>} */
export const PICTURES = {
  incense: `
    <path class="l" d="M24 13q-4-3 0-6t0-6M16 14q-3-3 0-5M32 14q3-3 0-5"/>
    <path class="b" d="M9 23h30q0 13-15 15Q9 36 9 23z"/>
    <path class="b" d="M12 23q2-7 12-7t12 7z"/>
    <circle class="d" cx="19" cy="20.2" r="1.1"/><circle class="d" cx="24" cy="19.4" r="1.1"/><circle class="d" cx="29" cy="20.2" r="1.1"/>
    <path class="l" d="M12 29h24"/>
    <path class="b" d="M18 38h12l4 7H14z"/>`,
  sandals: `
    <path class="b" d="M7 15q0-10 7.5-10T22 15v19q0 9-7.5 9T7 34z"/>
    <path class="b" d="M26 17q0-10 7.5-10T41 17v19q0 9-7.5 9T26 36z"/>
    <path class="l" d="M14.5 12L8 25M14.5 12L21 25M33.500 14L27 27M33.500 14L40 27"/>
    <path class="l" d="M10 33h9M10 37h9M29 35h9M29 39h9"/>
    <circle class="d" cx="14.5" cy="12" r="1.4"/><circle class="d" cx="33.5" cy="14" r="1.4"/>`,
  brooch: `
    <path class="l" d="M4 44l9-9M35 13l8-8"/>
    <path class="b" d="M10 38Q7 14 38 10Q41 35 10 38z"/>
    <path class="w" d="M10 38Q7 14 38 10z"/>
    <path class="l" d="M10 38L38 10M17 31v-9M17 31h9M24 24v-8M24 24h8M31 17v-4M31 17h4"/>
    <circle class="d" cx="43" cy="5" r="2"/>`,
  mirror: `
    <path class="b" d="M21 30h6l-1 13q-2 3-4 0z"/>
    <ellipse class="b" cx="24" cy="17" rx="13" ry="15"/>
    <ellipse class="w" cx="24" cy="17" rx="9.5" ry="11.5"/>
    <ellipse class="l" cx="24" cy="17" rx="9.5" ry="11.5"/>
    <path class="l" d="M18 14l5-6M20 20l8-10"/>
    <path class="l" d="M21 34h6"/>`,
  wraps: `
    <path class="b" d="M15 31h18v14H15z"/>
    <path class="l" d="M15 36l18-2M15 40l18-2M15 44l18-2"/>
    <path class="b" d="M11 28V15a3.25 4 0 0 1 6.5 0a3.25 4 0 0 1 6.5 0a3.25 4 0 0 1 6.5 0a3.25 4 0 0 1 6.5 0v13q0 4-4 4H15q-4 0-4-4z"/>
    <path class="l" d="M17.5 15v7M24 15v7M30.5 15v7"/>
    <path class="b" d="M10 23h17q4 0 4 3.5T27 30H10z"/>
    <path class="l" d="M33 43q6 1 8-5"/>
    <circle class="d" cx="14.5" cy="14" r="1.3"/><circle class="d" cx="21" cy="13.5" r="1"/><circle class="d" cx="34" cy="14.5" r="1.2"/><circle class="d" cx="27.5" cy="16" r="0.8"/>`,
  spellbook: `
    <path class="b" d="M12 42q-3 0-3-3V9q0-3 3-3h24q3 0 3 3v33z"/>
    <path class="w" d="M9 9q0-3 3-3h3v36h-3q-3 0-3-3z"/>
    <path class="l" d="M15 6v36M12 38h27"/>
    <path class="b" d="M35 20h7v8h-7z"/>
    <circle class="l" cx="25" cy="21" r="7.5"/>
    <path class="d" d="M25 14l1.6 5.4L32 21l-5.4 1.6L25 28l-1.6-5.4L18 21l5.4-1.6z"/>`,
  beads: `
    ${loop}
    <circle class="b" cx="24" cy="33" r="2.6"/><circle class="b" cx="24" cy="38" r="2.2"/>
    <path class="d" d="M24 40.5l3 3.5-3 3.5-3-3.5z"/>`,
  pelt: `
    <path class="b" d="M9 6l9 9q6-3 12 0l9-9v16q0 8-8 14l-7 9-7-9q-8-6-8-14z"/>
    <path class="w" d="M13 12l5 6-5 3zM35 12l-5 6 5 3z"/>
    <path class="l" d="M15 24l6 3M33 24l-6 3"/>
    <path class="d" d="M21 39h6l-3 4z"/>
    <path class="l" d="M9 21l-4 3M9 26l-3 4M39 21l4 3M39 26l3 4M20 15l1-4M28 15l-1-4"/>`,
  key: `
    <g transform="rotate(38 24 24)">
      <circle class="b" cx="24" cy="10" r="8"/>
      <circle class="l" cx="24" cy="10" r="3.4"/>
      <path class="b" d="M22 18h4v27h-4z"/>
      <path class="b" d="M26 33h9v5h-4v3h3v4h-8z"/>
      <path class="l" d="M20 21h8"/>
    </g>`,
  hammer: `
    <g transform="rotate(-32 24 24)">
      <path class="b" d="M21 18h6l-1 28h-4z"/>
      <path class="l" d="M21.5 30h5M21.7 34h4.6"/>
      <path class="b" d="M8 6h28l5 4v7l-5 3H8z"/>
      <path class="w" d="M8 14h33v3l-5 3H8z"/>
      <path class="l" d="M14 6v14"/>
    </g>`,
  lute: `
    <g transform="rotate(40 24 24)">
      <path class="b" d="M21 1h6v6h-6z"/>
      <path class="b" d="M22 6h4v18h-4z"/>
      <ellipse class="b" cx="24" cy="33" rx="10.5" ry="12"/>
      <circle class="w" cx="24" cy="30" r="3.6"/><circle class="l" cx="24" cy="30" r="3.6"/>
      <path class="l" d="M23 7v33M25 7v33M19.5 40h9"/>
    </g>`,
  cutlass: `
    <g transform="rotate(-38 24 24)">
      <path class="b" d="M21 3q10 12 6 29h-6q2-16 0-29z"/>
      <path class="l" d="M23 10q3 10 1 20"/>
      <path class="l" d="M30 33q6 6-3 11"/>
      <path class="b" d="M16 31h15v3.5H16z"/>
      <path class="b" d="M22 34.5h4V43h-4z"/>
      <circle class="d" cx="24" cy="44.5" r="2.2"/>
    </g>`,
  orb: `
    <path class="b" d="M14 38q10-6 20 0l2 7H12z"/>
    <circle class="b" cx="24" cy="20" r="15"/>
    <path class="w" d="M14 23q10-11 20 0q-10 9-20 0z"/>
    <path class="l" d="M14 15q3-6 9-7M18 25q3-5 7-2t7-2"/>
    `,
  mask: `
    <path class="l" d="M9 12l-6 7M39 12l6 7"/>
    <path class="b" d="M9 9q15-5 30 0v14q0 16-15 21Q9 39 9 23z"/>
    <path class="d" d="M13 19q5-4 9 0q-4 3-9 0zM26 19q4-4 9 0q-5 3-9 0z"/>
    <path class="l" d="M16 30q8 8 16 0M13 14q5-3 9-1M26 13q4-2 9 1"/>`,
  bow: `
    <path class="l" d="M14 4v40"/>
    <path class="b" d="M14 4q24 20 0 40q15-20 0-40z"/>
    <path class="l" d="M5 24h35M9 24l-4-4M9 24l-4 4M13 24l-4-4M13 24l-4 4"/>
    <path class="d" d="M39 20l7 4-7 4z"/>`,
  herbs: `
    <path class="l" d="M24 46V20M23 46L16 18M25 46l7-28"/>
    <path class="b" d="M24 20q-5-7 0-15q5 8 0 15zM16 18q-7-4-6-12q7 4 6 12zM32 18q7-4 6-12q-7 4-6 12zM21 31q-7 0-9-6q7 0 9 6zM27 31q7 0 9-6q-7 0-9 6z"/>
    <path class="b" d="M19 36h10v4H19z"/>`,
  crown: `
    <g transform="rotate(-8 24 24)">
      <path class="b" d="M8 39V15l8 10 8-14 8 14 8-10v24z"/>
      <path class="l" d="M8 32h32"/>
      <circle class="d" cx="24" cy="9" r="2.2"/><circle class="d" cx="8" cy="13" r="1.8"/><circle class="d" cx="40" cy="13" r="1.8"/>
      <path class="d" d="M24 33l2.5 2.5-2.5 2.5-2.5-2.5z"/>
      <path class="l" d="M31 27l3-3"/>
    </g>`,
  shield: `
    <path class="b" d="M8 6h32v16q0 16-16 23Q8 38 8 22z"/>
    <path class="w" d="M24 6h16v16q0 16-16 23z"/>
    <path class="l" d="M24 6v39M8 20h32M29 28l6 6M13 30l4-3"/>
    <circle class="b" cx="24" cy="20" r="4.5"/>
    <circle class="d" cx="12" cy="10" r="1.1"/><circle class="d" cx="36" cy="10" r="1.1"/>`,
  dice: `
    <path class="b" d="M8 20h14q3 0 3 3v14q0 3-3 3H8q-3 0-3-3V23q0-3 3-3z"/>
    <circle class="d" cx="10" cy="25" r="1.6"/><circle class="d" cx="15" cy="30" r="1.6"/><circle class="d" cx="20" cy="35" r="1.6"/>
    <g transform="rotate(18 33 17)">
      <path class="b" d="M27 8h13q3 0 3 3v13q0 3-3 3H27q-3 0-3-3V11q0-3 3-3z"/>
      <circle class="d" cx="29" cy="13" r="1.4"/><circle class="d" cx="38" cy="13" r="1.4"/><circle class="d" cx="29" cy="22" r="1.4"/><circle class="d" cx="38" cy="22" r="1.4"/><circle class="d" cx="33.5" cy="17.5" r="1.4"/>
    </g>`,
  compass: `
    <circle class="b" cx="24" cy="6" r="3.5"/>
    <circle class="b" cx="24" cy="27" r="17"/>
    <circle class="l" cx="24" cy="27" r="13"/>
    <path class="b" d="M24 39l4-12h-8z"/>
    <path class="d" d="M24 15l4 12h-8z"/>
    <path class="l" d="M12 27h3M33 27h3"/>`,
  quill: `
    <g transform="rotate(35 24 24)">
      <path class="b" d="M24 1q10 11 6 28l-6 5-6-5Q14 12 24 1z"/>
      <path class="l" d="M24 6v39M24 14l5-4M24 20l6-4M24 26l6-3M24 14l-5-4M24 20l-6-4M24 26l-6-3"/>
      <path class="d" d="M22.6 41h2.8L24 48z"/>
    </g>`,
  skull: `
    <path class="b" d="M10 20Q10 5 24 5t14 15q0 7-4 10v7H14v-7q-4-3-4-10z"/>
    <ellipse class="d" cx="18" cy="21" rx="4" ry="4.6"/><ellipse class="d" cx="30" cy="21" rx="4" ry="4.6"/>
    <path class="d" d="M24 26l2.6 5h-5.2z"/>
    <path class="l" d="M19 33v4M24 33v4M29 33v4"/>
    <path class="b" d="M16 37h16l-2 7H18z"/>`,
  tankard: `
    <path class="b" d="M31 17h6q5 0 5 5v10q0 5-5 5h-6v-4h5q2 0 2-2v-8q0-2-2-2h-5z"/>
    <path class="b" d="M9 12h23v31H9z"/>
    <path class="l" d="M9 20h23M9 37h23M17 20v17M25 20v17"/>
    <path class="b" d="M7 13q-1-6 5-5q2-5 8-3q5-3 9 1q6-1 5 7z"/>`,
  coin: `
    <circle class="b" cx="24" cy="24" r="18"/>
    <circle class="l" cx="24" cy="24" r="14"/>
    <path class="d" d="M20 20h8v8h-8z"/>
    <path class="l" d="M24 12v3M24 33v3M12 24h3M33 24h3M37 12l-3 3"/>`,
  scale: `
    <path class="b" d="M4 3h20v9q0 11-10 15q-10-4-10-15z"/><path class="l" d="M14 3v24"/>
    <path class="b" d="M24 3h20v9q0 11-10 15q-10-4-10-15z"/><path class="l" d="M34 3v24"/>
    <path class="b" d="M14 18h20v9q0 11-10 15q-10-4-10-15z"/><path class="l" d="M24 18v24"/>
    <path class="w" d="M24 18h10v9q0 11-10 15z"/>`,
  moon: `
    <path class="b" d="M29 5a19 19 0 1 0 13 30A16 16 0 0 1 29 5z"/>
    <circle class="l" cx="17" cy="26" r="2.6"/><circle class="l" cx="23" cy="36" r="1.6"/>
    <path class="d" d="M37 9l1.3 3.2 3.2 1.3-3.2 1.3L37 18l-1.3-3.2-3.2-1.3 3.2-1.3zM42 22l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>`,
  embers: `
    <path class="b" d="M13 13h22v4q4 3 4 9v14q0 5-5 5H14q-5 0-5-5V26q0-6 4-9z"/>
    <path class="b" d="M11 7h26v6H11z"/>
    <path class="w" d="M24 20q8 9 6 16q-1 5-6 5t-6-5q-2-7 6-16z"/>
    <path class="l" d="M24 20q8 9 6 16q-1 5-6 5t-6-5q-2-7 6-16zM24 30q3 4 2 7"/>
    <circle class="d" cx="14" cy="38" r="1.2"/><circle class="d" cx="34" cy="33" r="1.2"/><circle class="d" cx="15" cy="27" r="0.9"/>`,
  chain: `
    <g transform="rotate(-40 24 24)">
      <path class="b" fill-rule="evenodd" d="M1 24a8 5.5 0 1 0 16 0a8 5.5 0 1 0-16 0zM4.5 24a4.5 2 0 1 1 9 0a4.5 2 0 1 1-9 0z"/>
      <path class="b" fill-rule="evenodd" d="M13 24a8 5.5 0 1 0 16 0a8 5.5 0 1 0-16 0zM16.5 24a4.5 2 0 1 1 9 0a4.5 2 0 1 1-9 0z"/>
      <path class="l" style="stroke-width:3.6" d="M28 22q2-4 8-3M28 26q2 4 8 3"/>
      <path class="l" d="M40 15l4-4M42 24h5M40 33l4 4"/>
    </g>`,
  vial: `
    <path class="b" d="M19 2h10v5H19z"/>
    <path class="b" d="M20 7h8v9l8 20q2 9-6 9H18q-8 0-6-9l8-20z"/>
    <path class="w" d="M15.5 30h17l3.5 7q1 6-5 6H17q-6 0-5-6z"/>
    <path class="l" d="M15.5 30h17"/>
    <circle class="l" cx="21" cy="36" r="1.6"/><circle class="l" cx="27" cy="39" r="1"/>`,
  oath: `
    <path class="b" d="M8 15h32v19H8z"/>
    <ellipse class="b" cx="8" cy="24.5" rx="3.2" ry="9.5"/><ellipse class="b" cx="40" cy="24.5" rx="3.2" ry="9.5"/>
    <path class="l" d="M22 15v19M26 15v19M21 38l-3 8M27 38l3 8"/>
    <circle class="b" cx="24" cy="33" r="6.5"/>
    <path class="d" d="M24 29l1.2 2.8L28 33l-2.8 1.2L24 37l-1.2-2.8L20 33l2.8-1.2z"/>`,
  bell: `
    <circle class="b" cx="24" cy="5" r="3.2"/>
    <circle class="d" cx="24" cy="42" r="3.2"/>
    <path class="b" d="M24 7q12 2 12 18v8l5 6H7l5-6v-8Q12 9 24 7z"/>
    <path class="l" d="M10 34h28M13 26h22M3 19q-2 6 0 12M45 19q2 6 0 12"/>`,
};

/**
 * A thing's picture, as markup. The page needs the `#hand` filter (a slight
 * shake, as of chalk on rough iron) somewhere in it, and `pictures.css`.
 * @param {string} id
 */
export function pictureOf(id) {
  return `<svg class="glyph picture" viewBox="0 0 48 48" aria-hidden="true"><g filter="url(#hand)">${PICTURES[id]}</g></svg>`;
}
