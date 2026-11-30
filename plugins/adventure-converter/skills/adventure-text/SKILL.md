---
name: adventure-text
description: Writes and reviews the text of an adventure converted into the osrlib adventure format. Covers what players read (area names and descriptions, feature descriptions, journal lines, quest text, gate messages, monster display names) and what the referee reads (referee notes, level guidance, trigger text, prompts), with the moment each string is read, what belongs in each, length limits, clue wording, and a house style that makes several writers read as one. Use when a builder is about to write any string in a site or campaign module, and when a content designer reviews every string of a built adventure for leaked secrets, stale or misplaced text, referee instructions that can't be followed, and differences between writers.
---

# Adventure text

A converted adventure is read by two audiences who must never see each other's text at the wrong moment. This skill says what to write in each text field, and how to review every string after a build.

Two readers use this skill:

- **A builder** who is about to write text in `src/<slug>/sites/<site>.mjs` or `src/<slug>/campaign.mjs`. Read to the end of "Write the text of a part".
- **A content designer** who built nothing and reviews every string. Read all of it, then follow "Review every string".

## References

- [references/house-style.md](references/house-style.md): tense, person, sentence shape, length limits, punctuation, numbers, capitals, forbidden words, and before-and-after pairs. Read it before you write or judge a single string.
- [references/referee-text.md](references/referee-text.md): how to write referee notes, level guidance, trigger text, and prompts. Read it before you write or review anything the referee reads.
- [../adventure-format/references/who-reads-what.md](../adventure-format/references/who-reads-what.md): every text field, who sees it in bxvtt, and what to check in another app. Read it before your first string, and again whenever you are unsure whether players can see a field.
- [../adventure-format/references/patterns.md](../adventure-format/references/patterns.md): the mechanisms behind clues, hidden caches, referee prompts, and quests. Read it when a secret needs a clue or the referee needs a prompt. It has the mechanism, and this skill has the wording.
- [../adventure-format/references/rule-systems.md](../adventure-format/references/rule-systems.md): read it when the module isn't B/X. The adventure runs under B/X rules, so referee text uses B/X terms and numbers, not the module's. The workspace's `ref/RULE-SYSTEM.md` has the table for this module.

The workspace's `DECISIONS.md` overrides this skill wherever the two differ. The lead's rulings for one module go there.

## Who reads the text

**The players** read on their own screens while they play. They see what their characters perceive, the party's journal, and the party's quests. They decide what to do from that text alone.

**The referee** reads on a second screen while the players wait. The referee has seconds, not minutes, and may never have read the module.

Two cases decide most rules in this skill:

- **A referee who reads only what the screen shows at that moment.** Anything the referee must do has to appear where and when they must do it.
- **One person who plays and referees.** That person reads referee text between moves. A referee line about one place must not give away another place.

Ask the lead which tables the owner expects (a prepared referee, a referee who reads only the screen, or none). The answer is in `RUN.md`. When it is "none" or "the screen only", every fact of the story that the module tells the referee has to reach the players through something they find.

## When each string is read

These timings were observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. The full table, with other apps, is in [who-reads-what.md](../adventure-format/references/who-reads-what.md). Run `node tools/probe.mjs` to see which engine behaviours still hold.

