# Fun: a builder's checklist

Contents:

- How to use this checklist
- 1. A decision before the first fight
- 2. Stakes the players can see
- 3. Something to find that pays
- 4. A scene that plays without the referee
- 5. No long empty walks
- 6. Secrets the players can discover
- 7. Creatures to talk to
- 8. Danger that is earned
- 9. Text that stays true
- 10. An ending
- 11. A reason to come back, and a link to somewhere else
- What is not yours to fix
- The short form

## How to use this checklist

Run it twice. Read it before you draw the map, because items 1 to 4 decide the map. Run it again after you have played your own part as a player, on the build you are about to report.

Each item has a test you can apply to what you saw in play, the usual cause of a failure, and the fix. The tests are about the players' screen. A thing that is in the referee's text and not on the players' screen does not pass.

This checklist is for building. It doesn't measure anything. Measurement is the playtesters' work in [the playtest skill](../../playtest-adventure/SKILL.md): they report counts, a level from 0 to 4 with its evidence, and the rolls a session hung on, and no score.

Read [old-school-play.md](../../playtest-adventure/references/old-school-play.md) before you use the checklist. It says how a competent party plays B/X, and it gives the test that separates a defect from the genre at work: could the players have known, and could they have chosen? This checklist uses that test. Lethal danger is fair when the answer to both is yes. Nobody balances an encounter or raises a reward to answer a finding the genre explains.

Play with the party in `playtest/parties/standard-level-1.json`, or the one the brief names, with its spells prepared. The checker's party, at level 8 with 600 hit points, tells you nothing about how a site feels.

## 1. A decision before the first fight

**Test.** Before the first battle starts, did you make a choice that had more than one reasonable answer? Count the commands from arrival to that choice.

**What kills it.** A keyed encounter with the stance `attacks` joins battle in the move that enters its area. The players read "The monsters attack." before they read the room. After that line the only option is to roll until something is dead.

**Fix.**

- Show what waits one area early, with a once-only journal entry on the approach.
- Use `attacks` only where the module says the creature attacks on sight and nothing suggests the party sees it first. A creature that defends its place, or is unaware, slow, trapped, or asleep, is `hostile`, which gives a party that isn't surprised one round.
- Give the map a second way: a side room to look into, a way round, a place to stand off.
- Put the creature beyond the doorway, not on it, when the module allows.

A decision counts only if the game can carry out each answer. "The players could sneak" is not a decision in a game with no command for sneaking.

## 2. Stakes the players can see

**Test.** At the moment of the choice, did the screen tell you what you might lose and what you might gain?

**What kills it.** Danger that arrives with no sign. A reward the players don't know exists. A choice that turns out to have had only one outcome. An instruction in the quest that costs the party something the quest never mentions.

**Fix.**

- Every danger gets one honest sign before it is beside the party: tracks at a den's mouth, marks on a door, a body.
- When an action can lose the party something for good, the warning comes first, in the words of whoever will take it away.
- If a quest's objective has a cost, word the quest as the choice it is.
- A warning sign must point the right way. A sign that says "this kills" on a thing that is nearly always a gift removes the fun it was meant to make fair.

## 3. Something to find that pays

**Test.** When you went home, were you carrying something, or did you know something, that you didn't when you arrived? Could you have won it some other way than by killing its guard?

**What kills it.** A site that is a fight and nothing else. A quest that completes with a sentence and no pay. A quest that says the party learned something the game never showed it. Treasure lying in the open beside creatures with no reason to fight, so that the errand feels like a robbery. Treasure that only a fight can win. A site that asks for risk and holds no payoff of any kind.

**Fix.**

- If the scenario is to find something out, put the answer on the map and complete the objective when the party takes it.
- Where the module says the party is hired, pay the default fee, in town.
- Make reaching a treasure an act: opening, digging, crossing, bargaining. A cache that is taken by standing on a labelled cell has no friction.
- Tell the players what they have found. A gem with no name and a line that says only who took it is a number.
- Don't add treasure the module doesn't have, and don't scale what it has. A fee that is small beside the treasure is the genre. If the site asks for risk and the module gives it no payoff at all, say so in your account for the owner.

## 4. A scene that plays without the referee

**Test.** Count the times you had to act as the referee to make progress. For each, ask whether a table with no referee would have been stuck, or would only have missed something.

