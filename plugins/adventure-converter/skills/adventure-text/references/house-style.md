# House style for adventure text

Contents:

- How to use this sheet
- Person and tense
- Sentence shape
- Length limits by element
- Punctuation and layout
- Numbers and measures
- Capitals and game terms
- Spelling and the word list
- Forbidden words
- Before-and-after pairs
- Checks you can run

## How to use this sheet

Read this sheet before you write the first string of a part. Several writers work in parallel, and a referee and a table of players meet all of their text in one sitting. Text that differs from part to part in person, tense, or the way a flag is written looks like several hands, and it is all rewritten later. Every rule here names one form so that no writer has to choose.

Every example is invented. The examples use one imaginary site, an abandoned saltworks on a tidal flat.

The workspace's `DECISIONS.md` overrides this sheet. The lead records there what one module needs that this sheet doesn't cover.

## Person and tense

| Text | Person | Tense |
| --- | --- | --- |
| Area and feature descriptions, gate messages | Impersonal. No "you", no "the party". | Present |
| Journal lines, objective progress, quest completion | Third person: "the party", or a character by what they did. | Present |
| A quest offer | The patron, first person, speaking to the party as "you". | Present |
| Objective names | Imperative. | |
| Referee notes, guidance, trigger text | Second person to the referee: "you", or an imperative. | Present |
| A passage quoted from the module as in-world words | As the module has it. | As the module has it |

The reason for impersonal descriptions: a description is shown to every player and on every visit, and "you" makes it one person's single moment. The reason for "the party" in the journal: the journal is the party's record, and the app's own feed lines say "The party enters ...", so authored lines match them.

Don't use the past tense for what is in front of the party. Use it only for what the evidence shows happened before: "Someone has dragged a tank to the door."

## Sentence shape

- Write full sentences with a subject and a verb. "A boiling house, long abandoned." is a fragment. Fragments read as notes from a key.
- One idea to a sentence. Two short sentences are better than one joined with "and".
- Put the thing before its qualities: "A lead tank stands by the door, crusted white", not "Crusted white and standing by the door is a lead tank".
- Start with what is largest or nearest, and end with what invites a choice. The last sentence is the one a player acts on.
- Use the active voice. "Wet tracks cross the floor", not "The floor has been crossed by wet tracks".
- Use a concrete noun and a plain verb in place of an adjective of mood. "Eerie", "strange", "ominous", "mysterious", and "sinister" each stand where a detail should be.
- State what is there. Don't write a negative the party can't check ("nothing lives here") or an absolute it can't know ("the pumps never stop").
- Don't open two sentences in a row the same way, and don't open every area with "This room".

## Length limits by element

A player reads on a screen between moves, and the table waits while they do. The referee reads with players waiting. These are limits. Shorter is fine wherever the content fits.

The "Words" column is the limit, as a plain number, counted on words separated by spaces. The build's lint and the word counts in `dump-text.mjs` read that column, so change a limit here and nowhere else. "Sentences" is the form to aim for.

| Element | Field | Words | Sentences | Why |
| --- | --- | --- | --- | --- |
| Area name | area `name` | 4 | | It is printed inside a sentence and on the map. The count leaves out the key number or letter in brackets. No article, colon, or full stop. |
| Area description | area `description` | 60 | 2 to 4 | It is read on every visit. |
| Feature description | feature `description` | 30 | 1 or 2 | Several are listed at once. |
| Cache description | cache `description` | 20 | 1 | It names a container and a place. |
| Gate message | `refusal`, `success` | 30 | 1 or 2 | The party reads `refusal` every time it tries. |
| Journal line | `narrative.journal` | 45 | 1 to 3 | It lands in a feed among the app's own short lines. |
| Quest name | quest `name` | 5 | | It is printed before the offer on one line. |
| Quest offer | `narrative.offer` | 80 | 2 to 4 | It is speech. |
| Objective name | objective `name` | 8 | | It is a line in a list. |
| Objective progress | `narrative.progress` | 25 | 1 | |
| Quest completion | `narrative.completion` | 40 | 1 or 2 | |
| Monster display name | `display_name` | 3 | | It is printed in a list: "a ghoul and 3 salt-boilers". Its plural reads after a number. |
| Item name, valuable name | `name` | 4 | | It is printed after "takes the". |
| Referee notes, each paragraph | `referee_notes` | 80 | | The referee reads it with the party in the room. Put the needed fact in the first 120 characters: bxvtt 0.7.0 shows that much of a treasure's notes in the referee map's tooltip. |
| Level guidance | level `guidance` | 250 | | It is one paragraph, on screen the whole time the party is on the level. |
| Trigger text | `narrative.fired` | 90 | 4 or fewer | It is one paragraph in a list of many. |
| Prompt | `narrative.fired` of a trigger with no consequence and no journal line | 60 | 2 or 3 | The referee reads it as the party walks in. |

