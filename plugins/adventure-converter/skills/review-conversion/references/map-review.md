# Map review

Contents:

- When to use this method
- What to open
- Make crops you can read
- Trace the source first
- Marks on a map and how to read them
- Print the level and its exits
- The checklist
- Acceptable approximations
- A site with no map
- What to hand to a playtester
- Findings and severity
- An example

## When to use this method

Use it when you compare a built level with the map that the module prints for it. You must not have drawn the level. A builder who checks their own mask sees what they meant to draw.

The usual standard is resemblance: every keyed location is present, rooms have the same neighbours and the same connections, they sit in about the same compass positions with about the same relative sizes, and distinctive shapes are still recognisable. `RUN.md` records the owner's answer if the owner asked for something stricter. Read it before you start, because it decides which differences are findings.

You change no file in `src/` or `notes/`. A reviewer who fixes the level has stopped being an independent check on it. Your report goes in `reviews/`, and your working files go in `scratch/<agent>/`. `crop.mjs` and `grid.mjs` write into `ref/crops/`, which the builders also use, so start the name of every crop you make with `review-`. A crop with a builder's name would replace the builder's crop.

You may run `build.mjs`, `dump-text.mjs`, `crop.mjs`, `grid.mjs`, and `probe.mjs` freely. Run `check.mjs` and `play.mjs` only with the lead's leave.

## What to open

| What | Where | Use |
| --- | --- | --- |
| The page that has the map | `ref/pages/page-NN.png`, where NN is the PDF's page number | Find the map, its scale line, its legend, and its north arrow. Too coarse for tracing in most cases. |
| The record of the source | `ref/source.json` | The path to the PDF (`pdf`) and each page image's resolution (`page_images`). |
| Map crops | `ref/crops/<name>.png`, with `<name>.json` beside each | The builder's view of the map. The record says which region of the page a crop shows and at what resolution. |
| The key text for the site | `ref/module-text.txt`. Each page starts with a line such as `===== PDF page 7 =====`. | Statements that place a thing: "in the west alcove", "a guard at each door", "the door at the foot of the stairs". |
| The level as text | `node tools/build.mjs --site <name> --maps` | The drawing, the areas with their exits, the walls inside areas, and the cells in no area. The command also rewrites `.build/<site>.json`, which is expected. |
| The built level | `.build/<site>.json`, under `dungeons[].levels[]` | The exact geometry, when you need more than the print: `areas[].cells`, `edges`, `transitions`, `entrance`, and each feature's `cell`. |
| The builder's trace sheet | `notes/<site>-trace.md` | The builder's mapping from source squares to cells, each room's extent, each exit, and each decision. Read it after your first comparison, not before. |
| The builder's other reasoning | Comments in `src/<slug>/sites/<site>.mjs`, `notes/<site>.md`, and `DECISIONS.md` | Which differences are decisions. |
| The builder's guide | [maps.md](../../adventure-format/references/maps.md) | What the builder was told to keep and to approximate. |

These facts about the built level were observed at osrlib 2.13.0:

- A cell is `[x, y]`: column first, then row, counted from 0 at the top left. North is the top of the level.
- `edges` is an object. Each key is `"x,y:north"` or `"x,y:west"`. The south side of cell (x, y) is stored as `"x,y+1:north"`, and the east side as `"x+1,y:west"`. A builder's source line that says `door([4, 2], 'south')` appears in the JSON as `4,3:north`.
- An edge is `{kind: "open"}` or `{kind: "door", door: {kind, stuck, locked, starts_open, requires}}`. A door's `kind` is `"normal"` or `"secret"`. A missing key is a wall.
- A transition has `kind` (`stairs_up`, `stairs_down`, `trapdoor`, `chute`, `passage`), `position`, `to_level_number`, `to_position`, and an optional `requires`. A transition leads one way.
- A dungeon has one `entrance`, on its first level.

