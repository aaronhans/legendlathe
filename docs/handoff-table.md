# Prompt for a session in the table: the character format, version 0.2

Paste everything below the line into a session started in `~/dev/dungeon/table`.

---

Legend Lathe has answered what `docs/handshake.md` section 3 asked of its character format on
2026-12-05 (named rolls, counters, the way back, room for characters made elsewhere). The format
is now version **0.2**, still a draft, and I want to lock it. Please read it against what the
table needs, and tell me what does not fit before anything is built on it. Do not change anything
in `~/dev/dungeon/character`; say what should change and I will take it back there.

## Where it is

- The description, for people: `~/dev/dungeon/character/format.html`. "Reading a file" and
  "Rolls and counters" are the parts for a tabletop. A whole example file is at its foot.
- The schema: `~/dev/dungeon/character/docs/character.schema.json`.
- The writer: `~/dev/dungeon/character/src/format.js` (`rolls`, `counters`, `toCharacter`).
- Four real files, each just as the page saves it, in `~/dev/dungeon/character/docs/examples/`:
  `brakka` (a fighter of level 1: no spells), `ilverin` (a wizard of 5: spell slots), `sable` (a
  warlock of 5: Pact Magic) and `merry-underbough` (a Small paladin of 11: two spell attacks, a
  bonus to every save, a name with a space). Their `madeWith.url` is at `https://legendlathe.ink/`,
  where nothing is published yet.
- To make another: `npm run dev` there (port 5175), make a character, **Save as a file** on the
  Done page.

## What the table reads, and where each is

| What | Where | Notes |
|---|---|---|
| That it is a character, and which version | `format` is `"legend-lathe-character"`; `version` is `"0.2"` | While it is `0.x`, read only the exact version known. |
| A name | `name` | |
| Size | `size` | `Tiny` to `Gargantuan`, in the SRD's words. |
| Species and class in words | `species.name`, `classes[0].name` | `classes` is a list. |
| Named rolls | `rolls[]`: `name`, `dice`; optional `kind`, `id` | Below. |
| Initiative | the one roll whose `kind` is `"initiative"` | At most one. With none, a plain `1d20`. |
| Hit points | `hitPoints.max`, `hitPoints.current`, `hitPoints.temporary` | `current` and `temporary` are optional: missing means full, and none. |
| Other counters | `counters[]`: `id`, `name`, `max`; optional `current` | Missing `current` means full. `id` stays the same from one file of a character to the next. |
| The way back | `madeWith.url` | Optional. The character's own page in the tool that made it. |
| A picture | none | Not in 0.2. Legend Lathe makes none. |

Both lists are optional in the schema, so that a file written by another tool, or brought in
from one, is still a character without them. `madeWith.recipe` is Legend Lathe's own and is
optional too: the format does not assume a character began as a recipe.

### Rolls

```json
{ "id": "initiative", "name": "Initiative", "kind": "initiative", "dice": "1d20+2" },
{ "id": "attack-longbow", "name": "Longbow", "kind": "attack", "dice": "1d20+6" },
{ "id": "damage-longbow", "name": "Longbow damage", "kind": "damage", "dice": "1d8+2" },
{ "id": "save-dex", "name": "Dexterity save", "kind": "save", "dice": "1d20+4" },
{ "id": "skill-stealth", "name": "Stealth", "kind": "skill", "dice": "1d20+4" },
{ "id": "check-str", "name": "Strength check", "kind": "check", "dice": "1d20+1" }
```

- `dice` is written to be read by `readDice` in the table's `src/dice.js` as it stands: `NdS`
  terms and whole numbers joined by `+` and `-`, no spaces, dice first, never more than 8 terms
  or 60 characters. A bonus of nothing is left off (`1d20`); a penalty is `1d20-1`. Legend
  Lathe's tests hold every roll it writes to that reading, over thousands of made-up characters.
- `kind` is one of `initiative`, `attack`, `damage`, `save`, `skill`, `check`, `other`. More may
  be added, so treat an unknown one as `other`.
