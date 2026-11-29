# The account of a part, for the owner

Contents:

- What the account is for
- When to write it, and from what
- The template
- The statement table and its six labels
- The list of what the conversion added
- The flags, the limits, and how it played
- Several sites in one account
- Keeping it true
- Mistakes to avoid

## What the account is for

The owner of the module asked for a conversion and will not read your code. The account, `notes/<part>.md`, is how the owner learns three things:

- Where every statement of the module went.
- What the conversion changed, and why.
- What the conversion added, so that the owner can strike anything they dislike.

The third is the one the owner acts on. An addition that is missing from the list is an addition the owner never agreed to.

The account stays in the workspace. It quotes the module, so it never goes in a public repository.

## When to write it, and from what

Start the statement table before you write any code, as the skill says. Write the account in full when your part first passes the checker, and bring it up to date with every later change.

Write it from the build as it stands, not from memory. A part changes several times, and memory keeps the earlier versions.

1. Rebuild: `node tools/build.mjs --site <site> --maps`. Take grid sizes and area names from the drawing.
2. Take every string from `node tools/dump-text.mjs .build/<site>.json players` and `node tools/dump-text.mjs .build/<site>.json referee`.
3. Take the flags from `.build/flags.md`, after `node tools/flags.mjs`.
4. Take the counts of levels, areas, triggers, quests, and bundled monsters from the line the build prints, and count encounters, caches, and doors in the drawing. Don't count from the source file, where a helper can make several triggers from one line.
5. Take what the playtests found from the reports themselves, `reviews/playtest-<round>-<agent>-<parts>.md`, and quote the playtester's words, not the lead's summary of them.

## The template

A workspace has this as `notes/TEMPLATE.md`. Use the workspace's copy if it differs, except that "How it played" always starts with your own plays.

```markdown
# <Part name>: conversion notes

One or two sentences: what this part of the module is, and where it is in the adventure (dungeon ids, source file).

## What is in the adventure

Levels and grid sizes, areas, encounters, treasure, triggers, quests, in a short table. Counts come from the built document.

## The module, statement by statement

One row for each keyed location and each statement the module makes about this part. Columns: the module's statement (short, with its page), and how the adventure carries it, starting with exactly one label: **As written**, **Approximated** (say how), **By a flag** (name the flag and who sets it), **Referee text** (the game can't run it, so the referee reads it), **Changed for play** (say what and why, citing the evidence), or **Left out** (say why).

## What the conversion added

Everything a reader of the module would not find in it, grouped by kind, one line each: what it is and why it is there. The owner reads this list to decide what to strike, so leave nothing out.

## Flags

Flag, value, who sets it, what it does.

## What the game can't do here

Each limit that shaped this part, in a sentence: what the module wants, and what the game does instead.

## How it played

Your own plays first, in a table by build hash and seed, with the counts from `log --counts` and one line on what each play showed. Until someone has played the part blind, write "Nobody has played this part blind". Then what the blind playtests measured in each round, as a range across playtesters, and what changed between rounds. Say which changes nobody has played blind.
```

## The statement table and its six labels

One row for each statement. Quote the module in a few words, with its page, so the owner can find the place. Start the second column with exactly one of these labels, in bold.

| Label | Use it when | What the row must also say |
| --- | --- | --- |
| **As written** | The game does what the module says, with nothing a reader would call a difference. | Where it is, if that isn't plain. |
| **Approximated** | The game does something close. A number is rolled where the module lists it. A value is converted from another rule set. A thing the module leaves open is fixed. | How it differs. |
| **By a flag** | Someone must judge when it happens, and then the game does the rest. | The flag, its value, and who sets it: the game, the referee, or either. |
| **Referee text** | The game can't run it, so the referee reads it and acts. | Where the referee reads it, and whether a prompt reminds them. |
| **Changed for play** | The adventure deliberately does something other than the module says, because the literal version played badly. | What changed, and the evidence: the ruling in `DECISIONS.md` or the playtest finding, in the playtester's words. |
| **Left out** | The statement is not in the adventure, and nothing in the adventure depends on it. | Why. |

Rules for the hard cases:

- **As written or Approximated.** If the owner, comparing the module with the screen, would notice a difference, it is Approximated. Rolled hit points where the module lists them, a treasure valued at build time where the module values it later, and a creature restated from another rule set are all Approximated. For a restated number, give the module's figure, the game's figure, and the row of `ref/RULE-SYSTEM.md` that produced it, as "The record" in [rule-systems.md](../../adventure-format/references/rule-systems.md) says.
- **Approximated or Changed for play.** Approximated is the nearest thing the game can do. Changed for play is a choice you made when a nearer thing was possible. A creature that the module puts in a room, and that the adventure brings in by a trigger so that it can be absent, is Changed for play. So is a value that departs from the rule-system sheet to make a fight play right.
- **By a flag or Referee text.** If setting the flag makes the game do something (bring a creature in, open a way, end an encounter), it is By a flag. If the flag only writes a line, or there is no flag, it is Referee text.
- **One statement, two outcomes.** Use two rows, and write "The same statement" in the first column of the second.
- **A statement that became a clue.** When the module tells only the referee and the adventure now shows the players, the label is Changed for play, and the addition also goes in the next section.
- **Left out or Referee text.** The test is whether anything in the adventure depends on the statement. A statement the game can't run, and that a referee can still act on, is Referee text. So is a mechanic of the module's rule system that B/X lacks, when a room keeps its fiction. The same mechanic is Left out when nothing depends on it and the game's own procedure replaces it: name the row of dropped mechanics on the rule-system sheet. A pointer to a part the owner doesn't have is also Left out. Never use Left out for a statement you ran out of time to carry.

