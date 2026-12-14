# The Legend Lathe character format

The format is described for everybody in `format.html`, at the root of the site: what every key
means, how to read a file, how to write one, a character in play, versions, and a whole example.
That page is the one description; this note only says where things are.

- `format.html`: the description. Change it whenever the format changes.
- `docs/character.schema.json`: the schema (JSON Schema, draft 2020-12).
- `src/format.js`: the code that writes a character in the format. `FORMAT` and `VERSION` are there.
- `docs/examples/`: five whole files, made by `node scripts/make-examples.mjs` (run it after the
  format or the generator changes; a test fails if it was not). It writes the example in
  `format.html` again too.
- `src/make.js`: what goes into a file is worked out here, not in `format.js`. The uses of features
  are `uses` (a file's `counters`), their dice `featureRolls` (`rolls`), and what is neither
  `numbers`; a magic item's dice are `ITEM_ROLLS` in `src/choices.js`. Each is read from the SRD
  and held to it by `test/rules.test.js`. One thing has one id in all three lists.
- Two classes (multiclassing, by hand only: `also` in a link, the second class and the level had in it): `classes` and
  `levelIn(id)` in `make.js`. What a class gives is by the level had in it; `MULTICLASS` in `src/srd.js` is what a second
  class gives and asks for. In a file: two entries in `classes`, a Hit Point Dice counter for each kind of die, an entry in
  `spellcasting` for each class that casts, and shared spell slots written once, in the first of them.
- `src/read.js`: what is taken of a file from anywhere, and `LIMITS`, which are the table "What
  every reader takes" in `format.html`: change the two together.
- `src/spell-text.js`: each spell's whole description, made by `scripts/make-spells.mjs` with
  `spells.js`; passed to `toCharacter` when a file is written.
- `test/format.test.js`: every class and species is checked against the schema, and the example
  in `format.html` is checked against what the code writes.

The four things the Mapfix table reads (its `docs/handshake.md`, section 3): `format` and
`version`; `name`; `size`; `species.name` and `classes[0].name`. Since 0.2 it may also read
`rolls`, `hitPoints` with `counters`, `magicItems` and `madeWith.url`. It does not yet read
`numbers`, nor go by a counter's `rest` (2026-12-13). What changes here is told to the table's
session as it is made; `docs/handoff-table.md` is the first note that handed these over.
