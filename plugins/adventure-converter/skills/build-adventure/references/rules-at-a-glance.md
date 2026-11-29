# The rules a builder can't skip

Read this page before you write the statement table, and keep it open while you build. Each rule is one or two lines, with one place where it is explained. Read that place when the rule bears on what you are building, not before. The long references are for looking things up.

Where a rule names a lint rule, the build refuses or warns about a breach. Nothing checks the others, so they are the ones to learn.

These are facts about osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0, observed on 2026-11-28. `ref/probes.txt` in the workspace says which still hold on your server.

In the "Explained in" notes, **patterns** is [patterns.md](../../adventure-format/references/patterns.md), **engine** is [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md), **readers** is [who-reads-what.md](../../adventure-format/references/who-reads-what.md), **text** is [the adventure-text skill](../../adventure-text/SKILL.md), and **tools** is `tools/README.md` in the workspace. A name in quotes is a heading in that file.

## Who reads what

1. **Players read every name, every area and feature `description`, journal entries, gate messages, quest text, and hooks.** None of them states a secret, says "you" outside a quest offer, or shows an id that gives something away. Explained in: readers, "What follows for an author".
2. **The referee reads `referee_notes`, a trigger's `fired` text, and level guidance.** An area has no notes field, so its notes go on a feature. Guidance is 250 words or fewer and holds only what the referee needs anywhere on the level. Nothing shows `narrative.guidance` (lint `narrative-guidance`). Explained in: readers, "The fields, one by one".
3. **A description is of the place, not of a moment.** It never changes, so it names no living creature. A moment goes in a journal entry. Explained in: text, "When each string is read".

## The map

4. **Every cell the party can stand on is in an area with text.** A cell in no area prints nothing. Explained in: patterns, "Areas, cells, and where text shows".
5. **A keyed encounter whose stance isn't `attacks` goes in a one-cell area** (lint `reopening-encounter`). It opens again on every step inside its area until it is resolved. Explained in: engine, "A keyed encounter opens again on every step".
6. **A one-cell area narrows the fight to two characters side by side.** Don't cut one where the module's fight is in the open. Explained in: engine, "A one-cell area lets two fight side by side, whatever room it is in".
7. **A feature is listed from every cell of its area.** So a thing to find or act on gets a one-cell area. A feature with a `cell` also shows from outside, when the party's light reaches the cell. Explained in: engine, "When the players' view shows a feature".
8. **Every level is dark, outdoors too.** What an unlit party must notice goes in a journal entry. Explained in: engine, "Every level is dark".
9. **A room trap rolls on every move into its area until it springs, and a search finds it only from its own cell.** Warn of it, leave a way round it, and put nothing the party must reach behind it. Explained in: engine, "A room trap rolls 2 in 6 on every step and springs once" and its entry on searching for one.
10. **No stuck door on a level with no wandering checks** (lint `stuck-door`). Forcing it causes a check even at 0 in 6. Explained in: engine, "Forcing a door brings wandering monsters, even at 0 in 6".
11. **An area's name reads inside "The party enters the ...".** No article, no colon, no full stop, and the key number after the name (lint `area-name-number`, `text-area-name`). Explained in: patterns, "Naming".

## Creatures

12. **`attacks` joins battle in the move that enters the area.** The players' decision has to come one area earlier. `hostile` gives a party that isn't surprised one round. No stance means the game rolls the reaction. Explained in: patterns, "Stance and the first round".
13. **A stance is only the opening reaction, and surprise is rolled whatever the party has seen.** Never write that a creature hasn't noticed the party. Explained in: engine, "A fixed stance is only the opening reaction".
14. **A keyed group can't be absent and can't move.** A creature that comes and goes is brought in with `creatureByTrigger`, and its reaction is rolled. Its journal line states no attitude, and its `fired` text tells the referee to start the fight if it must attack. Explained in: patterns, "A creature that might be absent, returns, or arrives later".
15. **Every monster is a `monsterCopy`, and one kind is one line of the encounter** (lint `split-group`). A built-in monster rolls treasure of its own, and several lines make several groups. Explained in: patterns, "Monsters: copies, groups, and hit points".
16. **A spawn takes no stance and fails in town.** A group spawned into an open encounter shares its stance. Explained in: engine, "A spawned group rolls its reaction, unless it joins an open encounter".

