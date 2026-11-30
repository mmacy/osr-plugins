# The playtest report

Contents:

- Rules for the whole report
- The template
- How to write a finding
- Before you send it

## Rules for the whole report

- Save it to `reviews/playtest-<round>-<agent>-<parts>.md`, such as `reviews/playtest-r2-p4-mill-ferry.md`. This is the only file you write outside your scratch directory.
- Write for a builder who wasn't there. Give the part, the area's name, and the cell for anything you describe.
- Quote the game's text exactly, in quotation marks. Quote the text that worked as carefully as the text that didn't, because builders protect what you name.
- Mark every problem with its layer: `content` (the module), `conversion` (how it was built for the game), `engine`, `client wording`, `play tool`, or `my error`.
- Give no score out of 10. The verdict is the level and its evidence.
- Keep the story short. The measures and the findings are what the builders use.
- The order is the one in the skill's site pass: measure, then write sections 1 to 6 and save the file, then audit (`ref log`, `ref view --level`, `ref story`), then write section 7. Don't go back and change the earlier sections. If section 7 shows that an earlier statement was wrong, say so in section 7. If the audit was refused, section 7 says so (see "An adventure with no referee" in the skill).

## The template

Copy from here. Replace each line in angle brackets. Repeat the per-part blocks for each part you played. If you played a part twice because the whole party died, give each game its own row in section 1, its own block in section 2, its own rulings table, and its own fate column in the party table, and label the second "second party, same table".

```markdown
# Playtest <round> <agent>: <parts>

Build: <adventure file name and its sha256, as `new` printed them, without the directory>. Tool: <play tool version>, feed text <plain | bxvtt>. Engine: <bxapi and engine versions, as `new` printed them>.
Party file: <playtest/parties/...>. Character seeds as in the file. Game seeds: <part: seed, part: seed>. Policy sheet: <playtest/policy.md, or your own>, <n> rows changed or new (section 8).
Slots: <slot names>. None is ended.
Budget: <player commands at the part> of <the brief's figure>. Town commands: <n>. <Finished, or unfinished and why.>

## 1. Verdict by evidence

| Part | Level (range over hinges) | Finishable from the screen | Deaths | Run of luck | One sentence of evidence |
| --- | --- | --- | --- | --- | --- |
| <part> | <3 (2 to 3), or 3 unfinished> | <yes or no> | <1 warned> | <about 1 in 3> | <what the level rests on, with decision ids> |

<For each part, the evidence line for the level: each test, passed or failed, with a decision id, a command number, or a ledger row.>

<One paragraph on the assignment as a whole: what the parts have in common in their counts.>

## 2. The measures

### <Part>

From `log --counts`, under its own names:

| Measure | Value |
| --- | --- |
| Commands (at the part, in town) | |
| Steps | |
| Walk, act, upkeep | |
| New-text commands | |
| Longest empty run (commands, steps, from cmd to cmd) | |
| Commands to the first encounter or new text | |
| Encounters opened | |
| How encounters ended | |
| Fights (with the rounds in each) | |
| Deaths | |
| Wounded to 1 | |
| Hat occasions (start, key, stuck, ruling, voice, audit, unclassed) and referee commands | |
| Referee load per 100 commands | |
| Refusals | |

Counted by me:

| Measure | Value |
| --- | --- |
| Commands to the first choice | |
| Decisions (informed, blind forks, order only, after a look) | |
| Informed decisions with a consequence, and their kinds | |
| Discoveries | |
| Talked or waited out | |
| Rulings made (from the rulings table) | |
| Occasions with two reasons | |
| One-action fights | |
| Death tags | |
| Finishable from the screen | |
| Spoiling looks | |
| Instructions that couldn't be carried out | |

The decision log:

| id | cmd | where | kind | options | evidence | took | class | consequence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

The hinge-roll table:

| cmd | roll | chance | happened | otherwise | level otherwise |
| --- | --- | --- | --- | --- | --- |

## 3. The session in brief

### <Part>, expedition <n>

<Six to ten bullets. The hook line you wrote in town. Each choice by its decision id. The moments of tension, surprise, or delight, with the text quoted. The stretches where nothing happened, with command numbers. How it ended.>

## 4. What worked

<Numbered, most important first. For each: where, what happened, the text quoted, why it worked in terms of what the players knew and chose, and the layer that deserves the credit.>

## 5. What didn't work

<Numbered, by how much play it cost, most first. Each one written as a finding (see "How to write a finding"). Cover, where they apply: descriptions, options, pacing, danger, treasure and reward, the quest, whether the place's story reached the players, and the referee's load.>

## 6. What looked broken

<Numbered. Each with the exact command, the exact output, what you expected, the layer, whether it repeated, and how you worked around it. Put tool problems last and mark them `play tool`.>

## 7. Learned afterwards from the referee's side

<Written after `ref story --site <part>`. For each part: what was there that you never found, and for each thing, whether the players' screen gave any way to discover it. Then the story-reach count: facts in your discoveries list, facts that reached the players only through your narration, facts that never reached them. Then anything in sections 1 to 6 that this reading shows was wrong.>

## 8. The numbers

The party:

| Character | Class and level | Hit points | Armour class | Spells memorized | Fate |
| --- | --- | --- | --- | --- | --- |

Total hit points: <n>. Front rank: <names and armour class>. Sleep spells: <n>.

Per return to town, from `ledger`:

| Return | Day | Parts | XP each | Coins in (gp) | Coins spent (gp) | Deaths | Quests | Commands | Referee actions | Treasure left (gp), from my notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

Rulings as the referee:

| cmd | row | asked | text said | ruled | default | marks | effect |
| --- | --- | --- | --- | --- | --- | --- | --- |

Policy rows changed or added: <row, the change, the reason>.

What I did that a reader should know: <an accidental look at a forbidden file, decisions made after a spoiling look, what a second game's players knew from the first, a tougher party and how it was raised, a round resolved without a decision, a convention that overrode what the players wanted, a helper that hid output, refusals that were your own errors, a branch played in a fork>.

## 9. Impression

<One paragraph, in your own voice, of what the counts don't carry. It is an opinion, and it isn't compared between rounds or playtesters.>
```

