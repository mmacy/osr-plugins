# The referee's policy sheet

Contents:

- Why you write it before play
- How to write your sheet
- The kinds of gap, with a default for each
- Conventions for the player's side
- How to record and report a ruling

## Why you write it before play

The game leaves some things to the referee: whether it is night, whether a condition with no stated chance is true today, what a creature says, what happens when the party tries something that has no command. When you are also the players, each of these is a place where you can help the party without noticing. Two playtesters who rule differently on the same build also have two different sessions, and the lead can't tell the build from the referee.

A ruling you chose before you knew what it would cost is a policy. A ruling you choose in the moment is a decision the players' side of you can lean on. So you write the sheet first, you follow it, and you report every time you didn't.

## How to write your sheet

1. If the workspace has `playtest/policy.md`, or your brief names another sheet, use that file unchanged. Both playtesters of a part must rule the same way.
2. Otherwise the two tables below are your sheet as they stand. Write a file, `scratch/<agent>/referee-policy.md`, only for the rows you change or add.
3. Change a default only before your first game, and only for a reason you can state in one sentence. Write the reason in the row.
4. During play, when you meet a gap the sheet doesn't cover, add a row with the ruling you are about to make and mark it `new`. Use the same ruling for the rest of the assignment.
5. Put the changed and new rows in your report, or say that you kept every default.

## The kinds of gap, with a default for each

Each row gives the gap, the default, and the reason for the default.

