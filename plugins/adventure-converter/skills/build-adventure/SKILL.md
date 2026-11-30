---
name: build-adventure
description: Builds one part of an adventure conversion in the osrlib adventure format, from the pages of a published module to a part that validates, passes the play-through checker, and is fun to play. Covers a site module (a mapped dungeon or a place the module gives only a paragraph) and points to the campaign layer. Gives the order of work with its decision points, from the statement table through the map, areas, encounters, treasure, triggers and flags, text, the exports the tools read, the build and its lint, the checker, playing the part as a player, the owner's account, and the report. Use when assigned a site or the campaign layer in an adventure-converter workspace, and again when revising a part after a review or a playtest.
---

# Build a part of an adventure

You have one part of a module to convert: usually one site, in one file, `src/<slug>/sites/<site>.mjs`. The lead's message names it. This skill is the order of work.

Three standards apply at once, and the third is the one a builder forgets:

- **Valid.** The build validates, lints clean, and passes the checker.
- **Faithful.** Every statement the module makes about your site is carried, and you can say how.
- **Fun.** A party of players who have read nothing enjoys it. A site that passes every check and plays as a fight on a blank cell is not done.

Facts about the game in this skill were observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. `ref/probes.txt` says which still hold on your server, and [engine-behaviour.md](../adventure-format/references/engine-behaviour.md) has the probe and the upstream issue for each. These skills don't restate the rules of B/X: "The rules themselves" in [the adventure-format skill](../adventure-format/SKILL.md) says where the full text is.

## What you own, and the rules of the workspace

- Edit only the file or files your message names, your account in `notes/`, and your own directory `scratch/<your name>/`. If you need a change in `shared.mjs`, `index.mjs`, `tools/`, or another builder's file, describe it in your report and work round it.
- Run no git command that changes anything. The lead commits.
- Talk only to the bxapi server the brief names. Start, stop, or restart nothing.
- Run the checker and any long play script through `tools/heavy.sh`, so that two runs don't starve each other.
- Nothing from the module leaves the workspace.
- A defect you find is yours to handle. Fix it if it is in your file. If it is anywhere else, report where it is, how to reproduce it, and the fix you propose.

## The order of work

| Step | What you make | Section |
| --- | --- | --- |
| 1 | Notes from reading | Read first |
| 2 | The statement table | Write the statement table before any code |
| 3 | Three sentences on how the site plays | Decide how the site plays |
| 4 | The mask | Draw the map |
| 5 | Areas and features | Write the areas and features |
| 6 | Encounters | Place the creatures |
| 7 | Treasure | Place the treasure |
| 8 | Triggers and flags | Write the triggers and flags |
| 9 | The quest | Write the scenario quest |
| 10 | The text pass | Write the text |
| 11 | The four exports | Tell the tools about your site |
| 12 | A clean build | Build, lint, and validate |
| 13 | A passing check | Run the checker |
| 14 | Your own play-through | Play your site as a player |
| 15 | `notes/<site>.md` | Write the account |
| 16 | The report | Report to the lead |

Do steps 2 and 3 before you write any code. Most rework in a conversion comes from code written before the builder knew what the game can run.

## Read first

Read little before the statement table, and the rest when a step needs it. The long references are for looking things up. A builder who reads them all first spends most of a session on reading and meets the same rule in several files.

Before the statement table, read these, in this order:

1. `BRIEF.md`, then every section of `DECISIONS.md` that names your part or that applies to everyone.
2. The module's pages for your site, twice:
   - As text. `ref/module-text.txt` keeps the layout of the page, and `ref/module-text-flow.txt` has the same text in reading order. Each page starts with a line such as `===== PDF page 7 =====`, and `printed_page_offset` in `ref/source.json` relates that number to the one printed on the page. Search the whole file for your site's name as well, because rumours, random tables, and other sites refer to it.
   - As images, in `ref/pages/` and `ref/crops/`. Text loses bold and italics, and a module can use either to carry meaning: `ref/emphasis.txt` and `ref/formatting-cues.txt` list where. Read the image of every page you take a statement from, and every map and sketch.
3. `ref/RULE-SYSTEM.md`, for what the module's hit dice, armour class, saves, and treasure units become in the game.
4. [rules-at-a-glance.md](references/rules-at-a-glance.md): one page with the rules a builder can't skip, each with the place where it is explained. Keep it open while you build.

