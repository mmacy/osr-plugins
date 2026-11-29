# Writing for the referee

Contents:

- What the referee has in front of them
- What to do now, then why
- Name the thing and the control
- Flags
- Feature notes
- Level guidance that survives as one paragraph
- Trigger text opens with its condition
- Prompts
- Leave other places' secrets out
- Say whose rule it is
- Don't ask for what the referee can't do
- Checks before you finish

Read this before you write or review a feature's `referee_notes`, a level's `guidance`, or a trigger's `narrative.fired`. The examples are invented and use an imaginary saltworks.

## What the referee has in front of them

The referee reads your text during play, with the players waiting. Assume the referee has never read the module and reads only what the screen shows at that moment. A rule that sits in a block shown somewhere else doesn't get applied.

These were observed in bxvtt 0.7.0 with osrlib 2.13.0 on 2026-11-28. [../../adventure-format/references/who-reads-what.md](../../adventure-format/references/who-reads-what.md) has the full table and says what to check in another app.

| Field | When the referee sees it | How it is drawn |
| --- | --- | --- |
| Feature `referee_notes` | While the party is in the feature's area, and for any area in the adventure key | Line breaks kept. The map's tooltip shows the first 120 characters of a treasure's notes. |
| Level `guidance` | While the party is on that level | One paragraph. Line breaks are dropped (bxvtt#95). |
| Trigger `narrative.fired` | At all times in the list of every trigger in the adventure, fired or not. Also in the referee's feed at the moment it fires. | One paragraph. The row's title is generated from the trigger's condition, and you can't set it (bxvtt#101). |
| Trigger or quest `narrative.guidance` | Never (bxvtt#98) | Put nothing there. |
| Monster `name`, `intro` | In the referee's panel and its monster search | |
| `hooks` | To the referee only, before play and in town | |

An area has no notes of its own. Give an area that needs referee text a feature for something really in the room, and put the text in that feature's `referee_notes`.

Match the text to the moment:

- What the referee must know when the party is **in this room** goes in a note on a feature of the room.
- What the referee must do when the party **arrives at this spot** goes in a prompt.
- What the referee must do **on this level, wherever the party is** (call nightfall, track a patrol) goes at the front of the level's guidance.
- What explains **a flag or a trigger** goes in that trigger's `fired` text.
- Background that changes no decision goes last in the guidance, or stays in `notes/`.

## What to do now, then why

Write each note and each trigger text in this order:

1. What the referee does now, or the fact they need now.
2. What the players see, if it differs from the truth.
3. Why, in one sentence, so the referee can judge a case you didn't foresee.
4. What the module says, when the game does something else.

A referee stops reading when the players speak. What comes first is what gets used.

- Not this: "The robbers took the saltworks in the autumn and have posed as its crew since. They are wary of strangers, and so, if questioned closely, may decide to attack."
- This: "If the party asks about the ledger, the three here attack. The players see them as salt-boilers. They are robbers posing as the crew, and the ledger proves it."

Put the number the referee needs at the front of its sentence: "2 in 6: the tide is in when the party arrives", not "When the party arrives there is a chance, which the module gives as 2 in 6, that the tide is in".

## Name the thing and the control

- **Name a monster, an item, or a quest by the name the referee can search for.** That is the template's `name` for a monster and the item's `name` for an item. Never give an id. "Spawn monsters: search for Robber of the saltworks." "Give or take an item: search for Brass key."
- **Never cite a trigger by its id.** State its rule where the referee is reading.
- **Say what an action does, then give the control's label.** The format's referee commands exist in every app, and the labels are bxvtt's. "End the encounter and resolve the area (Came to terms)" works for a reader of another app. "Choose Came to terms" doesn't.
- **Write a label exactly as the panel prints it**, capitals included, with no quotation marks.
- **When you tell the referee to end an encounter, say which way and what follows.** In bxvtt 0.7.0 the options are Came to terms (the area is resolved and the creatures don't return), Temporary truce, and Broke off (both leave the area unresolved). With osrlib 2.13.0, a keyed encounter in an unresolved area opens again on the party's next step inside that area (osrlib-python#476, probe `keyed-reopens`). So "end the encounter for now" brings the creature straight back in a room of more than one cell. [../../adventure-format/references/patterns.md](../../adventure-format/references/patterns.md) has the way to send a creature away and bring it back later.
- **Say where a control is once**, at its first use in a level's guidance: "(Story tab, with Show IDs on)". Don't repeat it in every note.

Check each label against the app you build for. Labels change between versions, and a wrong label is worse than none.

## Flags

A referee flag is how the referee tells the game something only a person can judge. Write every flag instruction the same way, so that the referee learns the pattern once.

- In a sentence: "set the flag saltworks.tide to high". Key and value are bare, with no quotation marks, because the referee types what they read.
- In a list: "saltworks.tide = high (you set it): the cistern floods and the lower door won't open."
- Say who sets each value: "you set it" or "the game sets it". A value the game sets is there for the referee to read, and they need to know not to touch it.
- Say when, and say what happens: "Set it when the party has been in the saltworks for 6 turns. The game then closes the lower door."
- If a value must be set only in some place, say so in the same sentence. A trigger that brings in a monster does nothing while the party is in town (osrlib 2.13.0).
- A value never contains an underscore. bxvtt 0.7.0 prints it as a space (bxvtt#97), and the referee then types a value that matches nothing. `node tools/build.mjs` lints for this.
- bxvtt 0.7.0 shows a flag's key only with Show IDs on (bxvtt#96). Say so at the first flag in each level's guidance.

The list of every flag for the referee's guide is generated by `node tools/flags.mjs` from what each site module exports. Don't maintain a second list by hand in guidance. State a flag in the guidance of the level where the referee sets it, and nowhere else.

## Feature notes

A note is read while the party is in the room.

- Lead with what is here and what the referee does about it. The first 120 characters should stand alone.
- Break a note of more than about 80 words into short paragraphs. This field keeps line breaks.
- Order the paragraphs: what to do, what the players see, the module's rule where the game differs, background.
- A cache's note says what it holds only if the contents need explaining. The contents are listed for the referee from the cache's own fields.
- A note describes its own room. For a rule that spans rooms, write "the level guidance has the rule for the tide" and state the rule there.
- Refer to another place as "area 5" and to another note by its feature: "the notes on the sluice gate". "See above" means nothing in a field shown alone.

Write a note with the `notes` helper in `shared.mjs`, one argument to a paragraph:

```js
referee_notes: notes(
  `The strongbox is under the loose flagstone by the desk. The party finds it by a search for secret doors from the desk's cell, or when you set the flag ${STRONGBOX} to found after the party says it pulls up the stones.`,
  'The players see only scraped mortar until then.',
  "The module has the box found by any party that searches the floor. The game's search is a roll, so the flag makes the find certain.",
),
```

## Level guidance that survives as one paragraph

bxvtt 0.7.0 shows guidance as one paragraph. Paragraph breaks in your source vanish, and an unlabelled text of 300 words can't be scanned. Write it to be read that way:

- Build it from labelled parts with the `guide` helper in `shared.mjs`, which joins each label and its text with a colon. A label is one to three words, and the text after it starts with a capital. The labels are what the eye finds.
- Order the parts: what the referee does by hand on this level and the flags for it, then what the players see when it differs from the truth, then rules that span several areas, then background.
- Limit it to 250 words. If it is longer, it repeats what a feature's notes say for one area. Cut that, and point to the note.
- Use no list, no table, and nothing that depends on a line break.
- Use the same label for the same kind of part in every level of the adventure, such as "By hand", "The players see", "Wandering monsters", and "Background".

```js
guidance: guide(
  ['By hand', `Set the flag ${TIDE} to high (Story tab, with Show IDs on) when the party has been here 6 turns. The game then closes the lower door of area 4. Set it to low 12 turns later.`],
  ['The players see', 'They see the six creatures in areas 2 and 5 as salt-boilers. To bring in more, use Spawn monsters and search for Robber of the saltworks.'],
  ['Wandering monsters', 'None. The module gives the saltworks no wandering table.'],
  ['Background', 'The rest is for a referee who is not also playing, so stop here if you are. The six are robbers who took the works in the autumn. The ledger in area 5 proves it, and they attack anyone who asks for it.'],
),
```

The referee reads it as:

```text
By hand: Set the flag saltworks.tide to high (Story tab, with Show IDs on) when the party has been here 6 turns. The game then closes the lower door of area 4. Set it to low 12 turns later. The players see: They see the six creatures in areas 2 and 5 as salt-boilers. To bring in more, use Spawn monsters and search for Robber of the saltworks. Wandering monsters: None. The module gives the saltworks no wandering table. Background: The rest is for a referee who is not also playing, so stop here if you are. The six are robbers who took the works in the autumn. The ledger in area 5 proves it, and they attack anyone who asks for it.
```

## Trigger text opens with its condition

bxvtt 0.7.0 lists every trigger's `fired` text at all times, before the trigger fires as well as after. The referee reads it to learn what a trigger waits for and what a flag does. So:

- Open with the condition, in one of the four forms the build's lint accepts (`text-fired-opening`): "When the party first enters area 4, ...", "While the flag saltworks.tide reads high, ...", "Each time the party steps onto the causeway, ...", "Set the flag saltworks.strongbox to found when ...".
- Never open with a statement that is false until the trigger fires. "The party has found the strongbox" is wrong for every minute before it does.
- Name the place in the opening words. The row's title is generated, so your opening is the only label you control.
- After the condition, say what the game does, then what the referee does. Use four sentences or fewer.
- Say what the trigger does not handle, when a referee would assume it does: "The game counts a creature that flees as defeated. If he fled with the key, take the key back with Give or take an item."

For a trigger that answers a flag the referee sets, the text is the referee's procedure. Write it as one: when to set the value, what the game then does, and what to do next.

## Prompts

A prompt is a trigger that exists only to tell the referee something at the moment the party reaches a place. Use one wherever the referee must act or rule at a particular spot: a roll the game doesn't make, a creature the referee must move, a rule the game can't enforce, a choice only a person can judge. Without a prompt, a referee who hasn't read the key never runs that part of the module.

A prompt is repeatable, fires on entering the area, has no consequences, and has no journal line, so the players receive nothing. The `prompt` helper in `shared.mjs` builds one from an id, a pattern, and the text:

```js
prompt(
  `${P}_pump_prompt`,
  areaEntered(D, 1, 'pump_room'),
  `Each time the party enters the pump room of the saltworks: ask whether anyone works the pump, and for how long. After 3 turns of pumping, set the flag ${CISTERN} to drained. The game then opens the way down from area 4.`,
),
```

`P` is the site's prefix, `D` is its dungeon id, and `CISTERN` is a flag declared with `flag()`. Tag the prompt in the site's `instructions` export with the command it needs:

```js
export const instructions = [{ at: `${P}_pump_prompt`, needs: CISTERN.set('drained') }];
```

The build's `referee-instruction` rule then fails if nothing answers that flag value. `tools/README.md` in the workspace describes the export.

Rules for the text:

- Two or three sentences. Open with "Each time the party ..." and the place, named with its site.
- Say the one thing to do now, the odds if there is a roll, and the flag to set on each outcome.
- End on the action, not the reason. The reason is in the room's notes.
- Don't use a prompt where the game can do the work. A prompt is for what is left after the mechanisms in [../../adventure-format/references/patterns.md](../../adventure-format/references/patterns.md) have been tried.

Don't put a prompt's text in a quest. A quest's offer is read by players.

## Leave other places' secrets out

One person may play and referee at once. That person looks at the referee's side to settle one question, and reads whatever else is shown there. A table's referee may also show the screen to the players by accident. Write so that a glance costs little:

- **A trigger's text says nothing about a place other than its own.** The list shows every trigger in the adventure together. A prompt for the pump room doesn't mention what is under the flagstone in area 5.
- **Open each text with its place or condition**, so a reader can tell it isn't about where they are and skip it.
- **Put the action before the secret.** In level guidance, the by-hand parts come first. Then write one sentence that says the rest is for a referee who isn't also playing, and put the secrets after it. That sentence contains the words "stop here": the play tool cuts a referee's line at them, so a playtester wearing both hats isn't handed the rest.
- **Put a room's secret in that room's notes.** Notes are shown for the area the party is in. Guidance is shown for the whole level.
- **For a lead (a rumour, a hook, a patron's errand), say where it points first, and what is true about it last**, after the same stop sentence.
- **Make `hooks` safe for players.** Only the referee sees them, but a referee who also plays sees them before the first move.

This costs a prepared referee nothing. They read to the end.

## Say whose rule it is

A referee, an auditor, and a playtester all need to tell the module's rule from the conversion's choice and from the game's limit. Label each where it is stated:

| Label | Use it for |
| --- | --- |
| "The module has ..." or "The module's rule: ..." | What the module states, including its numbers. |
| "The module gives none." | A fee, a duration, a height that the module leaves out. |
| "This conversion reads it as ..." or "The conversion's choice: ..." | A reading of something ambiguous, a rate, a fee, a schedule rolled when the adventure was built, an added clue. |
| "The game can't ..." | A rule the game doesn't run, followed by what the referee can do. |

Three rules go with the labels:

- Give no ruling the module doesn't give. Say of a rumour that the module marks it false, that the module's key agrees with it, that the key contradicts it (with the fact), or that the module says nothing more. Don't call it true or false yourself.
- State one fact in the same words wherever it appears. If the guidance says the key contradicts a rumour, the rumour's own text says the same.
- Leave out the history of the conversion. "An earlier build keyed these creatures" tells the referee nothing they can use.

If the module isn't B/X, the numbers in your text are B/X numbers converted from the module's. Say "converted from the module's rules" once in the level guidance, and see [../../adventure-format/references/rule-systems.md](../../adventure-format/references/rule-systems.md) for how each kind of number carries across.

## Don't ask for what the referee can't do

With bxapi 0.4.0, the referee can set a flag, bring in monsters or a rival party, give and take items and coins, award experience, open, close, and reveal a door, place the party, advance the clock, end an encounter, start a quest, reveal or complete an objective, mark a trigger fired, add or remove a party member, add a journal entry, and roll dice. The referee can't wound or heal a character, set a monster's hit points, change a roll the game made, give a gem, or fix a spawned monster's reaction. `ref/catalogs/commands.json` in the workspace lists the commands of the server you build against, and [../../adventure-format/references/engine-behaviour.md](../../adventure-format/references/engine-behaviour.md#the-referees-commands) says what each can't do (probe `referee-commands`).

For every instruction, ask whether the panel can carry it out:

1. If the game can do it with a mechanism (a trap, a flag and a trigger, a schedule), use the mechanism and describe what it does.
2. If only the referee can decide it and the panel can act on the decision, write a flag and a prompt.
3. If the panel can't act on it, say so: "The game can't apply this." Then say what the referee can do: describe it, tell the players, or count it in a later ruling.
4. Never leave an instruction whose only way to carry it out is to remove a character or give the players a result with no warning.

When the game's roll and the module's rule can disagree, tell the referee which wins and how to make it so: "The game rolls a reaction for a creature brought in this way. This one attacks whatever the roll says, so tell the players it attacks."

## Checks before you finish

Run `node tools/build.mjs` and clear its `text-machinery`, `text-fired-opening`, and `referee-instruction` findings. Then read each referee string where and when it is shown, with the play tool's `ref view` and `ref log` (`tools/play/README.md`), and ask:

- Is the first sentence the thing to do, or the fact needed now?
- Can I find every monster and item it names by typing that name?
- Does it say what to type for each flag, and who sets it?
- Does every end-of-encounter instruction say which way and what follows?
- Can the panel do everything it asks?
- Does it read as one paragraph, if the field is drawn as one?
- Is it true before its trigger fires?
- Does it give away a place the party isn't in?
- Does it say what the players see, where that differs from the truth?
- Does it label the conversion's choices and the game's limits?