| String | Reader | When it is read |
| --- | --- | --- |
| Area `name` | Players | Inside a sentence the app writes: "The party enters the brine cistern (4)." |
| Area `description` | Players | On entering the area, and again on every visit. If the creatures there attack at once, the fight has already started. It never changes. |
| Feature `description`, feature has a `cell` | Players | Once that cell is in the party's light, which can be from the doorway, before the party steps in. Light stops at walls, shut doors, and undiscovered secret doors (probe `feature-sight`). It never changes. |
| Feature `description`, no `cell` | Players | Once the party is inside the feature's area. bxvtt 0.7.0 then lists every feature of the area on every cell of it, whether or not the feature has a cell. |
| A hidden cache's `description` | Players | Only after the party finds the hidden place, so it can say what the thing is. |
| Gate `refusal` and `success` | Players | When the party tries a gated door or passage. |
| Trigger `narrative.journal` | Players | In the feed, directly after the app's own line for the event, and in the journal afterwards. |
| Quest `name` and `offer` | Players | As one feed line: "New quest: name. offer". The `speaker` isn't shown there (bxvtt#108). |
| Objective `name` and `progress`, quest `completion` | Players | In the quest list and the feed. A hidden objective isn't sent to players until it is revealed or completed. |
| Monster `display_name`, `display_name_plural` | Players | In the encounter line: "The party meets 3 salt-boilers." |
| Feature `referee_notes` | Referee | While the party is in that area, and in the adventure key. Line breaks are kept. |
| Level `guidance` | Referee | While the party is on that level, as one paragraph (bxvtt#95). |
| Trigger `narrative.fired` | Referee | At all times in the list of triggers, before it fires and after, and in the referee's feed when it fires. One paragraph. |
| Monster `name` and `intro` | Referee | In the referee's panel. `name` is what the referee searches for to bring the monster in. |

Four consequences follow. Text written without them gets rewritten:

- **An area description is not the first thing a player reads about a room.** What the party sees from the doorway goes in a feature with a `cell`.
- **No description ever updates.** Anything that can die, leave, burn, flood, or be taken makes a description false later.
- **No authored string is read alone.** A name sits inside the app's sentence, and a journal line follows the app's line. Read each one in place.
- **An id can reach the players.** A sprung trap's feed line prints the id of the trap's area as words (bxvtt#100).

## The bar

Write the text that a good published adventure for a virtual tabletop would carry. A module's key is written to a referee, who turns it into speech at the table. Here there may be no such referee, so your text is the speech.

A paraphrased key fails. "This room holds brine tanks and three giant rats" is a key. The players need a picture and a reason to choose:

> Six lead tanks stand in two rows, crusted white to the rim. The crust on the nearest is broken, and wet tracks lead from it into the dark between the rows.

Test each player-facing string three ways:

1. **Picture.** Could a player draw the place, or say what the thing is?
2. **Decision.** Does it give the party something to choose (enter, search, wait, talk, leave)? Not every string does, but every room with a danger or a secret needs one that does.
3. **Quote.** Would a player repeat a phrase from it at the table? If the string would fit any room in any adventure, replace the vague part with the module's own detail.

A string that passes says what the module says. It adds no treasure, monster, mechanic, or fact about the world. What may be added is in "Secrets and clues".

## What goes in each element

Lengths are limits, not targets. The full limits and the reasons are in [house-style.md](references/house-style.md).

| Element | It holds | Length |
| --- | --- | --- |
| Area name | A place a player can say, which reads inside "The party enters the ___." | 1 to 4 words, key number after in brackets |
| Area description | The room at leisure: its shape, surfaces, exits, smell, sound. No creature. Nothing that can change. | 2 to 4 sentences |
| Doorway feature (has a `cell`) | What the party sees from outside, worded to stay true after a fight. | 1 or 2 sentences |
| Other feature | One thing in the room that a party might examine or use, with one detail the area description doesn't give. | 1 or 2 sentences |
| Cache | The container and where it is. Never its contents. A hidden cache may say what the finder uncovers. | 1 sentence |
| Gate message | `refusal`: what stops the party, as seen. `success`: what gives way. | 1 or 2 sentences each |
| Journal line | Something that happened, as the party knows it. | 1 to 3 sentences |
| Quest offer | The patron speaking, naming themself, saying what they want and why. | 2 to 4 sentences |
| Objective name | An imperative, named by place and not by monster. | 3 to 8 words |
| Objective progress | What the party now has or knows. | 1 sentence |
| Quest completion | What changed for the people who asked. | 1 or 2 sentences |
| Display name | What the creature looks like to the party. | 1 to 3 words |
| Referee notes | What is here and what to do about it, most needed first. | Paragraphs of 80 words or fewer |
| Level guidance | Only what the referee needs wherever the party stands on the level: what to do by hand, what the players see, rules across the level, one sentence for each schedule, wandering monsters, background. No fee note, no list of additions, nothing about one room. | Labelled parts, 250 words or fewer |
| Prompt (a trigger's `fired`) | What to do now at this spot, and which flag to set. | 2 or 3 sentences |

### Area names

Read every name inside "The party enters the ___." bxvtt 0.7.0 adds "the" and lowers the first letter unless the name looks like a proper name (bxvtt#99). A name that begins with a key number, an article, a verb, a section heading from the module, or a possessive proper noun reads badly there. The players' dump prints each area name inside that sentence, and the build's lint warns about the first three (`area-name-number`, `text-area-name`).

- Write "Brine cistern (4)", not "4. Brine cistern". The referee still matches the number to the book.
- Write no article, no colon, and no full stop: "Pump room", not "The pump room". The app adds the article.
- Name the place, never the occupant's role or the secret: "Pump room", not "The watchman's post".
- Give every cell the party can stand in an area with a name and a sentence, including paths and passages. A cell outside every area has no text at all.
- Give two different places different names, across the whole adventure.

### Area descriptions

Describe the place, not a moment. A living creature never appears in one, because the encounter line names it and the description outlives it. State nothing as permanent that the party can end, and use no "never" or "always" that the party can't know.

If a room's danger or interest can be seen from outside, it does not go here. It goes in a doorway feature.

### Feature descriptions

A doorway feature needs a `cell` near the middle of its room or on the cell the party sees first. Word it so that it is true before the fight and after:

- Before and after: "Dark droppings spatter the drying racks, and the laths above them are scored by claws."
- True only before: "Three stirges cling to the drying racks."

Show a creature the party can see before a fight in one of two ways: a doorway feature that describes its lasting traces, or a once-only journal line on the approach that says what the party sees at that moment. A journal line is an event, so it may show a living creature.

A feature that exists to carry referee notes still gets one visible detail that the area description doesn't have. Never restate the area's sentence. If you have no second detail from the module, shorten the area description and let the feature carry that detail.

bxvtt 0.7.0 lists a feature on every cell of its own area, even when the feature has a cell. If the party must find or act on a thing at one spot, cut a one-cell area for it, so the text says where it is.

### Journal lines

A journal line is the party's own record. It follows these rules:

- It records only what the party knows. It gives no name the party hasn't heard, no motive, and no future.
- It stays true whichever way its trigger fired. A trigger on a creature's defeat also fires when the creature flees or is turned. "The ogre lies dead across the sluice" fails for an ogre that fled.
- It reads correctly after the app's own line. After "A monster dies." a line that has the creature bow and walk away is wrong.
- It is where a discovery is told: what is under the disguise, whose mark is on the crate, what the opened strongbox holds besides coin.

A trigger's journal line is written after the lines its consequences cause (osrlib 2.13.0, probe `trigger-order`). When a line must come first, [patterns.md](../adventure-format/references/patterns.md) shows how to split the trigger.

### Quest text

The offer is the patron speaking in the first person. bxvtt 0.9.0 prints "From {speaker}" above the offer on the Journal's quest card, so the patron doesn't name themself again, and it shows about 180 characters before "Read more", so the task, the pay, and the main danger come first. (At 0.7.0 the speaker was never shown, and this rule said to name the patron in the first sentence.) The feed's "New quest: name. offer" line still has no speaker, and a quest with no activation never reaches the feed at all:

> The saltworks' tally ledger is the Crown's. Bring it to me from the tally office for 50 gp, and tell me who has been lighting fires out there.

Objective names are imperatives named by place: "Search the tally office", not "Kill the false salt-boilers". A name by place can be visible from the start without spoiling anything, and players can then see how far along they are. Hide an objective only when every honest name would give the secret away.

Progress and completion lines say "the party". A completion line claims nothing the game didn't do or show. It mentions payment only if the quest pays, and it never says the party learned something that no string showed them. Two lines that fire on the same event must not say the same thing.

### Display names

A display name is what the creature looks like. One kind of creature has one display name across every part of the adventure. A disguised creature's display name keeps the disguise. Its referee-side `name` differs from every built-in monster's name, so the referee can search for it: "Robber of the saltworks". See "Secrets and clues".

### What the referee reads

See [referee-text.md](references/referee-text.md). In short: say what to do now and then why, name each thing by the name the referee can search for, open a trigger's text with its condition, and never ask for something the referee's panel can't do. Its section on level guidance says what goes in that one block, in what order, and where everything else goes when it runs over 250 words.

## Describe what the party perceives

Player text states what can be seen, heard, smelled, or touched from where the party stands. It never says what the party does, feels, thinks, or concludes. The players decide those.

| Don't write | Write |
| --- | --- |
| "You creep along the causeway, uneasy." | "The causeway is a yard wide, slick with weed, with grey mud on both sides." |
| "A feeling of dread hangs over the pump room." | "The pump room is cold. Something drips, slowly, behind the far wall." |
| "The shelves obviously hide a door." | "The floor in front of the shelves is scraped in a quarter circle." |
| "The stirges will attack if disturbed." | Nothing in player text. This is a referee note. |

Use no hedge such as "seems", "appears", or "what looks like". A hedge tells the players that the narration knows better. Say what is seen as fact.

## Write in the module's voice without its sentences

Players should hear the author they bought. Take from the module its nouns, its particular details, its register (dry, lurid, comic, grim), and its spelling. Don't take its sentences.

1. Read the module's passage for the place. List its concrete details: materials, colours, objects, sounds, proper names.
2. Close the passage. Write the string from the list, in the house style, for a player standing in the place.
3. Compare. If more than a few consecutive words match the module, rewrite.

Two reasons. A key sentence is addressed to a referee and usually mixes what is visible with what is secret. And the module is someone's commercial work, which the workspace may hold but a shared result may not reproduce.

The exception is text that exists in the game world in exact words: an inscription, a riddle, a rumour as people repeat it. `RUN.md` records whether the result might be shared. If it might, quote nothing, and write the inscription or rumour afresh with the same content. If it stays private, you may use those words exactly. Mark each quoted string in the part's account in `notes/`, so a reviewer doesn't restyle the author's words.

Use one spelling and one form for every proper noun, creature, and recurring thing. `notes/word-list.md` holds them, one row each: the thing, the word we use, the forms we don't, and a note. The content designer owns the file. Before anyone writes, the designer or the pilot's builder searches `ref/module-text.txt` for each name's variants, chooses one, and fills in the rows. If you need a term that isn't there, add a row before you use it. Don't choose alone. Where the module's spelling of a creature differs from the display name the game shows, use the game's.

## Never name the machinery

Text that players read stays inside the game world. It never contains:

- A flag, a trigger, an id, an encounter as a rules term, or the words "the game".
- The referee, or advice to anyone.
- A number the rules own: hit points, armour class, Hit Dice, a chance in six, a save. A price a person states aloud is fine.
- A key number in a sentence. The number lives only in the area name's brackets.

`node tools/build.mjs` fails on an id or a flag key in player text (the rule `machinery`) and warns about the words above (`text-machinery`). It can't see a number the rules own. A real flag on a pole or the trigger of a crossbow also draws the warning: accept it in the site's `allow` export with a reason.

## Secrets and clues

A secret is anything the module tells the referee and hides from the players: a disguise, a hidden room, a trap, a false patron, what a thing really is. Write each one down before you write its text, in three columns:

| Secret | What a player can notice beforehand | What reveals it | Which line tells the players afterwards |
| --- | --- | --- | --- |
| The salt-boilers are robbers | They wear good boots under the sacking. | Defeating one, or finding the real crew. | A journal line on first defeat. |

An empty second column is a secret nobody finds. An empty fourth is a secret the players never learn they met.

Rules for the wording:

- **State a disguise as fact, in the same word, in every string.** If the display name says "salt-boiler" and a gate message says "the salt-boilers", a description that says "figures in sacking" gives the disguise away by avoiding the word.
- **Give each secret one physical clue.** It is a detail a player can notice and act on, not a signpost. "The floor in front of the shelves is scraped in a quarter circle" is a clue. "Something about the shelves seems wrong" is a signpost and a hedge.
- **A clue states only what the module states or plainly implies.** It is found by doing something (opening, searching, defeating, arriving), not handed over on walking in. List every one in your report as an addition, so the owner can strike it.
- **Don't soften a description until it reads as if nothing is there.** Fear of leaking produces text that hides the adventure. Guard the secret, and show the clue.
- **Tell the referee what the players see and what to search for.** "The players see these six as salt-boilers. To bring in more, search for Robber of the saltworks" belongs in the level guidance. A referee who searches for the true kind gets the built-in monster, which shows the players its true name.

The mechanisms (a hidden cell, a referee flag that makes a find certain, a trigger on defeat) are in [patterns.md](../adventure-format/references/patterns.md).

## Write the text of a part

Follow these steps as a builder. Text written before step 3 is usually rewritten.

1. Read [house-style.md](references/house-style.md), [referee-text.md](references/referee-text.md), `notes/word-list.md`, and the text rulings in `DECISIONS.md`.
2. Write the secrets table above for your part.
3. Sort every sentence the module gives about a place by when a player or the referee should read it: from the doorway, at leisure, on finding something, when something happens, or for the referee only. That decides the field.
4. Name every area and read each name inside "The party enters the ___." Name every creature copy and read it inside "The party meets a ___." and "The party meets 3 ___."
5. Write player text first, then referee text. Referee text refers to what the players see, so it comes second.
6. Build your part and read it as the two audiences do. The build's lint prints five warnings taken from the house style (`text-you`, `text-hedge`, `text-machinery`, `text-fired-opening`, `text-area-name`). Clear each one, or accept it in the site's `allow` export with a reason.

   ```sh
   node tools/build.mjs --site saltworks --maps
   node tools/dump-text.mjs .build/saltworks.json players
   node tools/dump-text.mjs .build/saltworks.json referee
   ```

   `--maps` lists the cells in no area. Each one the party can stand in needs a name and a sentence.

7. Walk a party through the part with `node tools/play.mjs` (its verbs are in `tools/play/README.md`). Stand at each room's open door and read what `look` lists under "Marked on your map nearby". Step in and read the scene. Fight, and read the feed in order. Read `journal`. Fix any line that is false at one of those moments, and any cell that prints "A passage."
8. Report each addition (a clue, a scenery area, a discovery line) so the owner can strike it.

## Text for an adventure with no referee

When `workspace.json` has `"referee": "none"`, a string has one reader, who plays and has no one to ask. The usual risk of a clue (it gives a secret away) is reversed: the larger risk is a fact that arrives late or never. Anything the module tells a referee to say, rule on, or remember (a chance, what a creature will do, what a count means, a hazard's cause and what stops it) must be a sight, a sound, a journal line, or the quest, on a screen that is open without a click before the moment it matters. A hazard needs its cause in a description before it fires, because the app's own line names none, and a journal line when it stops. A count needs every counted thing marked in the scenery of its room, and a journal line on it must be true in every order of play. Referee text is a record: review it for accuracy and length only, and grep it for "ruling", "sheet", and "owner's".

## Review every string

Follow these steps as the content designer. You report findings and edit nothing, because a finding with a located quote and a rewrite reaches the builder unchanged, and an edit by a second hand in a builder's file collides with the builder's next round.

Review the pilot part before the other builders start. What you find there becomes rules in `BRIEF.md`, and that is cheaper than restyling every part afterwards.

You may run `build.mjs`, `dump-text.mjs`, `flags.mjs`, and `probe.mjs` freely. Run `play.mjs` and `check.mjs` only with the lead's leave.

1. **Read the rules.** This skill and its references, `BRIEF.md`, `DECISIONS.md`, and `notes/word-list.md`. Don't open the module or the source files yet.
2. **Read as a player, once, cold.** Run the players' dump into your scratch directory and read all of it before anything else. You can only do this once. Each line is one string after a bracketed label: the part, then the place or the id, then the field. Add `--site <name>` to read one part of a full build.

   ```sh
   node tools/dump-text.mjs <slug>.json players > scratch/<agent>/players-1.txt
   ```

   For each part, write one line: what you think is going on there.
3. **Read as the referee.** Run `node tools/dump-text.mjs <slug>.json referee > scratch/<agent>/referee-1.txt` and read all of it. Compare each part with the line you wrote. If you guessed a secret, find the string that told you: that is a leak. If you missed a fact the players are meant to discover, note that nothing shows it. Fill in the secrets table for every part.
4. **Read the players' text again in the order of play**: quest offer, arrival, each area with its features, gate messages, display names, journal lines, progress and completion. Ask of each string:
   - Does it tell me something my character can't perceive?
   - Is it true on a second visit, and after the creatures here are dead?
   - Is it true whichever way the event came about?
   - Is the narrator talking to me, or to the referee?
   - Does it avoid a word that the strings around it use?
5. **Read names in place.** The dump prints each area name a second time on a line labelled "name, in the feed's sentence". Read every one. The tool's sentence is plain: bxvtt 0.7.0 prints a name whose last word is capitalised with no article and no change, so read a proper name that way. Then read every display name in "The party meets a ___." and "The party meets 3 ___.", every item name in "takes the ___.", and every quest in "New quest: name. offer".
6. **Scan mechanically.** Run `node tools/build.mjs` and read its `text-` warnings and each site's `allow` export. The lint covers five rules of the house style. [house-style.md](references/house-style.md) lists what it leaves to you. Search the two dumps for every form in the "Not" column of the word list. Run `node tools/build.mjs --maps` and note the cells in no area that the party can stand in.
7. **Read the feed.** With the lead's leave, walk a party into each part with `node tools/play.mjs` and read authored and generated lines together: at a room's open door, on entry, through a fight, and in `journal`. This finds text that contradicts what just happened. Without leave, read each journal line beside its trigger's "when" and "then" lines in the referee's dump, and say in the report that you didn't read the feed.
8. **Read as a referee who has never seen the module.** For each part, read the guidance, then the notes in key order, then that part's trigger texts. For every instruction ask: where is the control, what do I search for, what exactly do I type, and can the panel do it? Run `node tools/flags.mjs` and read `.build/flags.md` beside the text: every flag, its values, and who sets each. A value or a ruling that the text states differently is a finding.
9. **Read the module last.** For each part, compare the voice and look for copied sentences and for facts in player text that the module doesn't state.
10. **Compare the parts.** List each difference a reader would notice between writers, and for each one name the form you choose. Write these as rules.
11. **Write the report** to the file your message names, or to `reviews/content-design-<scope>.md`, such as `reviews/content-design-pilot.md` or `reviews/content-design-all.md`.

### The report

Use five headings, most serious first: leaks, text in the wrong voice or place, referee usability, writing quality, consistency across parts. Under each, number the findings. Each finding has four things: the location exactly as the dump labels it, the quoted text, what is wrong, and the rewrite.

```markdown
**1.2 A description narrates a moment.** `[saltworks: saltworks/1/drying_loft description]`

> "Three stirges cling to the racks and take wing as you enter."

The stirges take wing on every visit, including after they are dead, and the line addresses "you". Rewrite: "Racks of grey laths fill the loft from floor to rafters. Dark droppings spatter the boards beneath them."

For the lead: the party now has no warning of the stirges. A doorway feature on the loft's middle cell could carry one.
```

Make every rewrite faithful to the facts. When a fix needs a decision about content or mechanism, say so under "For the lead" and stop. Add three short lists at the end:

- **Read and found safe:** the secrets you tested that held. A builder who sees this doesn't soften them further.
- **Each part's text in two sentences.**
- **What you read in full, what you sampled, and which display facts you checked** in the app or with the play tool, and which you took on trust.

### The re-check

After the builders apply the review, check their work once.

1. Dump both sides again to `players-2.txt` and `referee-2.txt`, and compare with the first dumps:

   ```sh
   diff scratch/<agent>/players-1.txt scratch/<agent>/players-2.txt
   ```

2. Mark each finding closed, declined by a ruling in `DECISIONS.md`, or still open.
3. Read every changed or new string with the questions in step 4. Text written during a fix round repeats old faults, most often a creature in a description and a journal line that knows too much.
4. Update the secrets table. Check that a secret you reported as leaking hasn't been fixed into one that nobody can find.
5. Write the result to a second file with `-pass-2` in its name, such as `reviews/content-design-all-pass-2.md`: the counts, the open findings, and any new ones.

Review again after the first blind play round, with the playtest reports beside you. Play shows what a static read can't: which clues were found, which lines the players quoted, and which were contradicted by the game.