Read this skill as far as "Draw the map" now, and each later section when you reach its step. Read each of these at its step, and only the part named:

| Step | Read | Why then |
| --- | --- | --- |
| 3 | [small-sites.md](references/small-sites.md), when the module gives your site no map. [fun.md](references/fun.md), items 1 to 4. | They decide the shape of the map. |
| 4 | [maps.md](../adventure-format/references/maps.md), when the module gives your site a map. `src/<slug>/sites/example.mjs`, whole. "The site contract" and "Helpers in shared.mjs" in `tools/README.md`. | The example is a working site that uses most helpers. Copy its shape, not its content. Open `shared.mjs` at a helper when you need its options, not from top to bottom. |
| 5 | [who-reads-what.md](../adventure-format/references/who-reads-what.md), "The fields, one by one" and "What follows for an author". | It decides where every sentence goes, and a mistake shows the players a secret. |
| 6 to 9 | The section of [patterns.md](../adventure-format/references/patterns.md) that the step names. | Each pattern has its reason and when not to use it. |
| 10 | [The adventure-text skill](../adventure-text/SKILL.md). | It has the bar for every string. |
| 14 | `tools/play/README.md`, and [fun.md](references/fun.md) as a checklist. | |
| 15 | [site-account.md](references/site-account.md). | |

Look these up when a question comes, and don't read them through:

- [engine-behaviour.md](../adventure-format/references/engine-behaviour.md): when the game does something you didn't expect, and before you rely on a behaviour that the one-page rules don't cover.
- [rule-systems.md](../adventure-format/references/rule-systems.md): when the module isn't B/X and `ref/RULE-SYSTEM.md` has no answer for a creature or a treasure.
- The catalogs in `ref/catalogs/`: for the ids of monsters, magic items, equipment, and spells.

## Write the statement table before any code

1. Go through the module's pages for your site and write one row for every statement: every keyed location, creature, number, treasure, trap, behaviour, condition, and scenario. A sentence with three facts is three rows. Give the page.
2. Add the statements made about your site elsewhere: rumours, wandering tables, another site's key, the module's general rules.
3. Sort each row into one of four kinds. This is the decision that shapes the code.

   | Kind | Meaning | What you will write |
   | --- | --- | --- |
   | The game runs it | The format has a field for it and the game applies it. | An area, an encounter, a cache, a trap, a gate. |
   | A flag makes it run | Only a person can judge when, but once judged the game can do the rest. | A flag the referee sets, and a trigger that answers it. |
   | The referee is prompted | The game can't do it, and the referee can with the controls the app gives. | A prompt at the place it matters, naming the control. |
   | The game can't do it | No field, and no control. | A plain sentence in the referee's text that says so, and what to do instead. |

4. Mark every row that the module addresses to the referee alone: who a creature was, what it wants, what happened here, what a thing is for. Each one needs a way for the players to discover it. See step 5.

Keep the table in `scratch/<your name>/` as you work. It becomes the middle of your account.

An invented example, for a mill the module keys as area 4:

| The module says | Kind | Plan |
| --- | --- | --- |
| "Four giant rats nest under the wheel" (p. 9) | The game runs it | Keyed, one group of four. |
| "They flee from fire" (p. 9) | The referee is prompted | A prompt on entering the wheel room. |
| "The miller hid his savings in the flour bin" (p. 9) | The game runs it | A hidden space. The clue is flour trodden across the floor to one bin. |
| "The wheel turns only after rain" (p. 9) | A flag makes it run | `mill.wheel` = `turning`, set by the referee. |

## Decide how the site plays

Before the map, write three sentences in your scratch notes:

1. What the party sees and learns before it must act.
2. What it can choose, with at least two reasonable answers that the game can carry out.
3. What it finds that makes the trip worth it, and how the site ends.

If you can't write the second sentence, the site is a forced fight, and no later polish repairs that. [fun.md](references/fun.md) has the checklist these three sentences come from, and [small-sites.md](references/small-sites.md) has the method for a site with no map.

## Draw the map

For a mapped site, follow [maps.md](../adventure-format/references/maps.md), and keep its trace sheet in `notes/<site>-trace.md`. For an unmapped one, follow [small-sites.md](references/small-sites.md). These rules hold for both:

- **Apply rules 4 to 11 of [rules-at-a-glance.md](references/rules-at-a-glance.md).** They say which things need a one-cell area, what a one-cell area costs in a fight, where a trap may sit, and how an area is named.
- **Decide each one-cell area against the fight.** A creature that waits, talks, or defends its place needs a one-cell area, and the fight there is two characters wide. Where the module's fight is in the open, key the creature in the whole room with `stance: 'attacks'` and give the players their decision one area earlier.
- **Put an approach area in front of every place where something waits.** It is where the players get their decision.
- **A level has one entrance.** A site with several ways in needs an outside area that leads to all of them.
- **A way that opens on a condition outdoors is a gated passage, not a door.** The game's lines about doors read badly in a wood or a marsh. Use `passagePair`. A passage needs one walled cell between its two ends.
- **Don't put the only way to something through a trapped area, and don't open a hidden space off a trapped cell.** The trap rolls again on each entry until it springs.

Then check it:

1. Run `node tools/build.mjs --site <site> --maps`. It prints the number of the area in every cell, then each area with its size, features, and exits, then the cells in no area. Compare it with the module's map, exit by exit.
2. Count the commands of the main route, from the entrance to the far point and back. If connecting cells are more than about a third of it, shorten them and keep their shape. Rooms keep their size.
3. Give each area a name that reads inside the sentence "The party enters the ...", which is how bxvtt 0.7.0 prints it: no leading article, no colon, no full stop, and a key number after the name, in brackets, as in "Flour store (4)". `dump-text.mjs` prints each name inside that sentence.

A small invented level: a track (`E`), a yard as the approach (`a`), a shed to look into (`S`), and a one-cell room for the creatures (`K`).

```js
const level = new LevelBuilder({
  dungeonId: 'old_kiln',
  number: 1,
  mask: `
########
###SS###
#aaaK###
#a######
EE######
EE######
`,
});
```

## Write the areas and features

1. Give each area an `id` that is safe for players to see, a `name`, and a `description` of two to four sentences.
2. Describe the place, not a moment. Leave living creatures out of area descriptions and features: neither changes when the creature dies. The encounter line names the creature.
3. Put everything the module tells the referee about an area in a feature's `referee_notes`, with `notes(...)` for paragraphs. An area has no notes field. If the area has no real feature to carry them, add a `custom` feature for something that is truly there.
4. Choose when each feature first shows, by its `cell`:

   | The feature | When the players first see it |
   | --- | --- |
   | Has no `cell` | Once the party has entered its area. Use it for what is seen only from inside. |
   | Has a `cell` | When the party's light reaches that cell, which can be from outside the area. Light stops at walls, shut doors, and undiscovered secret doors. Use it for what warns or tempts from the doorway. |
   | Is a treasure | Give it no `cell` unless its area is one cell. The lint rule `cache-cell` refuses a treasure with a `cell` in a larger area. |

   Once the party is inside the area, bxvtt 0.7.0 lists the feature from every cell of it, with a `cell` or without. Every level is dark, outdoors too, so an unlit party sees nothing from a distance. Carry what the party must notice there in a journal entry.

5. For each fact the module tells only the referee, add one plain physical trace that a person standing there could see, in the place the fact belongs to, and that stays true afterwards. "Clues" in [patterns.md](../adventure-format/references/patterns.md) has the method. Mark it in that feature's `referee_notes` as the conversion's addition. The additions policy in `BRIEF.md` sets the limits: it reveals only what the module states or plainly implies, and it adds no treasure, monster, or rule.

## Place the creatures

Choose the carrier first. "Keyed or brought in by a trigger" and "Stance and the first round" in [patterns.md](../adventure-format/references/patterns.md) have each case in full.

