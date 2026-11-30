# Measurement of play

Contents:

- Why there is no score
- The decision log you keep while playing
- The counts, each defined from the log
- The anchored levels
- The hinge-roll table and the odds
- Seeds, two playtesters, and the range
- The control part
- What a lead may and may not conclude from two rounds
- What this framework can't measure

## Why there is no score

A score out of 10 from one playtester measures the playtester as much as the adventure. Two raters gave the same part 6 and 3 on the same build, with the same sentence of explanation beside each number. A score also hides the dice: a session in which five attacks missed a character with 1 hit point reads as a safe part.

So you report four things that a second reader can check against your command log:

1. Counts taken from the log and from a decision log you keep while playing.
2. A level from an anchored table, where each level is a list of tests on those counts.
3. A hinge-roll table: the rolls that decided the session, their odds, and the session that the other result would have given.
4. Your rulings as the referee, from your policy sheet.

The design rule for every definition below is that two playtesters who had the same session report the same thing. When a definition forces you to judge, it also makes you cite the line that supports the judgement, so that a lead can recount it.

## The decision log you keep while playing

Write a row before you act, every time the party could do two or more different things. You can't rebuild this afterwards, because afterwards you know how it went.

| Field | What goes in it |
| --- | --- |
| `id` | D1, D2, and so on. |
| `cmd` | The `#N` in the last status line when you write the row, which is the number of the last entry in the tool's log. Write it as `after #22`. The numbers count referee entries too. |
| `where` | The part, the area's name, and the cell. |
| `kind` | One of `route`, `engage`, `resource`, `risk`, `deal`, `leave`. |
| `options` | Each thing the party could do now, in a few words. At least two. |
| `evidence` | The text on the players' screen that bears on the choice, quoted, or `none`. |
| `took` | The option you chose, and one clause of the players' reason. |
| `consequence` | Filled in later: the log line where the choice made a difference, or `none seen`. |

The kinds:

- `route`: which way, which area first, which part of the place.
- `engage`: fight, talk, evade, wait, or go around.
- `resource`: spend a spell, an item, light, or time, or keep it. Rest or press on.
- `risk`: open, touch, take, or cross something the screen gave a warning about.
- `deal`: accept terms, pay, trust, keep, or give back.
- `leave`: go home now or go on.

In a fight, write one row for the opening plan and one for each change of plan. Don't write a row per round.

At the end of the part, class every row. The class follows from the fields, not from how the choice felt.

| Class | Test |
| --- | --- |
| Informed decision | `evidence` quotes text from the players' screen, and the options would have sent different commands. In a second game after a whole-party death, the evidence may quote the first game's screen. Mark such a row `earlier game`. |
| After a look | The option taken rests on something that only the referee's side showed, or the row was written in a room after its `key` look and isn't on the list you wrote before the look. It is not an informed decision. |
| Blind fork | `evidence` is `none`. Two unmarked passages are a blind fork. |
| Order only | You later did every option, and the order changed no death, wound, treasure, resource, or fact learned, and no later row's `took` rests on a fact the order put first. |

An informed decision **has a consequence** when you can cite a later log line where one of four things differs because of the option taken: a death or a wound, treasure gained or left, a resource that later ran short or lasted, or a fact the players learned from their own screen. If you can only argue that it mattered, write `none seen`.

An invented example:

| id | cmd | where | kind | options | evidence | took | consequence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D4 | after #60 | Mill, wheel room (7, 3) | risk | Cross the wet beam, or go back and round by the yard | "The beam is slick, and the race runs fast below it." | Round by the yard, because the dwarf wears plate | cmd 88: met the goblins in the yard at 60 feet and not at the beam's end at 10 |

D4 is an informed decision with a consequence.

## The counts, each defined from the log

Take every count from `node tools/play.mjs <slot> log --counts`, `ledger`, and your decision log. `log --counts` prints the totals for each part and for town under the names in the first table below. The second table holds the counts that only you can make, because the log can't see your decision rows or judge what a look revealed. Report them per part. Never estimate. Write "not counted" when a figure can't be had, and say why.