## Treasure

17. **A cache is listed, and can be emptied with one command, as soon as the party is in its area.** To hide one, use `hiddenSpace` and list it in `hidden` (lint `hidden-cache`, `cache-cell`). Explained in: patterns, "Hidden treasure and hidden things".
18. **Never type a converted amount.** `hold`, `gems`, `jewellery`, `stated`, and `statedValuable` make each amount from a key string. Explained in: tools, "Helpers in shared.mjs".
19. **A thing a quest must detect is a `gearItem`.** A valuable has no id a quest can match. Explained in: patterns, "Quests from scenario text, and fees".

## Triggers and flags

20. **A condition tests only that a flag equals a value.** "Not yet" needs a value of its own, set by a once-only trigger on first arrival. Explained in: engine, "A condition can only test that a flag equals a value".
21. **Triggers on one event fire in the order listed, and each tests its conditions at its turn.** List a chain of steps last step first, or use `counter`. Explained in: engine, "Triggers fire in document order and read flags live".
22. **A trigger's journal entry is written after everything its consequences cause.** For a line the players read first, use a first trigger with no consequence (lint `journal-and-spawn`). Explained in: engine, "A trigger's journal entry comes last".
23. **A trigger on entering an area fires only on crossing in, and a referee's placement counts as an arrival.** Count visits on `townEntered()`. Explained in: engine, "`area_entered` fires on crossing in".
24. **Declare each flag once with `flag`, and export them all.** A value has no underscore (lint `flag-underscore`, `flag-unknown`, `flag-unused`). Explained in: tools, "Flags as data".
25. **A trigger's `fired` text is read before it fires.** Open it with "When", "While", "Each time", or "Set the flag" (lint `text-fired-opening`). Explained in: text, "When each string is read".
26. **Don't set another part's flag straight from an arrival or an area.** Set a flag of your own and answer it. The referee then has one flag that causes the event by hand. Explained in: patterns, "A fact only the referee can decide".

## The referee

27. **No command wounds or heals a character, sets a monster's hit points, or sets a stance.** Every instruction to the referee is one the app can carry out, and is listed in `instructions` (lint `referee-instruction`). Explained in: patterns, "What the game can't do by hand".
28. **Never leave the referee to invent odds.** Roll a chance once when the adventure is built, with `scheduleFromSeed`, or say what to assume. Explained in: patterns, "Roll each visit".
29. **Where the referee must act at a place, a prompt fires there.** A referee's view shows the notes of the area the party stands in, so a note about a thing in a room goes on a feature of that room's own area, not on a one-cell area inside or beside it. A note that waits for the players to say something ("when the party cuts into the altar") must be readable from the cell where they will say it. Explained in: patterns, "Referee prompts".
30. **Everything the module doesn't contain is labelled as the conversion's where it is stated, and listed in the account.** Level guidance holds no such list. Explained in: patterns, "Additions and how to list them".

## Play

31. **The players get a decision before the first fight, and the game can carry out each answer.** Explained in: [fun.md](fun.md), item 1.
32. **The party finds something, and the quest ends in town.** Explained in: [fun.md](fun.md), items 3 and 10.
33. **Danger is fair when the players could have known and could have chosen.** Keep the module's numbers. Nobody balances an encounter or raises a reward. Explained in: [old-school-play.md](../../playtest-adventure/references/old-school-play.md).

## The tools

34. **Build once, check once, and edit nothing in between.** The hash the checker prints matches the hash the build printed. Explained in: tools, "check.mjs".
35. **A game keeps the adventure it started with.** Start a new slot after every rebuild. Explained in: `tools/play/README.md`.
36. **The standard party starts with no spell memorized.** Run `prepare` before the party leaves town. Explained in: `tools/play/README.md`.
