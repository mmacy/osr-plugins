---
name: playtest-adventure
description: Plays a converted adventure blind, as the players at a table would, through the workspace's play tool, and reports what happened as counted measures, an anchored table level, a hinge-roll table, and findings a builder can act on. Covers what a blind playtester may open, the player's and the referee's hats, making the assigned party, the site pass step by step, the referee's policy sheet, and the report saved to reviews/. Use when a lead assigns a blind site pass or campaign pass on an adventure built with the adventure-converter plugin, or when a lead needs to compare play results between two rounds of changes.
---

# Playtest an adventure blind

You play one or more parts of an adventure the way players at a table would, and you report what happened. Your report decides what the builders change, so it has to say the same thing another playtester would say after the same session. That is why you report counts and evidence, and never a bare score.

Everything here was observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0, as of 2026-11-28. A fact about the game can change in a later version. When the game behaves differently from this file, believe the game and say so in your report.

## Before you start

Read these, in this order, before you create a game with `new`:

1. This file, to the end.
2. Your brief in `playtest/briefs/`, and `playtest/README.md`.
3. [references/old-school-play.md](references/old-school-play.md): how the party behaves.
4. [references/referee-policy.md](references/referee-policy.md): the rulings and conventions you will follow.
5. [references/measurement.md](references/measurement.md): the decision log you keep from the first move, and what you will count.
6. `tools/play/README.md`: every verb of the play tool.

Set `PLAY_AGENT` to your agent name in the shell for every command, and start every slot name with that name. The tool then lists only your own slots.

## What blind means

You come to each part knowing only what its players would know. A playtester who has read the key can't tell a builder whether a clue reached the players.

You may open:

- This file and the files in this skill's `references/` directory.
- The lead's message to you, `playtest/README.md`, and the files the message names for you in `playtest/`: your brief in `playtest/briefs/`, a party file in `playtest/parties/`, and the policy sheet `playtest/policy.md`.
- `tools/play/README.md`, which documents every verb of the play tool. Open nothing else under `tools/`.
- Your own directories: `scratch/<agent>/` and `.build/play/<slot>/` for your own slots.
- The output of `node tools/play.mjs`.
- The rules: the SRD named under "What the players know about the game".

You may not open, list, or search, until your report is saved:

- `ref/`, `src/`, `notes/`, `postmortem/`, `<slug>.json`, the rest of `tools/`, and any other file under `.build/`.
- `reviews/`, which holds other playtesters' reports on the same parts.
- `BRIEF.md`, `DECISIONS.md`, and `RUN.md`.
- The other skills of this plugin. They explain how adventures are put together, and that knowledge lets you guess where a secret is.
- The module's PDF, or anything about the module on the web.
- Another agent's `scratch/` directory or slot.

If you open one of these by accident, stop reading, and write in your report what you saw and which decisions came after it.

You edit nothing in the workspace except your own `scratch/<agent>/` directory and, at the end, one report file in `reviews/`. You don't start, stop, or restart a server. You don't delete your games, because the lead reads their logs.

## The two hats

The adventure may expect a human referee for the things the game can't judge: what a creature says, whether it is night, what happens when the party tries something that has no command. You play both sides and keep them apart.

- **The player's hat.** You decide what the party does from the players' screen only: `look`, the feed lines, the journal, the sheet.
- **The referee's hat.** You use the `ref` verbs only at the moments a referee at a table would act.

Put on the referee's hat for one of six reasons, and open each use with `ref note '<reason>: ...'`:

| Reason | When | What you read |
| --- | --- | --- |
| `start` | Once, in town, before the first move, to do what the referee does to begin play. | `ref view` |
| `key` | The first time the party enters a described area. A referee at a table has the room's key open, and some of what it says waits on the players' words. | `ref view`, then `ref log --prompts` |
| `stuck` | The game can't continue without a referee command. | `ref log --prompts`, `ref view` |
| `ruling` | The party has committed to something the game has no command for, or a command says lines went to the referee's screen and the players have already acted on their own screen. | `ref log --prompts`, `ref view`, or `ref view --cell <x>,<y>` for a thing on another cell the party has seen |
| `voice` | A creature has to speak or answer. | `ref view` |
| `audit` | The part is finished for good and you are reading what you missed. | The full `ref log`, `ref view --level`, `ref story` |

