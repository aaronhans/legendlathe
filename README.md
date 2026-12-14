# Legend Lathe

Stir a cauldron of eight things and a D&D 5e character comes of it. Drag the marker towards the
hand mirror and the bloodied hand wraps and you have a vain brawler.

The rules come from the System Reference Document 5.2.1 (levels 1 to 20, all 339 spells, and two
classes for those who choose them by hand).

It lives at https://legendlathe.ink.

## Run

```
npm run dev      # http://localhost:5175, `npx http-server`: there is no build
npm test                 # the fast tests: rules, format, and fuzzing; no browser
npm run test:browser     # the page in a real browser (Playwright); starts its own server
```

The page needs no packages: it is plain HTML, CSS and JavaScript modules. The one package is
Playwright, for the browser tests only (`npm install`, then `npx playwright install chromium`
for the browser itself).

## Where things are

- `index.html`, `src/page.js`: the page.
- `src/make.js`: the generator. Pure, no page: a ring, a point, a seed, a level and anything kept
  by hand go in, a character comes out. The same input always gives the same character.
- `src/format.js`: writes a character down in the Legend Lathe character format, which is
  described for everybody in `format.html` (schema: `docs/character.schema.json`; `docs/format.md`
  says where each part of it is made). After changing it, run `node scripts/make-examples.mjs`.
- `src/state.js`: the page's state and every way it changes (`step`), and the link there and back.
  Pure, so it is tested by long made-up runs; `page.js` only reads what was done and draws.
- `src/choices.js`: the smaller choices the rules give (a dragonborn's dragon, Fighting Styles,
  invocations and the like), read from the SRD. After changing it, run
  `node scripts/make-choices.mjs`, which writes their rows and descriptions into `index.html`.
- `src/srd.js`: rules facts, checked against the SRD by hand. `node scripts/make-sheets.mjs <folder>`
  writes out a character of every class at every level, to be read against the SRD again.
- `src/spells.js`, `src/levels.js`: made from the SRD's text by the scripts in `scripts/`.
- `src/flavor.js`, `src/spell-lean.js`: our own part, the leanings that join things to rules.
- `src/pictures.js`: the drawings of the things.

## Putting it up

A merge to `main` tests and publishes (`.github/workflows/deploy.yml`, which says at its head what
the repository must be given). The two AWS stacks it publishes to are `infra/keep.yml` (where
characters are kept) and `infra/site.yml` (the pages); each says at its head how it is made.
`src/settings.js` in the repository is a developer's own machine: a deploy writes the real
addresses into what it publishes.

## Legal

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of
the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the
Creative Commons Attribution 4.0 International License, available at
https://creativecommons.org/licenses/by/4.0/legalcode.

The heading face is Germania One, under the SIL Open Font License (`fonts/germania-one-OFL.txt`).
