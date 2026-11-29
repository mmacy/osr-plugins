# Small sites: a paragraph, no map

Contents:

- What a small site is, and how it fails
- The six beats of a small site
- The procedure
- The map of a small site
- What the players see before they must act
- The choice
- The clue
- The payoff
- Keeping a one-encounter site from being a forced fight
- What the game runs by itself, and what needs the referee
- A site that needs something from elsewhere
- Size and pace
- A worked example
- Checks before you report

## What a small site is, and how it fails

A module often gives a place one paragraph: a creature, a reason it is there, a secret, and a line about why a party might go. It has no map and no key. The module's author expects a referee to make a scene of it at the table.

The game has no referee's voice. If you convert the paragraph literally, you get an entrance, one area, and one keyed encounter. The party arrives, steps once, and reads "The monsters attack." It fights on a cell with one sentence of text, finds nothing, and goes home. Every statement of the module is present, and nothing of the scene is.

A small site plays well when it is built as a scene with a place round it. Your job is to give the scene the parts a referee would have improvised: an approach, a first sight, a choice, a clue, and a payoff. You add only what the paragraph states or plainly implies, and you list every addition for the owner.

## The six beats of a small site

Build each of these, in this order of play. A beat can be one line of text.

| Beat | What the players get | What carries it |
| --- | --- | --- |
| Arrival | Where they are and what lies ahead | The entrance area's description |
| Approach | A sense of the place, and a first trace of what is here | One or two path areas, with a feature that stays true afterwards |
| First sight | What waits, seen before it can act on them | A once-only journal entry on entering the last area before the encounter |
| The choice | At least two reasonable things to do | The map (a side room, a way round), the stance, a thing they could bring |
| The encounter | The module's challenge | A keyed encounter, or a creature a trigger brings in |
| The payoff | Something found that answers the reason they came, and an ending in town | A cache, an evidence item, a journal line, the quest's completion |

## The procedure

1. **Take the paragraph apart.** In your statement table, list every noun that is a place, every creature, what each creature wants, every fact told only to the referee, every condition (a time of day, a chance, a thing that must be brought), and the scenario.
2. **Write the scene in three sentences**: what the party sees before it must act, what it can choose, and what it finds. If the paragraph gives you no choice and nothing to find, the scene needs the additions below. Decide them now.
3. **Sort each statement** into the four kinds: the game runs it, a flag makes it run, the referee is prompted, the game can't do it.
4. **Choose the creature's carrier** from the table in the skill's "Place the creatures" section. This decides the map.
5. **Draw the map** from the places the paragraph names, by the rules in the next section.
6. **Write the first sight, the clue, and the payoff** as the sections below describe.
7. **Write the quest** from the scenario, so that its last objective is the party's return to town with what it found.
8. **Build, check, and play it** with the standard first-level party, as players who have read nothing. `log --counts` in the play tool gives the commands, the longest empty run, and the times you needed the referee.

## The map of a small site

Make one small level. A level of 7 by 7 to 14 by 9 cells is enough.

1. **The entrance area** is where the trail arrives. Two to four cells.
2. **One or two approach areas** lie between the entrance and the place: a path, a yard, a bank, the edge of a clearing. Two or three cells each. They exist to hold the first sight and to give the walk some text. Keep the walk short: three to six moves from the entrance to the place.
3. **The place itself** is an area for each thing the paragraph names. A hut the party enters is an area. A pool in a clearing is an area inside another.
4. **A keyed creature that doesn't attack at once gets a one-cell area**, because its encounter opens again on every step inside its area until it is resolved. The lint rule `reopening-encounter` refuses a larger one. A one-cell area also narrows the fight to two characters side by side, so where the module's fight is in the open, see "Draw the map" in the skill.
5. **A thing to find gets a one-cell area.** bxvtt 0.7.0 lists a feature from every cell of its area, so a larger area doesn't say where the thing is. A cache has a `cell` only when its area is one cell (lint rule `cache-cell`).
6. **A hidden or earned place** is a cell of its own beyond the main place, never beyond a trapped cell: behind a gated passage, a secret door (`hiddenSpace` builds one), or a plain door whose gate describes the work of reaching it.
7. **A side room** is worth its cells when it holds a clue. A place the party can look into before it commits is the cheapest real choice a small site can offer.
8. **No bare cells.** Every cell the party can stand on is in an area with text.

