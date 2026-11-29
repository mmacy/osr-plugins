# Maps: from a page image to a level

Read this before you draw a level, and again when a review or a playtest asks you to change one. It takes you from the page image of a map, or from a paragraph with no map, to a level that builds, and it says how to check the result against the source.

Contents:

- [What a level is](#what-a-level-is)
- [What to keep and what to approximate](#what-to-keep-and-what-to-approximate)
- [Read the image](#read-the-image)
- [Find the scale and the grid](#find-the-scale-and-the-grid)
- [Write the trace sheet before you draw](#write-the-trace-sheet-before-you-draw)
- [Write the mask](#write-the-mask)
- [Doors and other edges](#doors-and-other-edges)
- [Stairs, other transitions, and several levels](#stairs-other-transitions-and-several-levels)
- [The entrance and sites with several ways in](#the-entrance-and-sites-with-several-ways-in)
- [Size areas for the way the game plays](#size-areas-for-the-way-the-game-plays)
- [Sites with no grid and sites with no map](#sites-with-no-grid-and-sites-with-no-map)
- [A location the format can't represent](#a-location-the-format-cant-represent)
- [Check the drawing](#check-the-drawing)
- [A worked example](#a-worked-example)

The facts about the game in this file were observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. Each one is listed in [engine-behaviour.md](engine-behaviour.md) with its upstream issue, and most have a probe. Run `node tools/probe.mjs` before you rely on one at a later version.

## What a level is

A level is a grid of cells. Each cell is 10 feet square. A cell is named `[x, y]`: `x` counts columns east from 0, and `y` counts rows south from 0, so `[0, 0]` is the north-west corner.

Three things make up the map:

- **Areas.** An area is a named group of cells with a description, and it can have an encounter, features, and a trap. The party reads the description when it walks in from outside the area.
- **Edges.** Each side of a cell is a wall, an open edge, or a door. A side with no entry is a wall, and so is the border of the grid.
- **Transitions.** Stairs, trapdoors, chutes, and passages move the party from one cell to another, on the same level or a different one.

One cell of one level of each dungeon is the entrance, where the party arrives from town and from where it travels home.

You write a level in `src/<slug>/sites/<site>.mjs` as a text mask and a list of calls on `LevelBuilder`. The build turns them into the stored form. When you read the built file `.build/<site>.json`, know these points about it:

- `areas[].cells` is a list of `[x, y]` pairs.
- `edges` is an object. Each key is `"x,y:north"` or `"x,y:west"`. No key says `south` or `east`. The south side of `[x, y]` is stored as `"x,y+1:north"`, and the east side as `"x+1,y:west"`. So `level.door([4, 2], 'east')` in your source is `"5,2:west"` in the file.
- Nothing lists corridor cells. A cell outside every area exists only because an edge refers to it.

## What to keep and what to approximate

The standard is resemblance, unless the owner has asked for an exact copy. Ask the lead which it is before you start.

Keep these, always:

- **Every keyed location.** Each numbered or lettered place in the key is an area.
- **How locations connect.** Two places that are joined on the source are joined on the level, by the same kind of opening, in the same wall. Two places that the source separates stay separated.
- **Relative position.** A room that lies north-east of another still does. Walls that line up on the source line up on the level. Doors that face each other across a hall still face each other.
- **Rough relative size.** The largest room is still the largest, and a closet is still a closet.
- **What can be seen from where.** If the source lets a party see into a room from a doorway, keep the open doorway. If a door blocks the view, keep the door. The game shows the players a feature that has a `cell` as soon as that cell is lit, so sight lines decide what the players read before they step in.
- **Every mark you can't explain.** See [A location the format can't represent](#a-location-the-format-cant-represent).

Approximate these freely:

- **Exact dimensions.** A room 25 feet wide is two cells or three. Say which you chose in the trace sheet.
- **Curves and diagonals.** A curving or diagonal passage becomes a stepped corridor with the same order of turns.
- **Cave outlines.** Keep the bulges and necks that the key mentions or that hold something. Keep every rock pillar or island, because a pillar makes two routes, and keep the side from which each passage leaves. Smooth the rest.
- **Round and angled rooms.** Keep each cell that the shape covers by more than half. A circle two squares across becomes a block of 2 by 2. A circle three squares across becomes a plus or a block of 3 by 3. A triangle becomes stepped rows. An octagon becomes a rectangle without its corners. Keep each exit on the side where the source has it.
- **The length of connectors.** A long empty passage may be shortened, after you have drawn it at full length and counted the walk. See [Size areas for the way the game plays](#size-areas-for-the-way-the-game-plays).

## Read the image

The whole map at screen size hides door symbols, half-width passages, and wall stubs. For clean vector art, 60 to 70 pixels for each source square is enough. For a scan or a hand-drawn map, you need 90 or more.

1. Find the map's page in `ref/pages/`. The number in the file name is the PDF's page. The number printed on the page is often different, and `printed_page_offset` in `ref/source.json` records the difference.
2. Look at the whole page once. Note where the map sits, the stated scale, the legend if there is one, and where north is. Intake renders pages at 220 dpi, which is enough for this and too coarse for tracing.
3. Find the overview crop of each level in `ref/crops/`. The lead makes one for each level at the survey, and you make the detail crops. If there is none, cut one with `node tools/crop.mjs <page> <x> <y> <w> <h> <name> --frac`, where the four numbers are the region's left edge, top edge, width, and height as fractions of the page. Use an overview for room positions only.
4. Cut detail crops with `node tools/crop.mjs <page> <x> <y> <w> <h> <name> --dpi <n>`. Without `--frac` the four numbers are pixels of the page image `ref/pages/page-NN.png`, whatever resolution you ask for. `--dpi` renders that region from the PDF. A map with 45 pixels to the square on the 220 dpi page has 67 at `--dpi 330` and 90 at `--dpi 440`. Use the lower figure when every mark is legible there, because it halves the number of crops. `grid.mjs` refuses a crop under 60 pixels a square. For a scanned map, a resolution above the scan's own adds nothing.
5. Keep each crop at or under about 1,300 pixels on its long side, which is 19 squares at 67 pixels a square and 13 at 100. Overlap neighbours by one or two squares. Each crop is `ref/crops/<name>.png`, with a record `ref/crops/<name>.json` that says where on the page it came from.
6. Read each crop as an image.

Read the cartographer's conventions from the legend. When there is none, these are common readings. Check each against the key text.

| Mark | Usual reading | How to tell |
| --- | --- | --- |
| Small rectangle across a wall line | Door | It sits on the line, often with a tick at each end. |
| Letter S on a wall line | Secret door | It touches the wall and belongs to no room label. |
| Break in a wall line with square ends | Open doorway | Nothing is drawn in the break. |
| Dashed line that continues a wall | Ruined or missing wall | The solid wall often ends in a ragged stub where the dashes begin. |
| Ladder of short parallel lines in a passage | Stairs | The passage ends there or leaves the sheet. |
| Thick line with floor on both sides | Change of height, such as a ledge | A wall has rock hatching on one side. |
| Closed dotted outline with no label | Something overhead, or a pit or pool | The key may settle it. If it doesn't, ask. |
| Circle inside a room | Pool, well, or pillar | The key says which. |
| Hatched fill | Solid rock or wall | |

Three habits of map makers cause most misreadings:

- **Wall thickness.** A building map may draw walls half a square thick. Measure rooms from the inner faces, and don't count the half square of wall as floor.
- **Half-width passages.** A passage 5 feet wide on a map at 10 feet to the square lies between two wall lines half a square apart, with white between them. A thick wall has hatching or grey there.
- **Half-square offsets.** A small alcove may straddle two squares. Note both. You will have to choose one.

Trace each wall line from one end to the other before you describe a passage. A passage that curls back on itself looks like a loop with a branch until you follow its inner wall.

When you can't read a mark, write down the two readings you considered and ask the lead before you build. Don't settle it silently.

## Find the scale and the grid

1. Run `node tools/grid.mjs <crop> --detect` on one detail crop. It proposes a pitch (the side of one square, in pixels of the crop) and an offset (one crossing of two grid lines) and draws nothing.
2. Draw the grid with `node tools/grid.mjs <crop> --pitch <px> --offset <x>,<y>`, which writes `ref/crops/<crop>-grid.png`: the crop with numbered columns and rows in a margin. Look at it across the whole crop. The lines must fall on the map's own grid lines at both ends. If the map shows a line of its own between two of the overlay's, the proposal was a multiple of the true pitch, which happens when walls stand on every second line: halve it and draw again. If the lines drift, read five or six neighbouring grid lines yourself and divide.
3. Draw every other crop of that page with `node tools/grid.mjs <crop> --same-as <first crop>`, so that a square has the same number in every crop. Count squares from these pictures from now on.
4. Copy the mapping line that the tool prints into your trace sheet. Measure the pitch again on every map: two maps by one hand often differ.
5. Read the scale and choose the mapping from source squares to cells.
6. Settle the map's orientation before you turn anything. `RUN.md` records it for each map, because the lead checks it at the survey. If it doesn't, check three direction statements of the key against the compass rose yourself. When they agree, turn the map so that north is the top of the mask. When they disagree, the key's direction words win, because the text of every room depends on them: draw the level in the key's frame, tell the lead, and record the rose in your account as the module's inconsistency.
7. Write the turn as a formula in the mapping line and use it for every coordinate. The overlay numbers columns and rows as the page has them. In this table, "north" is the direction the key's words call north.

| North on the page | Cell `x` | Cell `y` |
| --- | --- | --- |
| Top | column | row |
| Right | row | last column minus column |
| Bottom | last column minus column | last row minus row |
| Left | last row minus row | column |

On a halved map, apply the turn to the cell numbers that the overlay prints, not to the squares.

| Source scale | Mapping | Rules |
| --- | --- | --- |
| 10 feet to the square | One square is one cell. | Match counts exactly at first. Keep the image's own column and row numbers as your cell coordinates, by leaving the rock border in the mask, so that every coordinate in your code matches the picture. Shorten a connector only after you have counted the walk, and record each cut on the trace sheet ("columns 12 to 17 removed"), because every coordinate east or south of a cut no longer matches. |
| 5 feet to the square | Two squares are one cell. | Halve band by band, not room by room: decide which source columns each cell column covers, and the same for rows, so that walls that line up stay lined up. Add `--factor 2` to the overlay to see the cells drawn and numbered. Where a cell must cover one square or three, write the band table as a file and pass it with `--bands <file>`. For a room five squares wide beside a passage two squares wide, the columns are `{ "columns": [3, 2, 2], "rows": [2, 2], "first_column": 0, "first_row": 0 }`: the room gets two cells, of three squares and two, and the passage one. Draw that overlay before you write the mask. No room goes below one cell. Give a keyed room two cells only when no door moves to another wall and no alignment breaks, and record it as a decision. When a halved total is odd, give the spare column to the largest room. |
| 20 feet or more to the square | One square is several cells. | Draw rooms at their true size, and shorten the connectors. |
| No scale, or a scale in yards or miles | No mapping. | Treat it as a site with no grid. See [Sites with no grid and sites with no map](#sites-with-no-grid-and-sites-with-no-map). |

The source may measure in units other than feet. Convert to feet first. [rule-systems.md](rule-systems.md) covers what else changes when the source isn't B/X.

## Write the trace sheet before you draw

A trace in your head drifts toward whatever you have already drawn. Write the trace as text first, in `notes/<site>-trace.md`, and deliver it with the level. The map reviewer uses it to tell your decisions from your mistakes.

1. **Mapping.** The crops you used, the mapping line that `grid.mjs` printed (page, pitch, origin, factor), and your formula for turning the map if north is not at the top. If the rose and the key disagree, say which frame you drew in. For a halved map, add the band table: which source columns each cell column covers, and the same for rows.
2. **Rooms.** List every room, numbered or not, as a rectangle in source squares: columns from and to, rows from and to. Then give its extent in cells.
3. **Walls.** For a dense map, list each wall as a line with its breaks: "wall on row line 4 from column 0 to column 5, gap at column 5, wall from column 6 to column 11".
4. **Exits.** Walk the four sides of every room and list every break: which wall, which squares along it, what kind (gap, door, secret door, ruined stretch), and what lies beyond. Record the width of a gap in squares. For a door at one end of a short stub of passage, record which end, because it decides what is seen from the room. Compute the cell and the direction for each exit now, before you write any code. Openings that face each other must land on the same column or row.
5. **Corridors.** Count the squares of each leg in order: "2 east, 2 south, 4 east".
6. **Other marks.** List each stair, pool, pillar, and unexplained mark with its square and your reading.
7. **Decisions.** Note each place where you chose between two readings, stretched a room, moved something by a cell, cut a connector, or added a cell that the source doesn't draw, and why.
8. **Text that places things.** Collect each sentence of the key that puts something at a spot ("in the north-east corner", "one at each entrance", "at the far end"). You will check these against the cells.

The unnumbered rooms matter. List them with the keyed ones. Each one becomes an area with a name and a sentence, because a cell with no area has no text for the players at all.

## Write the mask

The mask is a block of text with one character for each cell.

- `#` or a space is solid rock.
- Cells with the same character are joined to their neighbours of that character by open edges.
- Cells with different characters have a wall between them, until you open that edge or put a door on it.
- A character that you register with `area()` is an area. Any other character is corridor with no text. Register every character.
- Start every mask row at column 0 of the file. A space is rock, so a mask indented with the code shifts every `x`.
- Give every row the same length, padded with `#`. The builder refuses a mask whose rows differ.

```js
const level = new LevelBuilder({ dungeonId: D, number: 1, mask: `...` });

level
  .area('1', { id: 'mill_room', name: 'Mill room (1)', description: '...' })
  .open([5, 2], 'east')                      // an open edge between two different symbols
  .wall([3, 4], 'south')                     // a wall between two cells of the same symbol
  .wallRun([3, 6], 'north', 4)               // the same wall on four cells in a row, going east
  .door([4, 2], 'east')                      // a door on that side of that cell
  .join('Y', 'Z');                           // open every edge between symbol Y and symbol Z

level.build({ entrance: [1, 1], wandering, guidance });
```

Rules that follow from how the builder works:

- `build()` joins same-symbol cells first and applies your `open()`, `wall()`, and `door()` calls afterwards. So `wall()` and `door()` work between two cells of the same symbol.
- `open()` and `door()` fail when either cell is rock. That failure usually means a coordinate is off by one.
- `join()` opens every shared edge between two symbols. Use it for open ground. Use `open()` for a doorway, so that the rest of the wall stays.
- Two corridors that run side by side with rock between them on the source will merge if they share a symbol. Give them different symbols, or one symbol and a `wall()` on each shared edge. Check every pair of same-symbol neighbours by eye.
- A corridor that winds through a solid block is easiest as one symbol that fills the block, with a `wallRun()` call for each wall segment on your trace sheet. A run on a north or south side goes east from its first cell, and a run on an east or west side goes south.
- A block of small rooms with doors between them is one symbol with a `door()` call on each shared wall that has a door mark. Count the door marks on the source row by row first, and note any side that opens on a corridor. If every shared wall has a door, a block of `c` by `r` cells has `(c - 1) * r + c * (r - 1)` of them. Compare your count with the door count the build reports.
- Write a path that is one cell wide as an ordered list of cells first. Two cells that are not consecutive in the list must not touch, or they join.

Name each area as the feed will print it. bxvtt 0.7.0 writes "The party enters the <name>.", so put the key number after the name: "Mill room (1)", not "1. Mill room". The lint rules `area-name-number` and `text-area-name` check this. Register the keyed areas first and in key order, so that the numbers in the printed check match the key.

## Doors and other edges

Choose the edge from what the source draws and what the key says.

| The source shows | Use | Notes |
| --- | --- | --- |
| A gap in a wall | `open(cell, direction)` on each cell of the gap | The party sees and walks through. Keep the gap's width: it decides the sight line and how many can fight abreast. |
| A door symbol | `door(cell, direction)` | A closed door blocks sight and light. A door that the party opens swings shut behind it. |
| A door the key calls stuck, jammed, or swollen | `door(cell, direction, { stuck: true })` | Anyone can force it, and each try makes noise. Don't use it on a level with no wandering monsters, where the lint rule `stuck-door` refuses it: see [engine-behaviour.md](engine-behaviour.md#forcing-a-door-brings-wandering-monsters-even-at-0-in-6). |
| A door the key calls locked | `door(cell, direction, { locked: true })` | A thief's pick or the referee opens it. At osrlib 2.13.0 a knock spell does not: the game leaves the spell to the referee (osrlib-python issue 503), who opens the door with the door control. Make sure the site can still be finished without a thief. |
| A secret door mark | `door(cell, direction, { kind: 'secret' })` | Until it is found it is a wall in every way: for movement, for light, and on the players' map. Light also stops at walls and at shut doors. Put it on the exact edge the mark touches. |
| A door that opens on a condition | `door(cell, direction, { requires: gate(...) })` | The gate's refusal text is what the players read. See [patterns.md](patterns.md). |
| A ruined or missing wall | `open()` on each cell of the stretch | If the key says the way must be cleared, put a plain door on every cell of the stretch, and say in the referee notes what opening one stands for. |
| A window, an arrow slit, a grille | A wall | Say in the area's notes what can be seen or shot through it. The format has no edge that passes sight and blocks movement. |

Two checks before you write a door:

- A door drawn along a wall joins the two cells on either side of that wall. A door drawn across a corridor closes the corridor. Look at which it is.
- Give the door from the cell you can name most surely, and state the direction. `door([4, 2], 'east')` and `door([5, 2], 'west')` are the same door.

## Stairs, other transitions, and several levels

A transition stands on a cell and leads to a cell. It is one way, so the helpers make both legs.

```js
const [down, up] = stairsPair(
  { dungeon: D, level: 1, at: [8, 3], facing: 'west' },   // the upper end, and the way the party faces on arriving there
  { dungeon: D, level: 2, at: [4, 1], facing: 'south' },  // the lower end
);
upper.transition(down);
lower.transition(up);
```

- **Every transition is one way.** `stairsPair(upper, lower)` and `passagePair(a, b)` return both legs. For a true one-way drop, write one `transition({ kind: 'trapdoor', position, to_dungeon_id, to_level_number, to_position, to_facing })`. The kinds are `stairs_up`, `stairs_down`, `trapdoor`, `chute`, and `passage`.
- **Stairs, trapdoors, and chutes** are taken with a command while the party stands on the cell.
- **A passage** is walked through. It stands on one `side` of its cell, that side is a wall, and the cell beyond that wall is rock that belongs to no area. `passagePair(a, b)` takes each end as `{ dungeon, level, at, side }`, where `side` is the side of the cell the party leaves by, and works out the return leg. Use a passage where one continuous way crosses from one level to another, and for an outdoor way that opens on a condition, where door wording would read badly.
- **A transition may lead to a cell of the same level.** Draw a room above a room as two rooms on one level with at least one cell of rock between them, and join them with a `stairs_up` and `stairs_down` pair. Rooms that touch read as neighbours on the players' map. This keeps a small site on one map.
- **A gate does not hide a transition.** The players' map lists a transition on any known cell. To hide a way down, put it in a hidden cell behind a secret door, with `hiddenSpace()` as [patterns.md](patterns.md) describes.

Use a second level when any of these holds:

- The source draws separate sheets or calls the parts upper and lower, and they overlap in plan.
- The two parts need different wandering monsters. The wandering check belongs to the level.
- The two parts need different referee guidance. The guidance is shown for the level the party is on.

Otherwise keep one level. Place each stair on the cell where the source has it, on both levels. Levels don't have to line up cell for cell, but a stair that sits in a room's north-east corner on one sheet should arrive where the other sheet says.

## The entrance and sites with several ways in

`build({ entrance: [x, y] })` names the cell where the party arrives from town. One level of each dungeon has one. The party can travel home only from that cell.

1. Put the entrance where the journey ends: the mouth of the cave, the foot of the hill, the gate.
2. Make it an area with a description. It is the first text the players read at the site.
3. If the site can be entered at several points, draw plain outdoor areas around it that reach every way in, and join them to each other with `join()`. A dungeon has one entrance, so the choice of door has to happen on the map.
4. Keep that ground plain. It holds no monster and no treasure unless the module puts one there. List it as an addition in your report.
5. If the module says that something inside reacts to an approach from outside, such as a sentry that watches a gateway, make the cells in front of that spot part of the sentry's area. The encounter then starts where the module says it does.

Every level is dark in the game at these versions, outdoors or not (osrlib-python issue 487). An outdoor level needs no special drawing, but the party needs a light to see its map.

## Size areas for the way the game plays

Size is not only a matter of the source's measurements. Several things happen for each cell or for each area, and they decide how big an area should be. [engine-behaviour.md](engine-behaviour.md) has each fact in full.

| The game does this | So draw it this way |
| --- | --- |
| A keyed encounter opens when the party arrives in any cell of the area, and opens again on every step until the monsters are defeated (osrlib-python issue 476). | A keyed encounter with the stance `attacks` can have a room of any size. Any other keyed encounter goes on a one-cell area at the spot where the party meets it, or is brought in by a trigger. The lint rule `reopening-encounter` refuses it elsewhere. |
| A room trap that springs on entry rolls on every step into or inside its area until it has sprung once. | Put a hazard on a one-cell area of its own, inside the room it belongs to, so that the party can walk the rest of the room and choose. |
| A feature with no `cell` enters the players' view when the party enters its area. A feature with a `cell` enters it once that cell is lit, which is usually from the doorway. In bxvtt 0.7.0 a feature is then listed anywhere in its area, with or without a `cell`, and stays drawn on the map. | Give a `cell` to what a party would see from outside. Put a thing the party must find or act on in a one-cell area, or one of at most four cells, with a name that says where the party is standing. |
| A treasure with a `cell` can be taken only from that cell, though its text shows across the area. | Don't give a treasure a `cell` in an area of more than one cell. Where the place matters, give the treasure a one-cell area of its own. The lint rule `cache-cell` checks this. |
| A search for secret doors tries the four sides of the party's own cell, with one roll for each character for the whole game. | Leave no doubt about which cell adjoins a secret door. Pair it with a referee flag, as [patterns.md](patterns.md) describes. |
| An undiscovered secret door draws as a wall, and the cell behind it is not on the players' map. | Where the source draws the secret room, use the source's squares. Where you add a hidden space, put it in the thickness of a wall or beyond an outer wall, on a square that the source shows as rock, beside the spot the key names. A hidden cell inside a room draws as a hole, and one in a room's corner draws as a notch. Use the corner only when no rock adjoins the room and the description puts something solid in that corner. Record the cell on the trace sheet and in your list of additions. |
| Encounter distance is rolled and then capped at the longest straight line of sight from the party's cell (issue 495). | A row of open doorways makes one long sight line, and a monster can be met farther away than its room is wide. A door shortens it. |
| In an open room, every member of the party can be in the front rank (issue 496). In a corridor one cell wide, two can. A one-cell area counts as one cell wide, wherever it stands. | A choke point protects a weak party. Keep the ones the source draws. Each one-cell area you cut makes a new one: two characters fight side by side there. Don't cut one where the module's fight is in the open, and play the fight when you must. See [engine-behaviour.md](engine-behaviour.md). |
| A cell outside every area has no name and no text. | Make every room, every stretch of path, and every approach an area. Give each unnumbered one a plain name and one or two sentences. The map print lists the cells in no area. |
| Each cell the party walks is one command. | Count before you polish. See below. |

To cut a one-cell area out of a room later, change one character of the mask, register the new symbol, and `join()` it to the room. This is cheap when your coordinates have never moved, so decide the grid once and keep it.

### How long empty passages play

1. Draw the level at full length first. Count the cells from the entrance to the farthest keyed area and back.
2. Count how many of those cells are connectors: corridors, tunnels, paths, and stairs that have no key number.
3. If connectors are more than about a third, shorten them. Keep the order of turns, what each connects, and any place along the way that the key mentions.
4. Keep the rooms at their size. A corridor with its own key number, such as a maze or a spiral, is a location and not a connector: keep its number of turns, shorten every leg in proportion, and keep any distance that the key states along it.
5. Record each cut on the trace sheet, and say in the level's referee guidance what you shortened and the real length.

A site that takes ten commands to cross and holds one encounter is a walk with a fight at the end. Shorten the walk.

## Sites with no grid and sites with no map

Some sites have a sketch with no grid, an outdoor plan at a scale of yards or miles, or only a paragraph. Each still needs a level, because the party has to arrive somewhere, walk, and find things.

1. List every place the text names: the approach, the spot itself, anything behind or beneath it, anything a search would find.
2. List every stated relation between them: north of, beyond, above, within sight of, hidden from.
3. List every measurement. Convert each short one to cells at 10 feet to the cell.
4. If the text measures along a path, fix one end, number the path's cells from that end, and place each measured thing by its cell number. Try both possible end points before you decide that the text is inconsistent.
5. Choose the entrance: the point where the text's description of arriving begins.
6. Draw each named place as an area of one to four cells, unless the text gives a size. Then draw that size. Draw each way between places as a short area of its own with a name and a sentence, as long as it needs to be for its turns and no longer.
7. Put a thing the party must find, a creature the party must talk to, and a hazard each on a one-cell area.
8. Use the sketch, if there is one, for compass positions only. A sketch with no north arrow gives relative positions.
9. Leave long distances out of the grid. A mile of trail is three cells and a sentence. State the real distance in the area's description or the referee guidance, and let the travel time of the site carry the journey.
10. Check the result against the text, sentence by sentence, as [Check the drawing](#check-the-drawing) describes.

Keep an unmapped site small. Its content is one or two events, and every empty cell is a command spent on nothing. This section covers the drawing. What a small site needs in order to play well, from the approach to the payoff, is in [small-sites.md](../../build-adventure/references/small-sites.md).

Everything you draw for such a site beyond what the text states is the conversion's. List it in your report: the layout, the lengths, and the sentences for each stretch.

## A location the format can't represent

Don't drop it, and don't invent a rule for it.

| The source has | Do this |
| --- | --- |
| A passage narrower than a cell | Draw it one cell wide. State its real width in the referee guidance. |
| A height difference inside one room, such as a ledge or a gallery | Draw two areas with an open boundary and a referee note about the climb, or a same-level transition if the climb should be a decision. |
| Rooms that overlap in plan | Draw them apart on one level, or on two levels. |
| Passages that cross at different heights | They must not join where they cross. Route one around the other, or carry one across with a pair of same-level passages, and say so in the referee guidance. |
| A place that only a flying or swimming party reaches | Draw it as an area behind a door or passage with a gate, and say in the gate's refusal what stops the party. |
| A wall that moves, a room that turns | Draw one state. Use a referee flag and a trigger that changes a door, as [patterns.md](patterns.md) describes. |
| A mark the key doesn't explain | Add a `custom` feature at that cell. Its referee notes state your reading and say that the source doesn't explain the mark. |
| A place that is off the sheet | Draw the edge of the sheet as rock. Say in the referee guidance where the way leads. |

Report each one in your statement table as approximated, with the reading you chose.

## Check the drawing

Run `node tools/build.mjs --site <name> --maps` after every change to the mask or to an edge. It prints each level as text. Compare that print with the grid overlays of the source each time, not with your memory of them. No tool draws the built level over the source, so this comparison is yours to make.

Know what the print shows:

- **The drawing.** Every cell has the number of its area. The row between two rows of cells shows the edges between them: blank for open, a letter for a door, a line for a wall. The legend lists the glyphs.
- **Areas and their exits.** Each area with its cell count, its extent, its features, and one line for each exit: the cell, the side, the neighbour, and the kind of opening or transition.
- **Walls inside an area.** Each wall that stands between two cells of one area.
- **Cells in no area.** The party reads no text there. Each should be one you meant to leave bare, or none.

The map reviewer works from the same print, by the method in [map-review.md](../../review-conversion/references/map-review.md).

Make these passes, in order:

1. **Forward.** For each exit on your trace sheet, find the edge in the print. Check its kind and what lies beyond it.
2. **Reverse.** For each line under "Areas and their exits", find the opening on the source. Then take each wall on your trace sheet that runs between two cells of the same symbol, and find it under "Walls inside an area". This pass finds the connections you made by accident, which the forward pass can't: an opening between two areas, and two legs of one corridor that touch and have joined.
3. **Perimeter.** For a building, walk every edge between inside and outside. A solid wall drawn open, or a ruined wall drawn solid, shows here.
4. **Alignment.** Check that walls that line up on the source line up in the print, and that facing doors still face. On a map you halved, a room may sit one cell off. Accept that when neighbours, connections, and alignments are unchanged.
5. **Shape.** Compare each room's extent in squares with its extent in cells. Count the turns of anything that winds.
6. **Text.** Take the sentences you collected that place things, and every sentence you wrote yourself that says north, south, east, west, corner, middle, end, or rear. Check each against the cells. Count the entrances of any room where the key says "at each entrance".
7. **Measurements.** For a site drawn from stated distances, count cells and multiply by 10 feet.

Then run `tools/heavy.sh node tools/check.mjs .build/<site>.json --no-maps`, which reports any area that can't be reached from the entrance.

Last, walk it. Start a game with `node tools/play.mjs <slot> new`, and go from the entrance to the farthest area as a player with `go` and `look`. Read the map the players get, the name of each place inside "The party enters the ...", and what shows from each doorway. Count your commands. A hidden cell must not show on the players' map before it is found, and the room beside it must not look as if it has a hole.

## A worked example

This site is invented for this file.

### The sketch, in words

A watermill, drawn at 10 feet to the square with north at the top. The mill room (1) is three squares wide and two deep, with its door in the west wall at the north end, opening on the yard. A door in its east wall, also at the north end, opens on a passage that runs two squares east and then one south, where it ends at a blank wall. A locked door at the east end of the passage's first leg opens into the store (2), two squares by two. A stair in the store's south-east corner goes down to the cellar (3), which lies under the store and is two squares by one. The key says that a miser walled his savings into the end of the passage. The yard wraps the north and west sides of the mill.

### The trace sheet

Mapping: crop `mill-all`, page 2, pitch 100 px, origin (40, 60), factor 1, north at the top, so cell = square.

| Place | Source squares | Cells | Exits |
| --- | --- | --- | --- |
| Mill room (1) | columns 2 to 4, rows 2 to 3 | the same | Door, west wall, row 2, to the yard. Door, east wall, row 2, to the passage. |
| Passage | (5,2), (6,2), (6,3) | the same | Locked door, east side of (6,2), to the store. Blank wall at the south end. |
| Store (2) | columns 7 to 8, rows 2 to 3 | the same | Stairs down at (8,3). |
| Cellar (3) | under the store | (7,5), (8,5) | Stairs up at (8,5). |
| Yard | north and west of the mill | row 1, and column 1 for rows 2 to 3 | Entrance at (1,1). |

Decisions: the cellar overlaps the store in plan, so it is drawn to the south with a row of rock between, and joined by stairs on the same level. The walled-up savings are an addition to the map: a hidden cell at (6,4), on a square the source shows as rock, south of the passage's end and behind a secret door. The players' map shows a dead end and nothing more.

### The mask and the edges

```js
const D = 'old_mill';

const level = new LevelBuilder({
  dungeonId: D,
  number: 1,
  mask: `
##########
#YYYYYYYY#
#Y111cc22#
#Y111#c22#
######k###
#######33#
##########
`,
});

level
  .area('1', { id: 'mill_room', name: 'Mill room (1)', description: '...' })
  .area('2', { id: 'store', name: 'Store (2)', description: '...' })
  .area('3', { id: 'cellar', name: 'Cellar (3)', description: '...' })
  .area('c', { id: 'back_passage', name: 'Back passage', description: '...' })
  .area('k', { id: 'wall_space', name: 'Space in the wall', description: '...' })
  .area('Y', { id: 'yard', name: 'Mill yard', description: '...' })
  .door([2, 2], 'west')
  .door([4, 2], 'east')
  .door([6, 2], 'east', { locked: true })
  .door([6, 3], 'south', { kind: 'secret' });

const stairs = stairsPair(
  { dungeon: D, level: 1, at: [8, 3], facing: 'west' },
  { dungeon: D, level: 1, at: [8, 5], facing: 'west' },
);
for (const leg of stairs) level.transition(leg);

const built = level.build({ entrance: [1, 1], wandering: NO_WANDERING, guidance: '...' });
```

The passage and the hidden cell have different symbols, so the secret door is the only way between them. The mask rows start at column 0 of the file. In a real site, `hiddenSpace()` writes the hidden cell, its secret door, and the referee's flag together, as [patterns.md](patterns.md) describes.

### The printed check

`node tools/build.mjs --site old-mill --maps` prints this.

```text
old_mill level 1: The old mill
     0  1  2  3  4  5  6  7  8  9
   ###############################
 0 ###############################
   ###+--+--+--+--+--+--+--+--+###
 1 ###|EN 06 06 06 06 06 06 06|###
   ###+  +--+--+--+--+--+--+--+###
 2 ###|06D01 01 01D04 04L02 02|###
   ###+  +  +  +  +--+  +  +  +###
 3 ###|06|01 01 01|##|04|02 dn|###
   ###+--+--+--+--+##+SS+--+--+###
 4 ##################|05|#########
   ##################+--+--+--+###
 5 #####################|03 up|###
   #####################+--+--+###
 6 ###############################
   ###############################
Glyphs: a number is the area in that cell (see the list below), blank is a cell in no area, ## rock, EN entrance, up/dn stairs, td trapdoor, ch chute, P passage, D door, K stuck, L locked, G gated, S secret, O starts open.
Size 10 by 7. Entrance: (1,1) in yard. Wandering: 0 in 6 every 2 turns, no table.
Areas and their exits:
  01 mill_room "Mill room (1)": 6 cells, x 2 to 4, y 2 to 3
       (2,2) west -> yard (1,2): door
       (4,2) east -> back_passage (5,2): door
  02 store "Store (2)": 4 cells, x 7 to 8, y 2 to 3
       (7,2) west -> back_passage (6,2): door, locked
       (8,3) stairs_down -> level 1 (8,5), arriving facing west
  03 cellar "Cellar (3)": 2 cells, x 7 to 8, y 5 to 5
       (8,5) stairs_up -> level 1 (8,3), arriving facing west
  04 back_passage "Back passage": 3 cells, x 5 to 6, y 2 to 3
       (5,2) west -> mill_room (4,2): door
       (6,2) east -> store (7,2): door, locked
       (6,3) south -> wall_space (6,4): secret door
  05 wall_space "Space in the wall": 1 cell, x 6 to 6, y 4 to 4
       (6,4) north -> back_passage (6,3): secret door
  06 yard "Mill yard": 10 cells, x 1 to 8, y 1 to 3
       (1,2) east -> mill_room (2,2): door
```

Read it against the trace sheet:

- **Forward.** Each exit on the sheet has its line: the two doors of the mill room, the locked door on the east side of (6,2), and the stairs at (8,3) and (8,5).
- **Reverse.** Each line under "Areas and their exits" is on the sheet. The secret door at (6,3) south is the addition that the sheet records. The print has no "Walls inside an area" line and the sheet lists none, so no two legs of one area were meant to be walled apart.
- **The drawing.** The line between rows 2 and 3 is solid under (5,2) and open under (6,2), so the passage turns south at its east end. In row 3 a wall stands between the passage at (6,3) and the store at (7,3). Row 4 is rock under the store, so the cellar is reached only by the stairs.
- **Perimeter.** The yard touches the mill room along row 1 and column 1, and the only opening between them is the west door.
- **Text.** The sketch puts the stair in the store's south-east corner, and (8,3) is that corner. The yard lies north and west of the mill and nowhere else.