When a text won't fit its limit, it holds content that belongs in another element. Move the doorway view to a feature, the event to a journal line, and the procedure to a prompt. For level guidance, [referee-text.md](referee-text.md#level-guidance) says what belongs in it, what leaves first, and where each thing goes.

A limit can be wrong for one string, such as a campaign procedure the referee follows step by step. Accept that finding in the file's `allow` export with the reason. Don't raise the limit.

## Punctuation and layout

- Every field is plain text. Use no Markdown, no bullet characters, and no headings inside a string.
- Use no em dash and no en dash. Write a range as "1 to 3 in 6" and "areas 4 to 6".
- Use no semicolon. Write two sentences.
- Use a colon only before an inscription, a quoted sign, or a short list.
- Use no exclamation mark and no ellipsis outside quoted speech.
- Use brackets in player text only for the key number in an area name.
- Write an inscription as the party sees it. Carved or painted capitals stay capitals: `Painted on the sluice gate: SHUT AT FLOOD.`
- Put speech in double quotation marks. Limit it to one sentence unless it is a quest offer, which is all speech and takes no quotation marks.
- Use line breaks only in a feature's `referee_notes`. Level guidance and a trigger's `fired` text lose them in bxvtt 0.7.0 (bxvtt#95), so write those fields to be read as one paragraph. See [referee-text.md](referee-text.md).
- Leave one space after a full stop, and no space at the end of a string.

## Numbers and measures

**In player text**

- Spell out one to twelve. Use numerals from 13 up.
- Give a distance or a size only when it matters to a choice, and as the eye judges it: "about thirty feet across", "a yard wide", "as high as a door". The map already shows a room's size.
- Count things only when the party can count them at a glance: "six lead tanks". Use "a dozen", "scores of", or "a heap of" for more.
- Never give a number the rules own: hit points, armour class, Hit Dice, a bonus, a save, a chance in six. The players don't have them and the app doesn't show them.
- A price that a person states aloud is in-world: `"Two silver pieces a head to cross."` Write the coin in full.
- Never state what a container holds before it is opened. Put contents in the cache's coin, valuable, and item fields.
- Give time as the party would: "since first light", "an hour's walk". Don't write turns or rounds in player text.

**In referee text**

- Use numerals for everything the referee rolls or counts: "3 stirges", "2 in 6", "1d6", "every 2 turns".
- Write a chance as "2 in 6" or "30%", as the module gives it. Write a range as "1 to 3 in 6".
- Write dice as the rules do: "1d6", "2d4+1".
- Write "hit points" in full in a sentence: "the ghoul with 11 hit points". "HD" may stay in a statistic line copied from the rules.
- Write coins as "gp", "sp", and "cp" after a numeral: "35 sp".
- Give time in turns and rounds, and say the real time once if it helps: "6 turns (an hour)".
- Refer to a keyed place as "area 4". Never write a bare "4" or "room 4".
- If the module isn't B/X, give the converted B/X number, and say once in the notes that it is converted. [../../adventure-format/references/rule-systems.md](../../adventure-format/references/rule-systems.md) says how.

## Capitals and game terms

Use the game's words as B/X uses them, whatever the module calls them.

| Write | Not |
| --- | --- |
| referee | GM, DM, judge, game master |
| party | group, team, adventurers (for the players' characters) |
| turn (10 minutes), round (10 seconds) | minute counts, "a few moments" for a rules interval |
| hit points, armour class | HP, AC in a sentence, health, defence |
| marching order, caller | formation, leader |
| saving throw, "save versus poison" | check, resistance roll |
| level (of a character or a dungeon) | tier, floor (for a dungeon level in referee text) |

- Game terms take no capital: referee, party, hit points, fighter, magic-user, ghoul, sleep, read magic, sword +1, potion of healing. Capitalise only "Hit Dice", the alignments (Lawful, Neutral, Chaotic), and proper names.
- Monster names and class names are lower case in every field, including display names. The app adds a capital where a sentence starts.
- A proper noun from the module keeps the module's capitals. Record it in the word list.
- An area name is in sentence case: "Brine cistern (4)". A capital on a later word makes bxvtt 0.7.0 treat the name as a proper name and print it unchanged, which is right for "Tamsel's Rest" and wrong for "Brine Cistern".
- Sentence case for quest names, objective names, item names, and guidance labels.
- Write a control's label exactly as the referee's panel prints it, capitals included, with no quotation marks: "use Spawn monsters". Write a flag key and value bare: "set the flag saltworks.tide to high". Quotation marks invite the referee to type them.

## Spelling and the word list

- Follow the module's variety of English (armour or armor, grey or gray) unless `RUN.md` records another choice. Use one variety in every field.
- Game terms follow the app's own spelling, so that authored text matches the app's lines. bxvtt 0.7.0 prints "armour class".
- `notes/word-list.md` has one row for every proper noun, every creature, and every recurring thing. Its columns are the thing, the word we use, the forms we don't ("Not"), and a note for the article, the plural, or the reason. Use the word in the second column everywhere. Add a row before you use a new term. The content designer owns the file.
- Where the module spells a creature differently from the display name the game shows, use the game's form in every field, including text adapted from the module.
- One thing has one name. If the notes call a place "the tally office", the quest doesn't call it "the counting room".

## Forbidden words

**In text players read**

| Word or form | Why | Use instead |
| --- | --- | --- |
| you, your (outside a patron's offer or quoted speech) | A description is not one person's moment. | Impersonal description, or "the party" |
| seems, appears, looks like, what might be, as if | A hedge tells players the narration knows better. | State what is seen. |
| suddenly, as you enter, at your approach | It narrates a moment that repeats on every visit. | Describe the place. Put events in a journal line. |
| never, always, forever, endless | The party can't know it, and it may stop being true. | The present state: "The pumps are running." |
| feel, feels, feeling, sense of, uneasy, dread | It tells players what their characters feel. | The thing that would cause the feeling |
| obviously, clearly, of course | It tells players what to conclude. | The evidence |
| strange, eerie, ominous, mysterious, sinister, weird | A vague word stands in for a detail. | The detail |
| referee, flag, trigger, encounter, the game, an id, a flag key, a key number in a sentence | It names the machinery. | Nothing. Cut it. A real flag on a pole or a crossbow's trigger is fine. |
| hit points, armour class, Hit Dice, "in 6", a bonus | Players don't have the number. | What the party perceives |
| A living creature's name in an area or feature description | It outlives the creature. | Its traces, or a journal line |
| will, would (of a creature) | It says what a monster will do. | A referee note |

**In text the referee reads**

| Word or form | Why | Use instead |
| --- | --- | --- |
| the engine, the checker, the build, the conversion team | The referee doesn't know these. | "the game" |
| An id (`false_boiler_02`, a trigger id, an item id) | The referee can't search for it. | The name the panel shows |
| A quoted flag value | The referee types the quotation marks. | A bare value |
| by hand, apply it yourself (for damage, healing, a changed roll, a monster's hit points) | The panel can't do it. | Say the game can't apply it, and say what the referee can do. |
| as needed, as appropriate, use your judgement (alone) | It doesn't say what to decide. | The choice, and what each answer does |
| true, false, wrong (of a rumour or a claim, unless the module marks it) | It gives a ruling the module doesn't give. | "The module's key agrees with it" or "contradicts it", with the fact |
| the above, see below, as noted | Fields are shown apart from each other. | Name the place: "the notes on the sluice gate" |
| A bare area number | It is hard to parse in a sentence. | "area 4" |

**In every field:** em dashes, en dashes, semicolons, Markdown, and a second name for a thing in the word list.

## Before-and-after pairs

Each pair shows one rule. The "before" is the kind of first draft that the rule exists to catch.

**A key paraphrased, against a description.**

- Before: "Boiling house. Contains six salt pans and the remains of the workers' belongings. Exits north and east."
- After: "Six iron pans, each as wide as a cart, stand over cold brick hearths. Salt lies in drifts against the walls, and a coat still hangs on a peg by the north door."

**A moment, against a place.**

- Before: "As you step onto the causeway, gulls burst up from the mud."
- After: "The causeway is a yard wide and slick with weed. Grey mud lies on both sides, pocked with the prints of birds."

**A feeling, against a perception.**

- Before: "An uneasy silence fills the pump room."
- After: "The pump room is cold and still. Water drips somewhere behind the far wall."

**A vague word, against the detail.**

- Before: "Strange marks cover the cistern's rim."
- After: "The cistern's rim is scored with tally marks in fives, hundreds of them, and the newest are bright in the lead."

**A creature in a description, against its traces.**

- Before: "Three stirges cling to the drying racks."
- After: "Dark droppings spatter the boards under the drying racks, and the laths above are scored by claws."

**A hedge that gives a disguise away, against a plain statement.**

- Before: "Figures in salt-crusted sacking, who seem to be workers, tend the nearest pan."
- After: "Salt-boilers in crusted sacking tend the nearest pan. They wear good boots."

**A signpost, against a clue.**

- Before: "Something about the shelves suggests a hidden door."
- After: "The floor in front of the shelves is scraped in a quarter circle."

**A feature that repeats its area, against one that adds.**

- Before, area: "A lead tank stands in the middle of the room." Feature: "A lead tank stands in the middle of the room."
- After, area: "Brick walls sweat under a low vaulted roof, and the floor slopes to a drain." Feature: "A lead tank stands in the middle of the room, and its lid is roped down."

**A journal line that knows too much, against the party's record.**

- Before: "The party defeats Orrin Vance, the smugglers' captain, who has been using the saltworks to land contraband for a year."
- After: "The tall salt-boiler is down. Under the sacking he wears a ship captain's coat."

**A journal line true one way, against one true either way.**

- Before: "The ghoul lies dead beside the pump." (The trigger also fires when the ghoul is turned and flees.)
- After: "The ghoul is gone from the pump room. Its nest of sailcloth is still warm."

**An offer about the patron, against the patron speaking.**

- Before: "The harbour reeve wants the party to recover a ledger from the saltworks."
- After: "I am the harbour reeve. The saltworks' tally ledger belongs to the Crown, and I want it back before the spring assize."

**An objective by monster, against one by place.**

- Before: "Kill the ghoul in the pump room"
- After: "Clear the pump room"

**A completion that claims too much, against what changed.**

- Before: "The reeve pays the party handsomely, and the party now understands the smugglers' whole scheme."
- After: "The reeve turns the ledger's pages and stops at the last one. The spring assize will have names to read."

**A name read alone, against a name read in the feed's sentence.**

- Before: "4. Brine Cistern", which prints as "The party enters 4. Brine Cistern."
- After: "Brine cistern (4)", which prints as "The party enters the brine cistern (4)."

**A gate message that assumes a state, against one that holds in every state.**

- Before, `success`: "The salt-boilers haul the sluice open." (The gate also opens after they are dead.)
- After, `success`: "The sluice gate grinds up in its frame."

**A referee note that gives the reason first, against the action first.**

- Before: "Because the robbers have been posing as the crew since the autumn and fear discovery, if the party asks about the ledger they may become hostile, in which case more of them could arrive."
- After: "If the party asks about the ledger, the three here attack. Bring the two from area 5 with Spawn monsters: search for Robber of the saltworks. The players see all of them as salt-boilers."

**An instruction the panel can't carry out, against an honest one.**

- Before: "A character who falls into the brine takes 1d6 damage. Apply it by hand."
- After: "The module has a character who falls into the brine take 1d6 damage. The game can't apply this. Describe the fall, and count it against the character if the fight that follows is close."

## Checks you can run

This sheet is the authority, and the build's lint checks part of it. `node tools/build.mjs` runs the lint on every build, and `node tools/build.mjs --rules` lists its rules. The word lists are `STYLE` in `tools/lint.mjs`. When the sheet and `STYLE` differ, the sheet wins: change the lint in the workspace, and record the change in `postmortem/toolkit-changes.md`.

| Lint rule | What it checks from this sheet |
| --- | --- |
| `text-you` (warning) | "you" or "your" in text players read, outside an `offer`. |
| `text-hedge` (warning) | "seems", "appears", "looks like", "what might be", "as if" in text players read. |
| `text-machinery` (warning) | "referee", "flag", "trigger", "encounter", or "the game" in text players read. "The engine", "the checker", "the build", "the conversion team", a quoted flag value, or an id in referee text. |
| `text-fired-opening` (warning) | A trigger's `fired` text that doesn't open with "When", "While", "Each time", or "Set the flag". |
| `text-area-name` (warning) | An area name that starts with an article or a verb, has a colon, or ends with a full stop. |
| `machinery` (error) | An id or a flag key in text players read. |
| `area-name-number` (error) | An area name that starts with its key number. |
| `flag-underscore` (error) | An underscore in a flag value. |
| `narrative-guidance` (error) | Text in a trigger's or a quest's `narrative.guidance`, which nobody reads. |
| `offer-speaker` (error) | A quest with an offer and no speaker. |

A warning isn't always a fault. "You" is right inside quoted speech, and "appears" is right for a light that appears. Read each one in its string. To accept one, add it to the site's `allow` export with a reason, so the next reader knows it was judged.

The lint doesn't check the rest of this sheet. Read both dumps (`node tools/dump-text.mjs <file> players`, then `referee`) for these:

- Moments, absolutes, feelings, conclusions, and vague words in text players read.
- A creature's display name in its own area's description or in a feature's description.
- A number the rules own in text players read.
- A feature description that repeats its area's sentence.
- A string over its length limit.
- "By hand", "as needed", "see above", "hp", and a bare area number in referee text.
- A ruling of true or false that the module doesn't give.
- A form in the "Not" column of `notes/word-list.md`.
- An area name that is a proper name or starts with a possessive. The dump's "in the feed's sentence" line prints a plain sentence for every name, and bxvtt 0.7.0 prints a name whose last word is capitalised with no article and no change.
- Dashes and semicolons, which this search finds by their bytes:

```sh
node tools/dump-text.mjs <file> | grep -n -e $'\xe2\x80\x94' -e $'\xe2\x80\x93' -e ';'
```