| The creature | Carrier | Why |
| --- | --- | --- |
| Attacks the moment the party appears | Keyed, `stance: 'attacks'` | Battle starts inside the move that enters the area. Give the players their decision one area earlier. |
| Defends its place, or is unaware, slow, or asleep | Keyed, `stance: 'hostile'`, in a one-cell area | A party that isn't surprised gets one round to choose. Don't promise that round in the referee's text: a surprised party loses it. |
| Is there to be talked to | Keyed, `indifferent` or `friendly`, in a one-cell area | No fight unless the party starts one. |
| Has a reaction the module leaves open | Keyed with no stance, in a one-cell area | The game rolls its reaction when the encounter opens. |
| Might be absent, or comes and goes | Not keyed: `creatureByTrigger`, with a flag that says it is home | A keyed encounter can't be absent, and it is announced before a referee can hide it. The cost is a rolled reaction. |
| Changes its reaction after something the party does | A referee flag whose trigger ends the encounter for good and spawns the creature again | The game rolls a reaction only when an encounter opens. |
| Arrives to help another | A trigger that spawns it while the fight is open | A group that joins an open encounter shares its stance. |

Then, for every creature:

1. Use `monsterCopy`, never a built-in id. A built-in monster rolls carried treasure of its own even when the encounter has no hoard. A copy carries none unless you pass `carried: true`.
2. Keep one kind of monster on one line of the encounter, so it is one group (lint rule `split-group`). If the module lists a different hit point total for each member, use one copy with rolled hit points and put the module's figures in the referee's notes. Don't tell the referee to set them: no command sets a monster's hit points.
3. A single creature, or a group that shares one figure, keeps its fixed hit points: `hp` on the copy.
4. Pass `flies: true` for a creature that fights on the wing, unless the scene needs the party to be able to walk away from it. The game moves a monster at its ground rate.
5. A disguised creature needs a `display_name`, a `family_id`, and an `id` that all keep the disguise.
6. If the module isn't B/X, restate the creature as [rule-systems.md](../adventure-format/references/rule-systems.md) and `ref/RULE-SYSTEM.md` say, with `hd`, `ac`, and `attacks` on the copy. Decide each `monster-numbers` and `monster-inherits` warning of the lint.

Two limits to write round, not against:

- A fixed stance is only the opening reaction. A `parley` rolls a new one. For a creature that can't be talked round, say in its notes what a friendly roll means.
- The game rolls surprise even for a creature the party has just watched. Don't write that the creature hasn't noticed the party.

## Place the treasure

1. Fill a cache with the treasure helpers, each with a key string of its own: `hold` for coins the module counts in a unit, `gems` and `jewellery` for pieces it leaves unvalued, `stated` and `statedValuable` for amounts it states. Never type a converted amount by hand. `COIN_UNITS` in `shared.mjs` holds the module's units.
2. A cache's `description` names the container and where it is. Its contents go in `coins`, `valuables`, `item_ids`, and `magic_item_ids`.
3. Decide whether the players should see it at once. A cache is listed for the players, and can be emptied with one command, as soon as the party is in its area (osrlib-python issue 486). A coy description hides nothing.
   - If the module hides it, use `hiddenSpace`: a one-cell area behind a secret door, a clue in the room, and a referee flag that makes the find certain. Spread its `hidden` list into your `hidden` export, so the lint rule `hidden-cache` checks it. "Hidden treasure and hidden things" in [patterns.md](../adventure-format/references/patterns.md) has the steps.
   - If reaching it is work (digging, clearing), put it in a one-cell area behind a plain closed door with a gate whose `success` text describes the work. That is a find that can't fail for good. Never a stuck door on a quiet level.
   - If it is in plain view, leave it visible, and say in its notes that the players can empty it with one command.
4. A thing a quest must detect is a `gearItem`, because the game reports those by id. A valuable has no id a quest can match.
5. Read each item name after "takes the", which is how bxvtt 0.7.0 prints it. A name that starts with a possessive reads badly.

## Write the triggers and flags

Declare each flag once with `flag(key, values)` and use the declaration everywhere: `F.set('fled')` is a consequence, `F.is('fled')` a condition, `F.whenSet('fled')` a trigger's pattern, and `${F}` the key in referee text. Name a flag `<dungeon id>.<thing>`. A value is one word or hyphenated, never with an underscore (lint rule `flag-underscore`).

```js
const GOBLINS = flag('old_kiln.goblins', {
  home: { setBy: 'game', meaning: 'The goblins den in the firing chamber.', when: 'the party first arrives' },
  fled: {
    setBy: 'referee',
    meaning: 'The goblins run from open flame, and their encounter ends for good.',
    when: 'a character carries a lit torch into the firing chamber',
    once: true,
  },
});
```