Printed by `log --counts`:

| Count | Definition |
| --- | --- |
| Commands | Accepted player commands tagged with the part. Town commands are on their own line. A refused command isn't in the log. |
| Steps | Cells the party entered. A `go` over five cells is five steps and one command. |
| Walk, act, upkeep | Each command by its type. Walk: moving, turning, stairs, travel. Act: doors, listening, searching, treasure, encounter commands, battle rounds, casting, using an item. Upkeep: lighting, resting, equipping, giving, dropping, reordering, buying, preparing spells. |
| New-text commands | Commands whose output printed an area description, a feature line, or a journal entry for the first time in this game. |
| Longest empty run | The longest run of consecutive commands with no new text, no encounter opening, and no feed line except movement, the opening of a door the party already knew, and upkeep, in commands and in steps, with the command numbers it spans. The log can't see your decision rows. If an informed decision falls inside the run, split the run there and report the longer piece. |
| Commands to the first encounter or new text | Commands from the first one given at the part to the first that opened an encounter or printed new text. |
| Encounters opened | The number of encounters that opened at the part. |
| How encounters ended | Each encounter as fought, evaded, turned, closed by the referee (with the outcome), or still open. The log can't tell an encounter the party talked its way through from one it waited out. |
| Fights | The number, with the rounds in each. A fight that a chase interrupts and that then resumes is one fight. |
| Deaths | Each death, with the character and the command number. |
| Wounded to 1 | Characters who started a fight above 1 hit point and ended a round at exactly 1. |
| Hat occasions | An occasion is a run of consecutive `ref` commands with no player command between them. The log classes it by the first word of the `ref note` that opens it: `start`, `key`, `stuck`, `ruling`, `voice`, or `audit`. An occasion with no opening note, or with a word the tool doesn't know, prints as `unclassed`, and you class it by hand from `ref notes` and say so. An occasion with two reasons is counted once, under the first. The line also gives the number of referee commands. One ruling can take two occasions, when the party has to move before the key can be read, so report the number of rulings from your rulings table beside it. |
| Referee load per 100 commands | `stuck` plus `ruling` plus `voice` occasions, per 100 commands. `start`, `key`, and `audit` are left out, because every part has them whatever it asks of a referee. If the tool's line counts your `key` occasions in the load, work the figure yourself and say so. |
| Refusals | Commands the game refused at the part. The log keeps them apart from the accepted commands. |

`ledger` prints one row for each return to town: the return's number and command, the game day and hour, the parts visited, `XP each` (with the monster and treasure parts and the number of survivors), `Coins in (gp)`, `Coins spent (gp)`, `Deaths`, `Quests`, `Commands`, and `Referee actions`. Copy the rows. Add from your notes the treasure the party knowingly left behind, which the ledger can't see.

Counted by you:

| Count | Definition |
| --- | --- |
| Commands to the first choice | The number of player commands at the part before your first informed decision. Count them in `log` up to that row's `cmd`. |
| Decisions | Informed decisions, blind forks, order-only rows, and rows after a look, as four numbers. Then the informed decisions that have a consequence, and the kinds present among them. |
| Discoveries | Facts about the place that the players could not have stated in town and can now support with a quoted line of player-side text. List each with its command number. |
| Talked or waited out | Of the encounters the log doesn't class as fought, evaded, turned, or closed by the referee: which the party talked through and which it waited out. |
| One-action fights | Fights in which one character's action in round 1 took half or more of the enemy out of the fight (dead, asleep, turned, or fled). Read it from the `battle` output. |
| Death tags | Each death tagged `choice`, `warned`, or `neither`. `choice`: it followed a decision row, which you cite, and that row's options or evidence name the danger that killed (the creature, the trap, or the hazard), or the row was written with that encounter open. `warned`: the screen printed a warning of that danger before it, which you quote, and the party went on. `neither`: anything else, including a death to a danger the cited row didn't weigh, such as a wandering creature met during time the party chose to spend. |
| Finishable from the screen | Yes if the part had no `stuck` occasion. Otherwise no, with the command numbers. |
| Spoiling looks | Hat occasions before the part ended that showed something the players could not know and that bore on a later decision. |
| Instructions that couldn't be carried out | Times the referee's text told the referee to do something no referee command can do. |
| Story reach | Filled in after `ref story`: of the facts on the referee's side that a player could care about, how many are in your discoveries list, how many reached the players only through your narration as referee, and how many never reached them. If the lead gave you a list of facts after your report, use that list. |

