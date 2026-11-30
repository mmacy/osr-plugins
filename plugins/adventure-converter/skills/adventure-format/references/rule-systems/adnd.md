# AD&D and OSRIC

Use this for a module written for AD&D first or second edition, or for OSRIC, which restates first edition. These games share B/X's hit dice, its five kinds of save, and most of its monsters, so many numbers copy across. Their characters are sturdier, their lists of monsters, spells, and classes are far longer, and several units differ. The method is in [rule-systems.md](../rule-systems.md), which also says where the B/X rules and tables are. This file gives only the conversions.

Contents:

- [Recognise the edition](#recognise-the-edition)
- [Conversion table](#conversion-table)
- [Saves](#saves)
- [Worked example](#worked-example)
- [Traps](#traps)
- [Level range and party](#level-range-and-party)
- [Treasure and experience](#treasure-and-experience)
- [Not verified](#not-verified)

## Recognise the edition

| You see | Edition |
| --- | --- |
| `AC 5; MV 9"; HD 2; hp 9; #AT 1; D 1-8`, with special attacks and defences as `SA` and `SD`, magic resistance as `MR`, and a size letter | First edition, or OSRIC |
| A THAC0 in the stat line, damage as `Dmg`, size as `SZ`, a morale word or a number up to 20, an experience value | Second edition |
| Full monster entries with frequency, number appearing, and a percentage chance of being in its lair | First edition. Second edition entries add climate, diet, and morale. |

In all three an unarmoured person has armour class 10, movement is written in inches or as a bare number, and alignment has nine values.

## Conversion table

| The module prints | Do this |
| --- | --- |
| Armour class | Pass it to `monsterCopy` as `ac`, and turn 10 into 9. For a person in named armour, use the B/X figure for that armour from `srd/Weapons_and_Armour.md`. |
| Hit dice, such as `4+4` | Copy the count and the modifier: `hd: { count: 4, modifier: 4 }`. Both games roll d8. |
| Hit points | Use them as [patterns.md](../patterns.md#monsters-copies-groups-and-hit-points) says for a B/X module. |
| A THAC0 (second edition) | Ignore it. `hd` sets `thac0` from the B/X row. The two tables step differently. |
| Number of attacks and damage | Copy them. Turn a range into dice: "2-8" is `2d4`, "3-12" is `3d4`, "2-7" is `1d6+1`. Where two damage figures are given by the size of the target, use the first. |
| A fraction of attacks, such as 3/2 | Round down, so 3/2 is one attack and 2/1 is two. Record it. |
| A missile attack | Drop it and record it. A monster fights only in melee ([engine-behaviour.md](../engine-behaviour.md)). |
| Movement in inches | Multiply by 10 for `rate_feet`, and take a third for `encounter_rate_feet`. A flying or swimming figure becomes a second mode with a `descriptor`. Drop the letter that grades how well a flier turns. |
| Intelligence | Set `intelligent` to `false` for an animal or a mindless creature and `true` for any other. |
| Morale (second edition, 2 to 20) | Halve it and add 2, to a top of 12. A score of 19 or 20 is 12. |
| No morale (first edition and OSRIC stat lines) | Assign one, as the method says. |
| Alignment | Use the built-in creature's. Otherwise evil is `chaotic`, good is `lawful`, and the rest are `neutral`. |
| "Hit only by +1 or better weapons" | `defenses` with `harmed_only_by: ['magic']`, and `'silver'` added if silver also works. The engine doesn't grade the bonus, so a creature that needs +2 is hurt by any magic weapon. Record it. |
| Regeneration | `abilityFrom('troll', 'regeneration')`, with its `per_round` and `delay_rounds` changed. A creature that rises after death as a troll does keeps `revive`, with a die whose lowest roll is 2. One that rises unless its remains are burned can't be written with the ability: see the rows in [dcc.md](dcc.md#special-properties). |
| Poison that kills on a failed save | The `poison` ability. A bonus to the save goes in `save_modifier`. |
| Poison that deals damage, weakens, or is graded by type | Add its damage to the attack, or drop it. It is not the engine's poison. |
| Level drain | `abilityFrom('wight', 'energy_drain')`, with `levels` changed for a drain of two, and `'energy_drain'` in the attack's `effects`. |
| Paralysis, a petrifying touch or gaze, a breath weapon | The automated abilities, with the module's duration, damage dice, and uses. For a dragon, use the built-in dragon. |
| Magic resistance | No field exists. Drop it and record it. If the figure is 50% or more, say in the referee's notes that the module makes the creature resist spells, and tell the owner that the game doesn't. |
| Size, frequency, chance in lair, psionics | Drop them. |
| An experience value | Ignore it. `hd` sets `xp` from the hit dice and asterisks. |
| A treasure-type letter | Never copy it. The letters run to Z and name different tables from B/X's. Place what the module places. |
| A round, a turn, a segment | A turn is 10 minutes in both games. A round here is 1 minute and in B/X is 10 seconds. Keep a duration in rounds as the same number of rounds. Drop segments and casting times. |
| Distances in inches | An inch is 10 feet indoors. Outdoors the same figure counts yards. [maps.md](../maps.md) covers the grid. |

## Saves

The five saves group their causes differently. Choose the B/X category by the cause.

| The module's save | B/X category |
| --- | --- |
| Poison, death magic | `death` |
| Paralysis | `paralysis` |
| Petrification | `paralysis` |
| Polymorph | `spells` |
| Wand | `wands` |
| Rod or staff | `spells` |
| Breath weapon | `breath` |
| Spell | `spells` |

`srd/Saving_Throws.md` says what each B/X category covers. An ability check in second edition is a d20 at or under the score, which is also the B/X ability check. Keep it as text for the referee where a room depends on it.

## Worked example

An invented first edition entry: "Barrow hound: AC 4; MV 15\"; HD 4+4; hp 22; #AT 1; D 2-8; SD hit only by +1 or better weapons; AL NE."

```js
const BARROW_HOUND = monsterCopy('dire_wolf', {
  id: `${P}_barrow_hound`,
  name: 'Barrow hound',
  display_name: 'barrow hound',
  family_id: 'barrow_hound',
  intro: 'A gaunt black dog that guards the old dead.',
  hd: { count: 4, modifier: 4, asterisks: 1 }, // one asterisk for the immunity
  hp: 22,
  ac: 4,
  attacks: [attack('bite', '2d4')],
  abilities: [ability('mundane_damage_immunity', 'Mundane damage immunity', 'Only a magic weapon harms it.')],
  defenses: { harmed_only_by: ['magic'], reductions: [], energy: {}, condition_immunities: [] },
  categories: [],
  alignment: { options: ['chaotic'], usual: null }, // neutral evil
  changes: {
    morale: 10, // assigned: the stat line has none
    movement: [{ rate_feet: 150, encounter_rate_feet: 50, descriptor: null }], // 15 inches
  },
});
```

## Traps

**The same name, more creature.** The advanced game's version of a shared monster often has more hit dice, an extra attack, or a special defence. The module's printed figures win, as in the B/X family, so use a copy with those figures. If the module prints only a name, use the built-in creature.

**Creatures the catalog lacks.** The engine has the B/X bestiary. The advanced bestiaries are several times longer, and they include whole kinds B/X never had, such as the ranked fiends of the lower planes. Each one needs a new statement. A creature whose danger rests on magic resistance, a list of spell-like powers, and immunity to most weapons loses much of itself, because the first two have no field. Tell the owner at the survey when a module's main enemies are of this kind.

**Classes B/X lacks.** Paladins, rangers, druids, illusionists, assassins, monks, bards, and characters with two classes have no B/X class. A person in an adventure is a monster template. Choose the nearest B/X class as a stand-in, write the pair on the sheet, and pass `saveAs` with that class and the person's level. `hd` is the level, and `hp` is the module's figure. Add an exceptional strength bonus to the damage modifier. Each class power becomes an attack, an automated ability, or text for the referee.

**Spell casters with long lists.** These games have about three times as many spells as B/X, and spell levels above B/X's top (6 for a magic-user, 5 for a cleric). Follow the method for a creature that casts. A scroll or a book of a spell above B/X's top level has no equivalent: make it a valuable or a `gear` item, and say what it was in the referee's notes.

**Magic items with experience values.** First edition pays experience for a magic item kept, and B/X pays none. Drop the award. An item the catalog lacks follows the method.

**Combat detail.** Weapon speed, adjustments for weapon against armour type, the surprise dice of particular monsters, and initiative by segment have no place. The engine's combat replaces them without comment. List them once on the sheet under dropped mechanics.

**Percentile feats.** A chance to bend bars, lift a gate, or survive a shock is a percentage that a character's score sets. Where a room depends on one, restate it as a chance in 6 for the referee, from the chance an average character of the module's level would have.

**Map scale.** Many first edition maps use 10 feet to a square, as the engine does, but outdoor maps use yards and some modules use 5 feet. Check each map's key.

## Level range and party

A character of the advanced game is sturdier than a B/X character of the same level. Fighters and clerics roll larger hit dice, ability scores give larger bonuses, clerics cast at first level, and high-level fighters attack more than once a round. Monsters copied across at full strength therefore meet a weaker party.

The default is a judgement: for a module that states levels 1 to 4, target B/X characters one level higher, or the stated levels with a party at the top of the stated size. For higher levels, target the stated levels and let the danger comparison decide. A module for levels above 12 is near the engine's top level of 14. Say so to the owner.

What would change the default: a pilot in which the restated fights land a band easier or harder than the source's.

## Treasure and experience

- **Coins.** In first edition a gold piece is 20 silver or 200 copper, so a silver or copper piece is worth half its B/X value. Halve the count of silver and copper, and copy gold, electrum, and platinum. In second edition a gold piece is 10 silver or 100 copper, as in B/X, so copy every coin. If silver and copper are a small part of the module's treasure, copying the counts in a first edition module is acceptable. Write the choice on the sheet.
- **Gems, jewellery, and art** become named valuables at the module's value.
- **The factor is 1 for first edition and OSRIC.** They pay experience for treasure, and a fighter needs about what a B/X fighter needs for each level.
- **Second edition makes experience for treasure optional** and pays for monsters and for acting in class. Run the pace check. If the share is under half the need, ask the owner as the method says.
- **A monster's experience** always comes from its B/X hit dice.

## Not verified

These statements come from memory of the rulebooks and were not confirmed against an open text on 2026-11-28. Check each in the module's own rulebook before a row of the sheet depends on it.

- Every row of the conversion table that sets an ability's `params`, apart from regeneration, which probes cover. Each was accepted by the server at osrlib 2.13.0 and none was fought.
- OSRIC's coin table. First edition's ratios were confirmed, and OSRIC may print others.
- Whether an OSRIC stat line gives a morale figure.
- The direction of the second edition morale roll. Its 2 to 20 scale and its 2d10 roll were confirmed, and the halving rule above is this conversion's.
- That the advanced game's fighter needs about a B/X fighter's experience at each level. Compare the two tables for the module's levels.