Outdoors, the rock of the mask is whatever can't be crossed: thicket, water, cliff. Say so in a description once, so the walls of the map make sense.

Levels are dark, indoors and out, in osrlib 2.13.0 (osrlib-python issue 487). A party with no light sees only the cells it has walked. So don't rely on a feature being seen from a distance to carry something the players must know. Use a journal entry for that, and a feature with a `cell` as well, for the party that carries a light. Light stops at walls, shut doors, and undiscovered secret doors.

## What the players see before they must act

A keyed encounter opens in the move that enters its area, and an attacking one joins battle in that same move. The area's description arrives with the fight. So the first sight has to come one step earlier.

1. Put a once-only trigger on entering the approach area that touches the encounter's area. Give it a journal entry and no consequence.
2. In the entry, say what the party sees from there: the creature, what it is doing, and one detail that matters.
3. Don't say that the creature hasn't noticed the party. The game rolls surprise all the same, and can roll it against the party (osrlib-python issue 484).
4. Don't put the living creature in an area description or a feature. Those never change, and the creature will be dead on the next visit.
5. Add one feature that stays true after the creature is gone: its tracks, its marks, what it has left. Give it a `cell` inside the creature's area if a party with a light should see it from the approach. A cache is the exception: it takes a `cell` only in a one-cell area.

```js
trigger('kiln_goblins_seen', areaEntered('old_kiln', 1, 'kiln_yard'), {
  fired:
    'When the party first reaches the kiln yard, the journal shows it the goblins in the firing chamber and the bell they guard, before it steps in and their encounter opens.',
  journal:
    'Through the stoke hole the party sees three goblins squatting round a small fire. A brass bell hangs from the roof behind them, wrapped in rags to keep it quiet.',
}),
```

## The choice

A choice counts only if the game can carry out each answer. "Sneak past" and "set a snare" are not choices in the game: they are requests to a referee. Build at least one of these, and prefer two.

| A choice the game can run | How to build it |
| --- | --- |
| Go in, or go home | The first sight, and stakes the players can see. This is the least a site can offer, and it is not enough by itself. |
| Look first | A side area with a clue that changes what the party does next. |
| Talk or fight | A creature with a stance of `indifferent` or `friendly`, or with no stance where the module leaves its mood open, in a one-cell area. A journal entry at the first meeting says what it wants. |
| Take the short way or the safe way | Two routes on the map, one of which passes the danger. |
| Come back with the thing that is needed | A gate on a flag or an item, with a refusal that describes the obstacle and a first-meeting line that says what would open it. |
| The quick answer or the full one | A way to end the encounter that completes the errand and leaves the secret, with a line that tells the players there is more. |

The last row is worth building when the module gives the creature a rule such as "if the party does this, it leaves". Make the easy way complete the paid errand, and give the players a line at that moment that shows what they missed. Then the party chooses to come back.

When a choice can lose the party something for good, warn first. If harming a creature closes a way, the creature's first line says what it does to those who harm it.

## The clue

Every fact the paragraph tells only the referee needs a trace the players can find. The fact stays unknown otherwise, and the site's point is lost.

1. For each such fact, ask what it would have left in this place that a person could see.
2. Put the trace where the party is standing when the fact matters, not at the entrance.
3. Make it one plain physical detail. It doesn't explain itself. The players do the reasoning.
4. Choose its carrier:
   - A feature, for what is there to be seen. It must stay true when the site is cleared.
   - A journal entry on the first sight, for what the creature is doing.
   - A journal entry on the creature's defeat, for what is seen at close quarters. Word it so it is true whether the creature was slain or driven off.
   - A journal entry on the trigger that ends the encounter another way, for what that ending shows.