**What kills it.** The module's best idea living in the referee's notes, with nothing on the referee's screen to say when to use it. An instruction the app can't carry out. A procedure the referee must remember at another site, days later. A referee told to roll with no odds given.

**Fix.**

- Sort every statement before you build: the game runs it, a flag makes it run, the referee is prompted, or the game can't. Make the path with no referee correct first.
- Where the referee must act at a place, add a prompt there.
- Where the module leaves a chance or a frequency to the referee, roll it once at build time, or tell the referee what to assume. Never leave the referee to invent odds.
- For every "by hand" instruction, name the control, mechanise it, or say plainly that the game can't. An instruction that can only be carried out by removing a character from the party is a defect.
- When the referee sets a flag that means "nothing happens now", give the players a line. A silent screen reads as a fault.
- The first thing a referee reads at a site must not be its central secret, if the same person may be playing solo.

## 5. No long empty walks

**Test.** Read the walk and act totals and the longest empty run from `log --counts`. Look for any stretch of cells with the same text, or none, and nothing to find.

**What kills it.** Cells outside every area, which have no text at all. A tunnel drawn to scale that takes forty moves each way. A dead end with nothing at its end. One paragraph printed twenty times in a row. A fee or a ritual paid on every pass.

**Fix.**

- Every cell the party can stand on is in an area with a name and a sentence or two.
- If connecting cells are more than about a third of the main route, shorten them on the grid and keep their shape.
- A dead end, a loop, and a side path each need one small thing at the end, or they go.
- Keep the text of a long area to one short sentence.
- Don't describe the far end of a long passage at its mouth. That spends its only surprise.
- A stretch of ten commands with nothing in it is a defect.

## 6. Secrets the players can discover

**Test.** After playing, read the referee's key. List what you didn't know. For each item, could a player have found it out by doing something?

**What kills it.** A disguise the players never see through, even after the fight. A hidden room with no sign that it is there. A fact about who a creature was that only the referee reads. A hidden thing whose only route is one search roll that can fail for good. Narration so careful not to name a thing that the care itself gives it away.

**Fix.**

- Each fact the module tells only the referee gets one plain physical trace, in the place it belongs to, that stays true afterwards.
- Each secret gets one clue a player can notice and act on. A detail, not a signpost.
- Make pairs. A detail in one place that matches a detail in another lets the players make the connection themselves.
- What is learned at close quarters goes in a journal entry on the creature's defeat.
- Where a clue points at a hidden door, add the referee's flag that reveals it when the party searches there, so that the story doesn't hang on one roll.
- A clue that is found is the best line in a site. The lines that playtesters quote back are short and physical, and they let the reader work something out.

## 7. Creatures to talk to

**Test.** When you met a creature that didn't attack, did the screen tell you what it wanted? Could you go on with the game without killing it?

**What kills it.** An encounter that opens, says the creatures pay the party no mind, and then blocks every move until someone attacks, leaves, or calls the referee. A talk command that is a reaction roll and can start a fight with the creature the players were told to befriend. A band of named characters with statistics and no purpose.

**Fix.**

- At the first meeting, a journal entry says what the creature wants, in its own terms.
- If harming it loses the party something, that line says so.
- Keep such a creature in a one-cell area, so that its encounter doesn't open again on every step. If it comes to a fight there, only two characters can fight side by side, so don't use a one-cell area for a fight the module sets in the open. [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md) has the entry.
- Give a wandering group a reason to be where the party meets it.
- Say in the referee's notes what a nonsense reaction roll means for a creature that can't be talked round.

## 8. Danger that is earned

**Test.** For each character who died or was badly hurt: could the players have known, and could they have chosen? A death that followed a warning or a choice is the genre at work. A death with nothing on the screen before it is a defect.

**What kills it.** A trap or an ambush that costs hit points with no sign before it. A trap that hits the whole party on the first step. A creature the party has no weapon against, met with no warning. A fight with no command that leads away from it. A second visit that plays the same as the first, so that nothing learned helps.

**Fix.**

