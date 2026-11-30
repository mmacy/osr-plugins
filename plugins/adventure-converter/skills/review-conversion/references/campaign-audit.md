# Auditing campaign material

Read this when your audit covers the parts of a module that aren't keyed rooms: the home base, rumour tables, random event tables, wandering and wilderness tables, named NPCs and rival parties, patrons and scenario hooks, travel, the module's house rules and treasure conventions, and background the referee is meant to know.

[Review a conversion](../SKILL.md) gives the reading order and the parts of a finding. [The fidelity audit](fidelity-audit.md) is the general method: the ledger, the six labels, the verdicts, and the query scripts. Read those two first. This file covers what is different about campaign material and doesn't repeat them.

Contents:

- [Why campaign material needs its own steps](#why-campaign-material-needs-its-own-steps)
- [What you need before you start](#what-you-need-before-you-start)
- [Step 1: list what the module says](#step-1-list-what-the-module-says)
- [Step 2: find each row in the adventure](#step-2-find-each-row-in-the-adventure)
- [Step 3: compare verbatim text by script](#step-3-compare-verbatim-text-by-script)
- [Step 4: check numbers, stat blocks, and stand-ins](#step-4-check-numbers-stat-blocks-and-stand-ins)
- [Step 5: check tables that the game rolls](#step-5-check-tables-that-the-game-rolls)
- [Step 6: check odds and schedules rolled at build time](#step-6-check-odds-and-schedules-rolled-at-build-time)
- [Step 7: check every flag the text names](#step-7-check-every-flag-the-text-names)
- [Step 8: check that each rumour and secret reaches the right reader](#step-8-check-that-each-rumour-and-secret-reaches-the-right-reader)
- [Step 9: check what the format can't hold](#step-9-check-what-the-format-cant-hold)
- [Step 10: check a source that isn't B/X](#step-10-check-a-source-that-isnt-bx)
- [Step 11: search the whole adventure for shared facts](#step-11-search-the-whole-adventure-for-shared-facts)
- [The finding format, with an example](#the-finding-format-with-an-example)

Facts about the engine and the apps here were observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. [Engine behaviour](../../adventure-format/references/engine-behaviour.md) lists each, most with a probe. At a later version, run the probe with `node tools/probe.mjs <name>` before you base a finding on the fact, and test an entry that has no probe yourself.

You may run `node tools/build.mjs`, `node tools/dump-text.mjs`, `node tools/flags.mjs`, and `node tools/probe.mjs`. Run `node tools/check.mjs` and `node tools/play.mjs` only with the lead's leave.

## Why campaign material needs its own steps

A keyed room has a place in the format: an area, an encounter, a cache. Campaign material has none. The format's town is a name, a description, service lines, and prices. It has no field for a rumour, an event, an NPC, or a procedure. So the builders put this material in other things: triggers that answer flags, journal entries, bundled monsters, hooks, quests, a referee's guide, and schedules rolled when the adventure is built. [The campaign layer](../../build-adventure/references/campaign-layer.md) describes each of them.

Three things follow for you:

- **You can't walk the map to find it.** You need a ledger of what the module says, and you search the adventure for each row.
- **Most of it is procedure, and the game runs little of it.** The usual defect is a rule that reached the wrong reader, lost a number, or was resolved when the module left it open. A missing room is rare.
- **Two builders write about the same thing.** A rumour is written once in the campaign file and described again in a site's guidance, and the two texts can disagree.

## What you need before you start

[The fidelity audit](fidelity-audit.md#what-you-need-before-you-start) lists what every audit needs. Campaign material leans hardest on three of those and adds one. Ask the lead for any that is missing, because without it you can only report a row as unverified.

1. **The intake's record of formatting:** `ref/emphasis.txt` (each run of bold or italic text with its page) and `ref/formatting-cues.txt` (each line of the module that says meaning depends on formatting). A table in campaign material often gives an entry its meaning by bold or italics, and the text files drop both. If `ref/emphasis.txt` is missing, intake ran without `pdftohtml`, and the page images are your only source.
2. **A page image in `ref/pages/` for every page in scope,** including pages with no map.
3. **The complete text of every rule the module cites from its rulebook,** such as "hirelings cost the usual rates" or "a standard purse". A partial excerpt lets you confirm that a table was used and not that it was the right table.
4. **`.build/flags.md`,** which `node tools/flags.mjs` writes: every flag value, who sets it, whether it works once, and what sets and answers it.

## Step 1: list what the module says

Write the ledger as [the fidelity audit's step 1](fidelity-audit.md#step-1-list-every-statement-the-module-makes) describes, in `scratch/<agent>/ledger-campaign.md`, from the module alone and before you open the adventure. These points are particular to campaign material.

1. **Read prose in `ref/module-text-flow.txt` and tables in both text files.** The flow file is in reading order, so a paragraph in one column isn't mixed with its neighbour. `ref/module-text.txt` keeps the layout, so a table's cells stay beside each other but a second column runs down the same lines. In the flow file, a heading from the next column can land between a table's header and its first row. Each page starts with `===== PDF page 7 =====` in both files.
2. **Cite the printed page.** The number in the marker is the PDF's page. `printed_page_offset` in `ref/source.json` is the PDF page number minus the printed one. If it is `null`, read the printed number from a page image and say in your report which numbering you cite.
3. **Find meaning that formatting holds.** Read every line of `ref/formatting-cues.txt`. For each, find the table or list it governs, then list the emphasised entries from `ref/emphasis.txt` for that page. The file lists a run one line at a time, and a whole column, such as a table's numbers, can be bold as well, so look for the runs that are entry text. Confirm against the page image, because colour, shading, and boxes aren't in the file. Write the mark into each entry's ledger row.
4. **Take each kind of material in turn:**
   - **Background prose:** one row per sentence that states a fact a player or referee would use. Note which reader the module addresses.
   - **A list of terms, such as a home base's costs and chances:** one row per line, with every number, die, unit, and condition ("for each character", "once for the party", "if the party pays").
   - **A table:** one row per entry, and separate rows for the die, the method of rolling, the legend, each footnote, and the text before and after the table. Record entries that say "roll again", "roll twice", "referee's choice", or "see" another table or page. Record an empty entry as empty. Check that the entries cover every result of the die.
   - **A legend or key to marks:** one row per mark, including marks that no entry uses.
   - **A stat block:** one row per character, with every field in the order printed.
   - **A procedure:** one row per step, with when it happens and how often.
   - **A reference to another product:** a row that says what the module expects the referee to own.
5. **Record the module's inconsistencies as printed.** Two lines that give different values for one chance, a general statement that the marks don't bear out, a mark that isn't in the legend, an entry with no mark. Each is a row. The adventure should report it to the referee and not choose.
6. **Count.** Write the number of rows per kind at the top of the ledger. Your report's last section uses these counts.

## Step 2: find each row in the adventure

Search all of these places for each ledger row.

| Material | Where it usually is | How to find it |
| --- | --- | --- |
| Setting and background for players | Adventure `description`, town `description`, journal entries | `node tools/dump-text.mjs <slug>.json players --site campaign` |
| Home base terms and procedures | A trigger's `narrative.fired`, answering a flag or `town_entered` | `node tools/dump-text.mjs <slug>.json referee --site campaign` |
| A table entry the players learn | A trigger's `narrative.journal` | The dump with `--prefix`, such as `--prefix campaign_rumour` |
| What the referee knows about that entry | The same trigger's `narrative.fired` | The same |
| A wandering or wilderness table | A level's `wandering.table`, and a guide text | Step 5 |
| Named NPCs | `payload.monsters`, spawn triggers, guide text | Step 4 |
| Patrons and scenarios | `payload.quests`, `payload.hooks`, triggers that start a quest | The dump, which prints each quest's completion rule and rewards |
| Travel | Town `travel_turns`, guide text | Query the JSON |
| House rules and treasure conventions | Guide text, level `guidance`, a cache's contents | The referee's half, then step 6 |
| Flags the referee sets | `.build/flags.md`, the referee's guide | Step 7 |

1. Save both halves of the dump to `scratch/<agent>/` and read all of the campaign's part. Then read the whole document's referee half once for mentions of campaign material in the sites.
2. Find omissions fast with a phrase list. Choose one distinctive phrase, not a number, from each ledger row, and count its occurrences in the JSON. A count of zero is a candidate omission. Search for a paraphrase before you report it.
3. Give each row a label and a verdict as [the fidelity audit's step 3](fidelity-audit.md#step-3-find-each-statement-in-the-adventure) defines them. Campaign material is rarely "As written". A schedule rolled at build time that stands in for a chance is "Approximated", and so is a stand-in monster for an NPC. A rule the referee applies is "Referee text". A rule that a referee's flag starts is "By a flag". For every label other than "As written", check that the adventure tells the referee the difference. If it doesn't, the verdict is "Undisclosed".

## Step 3: compare verbatim text by script

Some text is written to be given to players in the module's words: a rumour, a proclamation, a letter. A paraphrase can turn a deliberately vague sentence into a plain one. The build should keep it word for word, and a script proves that in one run where a reader's eye slips.

Use this for text the module frames as hearsay or as read-aloud. Don't use it for referee text, which the builders rewrite.

The script below reads the table's pages from the flow file, so it needs no column offsets. It also reports whether the module prints an entry in bold or italic. It normalises ligatures, curly quotes, and line breaks, and it allows a word that the module hyphenates at a line end.

```js
// node scratch/<agent>/verbatim.mjs <file> <id prefix> <label> <first PDF page> [last PDF page]
// Is each journal entry of these triggers in the module's words, and does the module print it in bold or italic?
import { readFileSync } from 'node:fs';
const [file, prefix, label, first, last = first] = process.argv.slice(2);
const norm = (s) => s.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const pages = readFileSync('ref/module-text-flow.txt', 'utf8').split(/^===== PDF page (\d+) =====$/m);
let source = '';
for (let i = 1; i < pages.length; i += 2) if (+pages[i] >= +first && +pages[i] <= +last) source += ' ' + pages[i + 1];
source = norm(source);
const joined = source.replace(/(\w)- (\w)/g, '$1$2'); // a word hyphenated at a line end
const marked = readFileSync('ref/emphasis.txt', 'utf8').split('\n')
  .map((line) => /^page (\d+) (bold|italic): (.*)$/.exec(line))
  .filter((m) => m && +m[1] >= +first && +m[1] <= +last && m[3].length > 12)
  .map((m) => [m[2], norm(m[3])]);
const doc = JSON.parse(readFileSync(file, 'utf8')).payload;
for (const t of doc.triggers.filter((x) => x.id.startsWith(prefix))) {
  const text = norm(t.narrative.journal.replace(label, ''));
  let k = text.length;
  while (k > 10 && !source.includes(text.slice(0, k)) && !joined.includes(text.slice(0, k))) k -= 1;
  const verdict = k === text.length ? 'exact' : `DIFFERS after "${text.slice(Math.max(0, k - 30), k)}": adventure has "${text.slice(k, k + 50)}"`;
  const marks = [...new Set(marked.filter(([, run]) => text.includes(run)).map(([kind]) => kind))];
  console.log(`${t.id}: ${verdict}${marks.length ? `; printed in ${marks.join(' and ')}` : ''}`);
}
```

```sh
node scratch/<agent>/verbatim.mjs <slug>.json campaign_rumour "Rumour: " 2
```

```text
campaign_rumour_01: exact; printed in bold
campaign_rumour_02: exact
campaign_rumour_03: DIFFERS after "runs dry in a hard summer, and ": adventure has "the miller sells the water."; printed in bold
```

1. Run it once for each table of this kind. Pass the PDF pages the table is on.
2. For each "DIFFERS", read the page image. The flow file can split an entry at a column or page break, and then the adventure is right and the script is wrong. If so, compare that entry by eye or from `ref/module-text.txt`.
3. Compare the entries the script reports as emphasised with the marks in your ledger and with the page image. The script matches runs longer than 12 characters, so it misses an entry of one or two words.
4. Count the triggers against the table's entries. The script checks only the triggers that exist.

A difference that `DECISIONS.md` rules on, such as the game's spelling of a term, is not a finding. Say in your last section that you saw it.

## Step 4: check numbers, stat blocks, and stand-ins

1. **Terms and procedures.** For each ledger row with a number, find the number in the referee text. Check the unit and the condition as well as the figure: "once for the party" and "for each character" are different rules.
2. **Stat blocks.** A named NPC is a bundled copy of a built-in monster. The referee's half of the dump prints each copy and how it differs from the monster it copies on a line that reads `monster <id> differs from <base id>`, with every changed field. Compare hit points, hit dice, armour class, alignment, attacks, movement, and morale with the module's line. Compare the scores, belongings, spells, and manner in the referee text, with a script when there are more than a few blocks.
3. **Class and level.** An NPC with a class and level should hit and save as that class and level, not as the base monster's hit dice. Compare `thac0` and `saves` with the class's row in `ref/catalogs/classes.json`. A template validates when `ac` and `ac_ascending`, or `thac0` and `attack_bonus`, disagree (osrlib-python#505), and the fight uses `thac0` and descending `ac`. The build's `monster-numbers` warning reports a disagreement, so read the build's output for it.
4. **What the stand-in adds.** The module's line rarely gives everything a template needs, so the rest comes from the base monster. Check that the referee text says which kinds of value are borrowed, such as armour class, weapons, morale, and movement. The build's `monster-inherits` warning lists a copy that keeps the base monster's abilities or alignment without saying so.
5. **What the stand-in can't do.** A monster attacks only in melee, apart from a breath weapon (osrlib-python#492), and the game casts no spell for a monster that a trigger brings in. If the module gives an NPC a bow or a spell, the referee text has to say that the referee runs it by hand. Each template is its own group (osrlib-python#501), so a band of named NPCs takes no morale check together when its leader falls.
6. **Derived totals.** When referee text states a sum, such as the coins a trigger grants, add the parts the text lists and compare the sum with the consequence.
7. **Ranges from the module's rules.** When the module leaves a treasure unvalued and the build rolls it, compute the possible range from the rule text yourself, as [the fidelity audit](fidelity-audit.md#treasure) says.

These checks assume B/X statistics in the module. For another rule set, do step 10 first.

## Step 5: check tables that the game rolls

A wandering table can be attached to a level, where the game rolls it, and also printed in a guide text, where the referee rolls it. Check both.

1. Read every level's chance, interval, and rows in the referee's half of the dump, on the lines that read `wandering roll`. Compare row by row with the ledger: the monster and the number appearing.
2. When several levels use one table, compare `JSON.stringify(table.rows)` across the levels.
3. **Copies.** Each row's monster should be a bundled copy, not a built-in id, because a built-in monster rolls carried treasure of its own. Check that each id is in `payload.monsters`.
4. **Odds.** Count the `roll` values each module entry receives, and compare its share with the module's probability. A module table rolled on two dice is not flat: its middle entries are several times as likely as its ends. One row per entry changes those odds.
5. **Entries that aren't a monster.** "Roll again", "roll twice", "no encounter", and "see" another table have no row type. Find what the builders did with each. Dropping "no encounter" raises the chance of a meeting, and that is a number that differs.
6. **An entry that depends on something the game doesn't track,** such as the hour or the weather. The row can't test it, so the guidance has to tell the referee what to do when it comes up.
7. **Stand-ins.** A module monster with no built-in equivalent, or with unstated hit dice, gets a stand-in. Check that the guide says which.
8. **Where and how often.** Compare each level's chance and interval with what the module says about that place. If the module says a place usually has no wandering monsters and offers a table for the referee's use, expect the table attached at 0 in 6. A rate the module doesn't give is the conversion's number, and the text has to say so. A level at 0 in 6 still gets a check after the party forces a door (osrlib-python#494, probe `noise-wandering`), so "no wandering monsters" in referee text is not quite true.
9. **The advice that goes with the table.** Text beside a table, such as how the creatures on it behave when they lose, is a rule for the referee. Find it in the guide and in the guidance of each level that rolls the table.
10. **Row names.** A row's `name` is referee text, with one exception to test: a row that lists monsters of more than one family may give its `name` to the group the players see. Report a secret in the name of a row that mixes families.

## Step 6: check odds and schedules rolled at build time

The game rolls no die for a trigger. Where the module has the referee roll a chance each time the party comes home, a build can roll the chance many times from a fixed seed and store the results as a schedule: on the third return to town this happens, on the fifth that. [The campaign layer](../../build-adventure/references/campaign-layer.md#the-return-to-town) describes this for returns to town, and [Patterns](../../adventure-format/references/patterns.md#roll-each-visit) for a site that the module stocks again on each visit. A schedule lets a table with no referee still receive the content, and it changes the module's rule in ways you check here.

1. **Find every build-time roll.** Search `src/<slug>/` for `roller(`, `builtRoll(`, `scheduleFromSeed(`, `counter(`, `hold(`, `gems(`, and `jewellery(`. Search the referee text for "rolled", "schedule", and "this conversion". List each: what was rolled, with which dice, from which seed string.
2. **Confirm that the rolls are fixed.** No roll may use `Math.random` or the clock. Run `node tools/build.mjs` twice and compare the hash it prints. A roll that changes between builds makes every earlier playtest report describe a different adventure.
3. **Compare the schedule with the module's odds.** Count the steps where the thing happens and divide by the number of steps. A short schedule won't match the chance exactly, so don't report a small difference. Report a schedule that is implausible for the chance: with chance p over n steps, expect about n × p results, give or take two times the square root of n × p × (1 − p). Report a schedule that makes certain what the module makes uncertain, or the reverse.
4. **Check a schedule that was chosen.** `scheduleFromSeed` takes a `fits` test and searches seeds for a schedule that passes, such as one where the creature is present on the first visit. Then the schedule is chosen and not only rolled. Check that the referee text states the conditions and that the schedule meets them.
5. **Check what the schedule orders.** The module's table is random, and a schedule has an order. The campaign layer's default sorts rumours into tiers: leads to places in the adventure first, and entries that point outside it or nowhere last. That is an addition. The guide has to print the order and say that it is the conversion's.
6. **Check what the order tells the players.** Players can't see the schedule, but they see its effect. If the last tier holds only the entries the module marks false, a player can learn to distrust late ones. Say so in one line for the lead, who may want them mixed in.
7. **Check the mechanism.**
   - Find the trigger on the real event and the chain of triggers that advances the count. Confirm that one event advances it by one step. The engine tries triggers in document order, and a later trigger sees what an earlier one wrote (probe `trigger-order`), so a chain listed in ascending order can run several steps on one event.
   - The event should not be `dungeon_entered` or `level_entered`. Both also fire when a referee places the party by hand (osrlib-python#479, probe `place-party-events`).
   - A new game starts in town with no `town_entered` event (probe `town-events`). A schedule on `town_entered` does nothing before the first expedition. Check that the start of play has a way of its own to begin.
   - Find what happens after the last step. The guide should say.
8. **Check that the module's rule is still there.** The guide has the module's procedure with its odds intact, says that the schedule is the conversion's, and gives the referee a way to run the rule by hand and to move the count.
9. **Check what the schedule can't know.** A condition can test only that a flag equals a value (osrlib-python#485, probe `flag-unset`). A schedule can't skip an offer for work the party has done or a rumour about a place it has cleared. The referee line for each step should say what to ignore.
10. **Check pre-rolled values.** Coins and gem values rolled at build time are inside the range you computed in step 4, and the referee text says they were rolled, with the dice. Text that states a rolled amount as if the module printed it is a finding.

## Step 7: check every flag the text names

The campaign layer's guide to the flags is built from what each module declares, so the guide and the declarations agree. What can still be wrong is a declaration that doesn't match its trigger, and prose elsewhere that names a flag.

1. Run `node tools/flags.mjs`. It prints a value the adventure uses that no module declares, a declared value that nothing uses, and a flag key that referee text names and the adventure uses nowhere. Each is a finding or a question.
2. Read `.build/flags.md`. For each value with "Set by" `referee` or `either`, the "What answers it" column must name a trigger, quest, or gate. For each value with "Set by" `game`, the "What sets it" column must name one.
3. The tool checks keys named in text, not values. Search the referee's half of the dump for each flag key, and compare every value a sentence names with the table.
4. Compare the "Works" column with the trigger: the dump prints "ONCE" or "Every time" for each. A value declared to work every time on a once-only trigger does nothing the second time.
5. For each value, compare "What it does" with the trigger's consequences in the dump: the spawn's distance, the item, the door, the quest that starts.
6. Run the checks in the table under [the fidelity audit's step 5](fidelity-audit.md#step-5-test-what-the-referee-text-says-the-game-does) on the campaign's triggers. The reset of a once-only trigger and the meaning of `monster_defeated` matter most here: a trigger that hands over an NPC's belongings on defeat also fires when the NPC flees with them, and the text has to say what the referee does then.
7. **Spawns in town.** A `spawn_monsters` consequence is dropped while the party is in town, and the trigger's journal entry is still written (probe `town-events`). A trigger that brings a rival party to the party needs a line saying where it works. The build's `journal-and-spawn` rule stops a journal entry on such a trigger, so check its `allow` list.
8. **Paying twice.** A trigger that fires every time and grants coins or an item pays again on every write. Check whether the guide says so, or whether the giving is on a once-only trigger.
9. **Controls.** For each control the text names, confirm that the app has it under that name. For bxvtt, search the client's source for the string. Text written by two builders can name one control two ways.

## Step 8: check that each rumour and secret reaches the right reader

[Who reads what](../../adventure-format/references/who-reads-what.md) says who sees each field, by the format's meaning and in bxvtt. Use it for every judgement here. Ask three questions of each piece of hearsay and each secret.

### Does it reach the players at all?

A rumour that only a referee's flag delivers never reaches a table whose referee doesn't set the flag.

1. For each thing the players should learn, name the event that delivers it and who causes that event.
2. If only the referee causes it, find what prompts the referee, and when. A prompt on `town_entered` isn't shown at the start of a new game.
3. If `BRIEF.md` or `DECISIONS.md` says the adventure should run with little or no referee, a delivery that depends on the referee is a finding.

### Can a player tell more than the module intends?

1. Read every journal entry from a table of hearsay side by side. They should have one label, such as "Rumour:", and no number, mark, site name, or difference in form that separates a false one from a true one.
2. Check the things that aren't prose. A flag's key and value go only to the referee, so a value such as `r7` is safe. Ids of quests, objectives, and areas reach the player's browser. A hook is public by the format's meaning, which is why the dump prints hooks in the players' half, even though bxvtt shows them only to the referee.
3. Read every announcement of an event and ask what the characters would know. A hidden roll, a hidden cause, and a chance of what happens next belong in the referee's text. A price the characters are quoted belongs in the players' text.
4. Read every NPC's `display_name` and `family_id`, every item name, every quest offer and completion line, and every service line for a statistic or a secret. A patron who lies still makes the offer in the patron's words, and the lie is in referee text.
5. Check that a completion line doesn't state a payment that `rewards` doesn't make.

### Does the referee get the truth, and no more than the module gives?

1. Each entry's referee text should say where the entry points, whether that place is in this adventure, and what the module's key says about it.
2. **A verdict needs the module's mark.** If the module marks an entry false, the text says so. If the module's key contradicts an entry that the module doesn't mark, the text states the fact from the key and doesn't call the entry false. If the module says nothing more, the text says that. If the module makes a general statement about the table, such as how many entries are unreliable, the text quotes it and says how many entries have the mark.
3. **A formatting mark reaches the referee.** If the module prints some entries differently and says what that means, each such entry's referee text says so. Use the marks in your ledger from step 1 and the script's output from step 3.
4. **An inference is labelled.** Text that links two module facts the module doesn't link says that the link is the conversion's reading.
5. **The order protects a referee who also plays.** One person can have the referee's panel and a character. In a line that the game posts by itself, expect what the referee must do first, then a sentence that says the rest gives the answer away, then the secret.
6. **Content outside the adventure is marked wherever it appears.** A module often describes places that other products cover. Each hook, rumour text, and guide entry about such a place says it isn't in this adventure. Check each field by itself: bxvtt shows hooks without the description beside them.

## Step 9: check what the format can't hold

Campaign material is where the format runs out most often. `tools/README.md` in the workspace lists what the engine can't hold. These are the limits that campaign material meets, as observed at osrlib 2.13.0:

- Roll a chance when something happens, or pick a random table entry for a trigger.
- Know the time of day, the weather, or the date as a condition.
- Run more than one town, change a shop's stock or prices, or close a shop.
- Hire a retainer, or track loyalty.
- Give a gem or a piece of jewellery from a trigger, teach a spell, or wound or heal a character by the referee's ruling.
- Give a rumour to one character and not the party.
- Test that something has not happened.
- Light a level or make it outdoors (osrlib-python#487, probe `dark-levels`).

For each ledger row that depends on one of these, check five things:

1. The rule is in referee text, in the referee's terms, with every number intact.
2. The text is where the referee reads it at the moment of need: the line the game posts on a return to town, not only a guide entry the referee must ask for.
3. The text says plainly that the game doesn't do this, and names what the referee does, using a control that exists. An instruction with no way to carry it out is a finding. "Apply the damage by hand" is one, because no referee command wounds a character (osrlib-python#482, probe `referee-commands`).
4. Where the game goes on doing something the rule forbids, the text says what to ask of the players. If the module shuts the market on a feast day and the game keeps the shop open, the referee has to be told that the game won't close it.
5. The builders' account in `notes/` lists the limit under what the game can't do. A limit that the adventure handles and the notes omit is a nit against the notes, because the owner reads the notes to learn what changed.

Never report a limit of the format as a defect of the adventure. Report how the adventure recorded it.

## Step 10: check a source that isn't B/X

Steps 4 to 6 assume that the module's numbers mean what B/X means by them. When the module is written for another rule set, `ref/RULE-SYSTEM.md` records each rule the conversion follows, and [Rule systems](../../adventure-format/references/rule-systems.md) gives the method behind it. [The fidelity audit](fidelity-audit.md#when-the-module-is-in-another-rule-system) says how to judge a converted number: write the module's value, the value the sheet's rule gives, and the adventure's, and report against the sheet. Do that for campaign material, and check these kinds of number, which the keyed sites rarely have.

1. **Money in town.** Find the sheet's ratio between the module's standard coin and B/X gold. Check every cost of living, fee, price, wage, and reward against it, and check that each was converted once. B/X awards experience for treasure (the SRD in the `bx-referee` plugin, `srd/Awarding_XP.md`), so a wrong ratio changes how fast a party advances.
2. **Chances.** A module may state a chance as a target on a d20, a difficulty number, a percentage, or dice against an ability. Check each against the sheet's mapping, and recompute the probability on both sides.
3. **Time and distance.** A turn, a round, a watch, and a day's travel differ between rule sets. Check `travel_turns`, wandering intervals, and durations in referee text against the sheet's units.
4. **NPCs.** A class, a level, an ancestry, or an alignment with no B/X equivalent needs a stand-in. Check that the sheet names it, that hit dice, to-hit number, armour class, and saves follow the stand-in consistently, and that the referee text gives the module's original line. An ascending armour class or an attack bonus has to be converted, not copied.
5. **Spells, items, and monsters with no B/X entry.** Search `ref/catalogs/` for each. For one that is missing, find the substitute, and check that the text names both.
6. **The module's house rules.** A rule that changes play, such as a luck score, a second way to count treasure, or a rule for rest, is campaign material even when a sidebar states it. Give it a row. Check that the sheet lists it as run, left to the referee with its text, or dropped with a reason, and that every room or table that uses the rule follows the sheet.
7. **Reaction and morale.** Scales differ. Check a module's "always hostile" or a morale number against the sheet before you compare it with a `stance` or a `morale` value.

Report a rule you think is wrong against the sheet, once, and not against each number it produced.

## Step 11: search the whole adventure for shared facts

Your scope has an edge, and the worst contradictions cross it. Do these last.

1. **Verdict words.** Search the whole dump for the words a verdict uses, such as "rumour", "false", "untrue", "wrong", and "lie". Compare what a site's guidance says about a rumour with what the rumour's own text says.
2. **Shared names.** For each NPC, item, and flag that the campaign layer and a site both mention, compare the two texts.
3. **The reverse pass.** Read every sentence of the campaign's referee text and name the ledger row it comes from. Sort a sentence with no row into a class from [the fidelity audit's step 7](fidelity-audit.md#step-7-audit-what-was-added).
4. **The notes.** Read the builders' account in `notes/` now, and compare it with your ledger as [the fidelity audit's step 9](fidelity-audit.md#step-9-compare-with-the-notes) describes. Report each addition you found that the notes don't list. Those are the ones nobody decided on.

## The finding format, with an example

Write each finding with the parts in [Review a conversion](../SKILL.md#grade-each-finding), in that order, and save the report as that file says. Campaign material adds two habits:

- **Say which reader a finding concerns** (players, the referee, or both) in "What is wrong", when the field doesn't make it plain.
- **Give counts in "Checked and found correct".** Use the counts from your ledger: how many table entries matched word for word, how many numbers, how many stat blocks, how many flags.

These two findings are invented. The module has a table of eight rumours, rolled on a d8 in the town of Saltmarket.

```markdown
### 2. Error: a table entry that gives two rumours gives none

- **Kind, cause, disclosed, confidence:** error, conversion, no. Confirmed by the dump of the trigger and by the page image.
- **Module:** "6. Roll twice more." (p. 5, the rumour table)
- **Adventure:** trigger `campaign_rumour_06`, fields `narrative.journal` and `narrative.fired`
- **What is wrong:** The journal entry is empty and the referee text reads "No rumour." Players who would have heard two rumours hear none, and the notes label the table "As written".
- **Correct content:** The referee text tells the referee to give two more rumours. If a schedule delivers rumours, the step that lands on this entry delivers two.
- **Needs:** builder

### 5. Addition: the automatic order of rumours is sorted, and the guide doesn't say so

- **Kind, cause, disclosed, confidence:** addition, record, no. Confirmed by reading the order in `campaign_guide_schedule` against the seed in the source.
- **Module:** "Roll a d8 when the party asks around." (p. 5)
- **Adventure:** trigger `campaign_guide_schedule`, field `narrative.fired`, and `notes/campaign.md`
- **What is wrong:** The game gives one rumour on each return to town, in the order 2, 5, 7, 1, 3, 4, 8, 6. Entries 2, 5, and 7 are the ones the module prints in italics as places to visit. The referee is shown the order but not that the conversion put those three first, and the notes don't list the sorting as an addition.
- **Correct content:** The guide says that the order is the conversion's and that the module rolls at random. The notes list the sorting under what the conversion added.
- **Needs:** builder
```