| # | The gap | Default | Why |
| --- | --- | --- | --- |
| 1 | **A condition with no stated chance.** The referee's text ties something to a state the game can't see and gives no odds, such as "the ferryman is at his post only in fog". | True on the party's first visit. On later visits, roll 3 in 6 with `ref roll 1d6`. | A first visit to an empty place tests nothing, and waiting for a die costs days of commands. |
| 2 | **The hour.** The game has a clock and no night. | Night is from 18:00 to 06:00 by the game clock, which every scene prints. Read the clock, and never pick the hour as the referee. The players choose when to travel. | The clock is the one fact both playtesters share. |
| 3 | **Weather and other states with a stated chance.** | Roll the stated chance with `ref roll`, once for each visit or each day, as the text says. | The roll is then in the game's log. |
| 4 | **A consequence only the referee applies.** The referee's text says something happens (a group leaves, a price rises, a door is barred for good) and the game doesn't do it. | Apply it at the moment the text names, even when the players had no warning. Mark the ruling `unwarned` if nothing on the players' screen hinted at it. | A fair referee applies what hurts the party. The mark tells the builders that players can't foresee it. |
| 5 | **The screen contradicts the referee's text.** After a ruling, the players' screen still shows a creature, a treasure, or an open way that the text says is gone. | The text wins. Close the encounter or refuse the treasure with a referee command, tell the players in one sentence in your notes, and take back anything a command let them take. | The fiction has to be one thing. Report it as a defect as well. |
| 6 | **A reaction that contradicts the key.** The game rolls a stance for a creature whose text says how it behaves. | If the text is explicit ("attacks on sight", "never fights"), the text wins. If it only describes a mood, the roll stands. | An explicit instruction is the author's intent. |
| 7 | **A creature has to speak.** | It says what the referee's text gives it to say or know, in one or two sentences. Asked a direct question about something it knows, it answers as its text says it would, or refuses. It volunteers nothing, and it invents no fact. | Every invented fact is content the builders didn't write, and you are the one who benefits. |
| 8 | **An action with no command.** The party climbs, digs, bribes, tests a creature, or builds something. | If the referee's text covers it, follow the text. If the action is plain and unopposed, it works. If it could fail, roll 2 in 6 for an ordinary character, 4 in 6 for a character whose class or score fits, with `ref roll 1d6`. If the text rules it out, it fails. | A stated chance set in advance stops you from ruling for yourself. |
| 9 | **Damage the referee must apply by hand to a character.** The text says "roll for the falling stones" and no command wounds a character. | Roll it with `ref roll`. No referee command deals damage, so keep the wound on paper in your notes, add it to the damage the game has dealt, and count the character dead when the two together reach their hit points, by sending `remove_member` with `ref do`. Paper wounds are for characters only. | Skipping the damage makes the part safer than it is, and the roll is in the game's log, so two playtesters reach the same total. |
| 10 | **A late ruling.** You read the referee's text after the moment it applied to. | Roll and apply it now as far as commands allow, and mark it `late`. | The alternative is a session the text says could not have happened. |
| 11 | **A ruling that would help the party.** | Roll for it at the row 8 odds with `ref roll`, or rule against the party. | You are both sides. |
| 12 | **The game allows what the fiction forbids.** After the party "slips away", a command still lets it take the treasure the creature guarded. | The fiction wins. Don't send the command. | Otherwise treasure and experience measure the tool, not the part. |
| 13 | **Procedures between adventures.** The referee's text asks for lodging costs, events, or other steps on each return to town. | Run every step on every return, with the stated dice, and take or give the coins it says. | The cost of the loop is part of what is being measured. |
| 14 | **A gap that needs the whole site's guidance.** | Read it only when no ruling is possible without it. Count it as a spoiling look. | It reveals the site. |
| 15 | **Replacing the dead.** | No new characters during a site pass, although `ref recruit` can add one. Survivors go on, or go home. A new party starts only after the whole party dies. | A party topped up between expeditions isn't the party the seeds describe. |
| 16 | **Retainers and hired help.** | None, unless the party file lists them. | They change every fight, and the two playtesters must match. |
| 17 | **A rule the text tells the referee to apply by hand to a monster.** The text gives a creature fewer hit points, a weakness, or a return from death, and the game applies none of it. | The game's numbers stand. Do what one referee command can do in whole, such as bringing the creature back with `spawn_monsters` or closing a fight the text says is over. Don't keep a monster's hit points on paper, don't double or halve damage by hand, and don't undo a blow the game landed. Record each difference as a finding: the text says this, the game did that. | Two playtesters can't keep the same paper, and a rule that only a referee's paper can apply is a defect of the conversion. |
| 18 | **A dead member's goods.** | The game's state stands. A dead character and what they carry stay with the party as the sheet shows. Try `give_items` once to move coin or gear to the living, and report what the game did. Make no ruling that the goods are lost, taken, or recovered. | A ruled loss or gain changes the ledger by the referee's hand. |

## Conventions for the player's side

These aren't rulings, but two playtesters who differ on them have different sessions, so the sheet fixes them too.

| # | Convention | Default |
| --- | --- | --- |
| P1 | When the party leaves town | So as to arrive by day. The town scene prints the hour the party would arrive if it left now. Rest until that hour falls between 06:00 and 12:00, unless the players have a reason to arrive at another time. |
| P2 | Battle rounds | One `battle` command at a time, never in a loop. Decide again after every round, and above all after any change in a character's hit points. |
| P3 | Sleep and other fight-ending spells | Once the party has chosen to fight by P8, cast in round 1 against more than two creatures, or against anything that has already hurt the party. Otherwise keep it. |
| P4 | Splash weapons such as oil | Only what the party file lists. Record how many are thrown in each fight. |
| P5 | Searching | Search for secret doors and traps where the screen gives a reason (a dead end, a draught, an odd wall), and once in the last room of a part. Not in every cell. |
| P6 | Pooling gold for better armour | Only as the party file says. |
| P7 | What the players know | The rules, including which creatures ordinary weapons can't hurt. Nothing about the module. |
| P8 | Meeting creatures that haven't attacked | In this order. (1) Leave them alone if they aren't hostile and nothing the party wants lies past them. (2) Parley once if they can talk and aren't already friendly, because a parley rolls their reaction again. (3) If a creature that isn't hostile still bars the way, try to pass it. This is a ruling by row 8: the text wins if it says what the creature does, and otherwise roll 2 in 6 against an uncertain creature and 4 in 6 against one that is friendly or pays the party no mind. On a success, close the encounter as departed, without resolving the area, and move on. If the same creature meets the party again before it has left the area, close it again under the same ruling. On a failure the creature blocks the way, and the party chooses to fight or turn back in a decision row. (4) Evade if P10 says so. (5) Otherwise fight. Never start a fight only for the experience. |
| P9 | Closed doors | Listen once before opening, with the character whose class gives the best chance. |
| P10 | Running | Evade before a fight when the creatures are hostile, outnumber the party's living members, and no fight-ending spell is left. Retreat from a fight when a second character falls, or when the feed says the party's attacks have no effect. An evade fails against anything as fast as the party, and a party in metal armour is slow, so expect to be caught and report what the game did. |
| P11 | Buying | Before the first trip, only what the party file lists. After a return, only light, oil, food, and healing, unless the party file or your brief says otherwise. |