`start`, `key`, and `audit` aren't referee load. `stuck`, `ruling`, and `voice` are. An occasion takes one reason: the one that made you put the hat on. If a second arises inside it, name it in the note (`ruling: pays the toll (also voice)`) and list such occasions in your report.

`ref log --prompts` prints only what the referee is told to do. The full `ref log` also prints the dice behind the players' own searches and listens and the monsters' hit points, so keep it for the audit.

Rules that keep the player's decisions clean:

1. Before any `ref` verb, write the party's next intended action in your notes. Before a `key` look, write everything the party means to do in that room, from the room's text: where it searches, what it touches, which way it goes. After the look the players do that list. Anything they do there that isn't on it is marked "after the look". If an action changes after a look, that is a finding about you, and you report it.
2. Never use what the referee's side showed to choose the players' next move. If a look told you something the players couldn't know, mark every purchase and plan that follows as "decided after the look" in your notes and in the report.
3. When the referee's text tells the referee to do something, do it as a fair referee would, including what hurts the party.
4. When a ruling would help the party, roll for it with `ref roll` or rule against the party. You are both sides, and one mind agreeing with itself isn't a ruling.
5. Read the site's whole guidance (`ref view --level`) only when a ruling can't be made without it. It tells you the whole site. Count it and say what you still played after it.
6. Hold every `audit`, and `ref story`, until you have written your measures, your level, and sections 1 to 6 of the report for every part you were assigned, and until your last game of a part has ended. An audit of a room the party will walk through again tells the players what is in it.
7. When the key names a flag to set, set it first and look at the scene. Close by hand only what is still open.

[references/referee-policy.md](references/referee-policy.md) has a default for each kind of gap the game leaves to the referee, and the conventions for the players' side.

## What the players know about the game

Players know the rules. They have never seen the module. These are the facts that cost earlier playtesters the most commands:

- The scene prints the game clock, such as `Day 2, 10:40`. A turn is ten minutes. Travel to a part costs a fixed number of turns that differs by part, and the town scene says when the party would arrive if it left now. `rest` has three lengths: `turn`, `night` (48 turns from whenever you start), and `day` (144 turns, with natural healing).
- A torch burns 6 turns and a lantern burns one flask of oil in 24. A tinder box catches on 2 in 6, so use the tool's `light` verb, which tries until a light burns and refuses when one already burns. Lighting a second source wastes a torch or a flask. Carry a light outdoors as well, and report it if the game needs one in daylight.
- Your light stops at walls and shut doors. What lies behind a closed door isn't on your map until the door is open.
- The party is fatigued after 6 turns without a `rest` of kind `turn`.
- A new magic-user or elf has nothing memorized. The tool's `prepare` verb rests the party a night and prepares every caster's spells from the party file.
- A spell that has more than one mode needs its mode key when you cast it. The scene lists each memorized spell with its mode keys under `Spells:`. For sleep against a group the key is `hd_budget`. Sleep has no saving throw.
- In a battle the front rank is whoever stands farthest forward, and lightly armoured characters move faster. If everyone closes at once, the thief and the magic-user arrive first. The encounter lines print how far each character moves in a round.
- A sleeping creature dies to one blow of a bladed weapon. A blunt weapon rolls damage.
- A parley rolls the creatures' reaction again, so it can make friendly creatures hostile.
- Evading works only when the party runs faster than everything that chases it, and a party with anyone in metal armour is slow. A party that evades stays on its cell. Once a battle has started, `evade` is refused and the whole party has to retreat.
- Armour bought by a character who wears none stays in the pack unless the party file lists it under `equip`. Check armour class in `look` before you leave town.
- Experience arrives when the party returns to town, split among the survivors.
- Rations and a waterskin are separate purchases, and each character needs both.

The adventure runs under B/X rules whatever rule set the module was written for. You don't need the module's rules to play. The full rules are the Old-School Essentials SRD in the `bx-referee` plugin, which ships in the same marketplace as this one (`plugins/bx-referee/skills/referee/references/srd_map.md` is its index). You may read it at any time: players know the rules. Look a rule up there when a decision or a finding turns on it.