## The anchored levels

A level says what happened at the table. Apply the tests in order, and report the highest level whose tests all pass. Beside each test write the evidence: a decision id, a command number, or a ledger row. A test with no evidence fails.

| Level | Name | Tests |
| --- | --- | --- |
| 0 | Stopped | The part could not be finished: a `stuck` occasion had no remedy by any referee command, or the party could not reach the part or leave it. |
| 1 | Walked through | The part was finished or left, and no informed decision has a consequence. What happened would have happened to any party that kept walking. |
| 2 | Events | At least one informed decision has a consequence, and a level 3 test fails. |
| 3 | Choices with consequences | All of these. (a) At least two informed decisions have a consequence, and they are of two different kinds. (b) At least one discovery changed a later decision: cite the discovery's command number and the decision id. (c) The longest empty run is no more than a third of the part's commands. |
| 4 | A session with a shape | Level 3, and all of these. (d) A goal: the hook line names one, and the log shows it met or given up. Met means the feed printed an objective of that quest as done, or the party did or holds the thing the line names, at a command you cite. Given up means a `leave` row whose options name the goal. (e) A peak: one fight or reveal where a hinge roll or an informed `engage` or `risk` decision had a character's life or the part's largest treasure at stake. (f) An ending the adventure answers: a return to town printed a quest or an objective as completed, or a payment or a gift to the party, or else the ledger shows more experience from treasure than from monsters over the part's returns. (g) No death is tagged `neither`. |

Three rulings on tests (d) and (f), so that two playtesters agree:

- The hook line is the one you wrote in town, as amended on arrival if a quest's text first appeared there.
- The experience line doesn't pass (f) by itself, because every return prints one whatever the party did.
- A whole-party death fails (d): the goal was neither met nor given up.

Apply tests (d) to (g) only to a finished session: the party cleared the part, left it for good in a `leave` row, or died. If you stopped because your budget ran out, report the level that tests (a) to (c) give and write `unfinished` beside it. A lead doesn't compare an unfinished level with a finished one.

Report the level as it happened, and then as a range across your hinge-roll table (see the next section).

The level doesn't include referee load, defects, or the quality of the prose. Those have their own lines in the report, so that a fix to the tool doesn't move the level of the adventure.

An invented example of the evidence line: "Level 3. (a) D4 risk and D9 deal, consequences at cmd 88 and cmd 140. (b) The ledger entry read at cmd 52 led to D9. (c) Longest empty run 14 of 131 commands, cmd 20 to 33. Fails 4(e): no fight or reveal put a life or the strongbox at stake."

## The hinge-roll table and the odds

A hinge is a roll, or the rolls of one side in one round, where the other result would have changed one of these: whether a character died, how a fight ended (won, fled, lost), or whether the party reached the part's largest treasure or its main discovery. List hinges that went against the party as well as those that went its way. A roll with a chance of 90% or more that went the likely way isn't a hinge.

A ruling you made as the referee can be a hinge too. List it with the chance written as `ruling`, and give the branch for the other ruling.