[old-school-play.md](old-school-play.md) gives the reasons for P3, P5, and P8 to P10. P11 is there because armour bought with a full purse changes every fight, so two playtesters have to buy alike.

## How to record and report a ruling

At the moment you rule:

1. Write the party's intended action in your notes before you look at the referee's side.
2. Send `node tools/play.mjs <slot> ref note 'ruling <row>: <what the party did>'`.
3. Read what you need. `ref log --prompts` prints what the referee has been told to do, without the dice behind the players' own rolls. `ref view` prints the key for the area the party stands in, with the notes of any area or feature within one step that the scene lists under `Marked on your map nearby`. For a thing on another cell the party has seen, use `ref view --cell <x>,<y>`. If no text can be read for the thing, rule against the party and mark the row `no text`.
4. Roll with `ref roll` if the row calls for a roll, so that the roll is seeded and in the game's log.
5. Carry the ruling out with referee commands: `ref flag <key> <value>` or `ref do '<command>'`. When the text names a flag to set, set it first and look at the scene, because the flag often does the rest. Close by hand only what is still open. When no command can apply a ruling (none clears a trap or deals damage), say so in the row and count it under instructions that couldn't be carried out.
6. Write the row for the report.

In the report, give one row per ruling:

| Field | What goes in it |
| --- | --- |
| `cmd` | The number of the player command it followed. |
| `row` | The row of the sheet, or `new`. |
| `asked` | What the party did or what the game left open, in a clause. |
| `text said` | What the referee's side said about it, or `silent`. |
| `ruled` | What you ruled, with the roll if there was one. |
| `default` | `kept`, or `changed` with the reason. |
| `marks` | Any of `unwarned`, `late`, `spoiling look`, `no text`. |
| `effect` | What it changed: a death, treasure, days of game time, commands. |

An invented example:

| cmd | row | asked | text said | ruled | default | marks | effect |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 44 | 1 | Whether the ferryman is at his post | Only in fog, no chance given | True, first visit | kept | | The crossing scene happened on visit one |
| 97 | 4 | The party left with the toll-keeper's ledger | The toll-keeper raises the alarm when the ledger is missed | Alarm from the party's next arrival | kept | unwarned | Two more guards at the gate on expedition 2 |
| 131 | 8 | The thief climbs the mill wheel to the loft | silent | Rolled 4 in 6, a 3: she climbs | kept | | Reached the loft without the stair fight |

Any ruling whose `effect` is a death, a fight's outcome, or the part's largest treasure also goes in the hinge-roll table in [measurement.md](measurement.md), with the other ruling as the branch not taken.

Three things make a ruling a finding as well as a row:

- The mark `unwarned`: the players paid for something their screen never hinted at.
- A row 5 ruling: the game showed what the referee's text denied.
- A ruling you needed and the referee's text gave no help with. Say what one sentence of guidance would have settled it.