5. Keep to the additions policy: the detail reveals only what the module states or plainly implies, and it adds no treasure, monster, or rule.
6. Mark it as the conversion's in the `referee_notes` of the feature that carries it, or in the `fired` text of its trigger, and list it in the account. Level guidance holds no list of additions.

A clue that is found before the encounter gives the players something to act on. A clue that is found after it gives the encounter a meaning. A small site usually wants one of each.

## The payoff

A site that ends with a dead creature and nothing else is a favour, not an adventure.

- **If the module places treasure**, place it, and make reaching it an act: opening, digging, crossing.
- **If the scenario is to find something out**, put the answer on the map as a thing to find, and complete the objective when the party takes it. An evidence item is a `gearItem` worth nothing. It is not treasure, and it lets the quest tell that the party knows.
- **If the scenario is to fetch something**, the thing is a `gearItem` in a cache at the place.
- **If the module says the party is hired** and names no sum, the quest pays `fee(kind)` in town.
- **End in town.** The quest's last objective is the return, and its completion line says what changed for the people who asked.
- **Give the site an ending of its own** when the module supports one: a last line when the wrong is put right. One sentence that is an ending is worth more than a paragraph that is a report.

Add no treasure the module doesn't have. If the module's site pays nothing, say so in the account and leave it to the owner.

## Keeping a one-encounter site from being a forced fight

Check each of these in turn. Use every one that fits.

1. **Give the first sight** one area early, as above.
2. **Choose the mildest stance the module allows.** `attacks` only when the module says the creature attacks on sight and nothing suggests the party sees it first. `hostile` for a creature that defends its place.
3. **Let a party that is ready have its chance.** Set `aware: true` on the encounter only when the module says the creature expects the party. It stops the monsters being surprised and does nothing else.
4. **Put the creature beyond the place, not at the door**, when the module allows. The party then reads the place before the fight.
5. **Give the party a reason not to fight**: something the creature knows, wants, or guards that a dead creature can't give.
6. **Give the fight a second part** when the module has one: help that arrives, a change when something is done. A second group that joins an open fight shares its stance.
7. **If the module makes the fight certain and deadly, keep it.** Show the stakes in the first sight, and leave a way back, so that a party that goes in has chosen to. A deadly fight is fair when the players could have known and could have chosen. Don't soften the module's numbers, and don't balance the encounter. Say in your account how deadly it is.

## What the game runs by itself, and what needs the referee

Aim for a site that a table with no referee can play from start to end, and that a referee can enrich.

| The module says | Without a referee | With one |
| --- | --- | --- |
| The creature is here | A keyed encounter | The same |
| The creature is here some of the time | `scheduleFromSeed`: a roll made once when the adventure is built, with the first occurrence certain if the event is what makes the site worth playing | A flag to overrule it |
| The creature is here at a certain hour or in certain weather | A flag that starts at "here", set by a trigger on first arrival | A prompt at the entrance, and the flag set to "away" |
| The creature leaves if the party does a certain thing | Nothing: the game can't see it | A flag, and a journal entry that shows the players what it meant |
| The creature must be given something | A trigger on entering its area while carrying the item | The same flag, set by hand |
| The creature talks | A journal entry at the first meeting that says what it wants | The referee speaks for it |
| Something happens later, elsewhere | Nothing | A flag, and a first-time journal line that lets the players guess why |

For every row in the right-hand column, add a prompt at the place with `prompt(id, when, text)`. Its text says what to decide and which flag to set. List it in your `instructions` export with the command it needs, so the lint checks that the referee can carry it out.

When the game can't know something and the module gives no odds for it, tell the referee not to roll. Say what to assume the first time. A referee left to invent odds can roll an empty site three visits running.

