# The Legend Lathe character format

The format is described for everybody in `format.html`, at the root of the site: what every key
means, how to read a file, how to write one, a character in play, versions, and a whole example.
That page is the one description; this note only says where things are.

- `format.html`: the description. Change it whenever the format changes.
- `docs/character.schema.json`: the schema (JSON Schema, draft 2020-12).
- `src/format.js`: the code that writes a character in the format. `FORMAT` and `VERSION` are there.
- `test/format.test.js`: every class and species is checked against the schema, and the example
  in `format.html` is checked against what the code writes.

The four things the Mapfix table reads (its `docs/handshake.md`, section 3): `format` and
`version`; `name`; `size`; `species.name` and `classes[0].name`.
