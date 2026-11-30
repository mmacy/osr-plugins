# Dungeon Crawl Classics

Use this for a module written for the Dungeon Crawl Classics role-playing game. Its creatures have hit dice, an armour class, and three alignments, so they restate well. Its characters, its magic, and its way of awarding experience work differently from B/X, and its adventures lean on mechanics the engine lacks. The method is in [rule-systems.md](../rule-systems.md), which also says where the B/X rules and tables are. This file gives only the conversions.

Contents:

- [Recognise it](#recognise-it)
- [Read the stat block](#read-the-stat-block)
- [Special properties](#special-properties)
- [The funnel](#the-funnel)
- [Level range and party](#level-range-and-party)
- [Mechanics with no B/X home](#mechanics-with-no-bx-home)
- [Treasure and experience](#treasure-and-experience)
- [Not verified](#not-verified)

## Recognise it

- The referee is called the judge.
- The module asks for dice B/X doesn't use: d3, d5, d7, d14, d16, d24, d30.
- Checks are a d20 plus a bonus against a difficulty number: "DC 12 Reflex save", "DC 15 Strength check". Some are Luck checks, which are a d20 at or under the Luck score.
- The cover gives a level from 0 to 10. A level 0 adventure is for a crowd of a dozen or more commoners.
- Armour class goes up, and an unarmoured person has 10.

A module can borrow this stat line and name no game. Then use [Read the stat block](#read-the-stat-block) and [Special properties](#special-properties), take everything else from the module's own rules, and keep its level numbers.

## Read the stat block

A creature is one line. This one is invented:

> Mud hound (3): Init +2; Atk bite +3 melee (1d6+1); AC 13; HD 2d8; hp 9 each; MV 40'; Act 1d20; SP immune to sleep; SV Fort +3, Ref +2, Will -1; AL N.

| Field | What it means | In the adventure |
| --- | --- | --- |
| The number in brackets after the name | How many there are. | The count in the encounter. |
| `Init` | A modifier to the creature's initiative roll. | Drop it. The engine rolls initiative by side. |
| `Atk` | Each attack: its name, a bonus to hit, whether it is melee or a missile with a range, and its damage in brackets. "Or" separates attacks the creature chooses between. | The name and the damage become an attack. Copy the damage dice and the flat modifier. A choice becomes a second routine with `use: 'alternative'`. A missile attack is dropped and recorded, because a monster fights only in melee ([engine-behaviour.md](../engine-behaviour.md)). For the bonus, see below. |
| `AC` | Armour class, where higher is better. | Up to 13, keep it. From 14 to 16, take 1 off. From 17 up, take 2 off. Pass 19 minus the result to `monsterCopy` as `ac`. The game's heaviest armour gives 2 points more than B/X plate does, and this rule removes the difference. |
| `HD` | The dice rolled for hit points. The size of the die varies with the kind of creature, from d4 to d12. | The engine rolls only d8. A d8 creature keeps its count. For another die, divide the average hit points by 4.5 and round to the nearest whole die, with a modifier when it brings the average within 1 hit point: 1d6 is `hd: { count: 1, modifier: -1 }`. Below 3 hit points, use half a hit die (`hd: { count: 1, die: 4 }`). |
| `hp` | Hit points for each one, when the module lists them. | `hp`, for a single creature or a group that shares one figure. |
| `MV` | Feet moved with one action. A human has 30. Other ways of moving follow, such as "fly 40'" or "climb 20'". | Multiply by 4 for `rate_feet`, and take a third for `encounter_rate_feet`. Each other way of moving is a second mode with a `descriptor`. |
| `Act` | The action dice. The creature acts once a round for each die, and each action is usually one attack. A die smaller than d20 is a less accurate action, and a larger one is more accurate. | The number of dice is the number of attacks in a round, unless the text gives a die another use. Ignore the size of the die. |
| `SP` | Special properties, as free text. | See [Special properties](#special-properties). |
| `SV` | Bonuses to the three saves: Fortitude, Reflex, and Willpower. | Drop them. `hd` sets the saves. |
| `AL` | Alignment: L, N, or C. | Copy it. |

The line has no morale, no experience value, and no treasure type. Assign morale as the method says. `hd` sets `xp`, with one asterisk for each special attack or defence. Place treasure by hand.

**The attack bonus.** `hd` sets `thac0` and `attack_bonus`. Set them from the source only when its bonus is 3 or more above or below the bonus the hit dice give. Then put the source's bonus in `changes` as `attack_bonus`, with `thac0` as 19 minus it, add an `allow` entry for the `monster-numbers` warning, and record it.

The mud hound's bonus of +3 is 2 above what 2 hit dice give, so it takes the row for its hit dice:

```js
const MUD_HOUND = monsterCopy('normal_wolf', {
  id: `${P}_mud_hound`,
  name: 'Mud hound',
  display_name: 'mud hound',
  family_id: 'mud_hound',
  intro: 'A squat hound with a hide like wet clay.',
  hd: { count: 2, asterisks: 1 }, // one asterisk for the immunity
  hp: 9, // all three share the figure
  ac: 6, // 13 ascending
  attacks: [attack('bite', '1d6+1')],
  abilities: [],
  defenses: { harmed_only_by: [], reductions: [], energy: {}, condition_immunities: ['asleep'] },
  categories: [],
  alignment: { options: ['neutral'], usual: null },
  changes: {
    morale: 8, // assigned
    movement: [{ rate_feet: 160, encounter_rate_feet: 53, descriptor: null }], // 40 x 4
  },
});
```

## Special properties

| The line says | Do this |
| --- | --- |
| Mindless, or immune to sleep, charm, or mind-affecting magic | `condition_immunities` in `defenses`, with `asleep` and `charmed`. |
| Un-dead, with the usual traits | `categories: ['undead']` and the condition immunities the built-in undead have: `poisoned`, `charmed`, `asleep`. A cleric can then turn it by its hit dice. |
| Immune to weapons that aren't magical | `harmed_only_by: ['magic']` in `defenses`. Add `'silver'` if the line says silver works. |
| Half damage from a kind of attack | `reductions` in `defenses` halves damage from the sources it lists, and it can list only `silver`, `magic`, `fire`, `cold`, and `holy`. If the kind isn't one of those, drop the property and record it. |
| Double damage from a kind of attack | Drop it and record it. No field raises damage. |
| Immune to fire, cold, lightning, acid, or gas | `energy` in `defenses`, with `immunity: 'all'` for each. |
| Poison that kills on a failed Fortitude save | `abilityFrom('pit_viper', 'poison')`, with `'poison'` in the attack's `effects`. Give `save_modifier` as the method's rule for saves says. |
| Poison that deals more damage on a failed save | Add half the poison's average damage to the attack's flat modifier, rounded down. It is not the engine's poison. |
| Poison or a touch that lowers an ability score | Drop it and record it. Nothing in the engine or on the referee's panel can lower a score. |
| Paralysis for a number of rounds | `abilityFrom('ghoul', 'paralysis')` with its `params` replaced by `{ duration: '1d4', unit: 'round' }`, and `'paralysis'` in the attack's `effects`. |
| Blindness for a few rounds, a disease that a save ends | Drop it and record it. The engine's blindness is permanent, and its disease allows no save. |
| A grab, a swallow, an entangling strand | Text for the referee, as `ability(tag, name, prose)`, with no damage for the referee to apply. If it deals damage each round, add an attack to the routine. |
| A breath, a spit, a ray, or a burst with a Reflex save for half | `abilityFrom('hellhound_3', 'breath_weapon')` with its `params` changed: damage dice, `save: 'breath'`, `save_effect: 'half'`, `targeting: 'single'` for one victim or a `shape` with its size for an area, and `uses_per_day` or `per_round_chance_in_six`. |
| Regeneration | `abilityFrom('troll', 'regeneration')` with its `params` changed. `per_round` is the hit points regained at the end of each round, a whole number, so use the average of a rolled amount. `delay_rounds` is the wait after it was last hurt. Probes cover both ([engine-behaviour.md](../engine-behaviour.md#what-the-regeneration-parameters-do)). |
| A body that rises again unless burned | The ability can't do this at osrlib 2.13.0 (osrlib-python [#508](https://github.com/mmacy/osrlib-python/issues/508)). `revive` is rolled when the monster dies, and it stands with 1 hit point at the end of the round that many less 1 after it fell, so a roll of 1 costs it no turn. `blocked_by` keeps it dead only when damage of that element alone has reached its full hit points. A body that is down can't be attacked, so nobody can burn it. A lone one stays dead, because the fight ends. Leave `revive` out. Let the creature die, and bring it back with a trigger or the referee's spawn, guarded by a flag the referee sets when the party burns the remains. |
| A creature that gets up as a troll does | Keep `revive`, with a die whose lowest roll is 2, such as `1d2+1`, so that every fall costs it a turn. Count the fire the party can deal against its full hit points. |
| A spell-like power, or a spell check bonus | Follow the method for a creature that casts. |
| A burst when it dies | Drop the damage and keep the description. A template has no field for it, and the referee can't deal damage. |
| A critical hit range or table, infravision, a keen nose | Drop it. |

## The funnel

A level 0 adventure gives each player two to four commoners with 1d4 hit points each, expects most of them to die, and raises the survivors to first level. B/X has no character below first level, and the engine has no class for one.

1. Target a party of first-level B/X characters. The default size is 6 to 8, which is a judgement. A crowd of sixteen commoners has more hit points in total than six first-level characters, but it has no armour to speak of, no spells, and no cleric.
2. Keep every creature and trap at its restated strength. Don't lower a count because the party is smaller. The comparison of danger decides whether a fight has changed band.
3. Drop the premise. Record on the sheet that the adventure no longer begins with a crowd and ends with survivors, and tell the owner at the survey.
4. Expect a different feel. A first-level B/X party has sleep, turning, and plate armour, so fights that thinned a crowd may end in a round. Expect also that a trap built to kill one commoner in sixteen now kills one character in six.
5. A room that hands out an occupation's tool, or that rewards the luckiest or unluckiest commoner, keeps its fiction. The referee chooses the character.

## Level range and party

The game has ten levels where B/X has fourteen, and a character gains more at each one. Players of the game commonly reckon one of its levels as about two of an older edition's. That rule is informal, and no source for it is authoritative.

| The cover says | Target B/X levels |
| --- | --- |
| Level 0 | 1 |
| Level 1 | 1 to 2 |
| Level 2 | 3 to 4 |
| Level 3 | 5 to 6 |
| Level 4 | 7 to 8 |
| Level 5 or more | 9 or more. Tell the owner that the engine's bestiary thins out here and that this is beyond what the method has been tried on. |

This table is a default, for a module published for the game itself. A module that only borrows the stat line keeps its level numbers. The comparison of danger in the pilot decides it. If the restated fights land a band harder than the source's, raise the target by a level before you weaken a creature.

## Mechanics with no B/X home

Drop each of these as the method says, and keep the fiction of a room that depends on one.

| The mechanic | Where a module uses it | What to do |
| --- | --- | --- |
| Luck checks, and Luck spent to change a roll | "The character with the lowest Luck is struck first." "A Luck check avoids the blade." | Who is struck is the first in marching order, which the engine uses, or the referee's choice. A check that avoids harm becomes a trap, whose 2 in 6 chance to spring stands in for it. |
| Luck given up for good as a price | "A character who burns 3 points of Luck opens the seal." | The method's paragraph on a price paid in something B/X lacks, under "Mechanics with no place in B/X". |
| Critical hit and fumble tables | A creature's line, a weapon's description | Drop. |
| A warrior's stunts and the die that pays for them | "A warrior may topple the idol with a deed." | Text for the referee, as something a strong character can do. |
| Spell checks, spell failure, lasting corruption, power bought with ability scores, each caster's quirk for each spell | A scroll's check to cast, an altar that taints its user | A scroll is the engine's scroll. A taint is description and a line in the journal. Nothing can change a character's body or scores. |
| Patrons, and a cleric's disfavour | An idol that offers a bond, a shrine that forgives | Keep the offer as a scene. A bond that grants a power becomes an item or a quest. |
| The dice chain | "Roll on this table with a d24." | A table the referee rolls stays as text, with its die. A roll the module makes once can be rolled at build time. |
| Recovering a fallen character's body | Anywhere a character drops | Drop. The engine's rule for death applies. |
| Occupations and trade goods | A starting crowd's equipment | Drop. |
| Skill checks by occupation | "A former miner notices the weak beam." | The engine's search, or text for the referee. |

## Treasure and experience

- **Money.** The rulebook prices equipment in gold pieces, so the money standard matches B/X, and copper, silver, and gold step by tens. A module can state another standard for itself, and then the method's first step applies. Check the rulebook's table before you convert an electrum or a platinum piece.
- **Hoards are small.** A whole adventure may hold a few hundred gold pieces, because treasure pays no experience in this game.
- **Experience comes from encounters.** The judge gives each character 0 to 4 points for an encounter survived, and 2 is typical. A character needs 10 points for level 1 and 50 for level 2. Read later thresholds in the rulebook.
- **A funnel** keeps the factor at 1 and adds no award. Its survivors end at the start of first level, and so does the B/X party.
- **An adventure for level 1 or higher** fails the pace check by a wide margin. Ask the owner, as the method says. The default is quest awards: count the module's encounters, multiply by 2 for the source's total, divide by the points the source needs for the next level, and award that share of the B/X fighter's need for the target level, split across the module's own turning points as quest rewards with `award_xp`.

An invented example: a level 1 module has 10 encounters, which is about 20 points against the 40 that separate level 1 from level 2, or half a level. A B/X fighter needs 2,000 to reach level 2, so the quests award 1,000 to each character in all.

## Not verified

These statements come from memory of the rulebook and were not confirmed against an open text on 2026-11-28. Check each before a row of the sheet depends on it.

- Every row of [Special properties](#special-properties) that sets an ability's `params`, apart from the three on regeneration, which probes cover. Each was accepted by the server at osrlib 2.13.0 and none was fought.
- The stat line's layout and the meaning of each abbreviation. One fan-made bestiary matched the layout above, and no publisher's text was read.
- What an electrum and a platinum piece are worth.
- How the game checks morale. The line has no morale figure, and from memory the judge rolls a Willpower save for the creature.
- The length of a round and a turn. From memory they are 10 seconds and 10 minutes, as in B/X.
- The level table above. Confirmed only as an informal rule of thumb among players.

Confirmed on that date from a licensed online compendium of the rules: the unarmoured armour class of 10, a human's 30 feet of movement, the experience per encounter, the first two level thresholds, a level 0 character's 1d4 hit points, and two to four characters for each player.