Build triggers with `trigger`, `onFlag`, and `prompt`. Use a whole-pattern helper where one fits, because each already has the ordering right:

| You need | Helper | Section of patterns.md |
| --- | --- | --- |
| A creature that might be absent, returns, or is driven off | `creatureByTrigger` | "A creature that might be absent, returns, or arrives later" |
| A hidden cache, with its secret doors and its referee flag | `hiddenSpace` | "Hidden treasure and hidden things" |
| A count that moves on an event, such as visits | `counter` | "Roll each visit" |
| A roll the module makes on each visit, or some of the time | `scheduleFromSeed`, `builtRoll` | "Roll each visit" |
| A reminder to the referee at a place | `prompt` | "Referee prompts" |

Rules 20 to 26 of [rules-at-a-glance.md](references/rules-at-a-glance.md) are the trigger rules that cost the most to learn. Read them again now. Three of them decide the order you write triggers in:

- A chain of steps on one event is listed last step first, or one arrival runs the whole chain.
- A line the players must read before the game's own line goes on a first trigger with no consequence, and the consequences go on a second trigger on the same event.
- A once-only trigger on first arrival sets every flag value that means "not yet".

Wherever the referee must act at a particular spot, add a prompt, and tag it in your `instructions` export with the command the referee needs:

```js
prompt(
  'kiln_fire_prompt',
  areaEntered('old_kiln', 1, 'firing_chamber'),
  `Each time the party enters the firing chamber: the goblins flee from open flame. If a character carries a lit torch in, set the flag ${GOBLINS} to fled.`,
),
```

## When nobody referees

When `workspace.json` has `"referee": "none"` (ruling in `DECISIONS.md`), the game must carry everything a referee would have done. Every flag value is `setBy: 'game'`, `instructions` is empty, and no trigger is only a prompt: the lint rule `no-referee` fails the build otherwise, and the checker fails any trigger or quest it had to act as the referee for. The quest that starts play has no activation (a `start: true` entry in `SCENARIOS`), and `campaign_opening` restates its offer in a once-only journal line on first arrival. A count is `countFlag` with `increment_flag` and `flag_at_least`. Descriptions state traces, not states, so they stay true after the climax, and each change goes in a once-only journal line. The replacement for each kind of referee prompt is in [patterns.md](../adventure-format/references/patterns.md), "Building for no referee".

## Write the scenario quest

If the module gives your site a scenario, a hook, or a patron, it is a quest. "Quests from scenario text, and fees" in [patterns.md](../adventure-format/references/patterns.md) has the pattern, and the example site has one.

1. Ask the lead to add your dungeon to `SCENARIOS`, which is in `shared.mjs`. Activate the quest with `scenarioOffered(dungeonId)`, and put `scenarioOnArrival(dungeonId)` in your triggers, so a party that turns up unasked still gets it.
2. Write each objective with `objective(...)`, on something the game can detect: an area entered, an item acquired, a monster defeated, a flag set, `townEntered()` with a condition.
3. Objectives are visible unless a name would spoil a surprise. Word them by place or by task, in the imperative.
4. A quest never says the party learned something the game didn't show it. If the scenario is "find out what happened", put the answer where the party can find it, and complete the objective there.
5. Where the module says the party is hired and names no sum, the reward is `fee(kind)`, and `feeNote(kind, who)` says that the amount is the conversion's. Put the note in the `fired` text of the trigger that starts the quest, which for a site is the one `scenarioOnArrival` makes: pass it `fee` and `payer`, as in `scenarioOnArrival(D, { quest: QUEST, fee: 'community', payer: 'a village' })`, and it writes the note there. It doesn't go in level guidance, because the quest is paid in town, where no level's guidance is on screen. `FEES` in `shared.mjs` has the kinds. Where the module names a sum, pay that sum. A quest that pays ends in town.
6. The quest has a `speaker` (lint rule `offer-speaker`), and the offer doesn't name the speaker again: bxvtt 0.9.0 prints "From {speaker}" above the offer on the quest card and shows about 180 characters before "Read more", so the first 180 carry the task, the pay, and the main danger. A quest with no activation is active from the start and is shown only on that card, never in the feed.
7. The completion line says what changed for the people who asked.
8. `concludes_adventure` is false unless the brief says your site ends the adventure.