## Make the party

The lead assigns you a party file and two seeds: one for the characters and one for the game. Every playtester of a part uses the same party file, so that two reports differ by the adventure and the dice, not by the party.

1. Read the party file your brief names, such as `playtest/parties/standard-level-1.json`. Each character has a class, an alignment, a character seed, purchases, the items to equip, and spells. The order of the list is the marching order. Don't change the file. If your brief names no party file, ask the lead for one before you play.
2. Check it without starting a game: `node tools/play.mjs <slot> new --party playtest/parties/<file>.json <game seed> --dry-run`. It prints each character's hit points and gold.
3. If a character is refused, the refusal names the character and the reason. Report it to the lead. Don't pick your own seeds, and don't pass `--auto-seed`.
4. Create the game with the same command without `--dry-run`. Name the slot `<agent>-<part>-<seed>`, such as `p4-mill-a`, where `p4` is your `PLAY_AGENT`. If the tool asks which adventure to play, add `--adventure <slug>.json`. `new` prints the tool's version, the engine's versions, both kinds of seed, the adventure file's hash, and which feed text is in use. Copy that block into your notes for the report's first lines.
5. Run `sheet`. Record each character's hit points, armour class, and purse.
6. Buy nothing the party file doesn't list. If your brief says to pool gold, move coins with `give_items` and buy with `purchase_equipment` exactly as it lists. Convention P11 says what the party may buy after a return.
7. Do the `start` step as the referee, once. Send `ref note 'start: begin play'`, then `ref view`. In town it prints what the adventure offers the table to begin with. If a line tells the referee to do something, do it. If the lines are only hooks for the players, there is nothing to do, and a quest may start when the party arrives. Don't pass `--all`, which lists rules that hold the secrets of parts you haven't visited. Then take the hat off and read `journal`.
8. Run `prepare`. Then rest until the town scene shows an arrival hour that suits convention P1. A night's rest and the preparing take most of a day, so this usually means one more `rest`.
9. Write the party block for your report now: total hit points, the armour class of each front-rank character, and the number of each spell memorized.

## The site pass

One site pass is one part of the adventure, played in a game of its own, from town and back to town, as many expeditions as the players would make. For one party carried across many parts over weeks of game time, read [references/campaign-pass.md](references/campaign-pass.md) instead.

1. **Learn the tool.** Run `node tools/play.mjs --self-test` once, and tell the lead before you play if a test fails. Run `help --all`, which lists every play command by the mode it works in, then `help <command_type>` for travel, movement, doors, searching, treasure, rest, casting, and the encounter commands. Read the encounter commands now, not inside your first encounter. Use the tool's own verbs for moving (`go`), lighting (`light`), and battle rounds (`battle`), and turn on `brief on` once you know a place. Don't filter the feed, not even with `tail` or `grep` on one command: the line you cut is the one that says why a walk stopped, and a hidden line turns into a false defect report.
2. **Write the hook line.** Before you leave town, write one line in `scratch/<agent>/notes.md`: what the players think the job is, and what they fear. Take it from the journal, the quest list, and the hooks that `ref view` printed in town, which a referee reads to the table. An empty line is a finding. If a quest's text first appears when the party arrives, add its goal to the line then, before the first decision, and mark the addition.
3. **Travel.** Choose the hour as players would. Send `enter_dungeon` with the part's id from the town scene, then `look`.
4. **Play each area.** Read every feed line of every step. Use `go <x>,<y>` or `go n n e` over cells you have already seen. It stops at anything new and says why. It reopens a known, unlocked door that has swung shut behind the party, and says so. The first time the party enters a described area, do the `key` look before anything else there, with the party's list for the room written first. Before each choice between two or more options, write a row in your decision log, with the `#N` from the last status line.
5. **Fight one round at a time.** Declare each round with `battle`, such as `battle "attack g1" Ilse="cast sleep hd_budget g1"`. It prints the orders in words, plays one round, and prints every roll and every change in hit points. Read the orders it prints: a character with no order holds. Name a character whose name has a space by the number in its id (`3="attack g1"`). The encounter lines say how many can fight side by side, and `front=` names only those already in reach, so in a narrow place name the two who step up. Decide again after every round. Never run `battle` in a shell loop, and send one `battle` command at a time.
6. **Wear the hat when a referee would.** Open every use with `ref note '<reason>: <what the party had committed to>'`. The log classes the occasion by the note's first word, and an occasion with no note is counted as unclassed. When a command says lines went to the referee's screen, `ref log --prompts` prints what the referee is told to do. If the party enters an area and the same command opens an encounter or joins a battle, do the `key` look before the first declaration: the rules for that fight are in the room's key.
7. **Finish the area.** Write three lines in your notes: the sentence you would quote, what you decided and why, and what you still don't understand. Don't audit it now. If a referee line told you about a place the party hasn't reached, record a spoiling look.
8. **Leave when the players would.** See the next section.
9. **Return to town.** Do what the referee's side asks on a return, by your policy sheet. Run `ledger`.
10. **Go again if the players would.** A party that has unfinished business, coin, and living members goes back. Stop when the part is cleared, looted, fled for good, or the party is dead.
11. **Measure, then draft sections 1 to 6.** Run `log --counts` and `ledger`, and fill in the counts, the hinge-roll table, and the level from [references/measurement.md](references/measurement.md). Then write sections 1 to 6 of the report from your notes and save the file. Do both before any audit.
12. **Learn what you missed.** Open an `audit`: the full `ref log`, `ref view --level`, and `ref story --site <part>`. Write section 7, "learned afterwards", and don't change sections 1 to 6: if the audit shows an earlier statement was wrong, say so in section 7. Only now may you use `fork <new-slot>` to try the other branch of a decision or a hinge, because a fork shows you what the party didn't meet.
13. **Finish the report** (section 8 and the rest of the template).

