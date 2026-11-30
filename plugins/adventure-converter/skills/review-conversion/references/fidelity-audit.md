# Fidelity audit of a keyed site

Contents:

- [When to use this method](#when-to-use-this-method)
- [What you need before you start](#what-you-need-before-you-start)
- [Step 1: list every statement the module makes](#step-1-list-every-statement-the-module-makes)
- [Step 2: read the adventure as each reader](#step-2-read-the-adventure-as-each-reader)
- [Step 3: find each statement in the adventure](#step-3-find-each-statement-in-the-adventure)
- [Step 4: check the numbers](#step-4-check-the-numbers)
- [Step 5: test what the referee text says the game does](#step-5-test-what-the-referee-text-says-the-game-does)
- [Step 6: list what a player can learn](#step-6-list-what-a-player-can-learn)
- [Step 7: audit what was added](#step-7-audit-what-was-added)
- [Step 8: walk each quest](#step-8-walk-each-quest)
- [Step 9: compare with the notes](#step-9-compare-with-the-notes)
- [The finding format, with three examples](#the-finding-format-with-three-examples)
- [The second pass after fixes](#the-second-pass-after-fixes)

Every fact about the engine or an app in this file was observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. [Engine behaviour](../../adventure-format/references/engine-behaviour.md) has the full list, with a probe for each fact. `node tools/probe.mjs <name>` tests one against the run's server. Check a fact before you base a finding on it at a later version.

## When to use this method

Use it for any part of the module that describes a place the party goes: a mapped dungeon, a site with a key and no map, or a one-paragraph encounter site. Use it for each site's scenario or hook as well, because the adventure turns that into a quest.

Don't use it for tables and lists that apply to the whole setting, such as rumours, town costs, or events. [Campaign audit](campaign-audit.md) builds on this file and has the extra steps for those, including a script that proves text is verbatim. Don't use it to judge a level against its map beyond rooms, neighbours, and doors. [Map review](map-review.md) covers the rest.

One sentence of a module often makes four statements, so a keyed room of three sentences can need a dozen ledger rows. An audit of four keyed sites and five one-paragraph sites used about 300,000 tokens. If your scope is larger than that, ask the lead to divide it.

## What you need before you start

Check that you have each of these. Ask the lead for any that is missing before you begin, because each one changes what you can verify.

- Your scope by module page and by part name, and the path of your report.
- `ref/module-text.txt`, and a page image in `ref/pages/` for every page in scope, including pages with no map.
- `ref/RULE-SYSTEM.md`, filled in. It names the module's rule system and states how each kind of number is restated. Read it even when the module looks like plain B/X.
- The text of every rule the module cites and doesn't state. A module that counts treasure in its own units, or says "as normal" about a procedure, depends on a rulebook. The sheet's section on the module's own rules should say where that text is.
- The built document: `<slug>.json`, or `.build/<site>.json` for one part.
- `BRIEF.md` and `DECISIONS.md`.

Each page in `ref/module-text.txt` starts with a marker such as `===== PDF page 7 =====`. The number printed on a page often differs. `ref/source.json` has `printed_page_offset`, the PDF page number minus the printed number. Cite the printed page in a finding, because the builder and the owner read the module by it, and add the PDF page when the offset isn't 0.

## Step 1: list every statement the module makes

Make a ledger: one row per statement, in the module's order. Save it as `scratch/<agent>/ledger-<site>.md`. The ledger is the audit. Every later step fills in a column of it.

1. Read the site's pages once, start to finish, without the adventure open. `ref/module-text.txt` keeps the page layout, so two columns share each line. `ref/module-text-flow.txt` has the same text in reading order and is easier where columns interleave.
2. Read the same pages as images. Look for anything the text lost: a boxed passage, a table whose columns were mixed, a label on a map, a note in a margin.
3. Read `ref/formatting-cues.txt` and `ref/emphasis.txt` for your pages. The first lists lines that say meaning depends on formatting or on a map. The second lists each run of bold or italic text. For every entry on your pages, the page image is the only source for that meaning.
4. Split the text into statements. A statement is one fact that could be right or wrong in the adventure without regard to the others. One sentence often has four: a creature, its count, its hit points, and what it does.
5. Write each statement in a row with its page and a kind from this list:

| Kind | Examples |
| --- | --- |
| Location | A keyed room and its number, a way in, a connection between two rooms. |
| Creature | Which monster, how many, hit points, weapons, what it does when the party arrives, whether it can be absent. |
| Treasure | What, how much, in which metal or unit, where it is, whether it is hidden or guarded. |
| Trap or hazard | What sets it off, the chance, the damage, the save, how it is found. |
| Rule or procedure | A percentage, a roll each visit, a time of day, an effect of a pool, a change of reaction. |
| Link | A fact that refers to another site, a rumour, or a person elsewhere in the module. |
| Scenario | Who hires the party, to do what, for what pay. |
| Description | What the place looks like, and anything the players are meant to notice. |

6. Include the site's entry in any summary list at the front of the module, and any paragraph elsewhere that mentions the site. A module often states a site's most important fact outside the site's pages.
7. Mark each statement that contains a secret: something the module tells the referee and the players must discover or never learn. Step 6 uses these marks.

Record the module's inconsistencies as statements too. If the module gives two different numbers for one thing, write both rows. The adventure should tell the referee what the module prints, and a builder who picked one silently has made a change.

## Step 2: read the adventure as each reader

1. Save both halves of the dump for your part, so that you can compare them with a later build:

   ```sh
   node tools/dump-text.mjs <slug>.json players --site <site> > scratch/<agent>/players-pass-1.txt
   node tools/dump-text.mjs <slug>.json referee --site <site> > scratch/<agent>/referee-pass-1.txt
   ```

   For a part built alone, use `.build/<site>.json` and leave out `--site`.
2. Read the players' half first, before the referee's half. You can read the players' half without knowing the secrets only once.
3. Read the referee's half. It has every string a referee reads and the facts behind it: each wandering table, encounter, cache, door, trap, bundled monster, trigger, and quest.

The dump prints one string to a line, with a line break inside a string shown as `\n`, so `grep` finds a whole field. `--prefix <id prefix>` limits it to triggers, quests, monsters, and items whose IDs start that way.

The referee's half states most of what you need without a query:

| You want | The dump line |
| --- | --- |
| Who is in a room and how they meet the party | `encounter`: count and template of each line, then `Stance`, `aware`, `hoard`. "Stance rolled" means the document has `stance: null`. |
| What a cache contains and whether players see it | `holds`: coins, valuables, items, and then "no cell: listed for the players once the party is in the area (N cells)" or the cell. |
| A door's kind and gate | `door x,y:north` or `door x,y:west`: door or secret door, stuck, locked, and what a gate needs. |
| How a copy differs from its base monster | `monster <id> differs from <base>`: every changed field, old value then new. |
| When a trigger fires and what it does | `when`: "ONCE" or "Every time", the event, and the conditions. `then`: each consequence with its count, distance, door, or coins. |
| How many creatures a defeat trigger watches | `[keyed: 4 + 2]` after the event, or "keyed: none" when a trigger or the referee brings the creature in. |
| How a quest completes and what it pays | `quest <id>`: "Completes on all of N objectives" or "on any", and the rewards. Each objective has its own line with its event. |
| Treasure the game rolls | `ROLLED TREASURE`, when an area has rolled treasure. |

When a finding names a field, name it as the document has it. These are the paths under `payload`:

| Path | What is there |
| --- | --- |
| `dungeons[].levels[]` | `number`, `guidance`, `wandering`, `areas`, `features`, `edges`, `transitions`. |
| `levels[].areas[]` | `id`, `name`, `description`, `cells`, `encounter`, `trap`, `treasure`, `features`. |
| `areas[].encounter` | `monsters[]` (each with `template_id` and `count_fixed` or `count_dice`), `stance`, `aware`, `hoard`. |
| `features[]` (on an area or a level) | `id`, `kind`, `description`, `referee_notes`, `cell`, `coins`, `valuables`, `item_ids`, `magic_item_ids`, `trap`. |
| `monsters[]` | The bundled copies: `hit_dice.fixed_hp`, `treasure.letters`, `display_name`, `family_id`, `morale`, `attacks`. |
| `triggers[]` | `when`, `conditions`, `consequences`, `repeatable`, `narrative.fired`, `narrative.journal`. |
| `quests[]` | `activation`, `objectives[]`, `completion`, `rewards`, `narrative`. |

An edge is stored under the north or west side of a cell. A consequence can name the same edge from the neighbouring cell, as "the door on the east side of (9,2)" for the edge the dump lists as `door 10,2:west`. Confirm that two references mean different edges before you report a mismatch.

## Step 3: find each statement in the adventure

For each ledger row, find where the adventure has the statement, and write the location and an outcome.

Look in this order, and stop at the first source that settles the row:

1. **The referee's half of the dump,** for every fact and every sentence of referee text.
2. **`node tools/build.mjs --site <site> --maps`,** for where things are. It prints each level as text with the area in every cell, and then each area with its size, features, and exits. It rebuilds `.build/<site>.json`, which is expected. Its last lines give the build's hash. Put the hash in your report, so the lead knows which build you audited.
3. **The source** (`src/<slug>/sites/<site>.mjs`). Use it when the dump shows a value and you need to know where it came from, such as a coin total rolled from a seed or a schedule rolled at build time. A comment there often states the builder's reason. Read the file's `allow` export as well: each entry is a lint finding the builder accepted, with a reason, and it is a record of a deliberate choice.
4. **The account** (`notes/<site>.md`). Leave it for step 9.

Give each row one of the six labels the account uses, by what you observe in the document. [The site account](../../build-adventure/references/site-account.md) defines the labels for builders, with the borderline cases.

| Label | The document shows |
| --- | --- |
| As written | A mechanism, a value, or text that matches the statement, with nothing a reader of the module would call a difference. |
| Approximated | The nearest thing the game can do. Hit points rolled where the module lists them, and a number restated from another rule system, are both Approximated. Write what differs. |
| By a flag | A flag that the referee or the game sets, and a trigger that makes the game do something. Write the key, the value, and who sets it. |
| Referee text | No mechanism. The referee reads the rule and applies it. Write the field. |
| Changed for play | Something other than the module says, when a nearer thing was possible. You can't see the reason in the document, so write "differs" and resolve it in step 9. |
| Left out | Nothing. |

Then give each row a verdict:

- **Correct.** The label fits and the content is right.
- **Wrong.** The content contradicts the statement: a different count, a wrong monster, a number changed.
- **Undisclosed.** The mechanism differs from the module, and no referee text says so.
- **Absent.** The statement is nowhere, and you found no reason.
- **Unsure.** Write what would settle it.

Three checks belong to this step for every site:

- **Every keyed location is an area** whose name includes the module's number or letter. The form is the name and then the key in brackets, such as "Grain loft (4)", because one app prints the name inside a sentence. A room the module numbers and the adventure merges into a passage is absent.
- **Every creature is the built-in monster the module names,** or a copy of the monster that the module or `ref/RULE-SYSTEM.md` says it stands for. Read every field in the copy's `differs from` line. A copy made to disguise a creature must keep the statistics of what the creature really is. The build's lint warns when a restated copy still has its base's abilities (`monster-inherits`), so read any `allow` entry for that rule.
- **A creature the module says might be absent is not in a keyed encounter.** A keyed encounter always opens. See [a creature that might be absent](../../adventure-format/references/patterns.md#a-creature-that-might-be-absent-returns-or-arrives-later) for how a trigger and a flag bring one in.

## Step 4: check the numbers

When you need the B/X rule itself, such as what a treasure type contains, a monster's hit dice, or a spell's duration, read it in the SRD that ships with the `bx-referee` plugin. [The format skill](../../adventure-format/SKILL.md#the-rules-themselves) says where it is. Don't check a number against your memory of the rules.

### Counts and hit points

1. Add up each monster's copies across the site. A builder might divide one group among several rooms, and the total must be the module's.
2. Compare each "hit points fixed at" value with the module. Then test that the value is possible for the hit dice. The build's lint warns about one that isn't (`monster-numbers`), and the monster's line in the dump gives both the hit dice and the fixed value. A value above the maximum means the wrong base monster or a slip in the module, and either is worth a line.
3. If the module lists different hit points for the members of one group, expect one group with rolled hit points and the module's values in the referee notes, as [the monsters pattern](../../adventure-format/references/patterns.md#monsters-copies-groups-and-hit-points) describes. One copy for each value makes a group for each. Check that the notes list every value and don't tell the referee to set them. The label is Approximated.

### Treasure

1. For each cache, compare the kind and number of containers, coins, gems, jewellery, and items with the module.
2. If the module counts coins in a unit with a dice formula, compute the possible range yourself from the rule text and the table in `ref/RULE-SYSTEM.md`: the lowest and highest roll, times the number of units. Don't take a range from your instructions without recomputing it. Report any total outside the range.
3. Check that no treasure exists that the module doesn't place. The dump should show no `ROLLED TREASURE` line and no `hoard true`, unless the module says the monsters have their usual lair treasure.
4. Check carried treasure. The game rolls treasure types P to V for every monster when it appears, whatever `hoard` says (osrlib-python#488, probe `carried-treasure`). The referee's half of the dump shows it in two places: each bundled monster's line ends with its `treasure [...]` letters, and a line that starts `[built-in monster <id>, used directly]` lists a built-in monster that an encounter, a wandering table, or a spawn names, with its treasure and every place that names it. The build's lint warns about the second case when the monster carries treasure (`builtin-monster`). A creature that the module places, keyed or brought in by a trigger, should have none when the module places its treasure by hand. A monster on a general wandering table keeps what it carries unless the module says otherwise.
5. Check each magic item's ID against `ref/catalogs/magic-items.json`. The format can't set the spells on a scroll: the game rolls them when the party takes it (osrlib-python#491). A module scroll with named spells needs a referee note that says what the module's scroll contains.
6. A value rolled at build time, such as a gem's worth, should be labelled as rolled wherever the referee reads it.

### Odds, damage, and durations

1. Find every number in the ledger's trap, hazard, and rule rows in the adventure, digit for digit. Search the dump for the number itself.
2. Where a mechanism runs the rule, compare the mechanism's numbers with the module's. The engine fixes some numbers that an author can't change. At osrlib 2.13.0 a room trap rolled 2 in 6 on every move into a cell of its area until it sprang or was found, and never again. From 2.18.0 it rolls at its `chance_in_six` (1 to 6) and with `resets` keeps rolling while armed, and a passed search from the next cell finds it (probes `room-trap`, `trap-resets`, `trap-search-cell`). Compare the trap's `chance_in_six` and `resets` with the module's chance, and don't expect 2 in 6. It still can't spring on leaving or pick its victims. If the module's trap differs, the note beside it must give the module's numbers and each difference.
3. Where a schedule rolled at build time stands in for "roll each visit", check that the referee text gives the module's procedure with its chance, and says that the schedule is the conversion's. [Campaign audit](campaign-audit.md#step-6-check-odds-and-schedules-rolled-at-build-time) has the checks for the schedule itself.
4. A number the module doesn't state is an addition. This includes a wandering check's chance and interval, a spawn distance that matters, a fee, and a duration borrowed from a spell. See step 7.

### When the module is in another rule system

The steps above assume that the module's numbers are B/X numbers: hit dice, descending armour class, saves by class and level, treasure in gold pieces, morale on 2d6. If the module is written for another rule set, its numbers were restated, and the adventure's numbers will not match the page.

The standard is then `ref/RULE-SYSTEM.md`. It has one rule for each kind of number, and mapping tables for monsters, spells, and items. [Rule systems](../../adventure-format/references/rule-systems.md) gives the method behind each row, and its section on [the record](../../adventure-format/references/rule-systems.md#the-record) says where each restated figure is written down.

The sheet restates numbers between two rule systems, and it may scale the danger once to the owner's party by the SRD's rules, each change a row marked as such. Check every such row against the rule it cites. A number lowered beyond what the sheet's rule gives, a creature taken below its B/X statement, a hazard softened, a reward added, or an immunity removed, so that characters survive, is a finding, graded as a change the owner must see first. So is any number that moved after a playtest death, and any immunity the module doesn't state that isn't marked as the conversion's and told to the players. The only record that clears one is the owner's own request, quoted in `RUN.md`.

1. For each number in the ledger, write three values: the module's, the value the sheet's rule gives, and the adventure's.
2. If the adventure's value matches the sheet's rule, the row is correct, and its label is Approximated. Don't report that it differs from the module.
3. If the adventure's value doesn't match the sheet's rule, look in the account for a row labelled Changed for play with a reason. With one, it is a recorded change. Without one, report it with cause **conversion**, and quote the sheet's rule in the finding.
4. If the sheet has no rule for this kind of number, report it once with cause **rule sheet** and list every place it occurs. Don't judge the builder's choice by a conversion of your own.
5. If you think the sheet's rule is wrong, report that against the sheet, once, for the lead. Every part followed it, so the fix is one ruling and a rebuild.
6. Check that the account's row has the module's figure, the game's figure, and the sheet row that produced it. Referee text gives the module's original figure only where the referee needs it or `DECISIONS.md` says so, and text that players read never mentions a conversion.

A statement that names a monster, spell, or item with no B/X equivalent is a question for the sheet as well. Its mapping table should name the stand-in and say what differs.

## Step 5: test what the referee text says the game does

Referee text makes claims about software. Each one is true or false, and a false one sends a referee looking for something that never happens.

1. Mark every referee sentence whose subject is the game, a trigger, or a flag, and every sentence that says the party "finds", "can't", or "must" do something.
2. For each, find what makes it true: a trigger, a gate, a field, or an entry in [Engine behaviour](../../adventure-format/references/engine-behaviour.md). If you find nothing, it is a finding.
3. Check the flags. Run `node tools/flags.mjs` and read what it prints: a value the adventure uses that no module declares, a declared value that nothing uses, and a flag key that referee text names and the adventure uses nowhere. Then read `.build/flags.md`. For each value it gives who sets it, when, whether it works once or every time, what sets it in the adventure, and what answers it. Compare each sentence that tells the referee to set a value with that row. The tool doesn't check a value that referee text names, so check those by eye.
4. Compare every spawn distance, door, item, and coin amount stated in text with the `then` line of the trigger that does it.
5. Read the site's `instructions` export if it has one. The lint tests each declared instruction against what a referee can do (`referee-instruction`). An instruction in the text that the builder didn't declare is untested, so test it yourself against the list of [the referee's commands](../../adventure-format/references/engine-behaviour.md#the-referees-commands).

These patterns produced defects. Check each one in every site.

| Pattern in the document | What to check | Why |
| --- | --- | --- |
| Text tells the referee to set a flag back to bring a creature back, and says the game sets the flag when the creature is defeated. | The trigger that sets the terminal value says "Every time". | A trigger fires once unless it is repeatable. After the reset, the second defeat sets nothing, and every repeatable trigger that tests the flag fires on each entry. |
| A trigger or objective waits for a creature to be defeated. | The `keyed` count on its line, and whether the text says one creature is enough. | The game reports one defeat for each creature that is slain, routed, or turned, when the encounter ends. An objective on a group of eight completes on the first. A pattern can't tell slain from routed (osrlib-python#485, probe `defeat-at-end`). |
| A trigger spawns a creature into a place with no keyed encounter. | The `fired` text says what the referee does with the reaction roll, if the module says the creature attacks or is friendly. | A spawned group takes the stance of an encounter that is already open, and otherwise rolls its reaction (probe `spawn-stance`). |
| A keyed encounter's line says "Stance rolled". | Whether the module says what the creature does on meeting the party. | A rolled reaction lets a guard that the module says attacks intruders greet them as friends. |
| Text says "end the encounter". | The text names the ending and says whether the monsters stay. | An ending that resolves the area removes the creature for good. One that doesn't leaves a keyed creature to meet the party again when it next walks in from outside (osrlib 2.18.0, probe `keyed-reopens`). `resolve_area` clears an area for good. |
| A door is gated on a flag that the referee sets for each opening. | Whether the text mentions that a party can wedge the door. | A door the party opened swings shut unless wedged, and the gate is tested only when the party opens the door (probes `door-swings-shut`, `gate-on-open`). |
| Text tells the referee to apply something by hand. | Whether a referee command exists for it. | At bxapi 0.10.0 a referee can wound, heal, and set or clear a condition on a character, arm or disarm a trap, show a hidden thing, increment a flag, and resolve an area. No command changes a roll, damages a monster, or sets a monster's hit points or stance (probe `referee-commands`). Only the trap, hidden-thing, flag, and area commands can be a trigger's consequence. |
| A quest has an objective that the party can meet in two ways. | The quest's line says "on any". | The default waits for every objective. |
| A quest's completion text describes a payment or a place. | The rewards on the quest's line, and where the party is when the last objective completes. | The game pays only the listed rewards, at the moment of completion, wherever the party stands. A quest that the referee completes by hand pays nothing (probe `quest-reward-by-hand`). |

## Step 6: list what a player can learn

A leak is the most serious finding, and the usual place for one isn't in prose.

1. Take the statements you marked as secrets in step 1.
2. For each secret, list every part of the players' view that could reveal it. Include the parts that aren't sentences:
   - A feature's `kind`. A player's client knows which features are treasure caches.
   - Where a cache is. A cache in an area the party can walk into is in the players' view, and one command empties it with no search (osrlib-python#486, probe `cache-on-sight`). A cell doesn't hide it. In bxvtt 0.7.0 a feature is listed anywhere in its area, even when it has a cell.
   - A monster's `display_name` and `family_id`, and an item's `name`.
   - An area's `name`, and a dungeon's `name`, which players see in the travel list before they go there.
   - A quest's name, a visible objective's name, and any journal line.
   - A gate's refusal and success text.
   - Area and feature IDs, which reach a player's browser in some events.
3. For each, read in [Who reads what](../../adventure-format/references/who-reads-what.md) when a player receives it.
4. Test every treasure the module hides. The words that signal one are "hidden", "buried", "lost", "a search uncovers", "beneath", and "inside". At osrlib 2.18.0 a cache with `hidden: true` is the plain way to hide a thing: accept it when the cache has a cell where a search should work or a trigger whose `set_hidden_state` reveals it, and a clue in the room's text (probe `hidden-cache-search`). Otherwise [the hidden treasure pattern](../../adventure-format/references/patterns.md#hidden-treasure-and-hidden-things) is the standard. Check each part of it:
   - The cache is in a one-cell area of its own, outside the room's outline, and every side that touches the room is a secret door. The `holds` line says "(1 cell)", and the exits printed by `build.mjs --maps` show only secret doors.
   - The room has a plain feature for the hiding place, so the players have something to decide to search.
   - A flag that the referee sets reveals and opens the secret door when the party says it searches there. The game's search is one roll for each character on each cell, and every character can fail it.
   - The site's `hidden` export lists the cache. The lint rule `hidden-cache` checks only the caches listed there, so a hidden treasure that the builder didn't list was never checked.
5. Test every disguise. The label a player reads must be the disguise, and no ID, family, item name, or journal line may name the truth.
6. Test every referee note that depends on the players not knowing something. If the note says "a party that searches finds it", ask what a party that doesn't search sees.

A played check settles a suspected leak. You need the lead's leave to run the play tool. With it, start a game on the part's build, walk the party into the room with the `go` verb, and read the scene with `look`. `tools/play/README.md` lists every verb.

```sh
node tools/play.mjs <slot> new --party playtest/parties/<party>.json <seed> --adventure .build/<site>.json
node tools/play.mjs <slot> look
```

Before the find, the scene lists only the hiding place, and a command to take the treasure is refused. Without leave, mark the finding confirmed by the document and the engine reference, and name the played check that would prove it.

## Step 7: audit what was added

A conversion loses content, and it also gains content that the module's author never wrote. The owner can strike an addition only if someone lists it.

1. Go through the adventure in its own order: every area, feature, encounter, trap, trigger, quest, and referee sentence in your scope.
2. For each, name the ledger row it comes from. If there is none, it is an addition.
3. Sort each addition into a class:

| Class | Example | Report it? |
| --- | --- | --- |
| Scenery | A corridor, an outdoor approach, a named area and a sentence for a room the module leaves without a key. | No, unless it states a number, a secret, or something that contradicts the module. |
| A note about the game | "The game can't apply this penalty." | No. Check that it is true (step 5). |
| A rule from the rulebook | A monster's ordinary morale, a spell's duration. | One line, if the module is silent and the text doesn't say whose rule it is. Check the rule in the SRD. |
| An inference | Two module facts joined: this creature is that missing person. | Yes, unless the text labels it as the conversion's reading. |
| A number | A wandering check's rate, a fee, a spawn distance that matters, a damage figure for an improvised weapon. | Yes, unless labelled as the conversion's. |
| Content | A creature, a treasure, a trap, a keyed room, a clue, an item, a referee prompt. | Yes, unless the account lists it. Check it against the rulings on additions in `DECISIONS.md`. |

4. For a clue or detail added so that players can discover a fact, check the terms of the ruling. The standing ruling allows a plain physical detail that points at something the module states or plainly implies, adds no treasure, monster, or mechanic, and isn't handed to the players on walking in.
5. Quote each reported addition, so the lead doesn't have to find it.

## Step 8: walk each quest

1. Compare the quest's offer with the module's scenario: the patron, the task, and the pay. Pay that the module doesn't state is an addition. The standing ruling is a default fee for that kind of patron, marked as the conversion's. `BRIEF.md` lists the fees.
2. For each objective, name the event that completes it.
3. Ask whether a party can cause that event without doing what the objective says. Fleeing after one kill, turning undead, and entering a room and leaving are the usual ways.
4. Ask whether a party that does what the objective says can fail to cause the event. A creature that the referee ends an encounter with is not defeated. A creature that might be absent might never be met.
5. Check that a party can reach every place and item the quest needs. If a step depends on the referee setting a flag, the guidance must say so.
6. Check when the players first read the offer. [The quest pattern](../../adventure-format/references/patterns.md#quests-from-scenario-text-and-fees) has a patron offer the work in town, with a trigger that starts the quest on arrival for a party that turns up unasked.

## Step 9: compare with the notes

Read the account in `notes/<site>.md` now, and compare it with your ledger row by row.

1. A row where your label and the account's label agree, and your verdict is correct: done.
2. A row you marked "differs", and the account says "Changed for play" with a reason: a recorded change. Apply the three checks in the skill's section on [defect, limit, or recorded change](../SKILL.md#defect-limit-or-recorded-change).
3. A row the account calls "As written" and you found different: a finding, with cause **record**.
4. A statement in your ledger that the account's table doesn't have: the builder may not have seen it. Check the adventure again, then report it as an omission or as a missing record.
5. An addition in your list that the account doesn't have under what the conversion added: a finding, of kind addition.
6. An addition in the account that you didn't find: look again. Either you missed it or it is gone.

## The finding format, with three examples

Use the parts and the order in the skill's section on [grading](../SKILL.md#grade-each-finding). The examples below are invented: a site called the Old Mill, in a module written for a rule set that prices treasure in silver.

```markdown
### 1. Leak: the miller's savings show as a cache on entering the loft

- **Kind, cause, disclosed, confidence:** leak, conversion, no. Confirmed from the dump: the cache is in the loft itself, an area of 6 cells. A played check would prove it: enter the loft as a player and read the scene.
- **Module:** "Sewn into the third sack from the door, where only a thorough search finds it, is the miller's savings." (p. 14)
- **Adventure:** `old_mill/1/grain_loft` feature `flour_sacks`, a `treasure_cache`.
- **What is wrong:** The players' view lists a cache as soon as the party enters its area, and one command empties it with no search. The referee note says "a party that searches the sacks finds it", which describes nothing the game does. The site's `hidden` export doesn't list the cache, so the lint never tested it.
- **Correct content:** A hidden cache as the patterns reference describes: a one-cell area behind a secret door outside the loft's outline, a flag the referee sets when the party searches the sacks, and a plain feature for the sacks in the loft. Or a note that says the players see the cache and can empty it at once.
- **Needs:** builder

### 2. Error: the miller's ghoul returns for ever once the referee brings it back

- **Kind, cause, disclosed, confidence:** error, conversion, no. Confirmed from the dump: `old_mill_ghoul_falls` reads "ONCE".
- **Module:** "The ghoul of the wheel pit (9 hp) rises each night until its bones are burned." (p. 15)
- **Adventure:** trigger `old_mill_ghoul_falls`, and the level guidance sentence "set `old_mill.ghoul` back to `risen` at nightfall".
- **What is wrong:** The guidance says the game sets `laid` when the ghoul is defeated. The trigger that does so fires once. After the referee sets `risen` on the second night, the next defeat sets nothing, and the repeatable trigger on the wheel pit spawns the ghoul on every entry.
- **Correct content:** `old_mill_ghoul_falls` repeatable. The text should also say what burning the bones does: which flag value ends the cycle and who sets it.
- **Needs:** builder

### 3. Error: the stolen payroll doesn't follow the rule sheet

- **Kind, cause, disclosed, confidence:** error, conversion, no. Confirmed: the sheet's rule gives 400 gp, and the cache has 400 sp.
- **Module:** "The strongbox holds the quarter's payroll, 400 silver." (p. 16)
- **Adventure:** `old_mill/1/counting_room` feature `strongbox`, `coins.sp: 400`.
- **What is wrong:** `ref/RULE-SYSTEM.md` says under its treasure rule that 1 silver piece in the module becomes 1 gp. The other three caches at this site follow the rule. This one copies the module's figure and metal, so it is worth a tenth of what the sheet intends. The account labels the row "As written".
- **Correct content:** `coins.gp: 400`, and the account's row labelled Approximated with the module's figure, the game's figure, and the sheet's rule.
- **Needs:** builder
```

## The second pass after fixes

Builders change the document after the lead rules on your findings. A second pass confirms each fix and audits what the fixes changed. A fix often moves a problem: a renamed monster copy breaks the objective that watched the old ID, and a new hidden cache needs its own flag, note, and clue.

1. Read the rulings on your findings in `DECISIONS.md`. A ruling of "no change" closes a finding. Don't raise it again unless the document changed in a way that makes the ruling's reason false.
2. Save new dumps as `players-pass-2.txt` and `referee-pass-2.txt`, and compare each with the first:

   ```sh
   diff scratch/<agent>/referee-pass-1.txt scratch/<agent>/referee-pass-2.txt
   ```

   The dump has one string to a line, so each changed line is one changed fact or sentence. Every changed line is in scope, whether or not a finding asked for it.
3. For each earlier finding, write one status: **fixed**, **fixed in part** (say what remains), **not fixed**, **ruled no change**, or **fixed, with a new problem** (which becomes a new finding).
4. Check a fix against the content you said would be correct and against the module passage, not against the builder's description of the fix.
5. Run the mechanical checks again on the whole scope, because they are cheap and fixes break them: `node tools/flags.mjs`, the build's lint warnings, the counts and hit points, the treasure totals, the once-only triggers, and the `keyed` count behind each defeat trigger.
6. Run steps 5 to 8 again on every area, trigger, and quest that the diff shows changed, and on everything new. New content gets the full treatment: a ledger row or an addition class, a leak check, and a check that the referee text beside it is true.
7. For each fix that hides something, ask for a played check, or run one if you have leave. Before the find, the scene shows nothing to take. After the find, the cache is there and its description says what the party uncovered.
8. Compare the document with `notes/<site>.md` once more. The account must follow the fixes: a statement that was "As written" and is now "Changed for play" needs the new label and the reason.
9. Report in a new file, `reviews/<kind>-<scope>-pass-2.md`. Start with a table of the earlier findings and their statuses, then new findings in the usual format, then what you checked again.

```markdown
| Finding | Status | Note |
| --- | --- | --- |
| 1. Savings show as a cache | Fixed | The cache is in a one-cell area behind a secret door, and `old_mill.sacks` reveals it. |
| 2. Ghoul returns for ever | Fixed, with a new problem | The trigger is repeatable. The quest objective still names the old template ID. See new finding 1. |
| 3. Payroll in silver | Fixed | 400 gp, and the account's row is Approximated. |
```

Stop when a pass finds nothing of kind leak or error. Nits don't justify another round of review.