## Write the text

Follow [the adventure-text skill](../adventure-text/SKILL.md). Its house style sheet has the word lists that the lint's text rules use. The rules a builder breaks most:

- Text for players never says "you" outside a quest offer, never states a secret, never hedges, and stays true on a second visit and after the creatures are dead.
- A journal entry says "the party", records only what the party knows, and stays true whichever way the event came about.
- Text for the referee names what the referee's screen shows: the control, and the name to search for. Never an id.
- Every "by hand" instruction is one the app can carry out. Search your referee text for "by hand", "yourself", "apply", and "rule". No command wounds or heals a character, sets a monster's hit points, or sets a stance (osrlib-python issue 482). If the instruction needs one, mechanise it or write "The game can't do this" and what the referee does instead. "What the game can't do by hand" in patterns.md has the choices.
- Level guidance is one block of labelled parts, built with `guide(...)`, of 250 words or fewer. It is on the referee's screen the whole time the party is on the level, so it holds only what the referee needs wherever the party stands. "Level guidance" in [referee-text.md](../adventure-text/references/referee-text.md) fixes its six parts and their order: by hand, the players see, across the level, schedules, wandering monsters, background.
- The list of what the conversion added is not in the guidance. Label each addition where it is stated, in that feature's notes or that trigger's `fired` text, and list them all in the account. A schedule's lines go in the notes of a feature at the place the schedule governs, and a flag the referee sets at one spot goes in a prompt there.

## Tell the tools about your site

Besides its default export, a site has four named exports. None goes into the adventure. `tools/README.md` has the contract.

```js
export const flags = exportFlags(GOBLINS);
export const hidden = [];
export const instructions = [{ at: 'kiln_fire_prompt', needs: GOBLINS.set('fled') }];
export const allow = [];
```

| Export | What you put in it |
| --- | --- |
| `flags` | Every flag you declared, through `exportFlags`. The referee's guide is built from it, so a flag you leave out is one the referee never hears of. |
| `hidden` | Every cache you say is hidden. `hiddenSpace` gives you the entries. |
| `instructions` | Every instruction to the referee that needs a command, as `{ at, needs }`. `at` is the id of the trigger or feature that holds the text, or `'<dungeon>/<level>'` for a level's guidance. `needs` is the command, written with a helper. The lint checks that it can be carried out. |
| `allow` | A lint finding you accept, as `{ rule, id, reason }`, with the rule and the id as the lint printed them. Use it only when the module wants what the rule forbids. Say so in the reason and in your report. |

After a change to your flags, run `node tools/flags.mjs` and read `.build/flags.md`. It also prints a value the adventure uses that nothing exports.

## Build, lint, and validate

```sh
node tools/build.mjs --site <site> --maps
```

The build checks the site contract, validates against the server, and runs the lint. An error stops it. A warning doesn't, and each one still needs a decision. `node tools/build.mjs --rules` lists all 21 rules. Fix a finding in the code. Use `--no-lint` only to see a drawing while a finding is open, never for a build you report.

| Group | Rules | What they catch, and the fix |
| --- | --- | --- |
| Flags (errors) | `flag-underscore`, `flag-unknown`, `flag-unused` | A value with an underscore. A key or value used and not exported. A value exported and never set or tested. Declare flags with `flag`, and export them all. |
| Map (errors) | `area-name-number`, `stuck-door` | A name that starts with its key: write "Pantry (4)". A stuck door on a level with no wandering checks: a plain door, with a gate for its message. |
| Encounters (errors) | `split-group`, `reopening-encounter` | One kind of monster on several lines: one copy, rolled hit points. A stance other than `attacks` in an area of more than one cell: a one-cell area. |
| Treasure (errors) | `hidden-cache`, `cache-cell` | A cache in `hidden` that the party can walk to, or that has a `cell`: use `hiddenSpace`. A treasure with a `cell` in a larger area: drop the cell or give it its own area. |
| Triggers and quests (errors) | `journal-and-spawn`, `narrative-guidance`, `offer-speaker` | Split the trigger. Move the text to `fired`, a feature's notes, or the guidance. Give the quest a speaker. |
| Text (errors) | `machinery`, `referee-instruction` | An id or a flag key in text players read. An entry of `instructions` the referee can't carry out. |
| Text (warnings) | `text-you`, `text-hedge`, `text-machinery`, `text-fired-opening`, `text-area-name` | House style. A match isn't always a fault. Read each one and reword or leave it. |
| Monsters (warnings) | `monster-numbers`, `monster-inherits` | A copy whose numbers don't match its hit dice, or a restated creature that keeps a trait of the monster it copies without saying so. |