## How to write a finding

A builder can act on a finding that has all of these. A finding without the first three is an opinion.

1. **Where:** the part, the area by name, and the cell.
2. **What you sent:** the exact command.
3. **What came back:** the text, quoted.
4. **What the players knew and expected at that moment.**
5. **The cost:** commands spent, characters lost, treasure or content missed. Use the counts.
6. **The layer.** If you can't tell, name the two it might be and what would settle it.
7. **A proposed change, stated as a result:** "the party should get one round to choose before this fight", not how to build it.
8. **How to see it again:** the slot, the seed, and whether it happened every time or once.

An invented example:

> **The sluice fight opens with no chance to choose (conversion).** Mill, sluice room (9, 4), slot `p4-mill-a`, cmd 72: `go 9,4` printed "The party meets 5 giant rats, 10 feet away. The monsters attack. Battle is joined." The area text two cells earlier says the rats "are busy at the grain sacks", so the players expected to be able to back out. It cost the only sleep spell (D6 never became a decision) and it happened on both expeditions. The party should see the rats from the doorway and get one round to choose.

Give one entry per cause. When three symptoms share a cause, write the cause once and list the symptoms under it.

## Before you send it

1. Check every count against `log --counts` and `ledger` once more. A count you can't reproduce comes out, with a note.
2. Check that every level test has its evidence beside it.
3. Check that every quoted line is exact.
4. Search the report for anything you learned only under the referee's hat that appears in sections 3 to 5 as if the players knew it. Move it to section 7. A `key` look is the referee's side too.
5. Reply to the lead with the report's path and, for each part, the level and its range.
