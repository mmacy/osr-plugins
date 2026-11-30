# D&D fifth edition and its relatives

Use this for a module written for the fifth edition of D&D or a game built on its system reference document. Read it mostly as a warning about scale. The words on the page look familiar (armour class, hit points, saving throw, hit dice), and almost none of the numbers mean what B/X means by them. The method is in [rule-systems.md](../rule-systems.md), which also says where the B/X rules and tables are. This file gives only the conversions.

Contents:

- [Recognise it](#recognise-it)
- [Why the numbers can't be copied](#why-the-numbers-cant-be-copied)
- [The conservative method](#the-conservative-method)
- [Conversion table](#conversion-table)
- [Worked example](#worked-example)
- [Mechanics with no B/X home](#mechanics-with-no-bx-home)
- [Level range and party](#level-range-and-party)
- [Treasure and experience](#treasure-and-experience)
- [Relatives](#relatives)
- [Not verified](#not-verified)

## Recognise it

A stat block is a panel, not a line. It has six ability scores with modifiers, `Armor Class 15 (leather armor, shield)`, `Hit Points 7 (2d6)`, `Speed 30 ft.`, a challenge rating with an experience value, and sections headed Actions, Reactions, and sometimes Legendary Actions. Room text asks for "a DC 13 Dexterity saving throw" or "a DC 15 Wisdom (Perception) check", and it mentions advantage, short rests, and long rests. The module is for four or five characters, or for a tier of levels.

## Why the numbers can't be copied

| The number | What differs |
| --- | --- |
| Hit points | A monster has two to three times the hit points of its B/X counterpart, because characters deal far more damage. A monster's hit die is d4 to d20 by its size, with a bonus for each die. |
| Damage | An attack deals about twice what the B/X counterpart's does, because characters have about twice the hit points and recover them with a night's rest. |
| Attack bonus | A first-level character adds about +5 to hit where a B/X character adds 0 or +1, and armour class is set against that. |
| Armour class | It goes up from 10, and it stays within a narrow band at every level. A copied figure is one to three points too hard to hit. |
| Challenge rating | It is a budget against four characters. It is not a hit dice count, and it doesn't grow in step with one. |
| Saves | Six, one for each ability, against a difficulty number the effect sets. |
| Death | A character at 0 hit points rolls to survive and usually does. A first-level B/X character is dead after one good hit. |
| Rests | An hour's rest and a night's rest restore powers and hit points. The module paces its fights by them. |

## The conservative method

1. **Use the built-in creature wherever the catalog has it,** with no change to its statistics. Most creatures of the first ten levels exist in both games. The built-in creature is the B/X statement of that creature, and the module contributes its name, its behaviour, and its place.
2. **Shift a built-in creature only by proportion.** If the module's creature is a stronger or weaker example of its kind, compare its hit points with the standard creature's in the source's own bestiary, and move the built-in creature's hit dice by the same proportion.
3. **Restate a creature the catalog lacks with the table below,** then compare its numbers with the built-in creature nearest in kind. If the two differ by more than one hit die, take the lower figure.
4. **Compare the danger of every fight,** as the method describes. The margin matters more here than in any other family, because every number was moved.
5. **Play the pilot at the lowest level the module covers.** Level 1 is where the two games differ most.

## Conversion table

| The module prints | Do this |
| --- | --- |
| Hit points | Divide by 12 and round to the nearest whole hit die, and pass that to `monsterCopy` as `hd`. Below 6 hit points, use half a hit die (`hd: { count: 1, die: 4 }`). Ignore the hit dice in brackets. Don't set `hp` from the module's figure. |
| Armour class | Up to 13, keep it. From 14 to 18, take 2 off. From 19 up, take 3 off. Pass 19 minus the result as `ac`. For a person in named armour, use the B/X figure for that armour instead (`srd/Weapons_and_Armour.md`). |
| An attack bonus | Ignore it. `hd` sets `thac0` and `attack_bonus`. |
| Multiattack | Copy the number of melee attacks. |
| A ranged attack | Drop it and record it. A monster fights only in melee ([engine-behaviour.md](../engine-behaviour.md)). |
| Damage, such as "13 (2d8 + 4)" | Drop the flat bonus. Halve the number of dice, rounding up, when there are two or more. So `2d8+4` becomes `1d8`, `1d6+2` becomes `1d6`, and `3d8+5` becomes `2d8`. |
| Speed in feet | Multiply by 4 for `rate_feet`, and take a third for `encounter_rate_feet`. Flying and swimming speeds become second modes. |
| "DC 13 Constitution saving throw" | Choose the B/X category by the effect, as the method's table says. Ignore the ability and the number, except for the +2 or +4 the method allows on a save that kills. |
| A power that recharges on a 5 or 6 | `abilityFrom('hellhound_3', 'breath_weapon')` with its `params` changed: `per_round_chance_in_six: 2`, or 1 for a recharge on a 6, and the damage dice halved. A save for half is `save_effect: 'half'`. At osrlib 2.18.0 the engine ignores `save_effect` and a passed save always halves, so a power whose save negates it can't be built: record it as changed for play, with the engine as the reason. |
| A power usable once or three times a day | `uses_per_day`. |
| Immunity to weapons that aren't magical | `harmed_only_by: ['magic']` in `defenses`. |
| Resistance to weapons that aren't magical | Drop it and record it. The engine can't halve only mundane damage. |
| Immunity to fire, cold, lightning, acid, or poison damage | `energy` in `defenses`. Drop a resistance or a vulnerability, and record it. |
| Immunity to a condition | `condition_immunities` in `defenses`, for `charmed`, `paralysed`, `poisoned`, `petrified`, and `blind`. An undead creature also gets `asleep`, as the built-in undead have. |
| Alignment | The built-in creature's. Otherwise evil is `chaotic`, good is `lawful`, and unaligned and the rest are `neutral`. |
| An experience value, a challenge rating | Ignore both. `hd` sets `xp` from the hit dice and asterisks. |
| Darkvision, passive Perception, senses, languages | Drop them. |

Five effects share a name with something harsher in the engine. Map each by its effect.

- **Poisoned** is a penalty to rolls for a while. It isn't the engine's `poison`, which kills. Drop it, or keep the damage that came with it.
- **Paralysed** usually ends on a save repeated each round. Give the engine's `paralysis` a short `duration` with `unit: 'round'`.
- **A drain that lowers maximum hit points** isn't `energy_drain`, which removes a level for good. Drop it.
- **Blinded** for a round or a minute isn't the engine's `blindness`, which is permanent. Drop it.
- **Petrification** in two stages becomes one save. That makes the creature a take-out threat, so count it as one.

## Worked example

An invented entry: "Reed stalker. Armor Class 14 (natural armor). Hit Points 33 (6d8 + 6). Speed 40 ft. Multiattack: two claws (+4 to hit, 1d6 + 2) and one bite (+4 to hit, 2d6 + 2)." The catalog's nearest creature in kind is the panther, at 4 hit dice, so the two figures are within one hit die.

```js
const REED_STALKER = monsterCopy('panther', {
  id: `${P}_reed_stalker`,
  name: 'Reed stalker',
  display_name: 'reed stalker',
  family_id: 'reed_stalker',
  intro: 'A long-limbed marsh cat with a hide the colour of dead reeds.',
  hd: 3, // 33 hit points / 12
  ac: 7, // 14, less 2, is 12 ascending
  attacks: [attack('claw', '1d6', { count: 2 }), attack('bite', '1d6')], // no flat bonus, half the dice
  abilities: [],
  defenses: 'keep',
  categories: 'keep',
  alignment: 'keep',
  changes: {
    morale: 8, // the panther's
    movement: [{ rate_feet: 160, encounter_rate_feet: 53, descriptor: null }], // 40 x 4
  },
});
```

## Mechanics with no B/X home

| The mechanic | What to do |
| --- | --- |
| Advantage and disadvantage | Drop. Where a room grants one for a clever approach, say in the referee's notes what the approach achieves. |
| Skill checks with a difficulty number | The engine's search, doors, and reaction where they apply. Otherwise a chance in 6 as text for the referee, where the room depends on it. |
| Short and long rests, hit dice spent to heal | Drop. The engine's rest applies. A place the module calls safe to rest in stays safe as text for the referee, or as a level with a wandering chance of 0 when the place is a level of its own. |
| Death saves, healing from 0 hit points | Drop. Tell the owner that characters die sooner. |
| Bonus actions, reactions, opportunity attacks | Drop. A creature whose reaction is its whole trick, such as a parry, loses it. Record that. |
| Legendary actions and lair actions | Drop the extra actions. A lair action that is a hazard of the room becomes a room trap, if it can be one, or description. |
| Concentration, spell slots raised above a spell's level, cantrips at will | Drop. A person who throws a damaging cantrip every round can have a `breath_weapon` ability with that damage, halved as above, and a chance each round. |
| Attunement, rarity | Drop. |
| Inspiration, backgrounds, feats, proficiency | Drop. |
| Conditions such as frightened, restrained, prone, stunned, and levels of exhaustion | Describe them, or drop them. Use a condition in a trap only when [engine-behaviour.md](../engine-behaviour.md) or a test shows that the engine's condition does what the source's does. |

## Level range and party

The default is a judgement: target the same level numbers, for levels 1 to 10, with at least as many characters as the module assumes. Both games give a caster third-level spells at level 5, and the restated creatures are sized against B/X characters of the level the module names.

Tell the owner three things at the survey:

- At levels 1 and 2 the converted adventure is more dangerous than the module, however the numbers are restated, because B/X characters have no death saves and half the hit points.
- The module's pacing by rests is gone. A day of several fights with rests between them becomes several trips from town.
- Above level 10 the catalog has few creatures and the method is untried.

What would change the default: a pilot in which fair fights turn dangerous. Raise the target party's size before its level.

## Treasure and experience

- **Coins.** Equipment is priced in gold pieces, so the standard matches B/X. Copper, silver, electrum, and gold copy across. A platinum piece is worth 10 gold where B/X has 5, so double the count of platinum.
- **Hoards are small,** because treasure pays no experience. Characters gain levels from experience for monsters or at points the module names.
- **The pace check usually fails.** Ask the owner, as the method says. The default is quest awards. At each point where the module says the characters gain a level, a quest reward (`awardXp`) gives each character the B/X fighter's need for that level, from `ref/catalogs/classes.json`, less each character's share of the treasure placed before that point. List every award in the account as the conversion's.
- **Magic items** map by effect. A weapon or armour with a plain bonus, a healing potion, and the common rings and wands have counterparts. An item that grants a class feature or a spell at will has none, and follows the method for an item with no counterpart.

## Relatives

A game built on the fifth edition reference document converts as this file says, whatever its publisher calls it.

Third edition and the first edition of Pathfinder share the layout (a challenge rating, Fortitude, Reflex, and Will saves, feats, skills) on another scale. Their monsters print a hit dice count that is close to the B/X count for creatures both games have. As a judgement, copy that count without the bonus hit points, and treat armour class, damage bonuses, saves, and experience as this file does. Confirm it against three creatures the catalog has before you put the rule on the sheet.

## Not verified

- Every row of the conversion table that sets an ability's `params` was accepted by the server at osrlib 2.13.0 and none was fought.
- The rules above for hit points, armour class, and damage are this conversion's, fitted on 2026-11-28 to creatures that both games have. Dividing hit points by 12 lands within one hit die for most humanoids, undead, and giants. It gives beasts two or three hit dice too few, and it gives a creature with few hit dice and one deadly power too many. That is why steps 1 and 3 of the method come first.
- The fit was not tested above 100 hit points, where fifth edition's totals grow faster than B/X hit dice do.
- The rule for third edition comes from memory of its bestiary.
- Nobody on this team has converted a fifth edition module.
