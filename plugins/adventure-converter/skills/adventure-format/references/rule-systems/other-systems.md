# Other systems

Use this for a module written for a game that the other family files don't cover. It is a list of questions to answer from the source's rulebook before you convert anything, a way to restate creatures when the source's numbers can't be mapped at all, and the point at which to tell the owner that the result won't be the same adventure. The method is in [rule-systems.md](../rule-systems.md), which also says where the B/X rules and tables are.

Contents:

- [Before you start](#before-you-start)
- [Questions about the scale](#questions-about-the-scale)
- [Questions about resolution](#questions-about-resolution)
- [Questions about magic](#questions-about-magic)
- [Questions about reward and pace](#questions-about-reward-and-pace)
- [Questions about the world's units](#questions-about-the-worlds-units)
- [Restate by role](#restate-by-role)
- [Calibrate before the pilot](#calibrate-before-the-pilot)
- [When to stop and ask](#when-to-stop-and-ask)

## Before you start

1. Get the rulebook. A module assumes its rules and rarely restates them. Ask the owner for the book, extract the chapters on characters, combat, monsters, magic, and treasure into `ref/`, and cite pages on the sheet.
2. Check whether the game is a relative of one the other files cover. Many games are a B/X or fifth edition engine under another name. If the stat block matches a row in the method's table, use that family's file and note the differences here.
3. Answer every question below on the sheet. An unanswered question is an open question for the owner, and it blocks the pilot if a number depends on it.

## Questions about the scale

1. **What is a starting character?** Write down the hit points, the chance to hit an unarmoured target, the damage of a sword blow, and the armour class or its equivalent of a starting fighter. These four numbers are the source side of every danger comparison.
2. **What is a common foe?** Take the creature the rulebook treats as the ordinary first enemy, and write the same four numbers for it.
3. **How many blows end a fight?** Work out how many hits the starting fighter takes from that foe before falling, and how many the foe takes. B/X answers "one or two" on both sides at first level. A game that answers "five or six" has hit points on another scale, and every hit point and damage figure needs a divisor.
4. **Do characters have levels?** If they do, write the range and what a level adds. If they don't, the module's "experienced characters" needs a B/X level chosen by the danger comparison alone.
5. **Are creatures built from the same numbers as characters?** If a creature has skills and attributes where B/X has hit dice, no formula will map it. Use [Restate by role](#restate-by-role).

## Questions about resolution

6. **How is an attack resolved?** A d20 against an armour class maps by chance to hit. A roll under a skill, a pool of dice, or opposed rolls map only through the chance: work out how often the starting fighter hits the common foe, and choose the B/X armour class that gives a first-level fighter the same chance.
7. **Does armour stop hits or absorb damage?** The engine has only armour class. For armour that absorbs damage, raise the armour class by what the armour is (leather, chain, plate), and drop the absorption.
8. **What checks does the game use outside a fight?** List each kind the module calls for. Sort each into an engine procedure, a chance in 6 for the referee, or a dropped mechanic, as the method's table does.
9. **What does a failed save cost?** A game whose worst result is a setback has been restated wrongly if the B/X version kills. Check each save's result against the engine's, and read the method on poison, drain, and paralysis.

## Questions about magic

10. **How do casters cast?** Prepared spells, points, a risk roll, or freeform effects. B/X has prepared spells in slots. A person who casts becomes a creature with the one or two attacks that decide its fight.
11. **Which of the module's spells and items have a counterpart?** Search the catalogs by effect, and fill in the sheet's mapping tables before any builder needs them.
12. **Does magic cost the caster something?** Corruption, madness, backlash, and debts to a power have no engine field. Each is a dropped mechanic.

## Questions about reward and pace

13. **What is the money standard?** Find the coin that prices a sword and a week's food.
14. **What earns advancement?** Treasure, monsters, goals, sessions played, or failed rolls. Anything but treasure and monsters means the pace check will fail, and the owner chooses among larger hoards, quest awards, and a slow pace.
15. **How fast does the game expect characters to advance?** Write what one adventure of this size is worth in the source, as a share of a level.

## Questions about the world's units

16. **How long is a round, and is there a longer unit for exploration?** The engine has rounds of 10 seconds and turns of 10 minutes.
17. **What are distances measured in, and what is a map square or hex?** The engine's cell is 10 feet.
18. **How far does a person move in a round?** That figure is the anchor for every movement rate: it becomes 120 feet a turn.
19. **Does the game have morale, a reaction roll, and alignment?** For each one it lacks, the method gives a default.

## Restate by role

When the source's creature numbers can't be mapped, don't invent a formula. Place each creature by what it does in the adventure.

1. Look for the built-in creature of the same kind. A wolf is a wolf in any game. Use it unchanged, with the module's name and behaviour.
2. Otherwise decide the creature's role from the module's text, and take hit dice from the table. L is the average level of the target party.

| The module treats it as | Hit dice |
| --- | --- |
| Fodder that falls to one blow | Half a hit die to 1 |
| A match for one character | L |
| A brute that needs two or three characters | L + 2 |
| The master of the place, a fight for the whole party | L + 4, and up to twice L plus 2 for the end of the adventure |
| Something to flee, trick, or bargain with | Twice L plus 4, or more |

3. Take armour class from what covers it, at the B/X figure for the nearest armour in `srd/Weapons_and_Armour.md`: nothing 9, hide as leather, scales as chain, a shell as plate.
4. Give it one attack for 1d6 or 1d8, two or three for a creature the module describes as a flurry of claws, and 2d6 or more only for something much larger than a person.
5. Give it a special attack only if the module's text, and not only its statistics, says what the attack does to a victim.
6. Compare the danger of each fight, and adjust as the method says.

An invented example: a game without hit dice describes "the Toll Brute, a huge man who can hold the bridge against three", and the target party is level 2.

```js
const TOLL_BRUTE = monsterCopy('ogre', {
  id: `${P}_toll_brute`,
  name: 'Toll brute',
  display_name: 'toll brute',
  family_id: 'toll_brute',
  intro: 'A slab-handed giant of a man who keeps the bridge.',
  hd: 4, // a brute: the party's level plus 2
  ac: 7, // a hide coat, as leather
  attacks: [attack('club', '1d8')],
  abilities: [],
  defenses: 'keep',
  categories: ['person'],
  alignment: { options: ['neutral'], usual: null },
  changes: { morale: 8 },
});
```

These figures are this conversion's judgement and no rule of B/X. Record every creature restated this way in the sheet's monster table with "by role" as the reason.

## Calibrate before the pilot

1. Restate three creatures by the sheet's draft rules: the weakest in the module, a typical one, and the strongest.
2. Work out the band of a fight with each, on both sides.
3. If a band moves, change the rule and restate all three. Don't patch one creature.
4. Write the three results on the sheet. They are the evidence for the rules.

## When to stop and ask

Tell the owner, before any building, when one of these is true:

- More than about a third of the module's keyed locations depend on a mechanic with no B/X home.
- The module's play is mostly something other than exploring a place: an investigation by skill rolls, a negotiation, a chase, a scene the players narrate.
- The module has no map that can be drawn on a grid, and its places aren't separate enough to be small unmapped sites.
- The source's characters are far stronger or far stranger than any B/X party, so that no target party suits the adventure.

The owner may still want the conversion. Say plainly what will be lost, and list it on the sheet under dropped mechanics.
