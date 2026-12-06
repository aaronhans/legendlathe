# Legend Lathe

Stir a cauldron of eight things and a D&D 5e character comes of it. Drag the marker towards the
hand mirror and the bloodied hand wraps and you have a vain brawler; nobody types a word.

The rules come from the System Reference Document 5.2.1 (levels 1 to 20, all 339 spells).

## Run

```
npm run dev      # http://localhost:5175, `npx http-server`: there is no build
npm test
```

No packages are needed. The page is plain HTML, CSS and JavaScript modules.

## Where things are

- `index.html`, `src/page.js`: the page.
- `src/make.js`: the generator. Pure, no page: a ring, a point, a seed, a level and anything kept
  by hand go in, a character comes out. The same input always gives the same character.
- `src/format.js`: writes a character down in the Legend Lathe character format, which is
  described for everybody in `format.html` (schema: `docs/character.schema.json`).
- `src/srd.js`: rules facts, checked against the SRD by hand.
- `src/spells.js`, `src/levels.js`: made from the SRD's text by the scripts in `scripts/`.
- `src/flavor.js`, `src/spell-lean.js`: our own part, the leanings that join things to rules.
- `src/pictures.js`: the drawings of the things.

## Legal

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of
the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the
Creative Commons Attribution 4.0 International License, available at
https://creativecommons.org/licenses/by/4.0/legalcode.

The heading face is Germania One, under the SIL Open Font License (`fonts/germania-one-OFL.txt`).