Invented rows, for a mill:

| The module says (page 9) | How the adventure carries it |
| --- | --- |
| "Four giant rats (3, 3, 2, 1 hp) nest under the wheel." | **Approximated.** Four giant rats in one group. The game rolls each one's hit points, and the module's figures are in the referee's notes. One copy for each figure would make four groups. |
| "They flee from fire." | **Referee text.** A prompt in the wheel room tells the referee each time the party enters. The game can't see a torch. |
| "The wheel turns only after rain." | **By a flag.** `mill.wheel` = `turning`, set by the referee. The way across the race then closes. |
| "The miller hid his savings in the flour bin." | **Changed for play.** The savings are in a hidden space that a search finds, or that the referee's flag opens when the party searches the bins. A visible cache can be emptied with one command, which hides nothing. |
| "For the cellars under the mill, see the companion volume." | **Left out.** The owner doesn't have that volume, and nothing else in this module uses the cellars. |

## The list of what the conversion added

List everything a reader of the module would not find in it. Leave the judging to the owner: a line you think is too small to matter is theirs to keep or strike.

Group the list by the kinds that the additions policy uses (see "Additions and how to list them" in [patterns.md](../../adventure-format/references/patterns.md)), and give each item one line that says what it is and why it is there:

1. **Scenery.** The map, if the module gives none. Every area the module doesn't name, with what its text describes. Features that exist only to carry the referee's notes. A change to the map that alters no ruling, such as a passage drawn shorter.
2. **Details that let players discover what the module tells only the referee.** Each clue, quoted, with the module fact it stands for.
3. **Journal lines.** Each journal entry, quoted. List the quest's name, objectives, offer, and completion line with them.
4. **Mechanisms.** Flags, schedules rolled at build time with the conditions each was rolled under, counters, prompts, creatures brought in by a trigger, gated ways, bundled items, monster copies.
5. **Fees and values.** Each fee, with the words "the module names none", and each amount rolled at build time.
6. **Readings.** Each place where the module is ambiguous or silent and the adventure had to choose, including any rule you inferred (for example, that a helper stops helping once it is harmed), and any name you had to give to a thing.

To make the list complete, don't rely on what you remember adding:

1. Go through the players' text dump string by string. For each string, ask whether the module says it. If it doesn't, it is an addition.
2. Go through the build's areas, features, triggers, items, monsters, and flags the same way.
3. Compare the result with the labels in the adventure. Each addition is labelled as the conversion's where it is stated, in a feature's notes or a trigger's `fired` text, so search the referee's text dump for "conversion". Every label has a line in your list. Level guidance holds no list of additions, so the account is the only place the owner sees them together.

If a ruling asked for something that isn't in the build, say so here in one line. Don't leave the owner to assume it is there.

## The flags, the limits, and how it played

**Flags.** One row for each value of each flag, taken from `.build/flags.md`. Include the flags of other parts that yours reads or writes, in a line under the table.

**What the game can't do here.** One sentence for each limit that shaped the part: what the module wants, then what the game does. Write only limits you observed in the game or read in the engine's source. Before you write down something you saw on the play tool's screen, find out whether it is the game's, the client's, or the tool's: `tools/play/README.md` says which lines are whose. A feature listed from every cell of its area, for example, is what bxvtt 0.7.0 does, and the tool follows it. Give the upstream issue's number where [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md) lists one.

**How it played.** When you first write the account, no blind play exists. Put your own plays here, in a table with one row for each: the build's hash, the seed, the counts from `log --counts`, and one line on what the play showed. Write "Nobody has played this part blind" under it, because your own play can't tell the owner what a player who knows nothing would find. Keep the table when blind reports arrive, and add them after it. For each round of blind play: what the playtesters measured, as a range across them, and what changed in the part between rounds. Use the terms of [measurement.md](../../playtest-adventure/references/measurement.md): the counts, the level from 0 to 4 with its evidence, and the rolls the session hung on. Playtesters report no score, so don't write one. Quote one line from each report that says why you changed something. If the last changes have not been played blind, say so.

## Several sites in one account

When one file holds several small sites, write one account with a shared section first (the map sizes, what all the sites have in common) and then the six sections under a heading for each site. Don't merge the statement tables: the owner strikes additions site by site.

## Keeping it true

- Update the account in the same round as the code. A change to a trigger count, a flag value, or a quoted line is a change to the account.
- After the last round, read the account against a fresh text dump once more.
- When a later playtest reports on your part, add what it measured, and nothing you didn't read in its report.

## Mistakes to avoid

- Counting from memory. Count from the build.
- Quoting the lead's summary as the playtester's words. Open the report and quote it.
- Describing an earlier version. If a mechanism changed three times, the account describes the fourth.
- Calling something As written because the module's sentence is in the referee's notes. If the game doesn't do it, the label is Referee text.
- Leaving out an addition because it is small. A single adjective that the module doesn't have, in a line the players read, belongs in the list if it tells them something.
- Stating a limit of the play tool as a limit of the game, or a behaviour of the client as a fault of the tool.
