# Practice module: The Tallow Vaults of Brindle Fen

This is a short adventure module written as a test fixture for the `adventure-converter` plugin. A fresh agent receives `tallow-vaults-of-brindle-fen.pdf` and converts it to the digital format that runs under 1981 B/X rules, so that you can check whether the plugin's instructions are enough. The title, setting, names, rooms, creatures and prose are original, and the module has no connection to any published work.

The module is deliberately written in a rule style other than B/X. Its stat blocks use ascending armour class, `Fort`, `Ref` and `Will` saves, an action die (`Act`), initiative modifiers and a silver standard. Its room text uses DC checks and a Luck score. It is 6 pages on A4, with two-column body text, boxed sidebars, three tables and one map page.

## Planted difficulties

Use this list to check a trial conversion. Locations are room numbers on the map or section names.

| Difficulty | Where |
| --- | --- |
| Two-column layout that interleaves under plain text extraction | Every page except the map page |
| Bold type carries meaning: bold rumours are true | Rumours table, Wick's Rest section |
| Patron hires the party and states no fee | Wick's Rest, Reeve Tamsin Alder |
| Map at 5 feet per square, with north to the right of the page | Map page |
| The key's direction words contradict the compass rose: the rose puts north to the right of the page, and the key ("the door north", "the east door") treats the top of the page as north | Map page and the key of rooms 1 to 12. This one was not planned. The first trial conversion found it, and it stays because published modules contain the same kind of error. A converter has to notice it and rule on which frame the level is drawn in. |
| Map details: one secret door, one locked door, stairs, a second smaller map for the lower level | Secret door between 4 and 6, locked door between 8 and 9, stairs in 9 and 10 |
| Locked door whose key is elsewhere in the dungeon | Door east of 8, key in room 7 |
| Unnumbered room that the key never mentions | The 10 ft by 10 ft closet north of the passage between rooms 2 and 5 |
| Creature present on a die roll, otherwise out and returning in 1d4 turns | Room 7, the Gleaner |
| Encounter that can be talked past | Room 3, the goblins |
| Encounter that cannot be reasoned with | Room 5 (drudges), room 10 (ooze) |
| Group of one creature with different listed hit points | Room 3 goblins (7, 5, 4, 3) and room 8 gloam-moths (4, 3, 3, 2, 2, 1) |
| Trap with a save | Room 2, DC 12 Reflex save |
| Trap the text tells the referee to adjudicate, with no DC | Room 4, the tallow cask |
| Secret told only to the referee, with no player-facing clue | Room 7, the Gleaner is the Reeve's brother |
| Effect that changes with time of day | Room 8, gloam-moths sleep by day and swarm at night; also the wandering table, entry 3 |
| Treasure found only by searching | Room 4 altar (coffer and a +1 mace); room 6 ash-bin (Luck check) |
| Magic item of the module's own devising | Room 6, the watchwick |
| Standard +1 weapon | Room 4, the +1 mace |
| Monster of the module's own devising with one unusual ability | Room 5, tallow-drudge (snuff and re-form) |
| Monster with a flying speed | Room 8, gloam-moth (fly 40') |
| Mechanic that B/X lacks | Room 11, burning Luck to quench the Great Wick; also the Luck score in the rules sidebar and Luck check in room 6 |
| Action die and a second action die | Room 11, Ibbet Corrow, `Act 1d20 and 1d14` |
| Ability checks and saves with DC numbers | Rooms 1, 2, 3, 4, 6, 8, 9, 10, the getting there section |
| Treasure in the module's own units | Rules sidebar (coffer, wick-ingot), rooms 4 and 12 |
| Read-aloud boxes mixed with plain text | Rooms 1, 4, 11 |
| Wandering monster table checked every two turns on a 1 in 6 | Wandering monsters section |
| Unmapped second site with one encounter and one choice | Brother Osk's hummock |
| Ending notes: escaped villain and a dangling hook | After the adventure |
| Stat blocks in a non-B/X one-line shape, including a stat block outside any room | Rooms 3 to 11 and the wandering monsters section |

## Rebuilding the PDF

The sources are in `source/`. `make-map.mjs` writes `map.svg`, and `module.html` loads `map.svg` as an image. You need Node and Google Chrome. From this directory:

```sh
cd source
node make-map.mjs > map.svg
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf=../tallow-vaults-of-brindle-fen.pdf "file://$PWD/module.html"
```

Check the result with `pdftotext -layout` for the text and `pdftoppm -r 150 -png` for the map page.