When the referee sets a flag that means "nothing is here now", answer it with a journal line for the players. A silent screen reads as a fault.

## A site that needs something from elsewhere

Some small sites can't be finished on the first visit: a creature wants a thing that another part of the module holds.

1. Declare a flag with three values: not yet, done, and lost. A once-only trigger on first arrival sets "not yet".
2. Gate the way on the flag reading "done", with `passagePair` outdoors. Give the gate a refusal that describes the obstacle, and a success line that names no one, so it is still true if the referee sets the flag.
3. On the first meeting, tell the players in the journal what is wanted and, if the module allows, who has it.
4. Give the holder of the thing a way to cross the party's path without a referee. If the holder belongs to another part, don't name that part's monsters. Set a flag of your own, and answer it with a trigger that sets the other part's flag.
5. Take the thing when it is delivered, and close the creature's encounter for good in the same trigger.
6. Test both orders of events: the thing first, and the loss first.

## Size and pace

- A small site is 15 to 60 player commands. If yours needs more, most of them are walking. `log --counts` gives the number.
- From the entrance to the first sight: three to six moves.
- No stretch of more than three cells with the same text and nothing to see.
- A loop of path is worth its cells only if something is on it.
- One area's text is read once for each cell the party crosses. Keep the long areas' text short.

## A worked example

The module's paragraph, invented for this example:

> The Old Kiln. A potter's kiln stands cold on a hillside. Three goblins den in its firing chamber and keep a stolen chapel bell there, which they fear to ring. The potter's last batch still lies in the drying shed. Scenario: the chapel wants its bell back.

The scene in three sentences: the party sees the goblins and the muffled bell through the stoke hole before it goes in. It can look into the drying shed first, go in by the stoke hole, or go home. It brings the bell back to the chapel and is paid.

The statements, sorted:

| The module says | Kind | Carried by |
| --- | --- | --- |
| A kiln on a hillside | The game runs it | The map |
| Three goblins den in the firing chamber | The game runs it | Keyed, one group of three, `hostile`, in a one-cell chamber: they defend a den |
| They keep a stolen bell | The game runs it | A cache in the chamber with a `gearItem`, "Chapel bell" |
| They fear to ring it | Told only to the referee | The first sight shows the bell wrapped in rags. A journal line when the party takes it. |
| The last batch lies in the drying shed | The game runs it | A side area with a feature |
| The chapel wants the bell back | The game runs it | A quest: take the bell, bring it to town. It pays `fee('community')`, because the module names no sum. |

The map: the entrance on the hill track (`E`), a yard as the approach (`a`), a small drying shed off the yard (`S`), and the firing chamber beyond the stoke hole (`K`).

```text
########
###SS###
#aaaK###
#a######
EE######
EE######
```

What the conversion adds, each listed for the owner:

- The yard and the track, as scenery.
- The first sight through the stoke hole.
- In the shed, pots with small handprints in the clay and a row of them smashed: a trace that the goblins have been here and are nervous, for a party that looks first.
- The rags round the bell, which carry "they fear to ring it".
- The fee.

What stays the referee's: whether the goblins can be bargained with for the bell. A prompt in the chamber says so, and the stance gives a party that isn't surprised a round to try.

## Checks before you report

- [ ] The party reads what waits before the encounter opens.
- [ ] The second sentence of your scene names two things the game can carry out.
- [ ] Every fact the module tells only the referee has a trace, and each trace is true after the site is cleared.
- [ ] The party finds something, and the quest ends in town.
- [ ] A table with no referee can finish the site, or the account says exactly where it can't.
- [ ] Every place where the referee must act has a prompt.
- [ ] No cell is without text, and the walk from the entrance to the first sight is six moves or fewer.
- [ ] You played both orders of every pair of events your flags allow.
- [ ] Every addition is marked as the conversion's and is in the account.