The format's cell is 10 feet. The method below assumes that the module states its scale in feet per square. If the module uses another unit, hexes, or no grid, read `ref/RULE-SYSTEM.md` and [rule-systems.md](../../adventure-format/references/rule-systems.md) for how the scale was carried, and review against that.

## Make crops you can read

You need 90 to 130 pixels per map square to trace walls, gaps, and door marks. Below about 60 pixels per square, a passage half a square wide looks like a thick wall, and a door mark is a smudge. `grid.mjs` refuses a crop below 60.

1. Open the page image. Note the map's region in pixels of that image, and count the pixels between two grid lines a known number of squares apart. That gives the pixels per square of the page image.
2. Work out the resolution you need: the page image's resolution, times 100, divided by its pixels per square. A page at 220 dpi with 45 pixels per square needs about 490 dpi.
3. Render each crop from the PDF with `node tools/crop.mjs <page> <x> <y> <w> <h> <name> --dpi <n>`. The region is in pixels of the page image, whatever resolution you ask for. With `--frac` it is in fractions of the page.

   ```sh
   node tools/crop.mjs 12 200 320 590 560 review-mill-west --dpi 480
   ```

4. Keep each crop at or under about 1,300 pixels on its long side, so that the image you are shown is not scaled down. At 100 pixels per square, one crop then shows about 13 squares. Overlap neighbouring crops by one or two squares.
5. Find the grid in the first crop. `node tools/grid.mjs <crop> --detect` proposes a pitch (the side of one square in the crop's pixels) and an offset (one crossing of two grid lines). Treat it as a guess. Walls are darker than grid lines, so the proposal is often two, three, or five times the real pitch, and the two axes can disagree.
6. Draw the grid with `node tools/grid.mjs <crop> --pitch <px> --offset <x>,<y>` and open `ref/crops/<crop>-grid.png`. Check two things across the whole crop: every drawn line lies on a grid line of the map, and no grid line of the map lies between two drawn lines. If one does, divide the pitch by 2 or 3 and draw again.
7. Draw the same grid on every other crop of that map with `node tools/grid.mjs <crop> --same-as <first crop>`. A square then has the same number in every crop.
8. For a map at 5 feet to the square, add `--factor 2`. The picture then numbers cells as well as squares. The square below and right of the offset is column 0, row 0, so choose the offset that makes the cell boundaries fall where the builder's trace sheet puts them. If the builder gave some cell one square or three, write the builder's band table as a JSON file and pass it with `--bands <file>`.
9. For one doubtful mark, render a crop two or three squares wide at 1,000 to 1,200 dpi.
10. Find the grid again for every map. Two maps in one module can have different grid sizes.

`grid.mjs` prints a mapping line: the page, the pitch and origin on the page image, and the formula for a column and a row. Copy it into your trace.

A scanned map gains nothing above the scan's own resolution. If a crop at 600 dpi looks soft, run `pdfimages -list` on the PDF and read the resolution of the image on that page.

## Trace the source first

Write the trace in `scratch/<agent>/` before you look at the level and before you read the builder's trace sheet. A trace made beside the drawing drifts toward what the drawing shows.

1. Read squares off the grid pictures. Use the same numbers in every crop.
2. Note where north is. The grid numbers follow the page, and the level always has north at the top. If north is not up the page, write the turn into your mapping before you compare anything. For north to the right of the page, a level column is a page row, and a level row counts page columns from right to left.
3. Record the outer boundary, then each room as a rectangle in grid lines.
4. Record each wall as a line with its breaks: "wall on row line 4 from column 0 to column 5, gap at column 5, wall from column 6 to column 11". Follow each wall line from one end to the other. Two passages that run side by side are separate only if a wall line runs unbroken between them.
5. Walk the four sides of every keyed room. For each break, write the wall, the square along that wall, the kind of mark, and what lies beyond.
6. For each corridor, write the squares in each leg in order: "2 east, 2 south, 4 east".
7. For a block of small rooms, count the door marks row by row and column by column, and write the total.
8. Write down every mark you can't read, with its square and the two readings you considered.

## Marks on a map and how to read them

A module's legend overrides this table. When a map has no legend, these readings are the usual ones.

| Mark | Reading | How to tell |
| --- | --- | --- |
| Small rectangle across a wall line | Door | It sits on the line. A filled rectangle is often a locked door. |
| Letter S on a wall line, sometimes turned on its side | Secret door | It touches a wall and is not a room label. |
| Break in a wall line | Open doorway | The wall ends are square. |
| Dashed line that continues a wall | Ruined or fallen wall | The solid wall ends in a ragged stub where the dashes start. |
| Closed dotted outline with no label | Unknown: something overhead, or a pit or pool | Only the key text can settle it. |
| Thick line with no rock hatching, floor on both sides | A change of height | A wall has hatching or solid fill on one side. |
| Short parallel lines across a passage | Stairs | The passage ends there or leaves the sheet. A label such as UP or DOWN says which way. |
| Hatching or solid fill | Rock or wall | |

Three habits of map makers cause most misreadings:

- **Thick walls.** A building map may draw walls half a square thick. A room then starts and ends in the middle of a square. Measure rooms from the inner faces.
- **Half-width passages.** On a map of 10 feet to the square, a passage 5 feet wide lies between two wall lines half a square apart, with floor between them. Check at 100 pixels per square or more.
- **A scale other than 10 feet.** At 5 feet to the square, the builder halves every count, and a room three squares wide becomes one cell or two. Read the scale line on every map.

## Print the level and its exits

Run `node tools/build.mjs --site <name> --maps` and keep the output in `scratch/<agent>/`. For each level it prints four things:

- **The drawing.** Every cell shows the number of its area. A blank cell is in no area. The row between two rows of cells shows the edges: blank for open, a letter for a door, a line for a wall. The legend under the drawing lists the glyphs.
- **Areas and their exits.** For each area: its number, id, and name, its cell count, its extent in columns and rows, each feature with its `cell` or "no cell", every edge that leads out of the area with the door's kind, and every transition.
- **Walls inside an area.** Each wall that stands between two cells of one area, such as the wall between two legs of a winding corridor.
- **Cells in no area.** Each cell where the party reads no text.

The exits list doesn't show an open edge between two cells of the same area. Two passages that belong to one area and run side by side are joined wherever "Walls inside an area" has no line for them.

Then write the mapping from a source square to a cell. At 10 feet to the square it is `cell = offset + square`. At 5 feet it is `cell = offset + floor(square / 2)`, or the builder's band table. Take the offsets from one corner of the outer boundary, and include the turn if north is not up the page. Every check below uses this mapping.

## The checklist

Work in this order. The early items decide where a party can go, and a defect there makes the later items meaningless.

1. **Every keyed location is present.** List every number or letter in the module's key for the site, and find an area for each. Then list every room on the map that has no key. Each needs cells and a plain named area, so that the party doesn't stand in an unnamed passage. The print's "Cells in no area" line lists the cells that lack one.
2. **Connections, forward.** For each break in your trace, compute the cell and the side, and find that edge under "Areas and their exits". It must lead to the same neighbour.
3. **Connections, reverse.** For each exit in the print, find the break on the source. Then take each wall line in your trace that runs between two cells of the same area, and find it under "Walls inside an area". This pass finds a join that the source doesn't have. The usual cause is two corridors that run side by side and share a mask character, and that join never appears as an exit.
4. **The perimeter.** For a building, check every edge between an inside cell and an outside cell. This pass finds a solid wall drawn open and a fallen wall drawn solid.
5. **Doors and their kinds.** A door mark is a door, and a gap is an open edge. Check stuck, locked, starts open, and gated against the legend and the key text. A map without a legend rarely shows them. If a fallen wall is carried as a door, it should have a door on every cell of the fallen stretch, and `notes/<site>.md` should say why. The lint rule `stuck-door` refuses a stuck door on a level with no wandering monsters, for the reason in [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md#forcing-a-door-brings-wandering-monsters-even-at-0-in-6), so a plain door that stands for an obstacle is not a finding.
6. **Secret doors.** Each S mark is a secret door on the exact edge that the mark touches. Compare the wall and the square. Then count: the level has no secret door that the source, the trace sheet, and `notes/<site>.md` can't account for.
7. **Stairs and level links.** Each stair, trapdoor, chute, or connecting passage on the source has a transition at the matching cell. Each two-way link has a return transition that arrives where the first one left. A site that the module calls upper and lower may be two levels although the module prints it on one sheet. Then check that the link sits where the connecting door is on the source.
8. **Relative position.** For each pair of neighbours, check the compass relation: north of, east of, directly below. On a halved map, check that walls in one line on the source are in one line on the grid, and that doors that face each other across a hall still do.
9. **Rough proportions.** Compare each room's extent in squares with the extent that the print gives in cells. The largest room is still the largest, a long room is still long, and a spiral still has the same number of turns.
10. **Entrances.** The `entrance` cell is where the source shows the way in. If the source has several ways in, the level needs an outdoor area that reaches each one, because a dungeon has one entrance. Check that each way in opens on the side where the source has it.
11. **What can be seen from where.** Light decides what the party reads before it steps in. Light spreads from the party's cell through open edges and open doors, as far as the light's radius, which is 3 cells for a torch. Walls, shut doors, and secret doors that the party hasn't found stop it (osrlib 2.13.0, probes `feature-sight` and `secret-door-hides`). A feature that has a `cell` is in the players' view once that cell is lit, from outside its area. A feature with no `cell` is in the view only after the party enters its area. Once the party is in an area, bxvtt 0.7.0 lists every feature of that area on every cell of it, whether or not the feature has a `cell`. So check these:
    - An open edge where the source has a door, or a door where the source has a gap. The connection is correct, but the party now reads the next room's features early or late.
    - A wall missing between two places that the source separates. Light crosses as well as the party.
    - A sealed cell inside a room's outline. The players' map draws it as an unexplored hole and shows every player where to search.
    - A feature that the key text says is seen from the doorway. Its `cell` must be within the light's reach of the doorway through open edges.
12. **Corridors that got longer or shorter.** Count the cells of each corridor and the squares on the source, after the scale factor. Each corridor cell costs the players one move with nothing to read, so length is a matter of play and not only of looks. Report a corridor that is longer than the source. Report any run of 10 or more corridor cells with no junction, door, or feature. A corridor shorter than the source is acceptable when it keeps its turns in order and its junctions on the same sides, and when the trace sheet records the cut. A corridor that has its own key number is a location: it keeps its number of turns.
13. **Cells given to things to find.** A builder may add cells that the source doesn't draw. Check each kind:
    - A one-cell area for a thing that the party must find or act on. It must lie inside the room where the source puts the thing, at the spot the key text names, and its edges to the rest of the room must be open. If they are walls, it draws as a closet.
    - A hidden one-cell space behind a secret edge, for a cache or a concealed way. It should lie outside the room's outline, in the thickness of a wall or beyond an outer wall, on a square that the source shows as rock. It must touch nothing except through its secret edge, and it must be on the trace sheet and in the additions in `notes/<site>.md`. A hidden cell in a room's corner draws as a notch. Accept it only when no rock adjoins the room and the trace sheet says so.
14. **Position statements in the built text.** Run `node tools/dump-text.mjs .build/<site>.json players`, and again with `referee`, and read every sentence that states a position: north, south, east, west, corner, middle, end, rear. Check each against the cells. Then read the key text for statements that imply a count, such as "a guard at each door", and count on the grid.

## Acceptable approximations

Accept these, and record them as notes only when a builder might want to know:

- A room that slips by one cell on a halved map, when its neighbours, connections, and alignments are unchanged.
- A passage half a square wide drawn one cell wide. Ask for a line in the level's referee guidance that states the real width.
- A round or angled room drawn as a square, a plus, or stepped rows, with each exit on the side where the source has it.
- A curving or diagonal passage drawn as steps, with the same order of turns.
- Wall thickness ignored.
- A corridor shortened by a recorded decision.
- An unkeyed mark carried as a feature whose referee notes state the builder's reading and say that the module doesn't explain it.
- Named areas for rooms and approaches that the module leaves without a key.
- An outdoor area added to join several ways in.
- A room above another drawn beside it on one level and joined by a pair of stairs, with rock between the two.

Do not accept these:

- Two places joined that the source separates, or separated that the source joins.
- A keyed location with no area.
- A door, secret door, stair, or entrance on a different wall from the source, unless the scale made the source's wall impossible and the trace sheet says so.
- A secret door drawn as a plain door or an open edge, or the reverse.
- A fallen wall drawn solid along its whole length, when the module says that it can be crossed.
- A room on the wrong side of its neighbour, which is the usual result of a north arrow that was not read.
- A distinctive shape lost: a spiral drawn as a straight corridor, a ring of rooms drawn as a row.
- A hidden cell that shows as a hole in a room.
- A feature placed in a different room, or at a different spot, from the one the key text names.
- An unkeyed mark dropped without a note.

## A site with no map

Some sites have only prose, measurements, or a sketch. The builder invented the layout, so you check it against the words.

1. List every statement in the text that fixes a place, a distance, a size, a count, or an order ("the path crosses two fords before the gate").
2. For each distance, count cells along the path and multiply by 10 feet. Before you report a mismatch, count from both possible end points: a distance "from the gate" might run from the last cell of the path or from the cell of the gate.
3. For each size, compare the cells. A round hut 35 feet across is 3 or 4 cells, and either is acceptable.
4. For a sketch, check relative positions only: which side the door is on, where the stairs rise, what the path passes. A sketch without a north arrow fixes no compass direction.
5. Check that the layout contains nothing the text doesn't support: no extra room that has a key, and no connection that the text rules out.
6. Report each invention that isn't listed in `notes/<site>.md`.

Judge these sites by one question: could the layout be drawn from the text, and does the text contradict any part of it?

## What to hand to a playtester

A drawing and a JSON file don't show what the players see as they move. Hand these questions to the lead, with the cell and what to watch for. Do not hand your review to a blind playtester, because it names every secret. The lead turns each question into something to watch.

- What the players' map shows before and after a hidden thing is found.
- Whether a gated or hidden way is shown before the party has earned it. The players' view lists a transition on a known cell whether or not its `requires` is met (osrlib 2.13.0, probe `gated-transition-listed`).
- Whether the party reads a room's warning before the fight starts or after.
- Whether a search at the spot that the clues point to finds the secret door in a reasonable number of tries.
- Whether the walk from the entrance to the first decision is too long. Give your cell counts.
- Whether the party steps on a one-cell area in the ordinary course of crossing the room.
- Whether the level's scale feels right in a fight: a room that halving reduced to one cell can't hold the creatures the module puts in it.

With the lead's leave, you can answer the first three yourself with `node tools/play.mjs`, by walking a party to the room and reading the scene and the map. `node tools/play.mjs` with no arguments lists its verbs.

## Findings and severity

Save the report to the path in your instructions, or to `reviews/map-<scope>.md`, such as `reviews/map-mill.md`. A second pass is `reviews/map-mill-pass-2.md`. Order the findings by severity, then by site.

Each finding has these parts:

- **Site, level, and area.**
- **Class:** wrong connection, missing element, misplaced element, or cosmetic.
- **Severity:** see the table.
- **Source:** the crop file and where on it, in source squares.
- **Level:** the cells and the edge, as (column, row) and a side.
- **Correction:** the change you would make, as an edge or a cell.
- **Confidence:** sure, or unsure with the reason.

| Severity | Meaning | Examples |
| --- | --- | --- |
| Must fix | The party can go where the source forbids, can't go where the source allows, or is shown a secret. | A wrong connection. A keyed location with no area. A level link missing. A hidden cell drawn as a hole. |
| Should fix | Reach is unchanged, but the level contradicts the map or the key text. | A door on the wrong wall. A feature away from its named spot. An open edge where the source has a door. A corridor longer than the source. |
| Note | A difference that fits the standard, or a recorded decision that you would have made differently. | A room one cell wider than halving gives. A passage drawn at double width. |

After the findings, write three more sections:

- **Checked and found faithful:** each area, with the cells of its exits, so that the builders can see what you covered.
- **Could not read:** each mark or stretch of the source that you couldn't settle, with both readings.
- **For the playtester:** the questions from the section above.

If you find nothing wrong, say so in the first sentence. A review that found no wrong connection is a result, and the list of what you checked is its evidence.

## An example

The module is invented. Its map of the Old Mill is drawn at 10 feet to the square with north at the top. The page image has 40 pixels per square at 220 dpi, so the reviewer rendered one crop at 550 dpi and drew the grid on it.

Part of the trace:

```text
Wheel room: columns 1-3, rows 1-2. South wall: gap at column 2, passage beyond.
Passage: 4 south from the wheel room to the way out.
Grain store: columns 4-5, rows 2-3. West wall: door mark at row 2, wheel room beyond.
  East wall: S mark at row 3, small space beyond.
Wheel room: small cross-hatched square at column 1, row 1. No label. A grate, or a trapdoor?
```

The print from `node tools/build.mjs --site mill --maps`, without its legend line:

```text
mill level 1: The old mill
     0  1  2  3  4  5  6
   ######################
 0 ######################
   ###+--+--+--+#########
 1 ###|01 01 01|#########
   ###+  +  +  +--+--+###
 2 ###|01 01 01D02 02|###
   ###+--+  +--+  +  +###
 3 ######|04|##|02 02|###
   ######+  +##+--+SS+###
 4 ######|EN|#####|03|###
   ######+--+#####+--+###
 5 ######################
   ######################
Size 7 by 6. Entrance: (2,4) in entry_passage. Wandering: 0 in 6 every 2 turns, no table.
Areas and their exits:
  01 wheel_room "Wheel room (1)": 6 cells, x 1 to 3, y 1 to 2
       (3,2) east -> grain_store (4,2): door
       (2,2) south -> entry_passage (2,3): open
  02 grain_store "Grain store (2)": 4 cells, x 4 to 5, y 2 to 3
       (4,2) west -> wheel_room (3,2): door
       (5,3) south -> dry_hollow (5,4): secret door
  03 dry_hollow "Dry hollow": 1 cell, x 5 to 5, y 4 to 4
       (5,4) north -> grain_store (5,3): secret door
  04 entry_passage "Entry passage": 2 cells, x 2 to 2, y 3 to 4
       (2,3) north -> wheel_room (2,2): open
```

The findings:

```markdown
1. **Old Mill, level 1, grain store. Misplaced element. Should fix.**
   Source: `ref/crops/review-mill-east-grid.png`, the S mark on the store's east wall at row 3.
   Level: the secret door is at (5,3) south, in the store's south wall.
   Correction: move the hidden cell to (6,3) and put the secret door at (5,3) east.
   Confidence: sure.

2. **Old Mill, level 1, entry passage. Cosmetic. Note.**
   Source: the passage runs 4 squares south from the wheel room.
   Level: 2 cells, (2,3) and (2,4). `notes/mill-trace.md` doesn't record the cut.
   Correction: none to the level. Record the cut on the trace sheet.
   Confidence: sure.

3. **Old Mill, level 1, wheel room. Missing element. Should fix.**
   Source: a small cross-hatched square with no label at column 1, row 1.
   Level: the print lists no feature for the wheel room.
   Correction: add a feature at (1,1) whose referee notes say that the module doesn't explain the mark.
   Confidence: sure that the mark is there, unsure what it is.

Could not read: the cross-hatched square in the wheel room. The key text doesn't mention it. It is a grate or a trapdoor.
```

The door between the wheel room and the store, the gap in the wheel room's south wall, and the entrance all match, and the report lists them under "Checked and found faithful" with their cells.