- A trap that deals damage sits on one cell and strikes the one who steps there, with a warning the party can read from the rest of the room. A search finds a room trap only from the trap's own cell, so the warning is what lets the players go round it or choose who steps on it. Leave a way round, and put nothing the party must reach behind it, because the trap rolls again on each entry until it springs. [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md) has the entries on traps.
- A creature that ordinary weapons can't hurt gets one honest sign before the party reaches it.
- Keep the rule-system sheet's numbers, and don't tune an encounter until the party wins it. A fight the party can't win is fair when the screen warned of it and a command leads away. So the first sight has to make going in a choice, and the map has to leave a way back.
- One spell that ends a fight against weak creatures is the rules at work. Check what the party's spells do to your encounter, and say what happened in your account. Don't change the encounter to prevent it.

## 9. Text that stays true

**Test.** Read the feed in order through each fight and each return visit. Does any line contradict the line before it, or the state of the world?

**What kills it.** A description of living creatures in a room where they are dead. A journal line that says a creature hasn't seen the party, followed by the game's line that the party is surprised. A journal line in which a creature lowers its weapon, printed after the game's line that it died. A message about guides who are no longer alive. Mechanism showing through: an id, a flag, the word "door" on a hillside.

**Fix.**

- Area descriptions and features describe the place. Journal entries carry moments.
- Word a journal entry so that it follows the game's own line, and so that it is true whichever way the event came about.
- When the order of lines matters, split the trigger: the line first, with no consequence, and the consequences on a second trigger.
- Read every area name inside "The party enters the ...", and every item name after "takes the".
- Where the game owns a word you can't change, make your own text tell the player what the thing is and what can be done with it.

## 10. An ending

**Test.** What was the last thing you read before leaving the site, and the last thing you read in town? Would a player want to read either?

**What kills it.** A quest that completes on arrival. A completion line that is a receipt. A wrong put right with one flat sentence. A promise made by a rumour that nothing in the site keeps.

**Fix.**

- The completion line says what changed for the people who asked. A sting in it is better than thanks.
- Where the module supports a last sight or a last word, write it, and mark it as an addition.
- Where the easy way through a site leaves its secret untouched, the line at that moment tells the players that there was more.

## 11. A reason to come back, and a link to somewhere else

**Test.** Does anything in the site change on a second visit? Does anything in it point at another part of the adventure, or pay off something from one?

**What kills it.** A site with nothing left after one visit that the party must still walk through again. Sites that never connect. A thing the party needs that is held somewhere the players have no way to learn of.

**Fix.**

- Where the module links two parts, make the link reach the players from both ends: a name on an object here, the same name on a wall there.
- Where a site needs a thing from elsewhere, the site itself tells the players what the thing is and, if the module allows, who has it.
- Don't invent links the module doesn't have. Report a missing one for the owner.

## What is not yours to fix

Some things that look like faults in play belong to the game, and some are the genre working as designed. Don't write round either with invented rules.

**The game's.** Report each one with what you saw, so that the lead can file it. Check it against [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md) first. These were observed at osrlib 2.13.0 on 2026-11-28, and some might have changed.

- A party that flees is usually caught, and a party that gets away stays on the cell where it met the monsters.
- A keyed group that the party fled from is back at full number on the next visit.
- The game rolls surprise against a party that has just watched the creature.
- In an open room every character is in the front rank.
- A level is dark outdoors as well as in.

**The genre's.** Report each one as what happened, for the owner to accept or change. Change nothing to answer it. "A table for sorting findings" in [old-school-play.md](../../playtest-adventure/references/old-school-play.md) has the full list.

- One spell ends a fight against weak creatures.
- A fee is small beside the treasure, or advancement slows after a first large haul.
- An encounter can't be won by the party the adventure is for, and the screen warned and a way out was open.
- A first-level character dies to one blow after a choice.

## The short form

Run this against your own play-through before every report.

- [ ] I made a real choice before the first fight, within a few commands of arriving.
- [ ] The screen showed me what I stood to lose and to gain.
- [ ] I went home with something found, and the quest paid or the account says why it doesn't.
- [ ] A table with no referee can finish the site, and every place the referee is needed has a prompt.
- [ ] No cell is without text, and no stretch of ten commands has nothing in it.
- [ ] Every fact in the key that I didn't learn in play has a trace a player could find.
- [ ] Every creature that doesn't attack says what it wants.
- [ ] Every death followed a warning or a choice, and every fight had a command that led away from it.
- [ ] No line contradicted the one before it, or the state of the site on a second visit.
- [ ] The last line at the site and the last line in town are worth reading.