After the lint is clean, read your own strings as their readers will:

```sh
node tools/dump-text.mjs .build/<site>.json players
node tools/dump-text.mjs .build/<site>.json referee
```

## Run the checker

```sh
tools/heavy.sh node tools/check.mjs .build/<site>.json --no-maps
```

Your part is checked when it prints that every check passed. Then:

1. Read every `note` line. Each one is either expected, and you can say why, or a defect.
2. Match the hash the checker prints against the hash your last build printed. Build once, check once, and edit nothing in between.

What each kind of change needs afterwards:

| You changed | Run |
| --- | --- |
| Text only | `build.mjs --site <site>`, then `dump-text.mjs`. No checker run, and no new play-through: see below. |
| One trigger or quest | The same, then `check.mjs .build/<site>.json --only <id prefix>`. |
| A map, a door, an encounter, or several triggers | The build with `--maps`, then the whole check. |
| Your flags | The build, then `flags.mjs`. |
| Anything, before you report the part as done | The build and the whole check, with no edit in between. |

When a check fails, look for these first:

| The failure | The usual cause |
| --- | --- |
| A trigger did not fire | Two triggers on one event undid each other, or a condition went false before the trigger's turn. Reorder them. The checker reaches a flag through the simplest trigger that sets it. |
| An objective did not complete | Its condition needs a flag that an earlier objective's event changes. |
| An area is unreachable | A missing `open()` or `join()` between two symbols in the mask. |
| A transition leads off the map | A passage without its walled cell, or without its return leg. Use `passagePair`. |

A change to text alone doesn't make your play-through stale. You owe each changed string one reading in place, in a new slot on the new build: walk to it, or put the party there under the referee's hat with `ref do` and a `place_party` command. You owe a full play-through again, from the entrance, after a change to the map, an encounter, a treasure, a gate, or what a trigger does. Say in your report which build you played in full and which strings you read on the last one.

The checker proves that the machinery runs. Its party is level 8 with 600 hit points, so it can't tell you whether a fight is fair, what the players are shown, or whether the site is any good.

## Play your site as a player

Do this before every report. It finds what no check and no review can.

```sh
node tools/play.mjs <slot> new --party playtest/parties/standard-level-1.json <seed> --adventure .build/<site>.json
node tools/play.mjs <slot> prepare
node tools/play.mjs <slot> do '{"command_type":"enter_dungeon","dungeon_id":"<dungeon id>"}'
node tools/play.mjs <slot> light
node tools/play.mjs <slot> go n n e
node tools/play.mjs <slot> battle "attack g1 close"
node tools/play.mjs <slot> log --counts
node tools/play.mjs <slot> end
```

`tools/play/README.md` has every verb. Start your slot names with your own name, because every agent's slots share one directory.

1. Start a game on your site's build with the standard first-level party. It has the classes a real table brings, with two spell casters.
2. Run `prepare` before the party leaves town. A new party has no spell memorized, and a play without spells measures a party the module isn't for. `prepare` rests a night, prepares each caster's spells from the party file, and prints the clock and the hour the party would arrive at each site. The night moves the clock, so check that hour against what your site expects on a first visit. `sheet` prints the mode each memorized spell takes, and a `cast` order names the mode when the spell has more than one.
3. Walk in from the entrance on the players' side only. `go` stops at anything new. At each stop, read what the screen shows before you go on.
4. At each encounter, try what the text invites before you fight. `help` lists what is legal, such as `wait`, `parley`, and `evade`, and `do` sends it. Then fight one fight to the end with `battle`. The scene line "N can fight side by side here" says how wide the fight is on that cell.
5. Use `ref` verbs only where a referee must act, and open each use with `ref note`. Each one is a prompt you haven't written yet, a mechanism you could build, or a limit to state.
6. Play each order of events that your flags allow. If a thing can be done before or after another, do it both ways. `fork` copies a game at a decision, so you can take both branches.
7. Go back to town and read what the quest says.
8. Run `log --counts`. Read the new-text commands, the longest empty run, the walk and act totals, and the hat occasions.
9. Start a new slot after every rebuild, because a game keeps the adventure it started with. End your games when you finish.