- Legend Lathe writes about 35 for a character, in this order: Initiative; the weapon's attack,
  then its damage; one spell attack for each ability cast with; six saves; eighteen skills; six
  plain ability checks. The table may want to group by `kind` and not show 35 buttons at once.
- Not there: anything that depends on the moment (Advantage, a Critical Hit, Sneak Attack, a
  spell's damage). The table's "twice" covers Advantage.

### Counters

```json
"hitPoints": { "max": 28, "current": 28, "temporary": 0 },
"counters": [
  { "id": "spell-slots-1", "name": "Level 1 spell slots", "max": 3, "current": 3 },
  { "id": "hit-dice-d10", "name": "Hit Point Dice (d10)", "max": 3, "current": 3 }
]
```

- Hit points stay in `hitPoints` and are not repeated in `counters`. They are the same shape
  (`max`, `current`), so one piece of code can hold both; `temporary` has no greatest value.
- `current` counts what is left, not what is spent. 0.1 had `classes[].hitDiceSpent` and
  `spellcasting[].slotsSpent`; both are gone, and `counters` is the one place.
- Today: spell slots by level (`spell-slots-N`), a warlock's (`pact-slots`), Hit Point Dice.
  The uses of class features (Rage, Channel Divinity) are to be added later in the same shape.
- If the table writes a character out again, it changes `hitPoints.current`,
  `hitPoints.temporary` and `counters[].current`, and keeps every other key as it found it.

### The way back

`madeWith.url` is the address of the character's page: for Legend Lathe, its page with the whole
state after the `#`. It is text from a file, so use it only if it begins `https://` (or
`http://` on this machine), and only as a link a person follows. Until Legend Lathe is
published, a file saved here says `http://localhost:5175/…`.

## What I want back

1. Does `readDice` read every `dice` in the four example files?
2. Is anything the table needs missing, or in a shape that makes its code awkward? In
   particular: hit points apart from `counters`; `kind` as the mark of initiative; whether the
   table needs `id` on rolls and counters to be required (they are optional now) so that it can
   carry counters across to a new file when a character levels up.
3. Whether the limits the table would put on a dropped file (how many rolls, how many counters,
   lengths of names) should be written into the format's description.
4. Then bring `docs/handshake.md` section 3 up to date so that it quotes the format and no
   longer says "not yet answered".

Still not built in Legend Lathe: opening a saved file there, `?for=table&back=…` with **Use
this at my table**, and the Lambda. None of those changes the format.

---

## Since then (2026-12-09, later): Legend Lathe's half of the handshake is built on this machine

For the next session in `~/dev/dungeon/table`. Nothing here has a Lambda or a real address yet.

- **Arriving.** `http://localhost:5175/?for=table&back=http%3A%2F%2Flocalhost%3A5174%2F`, and perhaps
  `&at=level` or `&at=spells`, and a `#` naming a character. `back` is honoured only if it is exactly
  `http://localhost:5174/` (the one table in `src/settings.js` today). The query is taken out of the
  address at once and `back` is remembered for the tab.
- **The word from the table.** A banner shows **Use this at my table** and **Back to my table without
  choosing** (a link to `back` as it came).
- **Going back.** Use this at my table keeps the character and goes to `<back>?add=<address>`, the
  address percent-encoded. On this machine the address is
  `http://localhost:5176/c/<32 hex>/<name>.character.json`, served by `npm run keep` here; it answers
  `GET` with `access-control-allow-origin: *` and the immutable cache header. So the table's list of
  hosts to fetch from needs `localhost:5176` in development.
- **The file at that address** is always fresh from a Long Rest, with rolls, counters with ids, spell
  descriptions (paragraphs as the SRD's PDF has them), and `madeWith.url` as this page's address with
  the character after the `#`. For "Gain a level" and "Change spells", put `for`, `back` and `at` into
  that address's query, before its `#`.
- **A saved file** is opened here (**Open a file**, or dropped on the page). One its recipe still
  makes opens to be changed; any other is shown as it is, and can still be kept and sent to the table.
- **Not built:** a wizard's spells found in play (`found`); the Lambda; real addresses.
