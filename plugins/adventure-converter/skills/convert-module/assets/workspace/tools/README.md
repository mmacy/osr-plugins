# The toolkit

These tools turn a module's PDF, or an image of a one-page module, into an adventure document and check it. They were brought up to osrlib 2.18.0, bxapi 0.10.0, and bxvtt 0.9.0 on 2026-11-29. Run every command from the workspace root. They need Node 20 or later and nothing from npm. `intake.mjs` and `crop.mjs` also need poppler (`pdftotext`, `pdftoppm`, `pdfinfo`), and each tool that needs a program says how to install it when the program is missing.

Contents:

- [The order of work](#the-order-of-work)
- [Commands](#commands)
- [The site contract](#the-site-contract)
- [Flags as data](#flags-as-data)
- [The lint](#the-lint)
- [Helpers in shared.mjs](#helpers-in-sharedmjs)
- [What the engine can't hold](#what-the-engine-cant-hold)
- [Changing the toolkit](#changing-the-toolkit)

Every tool prints its usage with `--help`, exits with a status other than 0 when it fails, and prints an error that says what to do. A tool that talks to the bxapi server finds it in this order: `--url <server>`, then `$BXAPI_URL`, then `bxapi_url` in `workspace.json`, then `http://127.0.0.1:8651`. Record the run's server in `workspace.json` once, and no shell needs an export: `init-workspace.mjs --url <server>` writes it, and so does `tools/start-bxapi.sh` when it starts a server. A tool that falls back to the default port prints a warning, because on a shared machine that port can be someone else's server.

`play.mjs`, `probe.mjs`, and the files under `play/` and `probes/` have their own documentation in their `--help` and in the skills that use them.

## The order of work

```sh
node tools/intake.mjs path/to/module.pdf      # the module as text and page images, in ref/
tools/start-bxapi.sh 8655                     # a rules server of your own, recorded in workspace.json
node tools/catalogs.mjs                       # ids and tables from the server, in ref/catalogs/
node tools/crop.mjs 7 250 930 720 600 cellar --dpi 440   # a map, large enough to read
node tools/grid.mjs cellar --detect           # where its grid is
node tools/build.mjs --site example --maps    # one site: build, validate, lint, draw
tools/heavy.sh node tools/check.mjs .build/example.json --no-maps   # play it through the server
node tools/dump-text.mjs .build/example.json players               # read what players read
node tools/build.mjs                          # the whole adventure, and the flag lists
```

What each kind of change needs:

| You changed | Run |
| --- | --- |
| Text only (a description, a note, a journal line) | `build.mjs --site <name>`, which validates and lints, then `dump-text.mjs`. No checker run. |
| One trigger or quest | The same, then `check.mjs .build/<name>.json --only <id prefix>`. |
| A map, a door, an encounter, or several triggers | The same, with `--maps`, then the whole `check.mjs` on the site's build. |
| A site's flags | `build.mjs --site <name>`, then `flags.mjs` or the full build, so the referee's guide follows. |
| Anything, before you report a part as done | `build.mjs --site <name>` and the whole `check.mjs` on it, with no edit in between. |

## Commands

### intake.mjs

`node tools/intake.mjs [<pdf>] [--pages <a>-<b>] [--dpi <n>]`

Writes the module under `ref/`:

| File | Contents |
| --- | --- |
| `ref/module-text.txt` | The text of every page with the layout kept, so columns stay side by side. |
| `ref/module-text-flow.txt` | The same text in reading order, which reads better where two columns interleave. |
| `ref/pages/page-NN.png` | One image for each page, at 220 dpi unless you pass `--dpi`. |
| `ref/emphasis.txt` | Each run of bold or italic text with its page. The text files lose both. |
| `ref/formatting-cues.txt` | Lines that say meaning depends on formatting or on a map, such as "marked in bold" or "see the map". Read the page image for each. |
| `ref/source.json` | The PDF's path, the page count, each page image's resolution and size, and `printed_page_offset`. |

A module that is one image (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.tif`, `.tiff`) is taken as one page. The image becomes `ref/pages/page-1.png`, converted with `sips`, `magick`, or `dwebp` when it isn't a PNG, and is recorded at a nominal 72 dpi. An image has no text layer, so `ref/module-text.txt` holds the page marker and a line asking for the transcription: transcribe the page into it by hand before anything else. `emphasis.txt` and `formatting-cues.txt` say that nothing was searched, so note each emphasis and cue from the image yourself. `ref/source.json` has `pdf: null` and `image` set, and `--pages` and `--dpi` are refused.

Every text output is normalised to Unicode form NFKC, so a ligature such as the single character for "fi" is two plain letters in all of them, and a phrase you find in one file is found in the others.

In both text files, each page starts with a line of exactly this form, where the number is the PDF's page number counted from 1:

```text
===== PDF page 7 =====
```

To find it with a regular expression, use `^===== PDF page (\d+) =====$`. The number printed on a page is often different. `printed_page_offset` in `ref/source.json` is the difference when the tool can tell: the PDF page number minus the number printed on that page, so a module whose page 1 is the PDF's third page has an offset of 2. When the tool can't tell, the field is `null` and `printed_page_offset_note` says to fill it in by hand.

Leave `<pdf>` out to use the path recorded when the workspace was made or by an earlier intake.

What a second run replaces:

- With no `--pages`, it writes every file again and replaces every page image.
- With `--pages`, it renders only those pages' images and replaces only those. It leaves the text files, `emphasis.txt`, and `formatting-cues.txt` alone if they exist. `ref/source.json` keeps the other pages' entries and records the new resolution of the pages you rendered.

```sh
node tools/intake.mjs ~/modules/the-module.pdf
node tools/intake.mjs --pages 12 --dpi 600     # render the map's page again, larger
```

Never read a page rendered at 600 dpi whole. Crop from it.

### crop.mjs

`node tools/crop.mjs <page> <x> <y> <w> <h> <name> [--dpi <n>] [--frac]`

Writes `ref/crops/<name>.png`, and `ref/crops/<name>.json`, which records where the crop came from.

`<x> <y> <w> <h>` are the region's left edge, top edge, width, and height in pixels of the page image `ref/pages/page-NN.png` as intake last rendered it. `(0, 0)` is the page's top-left corner. With `--frac` they are fractions of the page from 0 to 1.

`--dpi <n>` renders the region from the PDF at that resolution. When the source is an image, or the PDF has moved, the crop is cut from the page image, and a `--dpi` above the image's enlarges it by repeating pixels (nearest neighbour): `--dpi 144` on an image recorded at 72 dpi doubles it. That lets `grid.mjs`, which refuses fewer than 60 pixels to the square, read a small map, but it adds no detail, so measure from the enlarged crop and check the count of squares against the source. The region is still given against the page image, so you never work out positions at the crop's resolution. You need 90 to 130 pixels for each map square to read walls and door marks. A map with 30 pixels to the square on a 220 dpi page needs `--dpi 660` or more. Keep a crop at or under about 1,300 pixels on its long side, and cut a large map into overlapping crops.

```sh
node tools/crop.mjs 12 250 930 720 600 cellar --dpi 440
node tools/crop.mjs 12 0.1 0.35 0.5 0.3 cellar-overview --frac
```

The record has the fields `page`, `dpi`, `x`, `y`, `w`, and `h` (the crop's resolution and its region on the page in pixels at that resolution) and `page_image` (the region as you gave it). If the PDF has moved, the tool cuts the region from the page image and can't change the resolution.

### grid.mjs

`node tools/grid.mjs <crop> --pitch <px> --offset <x>,<y> [--factor 1|2] [--bands <file>]`

Writes `ref/crops/<crop>-grid.png`: the crop with the map's grid drawn over it in thin, half transparent lines, and each column and row numbered in a margin on all four sides. Count squares from this picture.

| Option | Meaning |
| --- | --- |
| `--pitch <px>` | The side of one map square, in pixels of this crop. Decimals are welcome. |
| `--offset <x>,<y>` | One crossing of two grid lines, in pixels of this crop from its top-left corner. The square below and right of it is column 0, row 0. |
| `--factor 2` | Two map squares make one cell (a map at 5 feet to the square). Cell boundaries are drawn heavier, and cells are numbered as well as squares. |
| `--bands <file>` | A halved map whose cells don't all take two squares. The file is JSON such as `{ "columns": [2, 2, 1, 2], "rows": [2, 2], "first_column": 0, "first_row": 0 }`. |
| `--same-as <crop>` | Use the grid of another crop of the same page, so a square has the same number in both. |
| `--detect` | Propose a pitch and an offset from the image's lines, print them, and stop. Nothing is drawn. |

```sh
node tools/grid.mjs cellar --detect
node tools/grid.mjs cellar --pitch 110 --offset 50,46
node tools/grid.mjs cellar-east --same-as cellar
```

A bands file, for a map at 5 feet to the square where a room 25 feet wide (five squares) stands beside a passage 10 feet wide (two squares). Halving five squares gives a cell of two squares and a cell of three, and the passage is one cell:

```json
{ "first_column": 4, "columns": [2, 3, 2], "first_row": 0, "rows": [2, 2, 2] }
```

Read it as: cell column 0 covers source columns 4 and 5, cell column 1 covers 6, 7, and 8, and cell column 2 covers 9 and 10, the passage. Save it as `ref/crops/cellar-bands.json` and draw it with `node tools/grid.mjs cellar --pitch 110 --offset 50,46 --bands ref/crops/cellar-bands.json`. The heavier lines then fall where your cells' walls will be.

`--detect` was seen to propose different pitches for the same small, upscaled map at two resolutions (33.5 and 21.8 pixels where about 67 was right). On a small source, measure the pitch by hand across ten squares and pass it with `--pitch`.

The tool prints the mapping line for your trace sheet: the page, the pitch and origin on the page image, and the formula for a column and a row in this crop. It refuses a crop with fewer than 60 pixels to the square and prints the `crop.mjs` command that renders it again.

Two things it doesn't do. `--detect` is a proposal from the thin lines of the image, and it can be fooled, so draw it and check two things: the drawn lines fall on the map's grid lines across the whole crop, and no line of the map's grid lies between two drawn lines. If one does, the true pitch is half or a third of the proposal. It doesn't draw a built level over the crop: compare the crop with the output of `build.mjs --maps`.

### start-bxapi.sh

`tools/start-bxapi.sh [port]` and `tools/start-bxapi.sh --stop [port]`

Starts a bxapi server that this run owns, in anonymous local mode. It runs from `$BXAPI_DIR` when that is set. Otherwise it clones `https://github.com/mmacy/bxapi` at the tag `$BXAPI_TAG` (default `v0.10.0`, with osrlib 2.18.0, the release the toolkit was last brought up to) into `.build/bxapi`. Use the newest release: when it is newer than the default, pass `BXAPI_TAG=<tag>` and run `node tools/probe.mjs` before you plan. It needs git and uv. The port is the argument, then `$BXAPI_PORT`, then 8651, and the script refuses a port that something already listens on. The database is `.build/bxapi-<port>.db`, and the log is `.build/bxapi-<port>.log`.

It prints the process ID and writes it to `.build/bxapi-<port>.pid`. `--stop` stops the server this script started on that port. Never stop a server you didn't start.

It records the server's address in `workspace.json` as `bxapi_url` when none is recorded, so every tool uses it. To use a server you were given, write its address there yourself and don't run this script.

```sh
tools/start-bxapi.sh 8655
tools/start-bxapi.sh --stop 8655
```

### catalogs.mjs

`node tools/catalogs.mjs`

Saves what the server knows, so that you look up an id in a file and the helpers copy templates without a request for each.

| File | Contents |
| --- | --- |
| `ref/catalogs/monsters.json`, `magic-items.json`, `equipment.json`, `spells.json` | Every built-in monster, magic item, piece of equipment, and spell, with its id. |
| `ref/catalogs/commands.json` | Every command, and whether it is a player's or a referee's. |
| `ref/catalogs/tables.json` | The rules tables: attack rows, monster saves, experience awards, treasure types. |
| `ref/catalogs/classes.json` | Every class with its level progression. |
| `ref/catalogs/versions.json` | The engine, API, and schema versions the catalogs came from. |
| `ref/catalogs/adventure-schema.json` | The JSON schema of an adventure's payload, when the server publishes one. |
| `tools/base-monsters.json`, `base-equipment.json`, `base-spells.json` | Full templates, which `monsterCopy`, `itemCopy`, and `spellCopy` copy. |

Run it at intake, and again whenever the server's engine version changes. At intake, also list the definitions and the consequence, condition, and pattern types in `ref/catalogs/adventure-schema.json`, and compare them with what the adventure-format references say: a field the references don't know is one the helpers may not pass through. Each field's description in the schema says what it does. A field that validates is not proof that the engine reads it (a breath weapon's `save_effect` validates at 2.18.0 and is never read), so a probe or the engine's source settles behaviour.

### danger.mjs

`node tools/danger.mjs <monster id> [<count>] --party <file> [--file <adventure.json>] [--front <n>|all]`

Prints the margin of a fight, by the arithmetic of "Preserve relative danger" in the rule-systems reference: how long the monsters need to beat the party's front rank, divided by how long the party needs to beat the monsters. 3 or more is easy, 1.5 to 3 is fair, 0.75 to 1.5 is dangerous, and under 0.75 is a fight to avoid. The party file is one the play tool takes, and the server rolls each character from its seed. `--file` finds a bundled monster in a built adventure, and `--front` says how many characters the monsters can reach (2 by default, `all` for an open room).

```sh
node tools/danger.mjs ghoul 2 --party playtest/parties/standard-level-1.json
node tools/danger.mjs mill_hound --file .build/mill.json --party playtest/parties/standard-level-1.json --front all
```

It uses average hit points and average melee damage, with no spells, ranks, initiative, or morale. It prints what changes a band without changing the arithmetic: sleep, an attack that takes a character out on one failed roll, and immunity to ordinary weapons. Use it to compare a creature before and after you restate it, then play the fight twice.

### build.mjs

`node tools/build.mjs [--site <name>] [--maps] [--no-lint] [--out <file>] [--offline]`

Builds `<slug>.json` from `src/<slug>/`. It does three checks in order, and when one fails it writes nothing and exits with status 1:

1. Each source module meets [the site contract](#the-site-contract).
2. The server accepts the document (`POST /v1/adventures/validate`). The document's engine version comes from the server.
3. [The lint](#the-lint) finds no error.

| Option | Meaning |
| --- | --- |
| `--site <name>` | Build `sites/<name>.mjs` alone, in a stand-in town, to `.build/<name>.json`. It loads no other site, so another builder's broken file can't stop it. |
| `--site campaign` | Build `campaign.mjs` with a stand-in dungeon, to `.build/campaign.json`. It gathers every site's flags first. A site that doesn't load is skipped with a warning, and its flags are the ones the last build saw. |
| `--maps` | Print each level as text: the number of its area in every cell, then each area with its size, features, and exits, the walls inside areas, and the cells in no area. |
| `--no-lint` | Skip the lint. |
| `--out <file>` | Write the document somewhere else, for example a copy a playtester keeps. |
| `--offline` | Don't call the server. Nothing is validated. |
| `--rules` | List the lint rules. |

The last lines say what was written, with a hash. Match that hash against the one `check.mjs` prints to know which build a check ran on. The build also writes `.build/<name>.manifest.json`, the record of which part owns which dungeon, trigger, quest, and monster. `dump-text.mjs` and `check.mjs` read it for `--site`.

```sh
node tools/build.mjs --site example --maps
node tools/build.mjs
```

The full build and `--site campaign` write `.build/flags.json` and `.build/flags.md` before they load `campaign.mjs`, because the campaign's guide for the referee is built from them.

### check.mjs

`node tools/check.mjs <file> [--no-maps] [--only <id prefix>[,<id prefix>...]] [--site <name>]`

Plays the document through the server as a scripted party. It validates, checks that every area can be reached, takes every transition, walks into every keyed encounter, makes every trigger fire, and completes every quest, each trigger and quest in a game of its own. It deletes what it made. Read its `note` lines: one says each time the checker set a flag as the referee would, gave an item nothing gives, spawned a monster that no area holds, or started a quest as the referee. When `workspace.json` has `"referee": "none"`, each of those acts also fails the trigger or quest it happened in, because nobody would do it in play.

A count flag (`countFlag` in `shared.mjs`) is reached by making the triggers that increment it fire, as play would, and a negated condition is left alone. A template keyed in several areas is fought in each area in turn. Every member of the test party carries 10 flasks of oil and throws them at a monster that only fire harms.

| Option or variable | Meaning |
| --- | --- |
| `--only <ids>` | Play only the triggers and quests whose ids start with one of these prefixes. |
| `--site <name>` | Play only that part of a document built from several parts. |
| `CHECK_MINUTES` | The watchdog. The run stops itself after this many minutes (default 25), with exit status 2. |
| `CHECK_ITEM_SECONDS` | The limit for one trigger or quest (default 180). |
| `CHECK_HP`, `CHECK_WEAPON`, `CHECK_SEED` | The test party's hit points (600), the magic weapon its fighter is given (`sword_plus_1`), and the seed of every game. |

```sh
tools/heavy.sh node tools/check.mjs .build/example.json --no-maps
tools/heavy.sh node tools/check.mjs <slug>.json --only example_bell --no-maps
```

What it can't tell you: whether a fight is fair (its party is level 8 with 600 hit points), what the players are shown, or whether a hidden thing is hidden in play. The lint checks the last from the map, and the play tool shows the rest. The checker moves the party with the referee's placement command, and a placement fires arrival triggers, so it starts each game by entering the first dungeon.

### flags.mjs

`node tools/flags.mjs`

Writes `.build/flags.json` and `.build/flags.md` (which opens with the count of values a referee sets and of values a referee acts on) from the `flags` export of `shared.mjs`, every site, and `campaign.mjs`. It needs no server. It prints a value the adventure uses that no module exports, a value a module exports that nothing uses, and a flag key that referee text names and the adventure uses nowhere. See [Flags as data](#flags-as-data) for the fields.

### dump-text.mjs

`node tools/dump-text.mjs <file> [players|referee] [--site <name>] [--prefix <id prefix>]`

Prints every string of the document, one to a line. Each line starts with a label in brackets: the part, then the dungeon/level/area or the trigger, quest, monster, or item id, then the field. A line break inside a string is printed as `\n`, so a search finds the whole string.

- The players' half has names, descriptions, valuables' names, gate messages, journal lines, and quest text. A hook is labelled as public in the format and shown to the referee only by bxvtt. Each area name is also printed inside the sentence bxvtt's feed puts it in, by the rule of bxvtt 0.7.0 and 0.9.0: "Cellar stair" reads "The party enters the cellar stair.", and a name of two or more words whose last word has a capital, such as "Tanner Bridge", takes no article.
- The referee's half has guidance and notes with the facts behind them: each wandering table, encounter (with `stance_fixed`, `party_aware`, and `requires`), cache (what it holds, including `magic_items` with a scroll's spells, whether the game shows it on entry or once light reaches its cell, or keeps it hidden until it is found, and whether the area's monsters guard it), door with its kind and gate, trap, bundled monster and how it differs from the monster it copies, trigger (once or every time, when, what it does), and quest. It prints the carried treasure types of every monster that has them, each built-in monster the adventure names directly with the places that name it, and a fixed hit point value outside what the hit dice can roll.
- Text in a narrative part that no event carries is listed at the end, and so is prose under a field the tool doesn't know. A quest with no activation prints as active from the start of the game. Conditions print `negate` and `flag_at_least` in words.
- The dump was written for the fields of osrlib 2.18.0. When it shows a surprise (a cache that holds nothing, a quest only a referee can start), read the field in the built JSON and its description in `ref/catalogs/adventure-schema.json` before you report it: a newer engine's field may be one the dump doesn't print.

```sh
node tools/dump-text.mjs .build/example.json players
node tools/dump-text.mjs <slug>.json referee --site example > scratch/me/referee.txt
```

The split follows what the format gives players. One app can show less. The reference "who reads what" in the adventure-format skill says what bxvtt does with each field.

### heavy.sh

`tools/heavy.sh <command ...>`

Runs a long command under a machine-wide lock: `lockf` on macOS, `flock` on Linux. A second run waits until the first has finished, and says that it is waiting. The lock file is `/tmp/osr-heavy-tests.lock`, or `$HEAVY_LOCK`. Use it for every checker run and every long play script. Build once, check once, and don't edit in between, or you can't say which build was checked.

## The site contract

A site is one file, `src/<slug>/sites/<name>.mjs`. Its name has lower-case letters, digits, and hyphens, and it is listed in `SITES` in `index.mjs`. `sites/example.mjs` is a working model. The build checks all of the following and names the file and the field when something is wrong.

The default export is one object with the site's content:

```js
export default {
  dungeons: [{ id, name, levels: [level.build({ entrance, wandering, guidance })] }],
  travel_turns: { [dungeonId]: turns },   // 10-minute turns from town, one entry for each dungeon
  triggers: [...],
  quests: [...],
  hooks: [...],                           // strings
};
```

Named exports describe the site to the tools. Each is optional, and none goes into the document:

| Export | Shape | What reads it |
| --- | --- | --- |
| `flags` | `exportFlags(FLAG_ONE, FLAG_TWO)`: one entry for each value of each flag the site declares. | `flags.mjs`, the lint, and the campaign's guide. |
| `hidden` | A list of treasure caches the site says are hidden: a feature id, or `'<dungeon>/<level>/<feature id>'`. | The lint rule `hidden-cache`. |
| `instructions` | A list of `{ at, needs }`. `at` is the id of the trigger or feature whose text holds an instruction to the referee, or `'<dungeon>/<level>'` for a level's guidance. `needs` is the command the referee must be able to carry out, written with a helper such as `setFlag(...)`, `spawn(...)`, or `doorState(...)`. | The lint rule `referee-instruction`. |
| `allow` | A list of `{ rule, id, reason }`: lint findings this site accepts. | The lint. |

Bundled monsters, items, and spells are not in the export. A site makes them with `monsterCopy`, `gearItem`, and the other helpers, which register them for the whole adventure. Prefix every monster, item, trigger, quest, and flag id with the site's name, because they are global. Area and feature ids are scoped to their level.

`workspace.json` holds the run's settings: `slug`, `name`, `pdf` (or the image), `bxapi_url`, and `referee`. `"referee": "none"` (from `init-workspace.mjs --no-referee`, after the owner says so at intake) means one person plays the party and never opens the referee's panel. `shared.mjs` reads it as `NO_REFEREE`: the scenario flag is set by the game alone, the `start` scenario's quest is active from the first command, and `campaign.mjs` has no referee's guide, no start flag, and no hook. The lint rules `no-referee` and `no-referee-text` and the checker hold the adventure to it. The example site is a model of an adventure with a referee, and the two rules leave it alone.

`campaign.mjs` default-exports `{ name, description, hooks, party, town, triggers, quests }`. `town` has no `travel_turns`, because each site states its own. `party` is `{ min_level, max_level, min_size, max_size }`. It takes the same four named exports.

## Flags as data

Declare a flag once and use the declaration everywhere, so the triggers, the lint, and the referee's guide share one definition:

```js
const SLUICE = flag('mill.sluice', {
  shut: { setBy: 'game', meaning: 'The gate of area 6 is shut.', when: 'the party first arrives' },
  open: { setBy: 'either', meaning: 'The gate of area 6 opens and stays open.', when: 'the party turns the wheel in area 4', once: true },
});

SLUICE.set('open');       // a consequence
SLUICE.is('open');        // a condition
SLUICE.whenSet('open');   // a trigger's pattern
`${SLUICE}`;              // the key, for referee text

export const flags = exportFlags(SLUICE);
```

A value the flag doesn't declare stops the build at once, with the flag's name and its values. Each value states:

| Field | Meaning | Default |
| --- | --- | --- |
| `setBy` | `game` (a trigger sets it), `referee` (a person sets it), or `either`. With `"referee": "none"`, only `game`. | Required. |
| `meaning` | One sentence on what the value does. | Required. |
| `when` | One clause on when it is set. For a referee value this is the instruction. | Empty. |
| `acts` | Whether the referee acts on it. The guide lists only these. | True unless `setBy` is `game`. |
| `once` | True when it works once, false when it works every time it is set. | False. |
| `group` | A label for a run of values the guide lists as one line, such as `r1 to r24`. | None. |

`flag(key, values, { owner })` takes the file that owns a flag other files also write or answer. Declare such a flag in `shared.mjs`, in `FLAGS`.

`.build/flags.json` holds `modules` (name and file, in order) and `flags`: one entry for each value, with the fields above and `key`, `value`, `module`, `owner`, `sets` (what sets it in the adventure), and `answers` (what tests or answers it). `flagGuide(moduleName)` in `shared.mjs` turns one module's entries into lines of the form `mill.sluice = open (you or the game set it): ...` for the guide, and names what the game keeps for itself. `campaign.mjs` loads after the file is written, so the file's entries for the campaign are one build old. For the module you are writing, pass your own declarations as the second argument: `flagGuide('campaign', exportFlags(GUIDE, STAY))`.

## The lint

A finding names the rule, the source file, and an id:

```text
lint  stuck-door  src/<slug>/sites/mill.mjs  mill/1/4,2:west
       This door is stuck, and the level makes no wandering checks. ...
```

An error fails the build. A warning is printed and doesn't. To accept one finding, add it to that file's `allow` export with the rule and the id as printed and a reason in words. An id of `'*'` accepts every finding of that rule in the file. To switch a rule off for the whole run, add `{ rule, reason }` to `LINT_OFF` in `index.mjs`. The build prints an `allow` entry that matches nothing, so stale entries don't pile up.

```js
export const allow = [{ rule: 'stuck-door', id: 'mill/1/4,2:west', reason: 'The module wants a wandering check when this gate is forced.' }];
```

Errors:

| Rule | It fires on | Why |
| --- | --- | --- |
| `flag-underscore` | A flag value with an underscore. | One app prints it as a space, and the referee types a value that matches nothing. |
| `flag-unknown` | A trigger, quest, or gate that sets or tests a flag key or value no module exports. | The referee's guide is built from the exports. |
| `flag-unused` | An exported value that nothing sets or tests, or a `game` value no trigger sets. | It is usually a renamed value. Allow a value that works by matching nothing. |
| `area-name-number` | An area name that starts with its key. | A feed prints "The party enters the 4. Pantry." Write "Pantry (4)". |
| `stuck-door` | A stuck door on a level whose wandering chance is 0. | Forcing a door makes noise, and noise causes a check even at 0 in 6. |
| `split-group` | A keyed encounter with one kind of monster on several lines. | The players meet several groups, and attacks are wasted on emptied ones. |
| `reopening-encounter` | A keyed encounter whose stance isn't `attacks`, in an area of more than one cell, while `ref/probes.txt` says the probe `keyed-reopens` changed. | On an engine where the probe's statement fails, the encounter opens again on every step inside the area. At osrlib 2.18.0 it opens again only when the party walks in from outside, the probe holds, and the rule is off. |
| `no-referee` | With `"referee": "none"`: a flag value whose `setBy` is `referee` or `either`, an entry of `instructions`, or a trigger that is only a prompt (no consequence and no journal line). | Nobody would ever set it, carry it out, or read it. |
| `hidden-cache` | A cache in `hidden` that the party can walk to without a secret door or a gate, or that has a `cell`, unless the cache itself has `hidden: true`. | The players see it and empty it with one command. A cache with `hidden: true` is kept out of the players' view by the game until a search for secret doors on its cell or a `set_hidden_state` consequence finds it. |
| `cache-cell` | A treasure cache with a `cell` in an area of more than one cell. | It is in sight from outside and belongs to the whole area. |
| `journal-and-spawn` | A trigger with a journal line and a spawn. | The journal line prints at the wrong moment beside the game's own lines. |
| `narrative-guidance` | Text in `narrative.guidance` of a trigger, quest, or objective. | No event carries it. |
| `offer-speaker` | A quest with an offer and no speaker. | The players can't tell who is asking. |
| `machinery` | An id or a flag key in text players read. | It names the machinery. |
| `referee-instruction` | An entry of `instructions` the referee can't carry out: a command the game doesn't have, a flag value nothing answers, a monster, item, door, or quest that doesn't exist. | A referee is told to do something the app gives them no way to do. |

Warnings:

| Rule | It fires on |
| --- | --- |
| `text-you` | "you" or "your" in text players read, outside a quest offer and outside quoted speech. |
| `text-hedge` | "seems", "appears", "looks like", "what might be", "as if" in text players read. |
| `text-machinery` | "referee", "flag", "trigger", "encounter", or "the game" in text players read. "The engine", "the checker", "the build", a quoted flag value, or an id in referee text. |
| `text-fired-opening` | A trigger's `fired` text that doesn't open with "When", "While", "Each time", or "Set the flag". |
| `text-length` | A text over the limit in words that the house style sheet's "Length limits by element" sets for its element: 250 for a level's guidance, 80 for a paragraph of referee notes, 90 for a trigger's text, 60 for a prompt or an area description, and so on. `dump-text.mjs` prints the count of every guidance, note, and trigger text, and of any other string that is over its limit. |
| `text-area-name` | An area name that starts with an article or a verb, has a colon, or ends with a full stop. bxvtt handles a leading "The", and the house style still asks for names without one. |
| `flag-unused-partial` | In a build of one part alone (`--site`), an exported value that nothing in that part sets or tests. Another part may, so the full build decides, where it is the error `flag-unused`. |
| `monster-numbers` | A bundled monster whose `ac` and `ac_ascending` disagree, whose `thac0` and `attack_bonus` disagree, whose attack row, saves, or `xp` don't match its hit dice by the server's tables, or whose fixed hit points are outside what its hit dice can roll. The message names the expected value. |
| `monster-inherits` | A restated monster that keeps abilities, defences, categories, an alignment, a morale score, movement, or morale alternates from the monster it copies, without the copy saying so. |
| `town-service-section` | A town service line that bxvtt 0.9.0 files under an earlier part of the town screen than its words mean, so that the outfitter, the temple, or the buyer of treasure has no line and the app hides that part, and a line that matches no part. The app tests each whole line, name and offer, against keyword lists in the order temple, treasure, outfitter, rest (`apps/web/src/features/town/services.ts`): "The church stores: oil and rope" is a temple line, and the party can buy no oil. |
| `no-referee-text` | With `"referee": "none"`: a hook, which bxvtt shows to the referee alone. |
| `builtin-monster` | A built-in monster with carried treasure (types P to V) that a keyed encounter, a wandering table, or a spawn names directly. The game rolls that treasure for each one. |

The word lists of the text rules are the house style sheet's (`references/house-style.md` in the adventure-text skill). The sheet is the authority: when the two differ, change `STYLE` in `tools/lint.mjs`. A match isn't always a fault, which is why these are warnings.

`build.mjs --maps` also prints the cells that belong to no area. The lint can't tell a corridor from a forgotten room, so it is a note.

## Helpers in shared.mjs

Every site imports from `src/<slug>/shared.mjs`, which also re-exports `tools/lib.mjs`. The comments in both files are the reference. This is the list.

The run's settings, at the top of `shared.mjs`: `NO_REFEREE` (read from `workspace.json`), `SCENARIOS` (for each dungeon with a scenario quest, `{ value, name, site, start }`, where `start: true` marks the scenario offered at the start of play: the scenario flag's value, the dungeon's name as a referee reads it, and the site file that builds it, so that the entry stays out of the adventure until that site is in `SITES`), `FEES`, `COIN_UNITS` (the module's treasure units, an invented example until you fill it in from `ref/RULE-SYSTEM.md`), `GEM_TABLE`, `JEWELLERY_VALUE`, and `TREASURE_FACTOR`.

| Group | Helpers |
| --- | --- |
| Levels (`lib.mjs`) | `new LevelBuilder({ dungeonId, number, mask })` with `.area(symbol, spec)`, `.door(cell, side, spec)`, `.open(cell, side)`, `.wall(cell, side)`, `.wallRun(cell, side, length)`, `.join(a, b)`, `.feature(spec)`, `.transition(spec)`, `.build({ entrance, wandering, guidance, light })` (`light: 'daylight'` from 2.18.0). `stairsPair(upper, lower)`, `passagePair(a, b)`, `transition(spec)`, `door(spec)`, `gate(condition, beats)`. |
| Content (`lib.mjs`) | `monsters(lines, options)` (options pass through to the keyed encounter: `stance`, `aware`, `hoard`, and from 2.18.0 `requires`, `party_aware`, `stance_fixed`, `distance_feet`, `carried_treasure`), `feature(spec)` (from 2.18.0 also `hidden`, `guarded`, and `magic_items`, each written only when given), `valuable(kind, name, value_gp, weight_coins, phrase)`, `coins(values)`, `trap({ kind, trigger, affects, chance_in_six, resets, ...effect })` (`chance_in_six` 1 to 6, default 2, and `resets` for a room trap that arms again, are fields of the trap), `save(category, on_save, modifier)`, `wanderingTable(id, label, level, rows, { die })`, `narrative(beats)`, `hasItem(item_id, consumes)`. |
| Dice at build time | `rolled(key, notation)` for dice the module leaves to the table, such as `rolled('mill.till', '1d6x5')`. `roller(seedText)` returns a function that gives a number from 0 up to 1, with `.die(sides)`, `.dice(count, sides)`, `.roll('2d4+1')`, `.chance(percent)`, `.pick(list)`, `.shuffle(list)`. `builtRoll(key, sides)`. `scheduleFromSeed(key, { visits, roll, fits })`. |
| Monsters | `monsterCopy(baseId, options)`, `baseTemplate(baseId)`, `derivedNumbers(hitDice)`, `classNumbers(classId, level)`, `attack(name, damage, { count })`, `ability(tag, name, prose)`, `abilityFrom(baseId, tag)`, `inherited(copyId)`, `bundleMonster(template)`, `NO_TREASURE`. |
| Items and spells | `gearItem(id, name, extra)`, `itemCopy(baseId, { id, name, changes })`, `spellCopy(baseId, { id, name, changes })`, `bundleSpell(template)`. |
| Treasure | `hold(key, piles)`, `gems(key, count, names)`, `gemOf(value_gp, name, phrase)`, `jewellery(key, names, phrases)`, `stated(coins)`, `statedValuable(kind, name, value_gp, weight_coins, phrase)`. |
| Flags | `flag(key, values, { owner })`, `exportFlags(...flags)`, `countedValues(names, meaning, extra)`, `countFlag(key, max, { meaning, when, owner })` (a count moved by `increment_flag`, with `.increment(by)`, `.atLeast(n)`, `.below(n)`, `.whenReaches(n)`, `.whenSet()`, `.is(n)`, and the counts 1 to `max` exported as game values), `FLAGS`, `readFlags()`, `flagGuide(moduleName, source)`. |
| Patterns and conditions | `areaEntered(dungeon, level, area)`, `levelEntered(dungeon, level)`, `dungeonEntered(dungeon)`, `townEntered()`, `monsterDefeated(template)`, `itemAcquired(item)`, `flagSet(keyOrFlag, value)`, `flagEquals(keyOrFlag, value)`, `not(condition)` (sets `negate` on any condition), `clause(pattern, conditions)`. |
| Consequences | `setFlag(keyOrFlag, value)`, `spawn(template, count, distance, { stance, aware, party_aware, stance_fixed })`, `grantItem`, `takeItem`, `grantCoins`, `takeCoins`, `awardXp`, `doorState(dungeon, level, cell, side, state)`, `revealDoor(dungeon, level, cell, side)`, `placeParty`, `advanceTime`, `endEncounter(outcome, resolve_area)`, and from 2.18.0 `setTrapState(dungeon, level, { area, feature }, state)` (`armed`, `disarmed`, or `sprung`; sprung only sets the state), `setHiddenState(dungeon, level, feature, found)`, `resolveArea(dungeon, level, area)` (clears an area met or not, with no encounter open). |
| Triggers and quests | `trigger(id, when, { conditions, consequences, repeatable, fired, journal })`, `onFlag(id, keyOrFlag, value, options)`, `prompt(id, when, text)`, `objective(id, name, when, { progress, offer, hidden, reveal_when })`, `scenarioOffered(dungeonId)` (null, so active from the start, for the `start` scenario when there is no referee), `startScenario()`, `scenarioOnArrival(dungeonId, { quest, place, fee, payer, more })` (pass `fee` to put the fee note in that trigger's text, which is where it belongs), `scenarioValue(dungeonId)`, `scenarioName(dungeonId)`, `fee(kind)`, `feeNote(kind, who)`. |
| Larger patterns | `creatureByTrigger({..., conditions })` for a creature a trigger brings in (from 2.18.0 a keyed encounter with `requires` is the plainer way for one that is there only while a condition holds), `hiddenSpace(level, { symbol, area, doors, reveal, requires })` for a hidden space (a hidden thing is a cache with `hidden: true`), `counter({...})` for a count of named values that moves on an event (a plain number is `countFlag`). |
| Text and wandering | `notes(...paragraphs)`, `guide(...[label, text])`, `STOP_HERE` (the sentence that ends what a referee who is also playing should read: put what the referee does before it and the secret after it), `NO_WANDERING`, `wandering(chance_in_six, interval_turns, table)`. |

Three rules for using them:

- Never put a built-in monster id straight into an encounter, a spawn, or a wandering table. A built-in monster rolls carried treasure of its own. Use a copy.
- Never use `Math.random` or the clock. Two builds must give the same document, so every roll comes from `roller` with a fixed string.
- Never type a coin amount the module gives in a unit. Fill in `COIN_UNITS` once and call `hold` with a key of its own for each cache. For dice in a room's key, such as "3d6 sp", use `stated({ sp: rolled(key, '3d6') })`.
- A valuable has one of two kinds, `gem` and `jewellery`. An art object, a bale of cloth, or a bar of metal is `jewellery` with a name that says what it is, and `statedValuable` refuses any other kind.
- A wandering table covers the rolls 1 to 20 in order, with no gap and no empty row, because the game rolls a d20 on every table. For the module's d6 or d8 table, keep its own numbers and pass the die: `wanderingTable(id, label, 1, rows, { die: 6 })` spreads the rows over the 20 rolls. A row can't be conditional, and "no encounter" can't be a row: lower the level's chance in six, or make the conditional result a flag the referee sets.

To restate a creature from another rule system, pass `hd`, `ac`, `attacks`, and each of `abilities`, `defenses`, `categories`, `alignment`, `morale`, `movement`, and `morale_alternates` to `monsterCopy`. `hd` sets the attack row, the saves, and the experience value from `ref/catalogs/tables.json`. A copy keeps the base monster's seven inherited fields unless you replace each or pass `'keep'`, and the lint warns about a restated creature that keeps one without either.

## What the engine can't hold

These were observed at osrlib 2.13.0 and bxapi 0.4.0 and rechecked against the schema and the probes at osrlib 2.18.0 and bxapi 0.10.0 on 2026-11-29. An item marked 2.13.0 was not rechecked. No helper exists for them, so don't look for one. The rule-systems reference in the adventure-format skill says more, and `node tools/probe.mjs` tests the behaviours that can change.

- A monster's hit die is a d8, or a d4 for half a hit die. The server refuses any other (2.13.0).
- An adventure can't bundle a new magic item. A cache's `magic_item_ids` and `magic_items` take built-in templates only. From 2.18.0 `magic_items` can set a scroll's `spell_ids`. Make an unusual item a gear item with its powers in referee text.
- Poison is a save against death or the character dies. No weaker poison exists (2.13.0).
- An attack's damage is one dice term with an optional flat modifier (2.13.0). From 2.18.0 an attack can have `range_feet`, so a monster can strike at a distance without a breath weapon.
- A breath weapon's saving throw always halves the damage. Its `save_effect` validates and is never read (osrlib 2.18.0, `resolve_breath` in `core/combat.py`).
- The game reads `thac0`, `attack_bonus`, `saves`, and `xp` as the template states them. It derives none of them, which is why `monsterCopy` sets them from `hd`. From 2.18.0 validation refuses an `ac` and `ac_ascending`, or a `thac0` and `attack_bonus`, that disagree.
- A consequence can't roll a die, wound or heal a character, set a monster's hit points, or give a gem. A referee can wound and heal (`damage_member`, `heal_member`), but those are not consequences at 2.18.0.
- A keyed encounter can't move, and nothing changes the stance of a group already in an encounter. From 2.18.0 it can be absent while a condition fails (`requires`), the party can be made unsurprisable (`party_aware`), and a parley can be made to change nothing (`stance_fixed`).
- A `chance_in_six` can't be below 1, so a trap that rolls on each step can't be rarer than 1 in 6 a step.
- No trigger pattern answers a sprung trap, and a trap has no text field, so a trap can't print a line of its own.
- Coins a quest's reward grants count for no experience (2.18.0). Add an `awardXp` reward when the fee should pay experience, and say so.

## Changing the toolkit

The tools are copied into the workspace so that a run can patch them. Record every patch in `postmortem/toolkit-changes.md` with the reason, so it can go back to the plugin. A defect in a tool is fixed in the round it is found, because every later report inherits it.

`lib.mjs`, `build.mjs`, and `check.mjs` are derived from `adventures/tools/` in [mmacy/bxvtt](https://github.com/mmacy/bxvtt), which is MIT licensed. Each file's header says what changed, and `check.mjs` marks each change "Local change". mmacy/bxvtt#103 lists the defects of the original.

`src/<slug>/sites/example.mjs` stays in the workspace for the whole run, as the model builders copy. When the first real site builds, take `'example'` out of `SITES` in `index.mjs` and change nothing else. The example then goes on building alone with `node tools/build.mjs --site example`, and its line in `SCENARIOS` is left out of the adventure, because that line names a site that is no longer in `SITES`.