Then run the checklist in [fun.md](references/fun.md) against what you saw. Fix what fails, and play again.

When something on the screen looks wrong, find out whether it is the game's, the client's, or the play tool's before you report it. Feed lines, journal entries, refusals, and descriptions are the game's words. The map, the exits line, and the `Marked on your map nearby` lines are the tool's. A feature listed on every cell of its area is what bxvtt 0.7.0 does, and the tool follows it.

## Write the account

Write `notes/<site>.md` from `notes/TEMPLATE.md`, as [site-account.md](references/site-account.md) says, from the built document and not from memory. Until someone has played your part blind, "How it played" holds your own plays and says so. The owner reads its list of additions to decide what to strike, so the list is complete or it is useless.

## Report to the lead

Send one report, in this order:

1. **What you built.** Levels and sizes, areas, encounters, caches, triggers, quests, with counts taken from the build, and the build's hash.
2. **The checker's summary**, with a reading of each note.
3. **Rulings.** Every ruling in `DECISIONS.md` that names your part or everyone, each marked applied or declined, with the reason for a decline.
4. **Departures.** Anything you did differently from the brief or a ruling, and every `allow` entry, with the reason. The lead accepts or reverses each.
5. **Additions.** Everything a reader of the module wouldn't find in it.
6. **Flags.** What changed since your last report: keys, values, and trigger ids.
7. **How it played.** What you played, by build hash and seed, the counts from `log --counts`, and what it was like, with the feed lines that show it.
8. **Defects and limits** in the helpers, the tools, the game, or the format, each with where it is, how to reproduce it, and the fix you propose.

## What done means

- [ ] Every row of the statement table is carried, and the account says how.
- [ ] The build validates, the lint has no error, and you have decided every warning.
- [ ] The checker passed on the build whose hash you report, and you can explain every note.
- [ ] You played the site as a player, in each order of events, on that build or on one that differs from it only in text, and the checklist in [fun.md](references/fun.md) holds. You read every string changed since in place.
- [ ] Every cell the party can stand on has text.
- [ ] No text for players states a secret, says "you", or is false after the site is cleared.
- [ ] Every instruction to the referee names a control the app has, or says the game can't.
- [ ] Your four exports are current, and `.build/flags.md` reads correctly.
- [ ] Every ruling for your part is applied or answered.
- [ ] `notes/<site>.md` matches the build, and its list of additions is complete.

## When a review or a playtest comes back

1. Read the report itself, in `reviews/`, not only the lead's summary of it. An audit is `reviews/<kind>-<scope>.md`, and a playtest report is `reviews/playtest-<round>-<agent>-<parts>.md`. Read every part that names your site.
2. Read the new sections of `DECISIONS.md`. Then search the whole file for each of your site's names, because a ruling can be written under a heading nobody sent you to.
3. Sort each finding: yours to fix, the game's or a tool's to report, or the genre at work. [old-school-play.md](../playtest-adventure/references/old-school-play.md) has the test: could the players have known, and could they have chosen? When the answer is yes, the owner accepts or changes it. Don't balance an encounter or raise a reward to answer it.
4. Fix the structure before the text. A site whose shape changes loses most of its polished strings.
5. Play the site again before you report, on the new build.
6. Update the account, and report what changed, what you chose not to change and why, and the checker's summary.

## If you are building the campaign layer

The campaign layer is `src/<slug>/campaign.mjs`: the town, the rumours, the patrons, rival parties, events between adventures, and the referee's guide. Its order of work is different, because most of it has no dungeon to live in. Read [campaign-layer.md](references/campaign-layer.md) and follow it. The sections of this skill on text, the exports, the build, the checker, the account, and the report still apply.

If you are a site builder, the campaign layer needs three things from you: your `flags` export, a scenario quest that uses the shared helpers, and a message whenever a flag, a value, or a trigger id of yours changes.