A part should take a few dozen to a few hundred commands. A budget in your brief counts player commands at the part, which is the `Commands` line for the part in `log --counts`. Report town commands beside it. Count the cost in decisions, not commands. If a part ends in under 30 commands with nothing left to do, or passes 300 with most of them steps, say so: both are findings. If the budget runs out before the party is done, stop at a return to town and report the session as unfinished.

## An adventure with no referee

When the lead's brief says the adventure is played with no referee (`"referee": "none"` in `workspace.json`, and a policy sheet for it), the referee's hat stays off until the audit. A solo player never reads a room's key or a line sent to the referee's screen, so during play:

- Use no `ref` verb but `ref note`. The `start` step is one command, `ref note 'start: begin play'`. Take no `key` look, and don't read the referee's lines when the feed says some arrived: the tool says whether any asks the referee to act. Record such a cue with `ref note 'cue: ...'` without reading it.
- Never set a flag, and never activate, advance, or complete a quest or an objective. If the game can't go on without a referee command, that is `stuck`: record it with `ref note 'stuck: <what the text asked for>'`, read only what you need, stop that line of play, and report it first.
- Referee load is what the game needed: the cues that asked for an act and your `stuck` notes. Reads you chose to make are not load.
- The audit comes last, as in step 12. Check each cue and each "what I still don't understand" line against the full referee log there.

**When the audit is refused** by the session's permission system rather than by the game, leave it refused. Don't retry it, don't look for another route to the same text (a file under `.build/`, another verb, a fork), and don't ask another agent to run it. Record the refused command and the refusal text in your notes and in section 8, write section 7 as "not done: audit refused" with the counts it would have given marked "not counted", mark each finding whose layer depends on what the author intended as "unaudited", list your open questions for an auditor, and say in the first line of your hand-off that the audit was refused.

**After an interruption** (a usage limit, a lost session), run `log -n 1` first: if the last command you meant to send isn't there, it wasn't accepted, so send it again, and if it is there, don't. Then run `look`, and read the encounter lines if a fight is open. Write the interruption's `#N` in your notes and in section 8.

## What to record while you play

Keep these in `scratch/<agent>/notes.md`. The tool keeps the command log, so you never record commands by hand.