| Field | What goes in it |
| --- | --- |
| `cmd` | The command number. |
| `roll` | What was rolled and what was needed, from the feed. |
| `chance` | The chance of what happened, from the tables below. |
| `happened` | The result, in a clause. |
| `otherwise` | The branch not taken, in countable terms: who would probably have died (any character whose hit points were no more than the attack's average damage), what would not have been reached, what the party would probably have done next. |
| `level otherwise` | The level you get by applying the tests again without the events that depended on the roll. |

Then report:

- **The level range:** the lowest and highest of the level that happened and every `level otherwise`.
- **The run of luck:** when two or more hinges went the same way, multiply their chances. "0.44 × 0.18, about 1 session in 12" tells a lead how often another party would see this session.

Work the odds from the numbers in the feed, which prints each roll and what it needed. When the feed gives a hit's damage and not its die, look a standard creature up in the SRD. For a creature that isn't in the SRD, give the chance to hit and write `damage die not shown`.

- **d20 needing N or more:** (21 - N) × 5%. Needing 17 is 20%.
- **X in 6:** X × 17%, rounded. Surprise on 1 or 2 is 33%.
- **All of several independent rolls:** multiply. Four attacks that each miss 70% of the time all miss 0.7 × 0.7 × 0.7 × 0.7 = 24% of the time.
- **Initiative:** each side rolls d6 and ties are rolled again, so each side acts first half the time.

| 2d6 total at least | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chance | 83% | 72% | 58% | 42% | 28% | 17% | 8% | 3% |

| 2d8 total at least | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Chance | 84% | 77% | 67% | 56% | 44% | 33% | 23% | 16% | 9% |

The 2d8 row is for sleep, which affects 2d8 Hit Dice of creatures. These odds are for the B/X dice the engine rolls. The adventure plays under B/X whatever rule set its module used.

An invented example:

| cmd | roll | chance | happened | otherwise | level otherwise |
| --- | --- | --- | --- | --- | --- |
| 91 | Sleep, 2d8 against nine 1 HD goblins, needed 9 or more to drop them all | 56% | All nine slept | Three or four goblins awake against a front rank of two. The thief (2 hp) is in reach and probably dies. The party still wins. | 3 |
| 118 | The ogre's club at the cleric (3 hp), needed 13, rolled 12 | 60% miss | The cleric lived and turned the skeletons next round | The cleric dies (average damage 5), nobody turns the skeletons, and the party flees without the strongbox | 2 |
| 131 | Ruling: the ferryman waits for a late party (no odds in the key) | `ruling` | The party crossed with the strongbox | The party camps on the bank overnight with 2 turns of light | 3 |

For this session the level that happened is 3, the level range is 2 to 3, and the run of luck for the two rolls is 0.56 × 0.60, about 1 session in 3.

## Seeds, two playtesters, and the range

A lead assigns two playtesters to each part. They use the same party file and two different game seeds, called A and B, fixed by the lead and reused in every round. Neither reads the other's report before writing its own.

The lead reports each measure as the pair, and the level as a range:

| Measure | Seed A | Seed B |
| --- | --- | --- |
| Level (range over hinges) | 3 (2 to 3) | 2 (2 to 3) |
| Informed decisions with a consequence | 3 | 1 |
| Longest empty run | 14 of 131 | 40 of 150 |
| Deaths | 1 `warned` | 0 |
| Referee load per 100 commands | 2.3 | 2.0 |

If the two levels differ by two or more, the lead reads both decision logs and both hinge tables first, and then assigns a third playtester on seed C.

A second game that one playtester starts after the whole party died is not seed B. Its players know what the first game's screen showed, so it is a second party at one table. Report it apart, and don't put it in the range.

What a seed fixes, as observed at bxapi 0.4.0: a character seed fixes that character's ability scores, hit points, and starting gold. A game seed fixes the dice only while two games send the same commands. Nobody has tested whether a change to the adventure's content shifts the dice a seed gives. A lead who needs that replays one command log twice on one build, and once on the next build, and compares the feeds.

The play tool's `fork <new-slot>` copies a game as it stands, with the dice in the same state. After a part is measured, a playtester can fork at a decision or a hinge and play the other option, and then report `otherwise` as played and not as estimated. Mark such a row `forked`. A fork can't show the other result of a roll, because the same commands give the same rolls.

## The control part

A control is one part of the adventure that the builders leave unchanged between two rounds: the same text, encounters, treasure, and referee material. Its job is to show a shift in the raters. If the part didn't change and its results did, the playtesters or the tool changed.

Choosing it:

- Pick a part of the same kind as the parts under test. A control that is nearly all text and has few choices exposes a rater who weights text, and a control that is one fight doesn't.
- If every part has to change, use the invented example adventure that the workspace's toolkit builds, and have every playtester play it first. It serves only while a pass of it yields at least two informed decisions with a consequence. A control with no choices can't show how a rater classes them.
- The lead doesn't tell the playtesters which part is the control.

Playing it: the control is a site pass like any other, with the standard party, its own slot, and the seeds the lead assigns for it.

Reading it, for the lead, before reading any other result of the round:

1. Compare the control's counts that come from the log alone (steps, commands, encounters, fights, ledger rows) with the earlier round's. These depend on the route the playtester chose. A large difference means the new raters play differently: more thorough, or quicker to leave.
2. Compare the counts that need the decision log (informed decisions, consequences, discoveries) and the level. A difference here, with similar log counts, means the new raters class decisions differently.
3. If either differs, recount: have one agent apply this file's tests to both rounds' control logs and decision logs. Use the recount to learn which rater departs from the definitions, and recount that rater's other parts the same way.
4. Treat any difference between rounds on a changed part that is no larger than the difference on the control as a shift in the raters.

A control that reaches level 4 can't show raters growing more generous, because no level lies above it. Compare its counts and the evidence for each test, not the level alone.

## What a lead may and may not conclude from two rounds

Record with every round: the adventure file's hash, the versions of the engine, the server, and the play tool, which feed text was in use, the party file, the seeds, and the policy sheet. `new` prints all but the last, and `log` repeats them in its header. A comparison is void when any of them changed and the report doesn't account for it.

A lead may conclude that a change worked when all of these hold:

- A measure moved outside both rounds' ranges. For example, the longest empty run was 40 and 55 before and is 12 and 18 now.
- The control didn't move by as much.
- The party file, the seeds, and the policy sheet were the same.
- The higher result doesn't rest on a run of luck. Check the level range, not the level that happened.

A lead may also conclude from events: "both playtesters reached the cellar from a clue on their own screen this round, and neither did last round" is evidence. Write the list of such events before the round (the main discovery reached from the players' side, the largest treasure taken, resistance met on the way out, the reason for something learned), keep it from the playtesters, and mark it from their logs afterwards.

A lead may not conclude:

- Anything from one playtester's level moving by one step.
- That a part improved because its level rose while its hinge table shows a run of luck under about 1 in 4.
- That a defect is fixed because nobody met it. After each report is in, give the playtester the earlier round's findings and ask for one word on each: fixed, still present, or not met.
- That two rounds are comparable when the parties differed. The number of sleep spells and the front rank's armour class decide most first-level fights. One more caster changes every count in the fights row.
- That a part is good because the playtester's impression paragraph is warm. The paragraph is there to carry what the counts can't, and it isn't compared.

Blind play is expensive, so don't spend it on regression. An agent that isn't blind can replay an earlier command log on the new build to check each old defect.

## What this framework can't measure

- **Whether people would enjoy it.** A level says that choices had consequences and that the session had a goal, a peak, and an ending. It doesn't say the table laughed.
- **The quality of the prose.** The counts show that new text arrived and that you quoted it. They don't show that it was good. Your findings and your one paragraph of impression carry that.
- **Options the playtester didn't think of.** A decision exists in the log only if you saw two options. A more inventive playtester sees more, and the recount can't add rows that were never written.
- **A human referee.** One agent playing both sides rules cleanly and never improvises a scene. Parts that live on conversation measure lower here than they would play at a table, and the referee-load figure is the only sign of it.
- **Patience.** An agent walks 200 empty steps without complaint. The longest empty run is the stand-in for boredom, and it is a crude one.
- **Rare events.** Two seeds are two samples. A fight that kills a party one time in five will usually look safe. The hinge table shows the risk only when the roll came close.
- **The campaign.** These measures are for one part in one game. Wealth, attachment to characters, and consequences that follow a party between parts need the campaign pass.