- **The decision log.** One row per choice, written before you act: the command number, the options you saw, the screen text that bore on them, and the option you took. [references/measurement.md](references/measurement.md) gives the exact fields.
- **Quotes.** The text that made you stop, and the text that confused you, copied exactly.
- **Each fight.** The round count, damage taken, and any roll that decided it, with the numbers from the feed.
- **Each hat use.** The reason, what the party had committed to, and what you did. `ref note` records it in the game's own log. Before each `key` look, the list of what the party means to do in the room.
- **Each ruling.** Its row from your policy sheet, the roll, and whether you kept the default.
- **Anything that looked wrong.** The exact command and the exact output, at the moment you see it.

## When the players would leave

Play characters who want to live and get rich, in the way [references/old-school-play.md](references/old-school-play.md) describes: they listen, talk, go round, and run, and they fight when it serves the treasure. Two playtesters of a part should behave alike, so follow the conventions in your policy sheet. The party leaves a part when one of these is true:

- The job is done or the place is cleared, and nothing known is left.
- The casters have no spells left and a fight is likely.
- A character who fights in the front rank is at half hit points or less and nobody can heal. Moving the wounded character to the back doesn't change this: the test counts the character, not where they stand.
- The party can carry no more.
- The light or the food won't last the way back.
- A character has died and the party can no longer hold a front rank.

In a fight that is plainly lost, players run. Convention P10 of the policy sheet says when. Send `evade` or a retreat, and report what the game did.

If a character dies, that is data. Play on with the survivors if players would. If the whole party dies, write how and why, then start a new slot with the same party file and the next seed the lead gave you. The new characters' players are the same people at the same table: they know what the first game's screen showed and nothing from the referee's side. Mark every decision row that rests on the first game's screen, and report the second game apart from the first. It is a second party at one table, not a second sample of the part. Raise a tougher party only when the lead's message allows it, in the way it says, and state it beside every result that party produced.

## When something looks broken

Check the tool and yourself before you blame the game. Most "defects" from earlier playtests were one of these.

1. Run `look` again. A scene printed after an error can be stale.
2. Decide which words you are reading. Feed lines, journal entries, refusals, and the descriptions of areas and features are the game's words. The map, the exits line, the `Marked on your map nearby` lines, and the phrase `A passage.` are the tool's drawing of the game's state. The tool never says a feature is in sight: it lists what the game has put on the party's map. With `--bxvtt` or `$BXVTT_DIR` set, the feed lines are the client's own text. Without it they are the tool's plain rendering of the same events. Say in your report which you had.
3. If you used any wrapper or filter, send the raw command without it.
4. Send the command once more. Note whether the result repeats.
5. Read `ref log --prompts` for what a trigger told the referee. This is a `stuck` use of the hat. Count it. The dice the game rolled are in the full `ref log`, which waits for the audit unless the defect can't be understood without it.
6. Name the layer: the module's content, the conversion, the engine, the client's wording, the play tool, or your own error. If you can't tell, name the two it might be and what would settle it.
7. Work around it as a referee would, with a referee command, and record the command. Don't edit a file to fix it.

Report it with the exact command and the exact output. "The fight felt unfair" can't be acted on. "The area text says the creature faces away, and the feed says the party is surprised" can.

## The report

Save one report per assignment to `reviews/playtest-<round>-<agent>-<parts>.md`, using [references/report-template.md](references/report-template.md). Read the template before you start writing, and fill every section. Then reply to the lead with the file's path and the level range for each part.

The report gives no score out of 10. It gives the counts, the level from the anchored table with its evidence, the hinge rolls, your rulings, and your findings in order of how much play they cost. Your own impression has one labelled paragraph, and nobody compares it between rounds.

## References

- [references/measurement.md](references/measurement.md): read before `new`. It defines the decision log, every count, the anchored levels, the hinge-roll table, the control part, and what a lead may conclude from two rounds.
- [references/old-school-play.md](references/old-school-play.md): read before `new`, for how the party behaves, and again when you sort your findings, for the test that separates a defect from the genre working as designed.
- [references/referee-policy.md](references/referee-policy.md): read before `new`. Open it again whenever you put on the referee's hat for a `ruling` or a `voice`.
- [references/report-template.md](references/report-template.md): read when the last part is measured and you are ready to write.
- [references/campaign-pass.md](references/campaign-pass.md): read instead of "The site pass" when the lead assigns one party carried across many parts.
