# Rule systems

Read this when the module isn't written for the 1981 B/X rules, or when it prints a number that doesn't mean what B/X means by it. The lead reads it at the survey phase and fills in `ref/RULE-SYSTEM.md`, which takes minutes for a B/X relative and about half an hour for a short module from another family. Every builder and auditor then works from that sheet, and returns here for the method behind a row.

Contents:

- [The principle](#the-principle)
- [Identify the source system](#identify-the-source-system)
- [What the engine can represent](#what-the-engine-can-represent)
- [Creatures](#creatures)
- [Characters and level range](#characters-and-level-range)
- [Saves and checks](#saves-and-checks)
- [Spells and magic items](#spells-and-magic-items)
- [Treasure and experience](#treasure-and-experience)
- [Time, distance, light, and weight](#time-distance-light-and-weight)
- [Morale, reaction, and alignment](#morale-reaction-and-alignment)
- [Mechanics with no place in B/X](#mechanics-with-no-place-in-bx)
- [The record](#the-record)

Every fact about the engine here was first observed at osrlib 2.13.0 and bxapi 0.4.0 on 2026-11-28, by validating documents against a running server and by reading the engine's source. "What the engine can represent" was brought up to osrlib 2.18.0 from its schema on 2026-11-29, and a statement marked 2.13.0 was not rechecked. A conversion run at 2.18.0 on a one-page module, for a solo player at levels 1 to 3, tested the sizing advice below in play. That is weaker than play: a row that sets an ability's `params` was accepted by the server and never fought, unless it says "played". Fight a restated ability once with `node tools/play.mjs` before you put its rule on the sheet, and test any fact before you rely on it at a later version. As of that date this method has not been run end to end on a module from outside the B/X family. Treat each default as a starting point, and confirm it in the pilot.

## The principle

The engine applies B/X rules and no others. A conversion keeps the adventure and restates the numbers.

- **Keep** the places, the situations, what each creature wants and does, how dangerous each fight is to the party the module was written for, and how rich each reward is beside the others.
- **Restate** every number in B/X terms, by a rule written on the sheet.
- **Drop** a mechanic that B/X lacks, and keep its fiction where a room depends on it.

Never implement a foreign rule with triggers and flags. A trigger can only run a consequence: set or increment a flag, bring in monsters, grant an item, award experience, change a door, arm or disarm a trap, show a hidden thing, clear an area, move the party. It can't roll a die for a player, change a to-hit number, or wound a character. A rule imitated that way is invisible to the players, behaves differently in each app that reads the format, and breaks when the engine changes.

Three rules follow, and they settle most questions:

1. **Convert by rule, not by case.** Write one rule for each kind of number on the sheet before the pilot. Everyone applies it, and the auditor checks the adventure against the rule and not against the module's raw figure.
2. **A built-in creature, spell, or item wins a tie.** The engine's catalog is the B/X statement of that thing, and every app displays it correctly.
3. **Don't correct the author.** A module that is deadly or stingy under its own rules stays deadly or stingy. The conversion corrects for the difference between two rule systems and for nothing else.

## Identify the source system

1. Read the cover, the title page, and the licence page. Look for a compatibility line, a logo, and the system reference document that an open licence names.
2. Find three stat blocks: a weak creature, a strong one, and a person with a class. Compare their layout with the table below.
3. Read one trap and one hazard. Note the words used for a save or a check.
4. Note which way armour class runs and what an unarmoured person has.
5. Note the level statement and the party size.
6. Look for rules the module states for itself: a sidebar, an appendix of new rules, or a pointer to the author's own rulebook. Ask the owner for any book the module depends on, and extract the pages you need into `ref/`.
7. Write the evidence on the sheet. When the cover and the stat blocks disagree, the stat blocks win, because a module can be sold as compatible with several games.
8. If the module borrows a family's stat layout and names no game, use that family's file for the stat line only. Keep the module's level numbers, read its own rules box for everything else, and ask the owner which game it is for. If the owner doesn't know, record it as a house system, mark every source band "read", and go on: the question doesn't block the pilot.

| What you see | System | Read |
| --- | --- | --- |
| `AC 6 [13], HD 1, Att 1 × weapon (1d8), THAC0 19 [0], MV 120' (40'), SV D12 W13 P14 B15 S16 (1), ML 8, AL Chaotic, XP 10` | Old-School Essentials | [bx-family.md](rule-systems/bx-family.md) |
| `AC 6; HD 1; hp 5; MV 120' (40'); #AT 1; D 1-8; Save F1; ML 8; AL C`, unarmoured AC 9 | B/X, BECMI, Labyrinth Lord | [bx-family.md](rule-systems/bx-family.md) |
| Ascending armour class only, unarmoured 11, no alignment, `Mv 40'` | Basic Fantasy | [bx-family.md](rule-systems/bx-family.md) |
| `AC 6[13]`, one saving throw number, `Move 12`, a challenge level beside the experience value | Swords & Wizardry | [bx-family.md](rule-systems/bx-family.md) |
| `AC 6; MV 9"; HD 1; hp 5; #AT 1; D 1-8; AL LE`, unarmoured AC 10, nine alignments, movement in inches | AD&D first or second edition, OSRIC | [adnd.md](rule-systems/adnd.md) |
| `Init +1; Atk club +2 melee (1d4+1); AC 12; HD 1d8+2; MV 30'; Act 1d20; SP ...; SV Fort +2, Ref +1, Will -1; AL C`, a judge, Luck checks, a level 0 party | Dungeon Crawl Classics | [dcc.md](rule-systems/dcc.md) |
| Six ability scores with modifiers, `Armor Class 15 (leather armor, shield)`, `Hit Points 7 (2d6)`, `Speed 30 ft.`, a challenge rating, "DC 13 Dexterity saving throw", advantage, rests | D&D fifth edition and its relatives | [fifth-edition.md](rule-systems/fifth-edition.md) |
| Anything else | | [other-systems.md](rule-systems/other-systems.md) |

Record the edition as well as the family. Two editions of one game can differ in coin values, morale scale, and the length of a round. Each family file is a conversion table and the traps of that family, to keep open while you build. Read [bx-family.md](rule-systems/bx-family.md) even for a module that looks like plain B/X.

## What the engine can represent

A rule on the sheet has to produce something in this list. A rule that needs anything else can't be built.

- **Hit dice.** A monster's hit die is a d8, or a d4 for half a hit die. The server refuses any other die. `hit_dice.count` is the creature's rank for everything else: its attack row, its save band, its experience row, whether sleep affects it (a count of 4 or less), and whether a cleric can turn it (an undead with a count above 9 can't be turned). `fixed_hp` sets hit points without changing the count.
- **Derived numbers aren't derived.** The engine reads `thac0`, `attack_bonus`, `saves.values`, and `xp` as the template states them. The server doesn't check them against `hit_dice`. From 2.18.0 validation refuses an `ac` and `ac_ascending`, or a `thac0` and `attack_bonus`, that disagree (osrlib-python [#505](https://github.com/mmacy/osrlib-python/issues/505), probe `monster-pairs`). A monster with no hit roll must have no armour class, and a monster with no attacks needs `attacks: []`. A fight rolls against `thac0` and descending `ac`, and a client that shows ascending numbers reads the other two. So never set one of these alone. Pass `hd` and `ac` to `monsterCopy`, which sets all of them from the server's tables in `ref/catalogs/tables.json`, and heed the build's `monster-numbers` warning.
- **Attacks.** Each attack has a name, a count per round, and damage as one dice term with an optional flat modifier (`1d8+3` is accepted, `2d6+1d4` is refused). From 2.18.0 an attack can have `range_feet`, for a monster that throws, shoots, or spits: the attack is possible up to that distance, with no range bands. A template has no way to cast a spell.
- **What a hit can do by itself.** `paralysis`, `poison`, `disease`, `energy_drain`, `petrification`, and `blindness`. The engine's poison is a save versus death or the character dies. The other automated abilities are `regeneration`, `breath_weapon` (one target or an area, damage dice, a save for half, uses per day or a chance each round), and a petrifying gaze. A breath weapon's save always halves: `save_effect` validates and the engine never reads it (2.18.0 source), so "a save avoids it" is a change for play, recorded with the engine as the reason. A character killed by a breath weapon loses everything carried. Any other ability is `manual: true`, which is text for the referee.
- **Defences.** `harmed_only_by` takes `silver`, `magic`, `fire`, `cold`, and `holy`. `energy` takes `fire`, `cold`, `lightning`, `acid`, `gas`, `poison`, and `steam`. `condition_immunities` takes the engine's conditions, such as `asleep` and `charmed`. `reductions` divides damage.
- **Morale and alignment.** Morale is 2 to 12, or `null`. A group with `null` or 12 never checks, and a group with 2 flees at once. Alignment is `lawful`, `neutral`, or `chaotic`.
- **Traps** are a room trap or a treasure trap. Each springs on `chance_in_six` (1 to 6, default 2, from 2.18.0), and a room trap with `resets` arms itself again after it springs. A trap can deal damage, drop a victim a number of feet, kill, give a condition for a time, or move the party, with a save in one of the five B/X categories and a modifier.
- **Bundled content.** An adventure can bundle monsters, mundane items (weapon, armour, gear, ammunition), and spells. It can't bundle a magic item: a cache's `magic_item_ids` and `magic_items` take built-in templates only. From 2.18.0 `magic_items` sets a scroll's `spell_ids`, so a module's scroll can be carried exactly.
- **Encounters and places (2.18.0).** A keyed encounter can have `requires` (there only while a condition holds), `party_aware` (the party can't be surprised), `stance_fixed` (a parley changes nothing), `distance_feet`, and `carried_treasure: false`. A cache or a transition can be `hidden` until searched for or shown by a consequence. A level can be `light: 'daylight'`. A quest with no activation is active from the start, and one with `concludes_adventure` ends the adventure.
- **Flags (2.18.0).** A flag can hold a count that `increment_flag` moves and `flag_at_least` tests, and every condition can be negated.
- **Experience.** A defeated monster is worth its `xp`. Treasure brought back to town is worth 1 experience point for each gold piece of value. A magic item is worth none, and so are coins a quest's reward grants (2.18.0). A trigger or a quest reward can run `award_xp`: give a fee that should pay experience an `awardXp` reward too, about the fee divided by the party's size, and record it as the conversion's.
- **The ruleset isn't in the adventure.** The app chooses optional rules when it starts a game. A conversion can't turn one on.
- **Characters** have one of seven classes (cleric, dwarf, elf, fighter, halfling, magic-user, thief), with a top level of 14 for humans and 8 to 12 for the others.

The engine's guides give every field: [authoring custom content](https://github.com/mmacy/osrlib-python/blob/main/docs/guides/authoring-custom-content.md), [building an adventure](https://github.com/mmacy/osrlib-python/blob/main/docs/getting-started/building-an-adventure.md), and [gates, triggers, and quests](https://github.com/mmacy/osrlib-python/blob/main/docs/guides/gates-triggers-quests.md). How the game behaves in play is in [engine-behaviour.md](engine-behaviour.md).

This file doesn't restate B/X. The standard for what B/X says is the Old-School Essentials SRD in the `bx-referee` plugin, which [the skill](../SKILL.md#the-rules-themselves) says how to find. A reference below such as `srd/Saving_Throws.md` is a file there. B/X's own numbers are in `ref/catalogs/tables.json` and `ref/catalogs/classes.json`.

## Creatures

### The order of preference

1. **The built-in monster that is the same creature.** Search `ref/catalogs/monsters.json` by what the creature is, not only by its name, because games rename creatures. Use it through `monsterCopy` with no changes to its statistics, as [patterns.md](patterns.md#monsters-copies-groups-and-hit-points) says.
2. **A built-in monster changed by a copy.** Choose the base nearest in kind and behaviour. Change only what the sheet's rules produce: name, hit dice, armour class, attacks, movement, morale.
3. **A new statement, field by field,** when no built-in creature is near. Start from a copy of a plain creature of about the right hit dice, and replace every field.

A copy inherits everything you don't replace. Before you use a base, read its `abilities`, `defenses`, `categories`, `alignment`, and `intro` in `tools/base-monsters.json`. Pass each of the first four to `monsterCopy`, as a replacement or as `'keep'` when the source creature has it too. A copy of a ghoul paralyses unless you take that away, and the build's `monster-inherits` warning names what a restated copy kept without your saying so.

Whether the module's printed numbers or the built-in monster's numbers win depends on the family. In a system whose numbers mean what B/X means (the B/X family, and AD&D for most fields), the module's numbers win when they differ from the built-in creature's, because the author chose them. In a system whose numbers are on another scale (Dungeon Crawl Classics, fifth edition), the built-in creature's numbers win, and the module contributes the name, the behaviour, and any way in which its creature is plainly stronger or weaker than its kind.

### Restate each field

| Field | Rule |
| --- | --- |
| Hit dice | The family file gives the rule. In a d8 system, copy the count. Otherwise divide the source's average hit points by 4.5 (by 12 for fifth edition), round to the nearest whole die, and use half a hit die (`hd: { count: 1, die: 4 }`) below 3 hit points. Add a modifier when it brings the average within 1 hit point: 1d6 is 1-1. |
| Hit points | A single creature, or a group whose members all have one value, gets the module's figure through `hp`, after any scaling the family file gives. A group with mixed values is one group with rolled hit points, and the module's figures go in the referee's notes. |
| Armour class | The family file gives the rule. Pass the descending figure as `ac`, which is 19 minus the ascending one. For a system the files don't cover, convert by what the armour is, at the figures in `srd/Weapons_and_Armour.md`: no armour 9, leather 7, chain 5, plate 3, one better with a shield, and one or two better for a small quick creature. |
| Attack | `hd` sets `thac0` and `attack_bonus`. Set them in `changes` only when the source's creature is plainly more or less accurate than its hit dice suggest. Then add an `allow` entry for the `monster-numbers` warning with the reason, and record it. |
| Attacks per round | Copy the number. It is part of what the creature is. |
| Missile attacks | None. An archer closes and fights hand to hand ([engine-behaviour.md](engine-behaviour.md)). Give the creature its melee attack, and record that it has lost its bow. |
| Damage | Copy the dice in a system with B/X-sized hit points. Otherwise follow the family file. Fold a strength bonus into the flat modifier. |
| Special attacks | Use an automated ability only when the source's effect is that effect. Copy it from a built-in monster with `abilityFrom`, and for an effect of a hit, name its tag in the attack's `effects`. See [names that mislead](#names-that-mislead). An ability the game doesn't run is `ability(tag, name, prose)`. |
| Movement | Set `movement` in `changes`. `rate_feet` is 120 times the creature's rate divided by the rate of an unencumbered human in the source. `encounter_rate_feet` is a third of that, rounded down. Give a second mode with a `descriptor` for flying or swimming. [engine-behaviour.md](engine-behaviour.md) says which rate the game uses in a fight. |
| Saves | `hd` sets them. Drop the source's own save numbers. |
| Morale | Set `morale` in `changes`, because a copy keeps its base's morale without a warning. Copy a 2 to 12 score. Otherwise see [Morale, reaction, and alignment](#morale-reaction-and-alignment). |
| Experience | `hd` sets it. Give `hd` one asterisk for each special ability the copy has, as `srd/Awarding_XP.md` describes. Never copy the source's experience value: other games pay more or less for a monster than B/X does. |
| Treasure | Place it by hand, as the module does. Never copy a treasure-type letter from another game into `treasure.letters`: the engine rolls the B/X table for that letter. |
| Categories | `undead` lets a cleric turn it. `person` lets hold person and charm person affect it. `enchanted` matters to some magic weapons. |

An invented example, from a game with ascending armour class and d12 hit dice. The module says: "Mire hound: AC 13; HD 2d12 (13 hp); bite +3 (1d8+1); move 40 ft."

```js
const MIRE_HOUND = monsterCopy('dire_wolf', {
  id: `${P}_mire_hound`,
  name: 'Mire hound',
  display_name: 'mire hound',
  family_id: 'mire_hound',
  intro: 'A lean hound, caked in fen mud, that hunts by scent.',
  hd: 3, // 13 average hit points / 4.5. Sets thac0, attack_bonus, saves, and xp.
  hp: 13, // the module's figure, for a creature met singly or in a group that shares it
  ac: 6, // 13 ascending. Sets ac_ascending.
  attacks: [attack('bite', '1d8+1')],
  abilities: [], // the dire wolf's notes on training and riding aren't true of it
  defenses: 'keep',
  categories: 'keep',
  alignment: 'keep',
  changes: {
    morale: 8, // assigned: the source has no morale score
    movement: [{ rate_feet: 160, encounter_rate_feet: 53, descriptor: null }], // 120 x 40 / 30
  },
});
```

### Names that mislead

Five words mean something milder in most other games than in the engine. Map them by effect, never by name.

- **Poison.** The engine's `poison` is save versus death or die. A source poison that deals extra damage, weakens, or sickens is not that. Add its damage to the attack's dice, or drop it, and record which.
- **Drain.** The engine's `energy_drain` removes a level for good. A source effect that lowers hit points or an ability score for a while is not that. Drop it or add damage.
- **Paralysis.** The engine's `paralysis` lasts for the ability's `duration` with no second save. If the source lets the victim save again each round, set a short duration in rounds.
- **Blindness.** The engine's `blindness` is permanent. A source effect that blinds for a few rounds is not that. Drop it.
- **Disease.** The engine's `disease` allows no save, and only magic cures it. A source disease that a save or rest ends is not that. Drop it, or use the built-in creature that carries it.

Keep the automated ability when the source's effect really does kill, drain a level, blind for good, or hold a victim helpless. Then it is a take-out attack, and the next section counts it.

### Preserve relative danger

Compare each fight before and after. Measure it the same way on both sides, with the party each side assumes. If you can't measure the source side, because the module names no game or you lack its character rules, read the band from the module's own words ("they flee when the first falls", "the master of the vaults") and mark it "read" on the sheet.

1. **How long the party needs.** Add up the monsters' hit points. Divide by the damage the party deals in a round: for each character who can attack, the chance to hit times the average damage.
2. **How long the monsters need.** Add up the hit points of the characters the monsters can reach, which is two in a passage one cell wide and can be the whole party in an open room. Divide by the damage the monsters deal in a round: for each attack, the chance to hit the front rank's armour class times the average damage.
3. **The margin** is the second number divided by the first. A margin of 3 or more is an easy fight, 1.5 to 3 is fair, 0.75 to 1.5 is dangerous, and under 0.75 is a fight meant to be avoided, tricked, or fled.

In B/X the roll needed on a d20 is the attacker's `thac0` minus the target's descending armour class, kept within 2 to 20 (`srd/Combat_Tables.md`). The chance is 21 minus that roll, divided by 20. Four B/X facts change a band without changing the arithmetic, so note each one beside the margin:

- **Hit dice against party level.** A monster whose hit dice equal the party's average level is a match for one character.
- **Sleep.** One first-level spell ends a fight with creatures of 4 hit dice or fewer unless they are immune to it. The engine spends the spell's 2d8 hit dice on the targets the caster names, weakest first, and skips an immune target at no cost, and a sleeping creature dies to the next hit (2.18.0 source, `select_targets` in `core/combat.py`). So one sleep that names a 1 hit die guard and a 4 hit die boss takes both about 9 casts in 10: at levels 1 to 3 the party's sleep decides any fight against creatures of 4 hit dice or fewer. If the source states that a creature can't be put to sleep or charmed, set `condition_immunities`. An immunity is the module's only when the module or the creature's B/X entry says so, and the sheet marks each statistic "stated by the module" or "the conversion's". There is one case to put to the owner at the survey: when restating or scaling brings the module's chief danger down to 4 hit dice or fewer, one first-level spell now ends a fight the module means to be hard. Ask whether the creature should stay beyond sleep, by more hit dice or by an immunity marked as the conversion's. Never open such a creature to the spell so that a party survives. Whichever is chosen, tell the players in text they read before the fight, because the game prints only "It has no effect" when a spell meets an immunity.
- **Take-out attacks.** Paralysis, poison, petrification, and energy drain remove a character on one failed roll. Count such a creature as twice its hit dice.
- **Immunity to ordinary weapons.** A party with no magic weapon can't win at all.

The bands are this conversion's judgement and no rule of B/X. A restated fight should land in the band the source fight was in. When it doesn't, change the hit dice by one, then the armour class by one or two, then the damage by one die size. Don't change how many creatures there are, and don't change a take-out attack. Those are the adventure. If the band still differs, record it on the sheet as an open question.

Then play it, to check the restatement and not to tune it. Build the site and play each fight with a restated creature twice, with the party the sheet targets and two different seeds, using `node tools/play.mjs`. The arithmetic misses what the game does with ranks, initiative, and morale.

**The comparison above is between two rule systems, for the party the module was written for.** Suiting the adventure to a different party is a second step, with its own rule.

### Scale to the party by the book, once

When the owner will play at levels other than the module's, scale the danger as the SRD does, and no further.

- **What the rules say.** "Generally, the level of danger and the amount of treasure in a dungeon should be suitable to the level of the PCs", and "Normally, 1 HD monsters live in the 1st level of a dungeon, 2 HD monsters in the 2nd level, and so on" (`srd/Designing_a_Dungeon.md`, "Danger and Reward"). A monster met on a level less than its hit dice has its number appearing reduced, and on a deeper level it may be increased (`srd/Game_Statistics_(Monsters).md`, "Number Appearing"). Treasure is placed with the party's size and levels in mind, and guarded by monsters strong enough that it is earned (`srd/Placing_Treasure.md`).
- **How to apply it.** Treat the owner's level as the dungeon level. For a creature that exists in B/X, keep its statement and reduce how many there are when its hit dice exceed that level. For a creature the module only names, or one restated from another system, choose hit dice near that level, and a few above it for the creature the module makes its chief danger. Write each change as a row on the sheet with the rule that produced it, label it "Scaled for the owner's levels" in the account, and show the owner the table at the survey.
- **Where it stops.** This is done once, on the sheet, before the pilot. It doesn't promise that any fight can be won, and it isn't repeated when a playtest party dies. Don't take a creature below its B/X statement, don't remove an immunity or open a creature to a spell so that the party wins, don't soften a hazard the players were warned of, and don't add a reward to make up for losses. In one run a lead kept lowering numbers after each lost game: the undead ended weaker than their B/X statement, the last creature fell to one first-level spell, and three play rounds were spent on making a first-level party survive. `tools/danger.mjs` averages damage and ignores breath weapons, so use its margin to compare two statements of a fight, never as a promise about a party.

## Characters and level range

The level on a cover counts in that game's levels. The family file says what a level is worth in B/X. Write two parties on the sheet: the one the module assumes and the one the conversion targets, which is the B/X party of the same standing. Put the target in the adventure's `party` field. If the owner will play at other levels, add them as a third line, and scale the danger to them once, as [Scale to the party by the book, once](#scale-to-the-party-by-the-book-once) says.

- **Zero-level play.** B/X has no character below first level. A module for a crowd of commoners becomes an adventure for first-level characters, and its premise of losing most of them is dropped. Record that as a dropped mechanic.
- **Large parties.** bxapi 0.4.0 started a game with 1 to 20 characters (not rechecked at 0.10.0). A corridor one cell wide lets two characters fight side by side, so a larger party doesn't fight in proportion to its size there. In a room six fight side by side at 2.18.0 (probe `front-rank-width`). Check what the app allows before you promise the owner a number.
- **Levels the engine lacks.** A module for characters above level 14 has no B/X party to suit it. Say so to the owner before any building.
- **Classes and ancestries the engine lacks.** A person in the adventure is a monster template, so any class can be restated. Choose the nearest B/X class as a stand-in and write the pair on the sheet. Hit dice equal the level, `hp` is the module's figure, armour class comes from the armour worn, the weapon is the attack, and `saveAs: ['thief', 3]` gives the copy the attack row and saves of the stand-in at that level. Each class power becomes an attack, an automated ability, or text for the referee. Pregenerated characters of a class B/X lacks can't be included.

Tell the owner, in the survey report: the party the module assumes, the party the conversion targets and why, what the party loses in the change (a funnel, a class, a level above 14), and that the target is untested until the pilot.

## Saves and checks

The engine rolls a save only inside a trap, a spell, or a monster's ability. Players have no command for an ability check or a skill check. So each check in the source becomes one of three things: an engine procedure, a line of text for the referee, or nothing.

| The source asks for | Use |
| --- | --- |
| A save against poison, death, disease, or a wasting effect | Save category `death` |
| A save against being held, slowed, or turned to stone | `paralysis` |
| A dodge away from a blast, a breath, or a collapse | `breath` |
| A save against an aimed ray or a device that fires | `wands` |
| A save against a spell, a charm, fear, an illusion, or a curse | `spells` |
| A roll to avoid a fall | A trap with `fall_feet` and no save. B/X gives a fall no save, and the 2 in 6 chance that a trap springs stands in for the dodge. |
| A roll to find a trap, a hidden door, or a hidden thing | The engine's search: a room trap on the area, a `secret` door, or a hidden cache as [patterns.md](patterns.md#hidden-treasure-and-hidden-things) builds it. Drop the difficulty number. |
| A roll to open a lock or force a door | A `locked` or `stuck` door. Read [engine-behaviour.md](engine-behaviour.md) on what forcing a door does first. |
| A roll to persuade, threaten, or deceive | The reaction roll and `parley`. |
| A roll to climb, swim, leap, lift, recall a fact, or be lucky | Text for the referee, and only where the room depends on it. |

Categories go by what the effect is, never by which ability the source names. `srd/Saving_Throws.md` says what each B/X category covers. Ignore the source's difficulty number, with one exception. B/X characters of levels 1 to 3 fail most saves. Where failure kills or removes a character, and the source's own party would pass about two times in three, give the save a modifier of +2, or +4 when the source says nearly everyone passes. A trap takes it in `save.modifier`, and a poison in `save_modifier`.

When you leave a check to the referee, state it as a B/X roll: a chance in 6, or a d20 at or under an ability score (`srd/Ability_Checks.md`). To turn a source chance into a chance in 6, work out the chance for the source's own party and take the nearest sixth: 17% is 1 in 6, 33% is 2, 50% is 3, 67% is 4, and 83% is 5. Write only a consequence the referee's panel can carry out. The referee can't wound or heal a character, so a check whose failure deals damage must be a trap or a monster's attack, or it is dropped. [patterns.md](patterns.md#what-the-game-cant-do-by-hand) lists what the referee can do.

## Spells and magic items

Map by effect, against `ref/catalogs/spells.json` and `ref/catalogs/magic-items.json`.

**A spell with an equivalent** takes the built-in spell's id and name. The sheet's mapping table lists both names.

**A spell with no equivalent** is one of these, in order of preference:

1. The nearest built-in spell, when the difference doesn't change what the room is about.
2. Text for the referee, when the spell is part of a place and nobody in the party will cast it.
3. A bundled spell, when a character is meant to find and cast it: `spellCopy` for a changed copy of a built-in spell, or `bundleSpell` for one written in full with a `manual` mode that the referee rules on. The server accepts both at bxapi 0.4.0. Nobody on this team has played one, so test it in a game before you rely on it.

**A creature that casts.** A monster template can't cast, and an ordinary attack reaches nobody until the creature closes. Restate the one spell that decides its fight as a `breath_weapon` ability: damage dice, a save for half, `targeting: 'single'` for one victim or a `shape` with its size for an area, and `uses_per_day` equal to the number it has prepared. Start from `abilityFrom('hellhound_3', 'breath_weapon')` and change its `params`. Put the rest of its list in the referee's notes under B/X spell names. Check what the players' feed prints for the ability before you settle on it.

**A scroll.** The engine rolls the spells on a built-in spell scroll. An adventure can't choose them. Say in the cache's referee notes which spells the module lists.

**A magic item** is always a built-in item, because an adventure can't bundle one.

- A weapon, armour, potion, ring, wand, or staff with a counterpart takes the counterpart. A bonus above the catalog's highest takes the highest. A weapon of a kind the catalog has no magic version of takes the nearest kind that is used the same way.
- The game shows the catalog's name once the item is identified. The module's name for the item goes in the cache's `description` only where the party could read it on the thing.
- **Charges.** The engine rolls the charges of each wand, rod, and staff. The module's count goes in the referee's notes.
- **Curses.** The catalog has cursed weapons, armour, a shield, a scroll, potions, and rings, and the engine reveals a curse on first use. Any other curse is text for the referee, and it must not need the referee to wound a character or lower a score.
- **An item with no counterpart** is a bundled `gear` item made with `gearItem`, with its powers in text for the referee. Gates and triggers can test for it. If it does nothing and is worth money, make it a named valuable. A mundane weapon or armour the catalog lacks, such as a silvered one, is an `itemCopy`.
- **An artefact** is never approximated by a stack of built-in items. Make it a `gear` item with referee text, and tell the owner that the game doesn't run its powers.

## Treasure and experience

Do these in order, once, at the survey phase, and write each result on the sheet.

1. **Find the money standard.** It is the coin in which the source's equipment list prices a sword and a week's food. B/X prices them in gold pieces. On a silver standard the count stays and the metal moves up one step: 18 sp becomes 18 gp, and 18 cp becomes 18 sp. That keeps both the value and the weight of what the party carries. Text that players read then names the metal the game shows, or says "coins". The town's shop sells the engine's equipment at the engine's prices, so a module's price list is description only.
2. **Convert coin by value.** For a coin that step 1 didn't settle, work out its value in the source's standard coin, then express it in B/X coins at the rates in `srd/Wealth.md`. On a gold standard, keep the metal the module names where the value allows, because players read it. Check the source's own exchange table. A platinum piece is worth 5 gold in B/X and 10 or more in some games. Place every stated amount of coin with `stated({ gp: 40 })`, so that the factor in step 6 applies.
3. **Convert anything that isn't coin.** A gem, a jewel, an art object, or a bale of trade goods becomes a named valuable, made with `statedValuable`, with a value in gold pieces and a weight in coins. Its kind is `'gem'` or `'jewellery'`, the only two the format has, so anything that isn't a gem is `'jewellery'` whatever it is made of. Ten coins weigh a pound.
4. **Convert a unit that isn't a number.** If the source counts treasure in containers, loads, or ranks, write the source's table for the unit once, in `COIN_UNITS` in `src/<slug>/shared.mjs`, and place each pile with `hold(key, piles)`, which rolls it at build time from a seed. Give each cache a key of its own, so that every build produces the same figures. A unit that `COIN_UNITS` can't express gets a helper of its own beside `hold`, on the same `roller`. Never convert a unit by hand in a site file.
5. **Check the pace.** Add up the value of all the treasure after steps 1 to 4. Divide by the size of the target party. Compare the result with the experience a fighter needs to gain the levels the module says the adventure covers, from `ref/catalogs/classes.json`. `srd/Awarding_XP.md` says how B/X shares treasure and monster experience.
6. **Decide the factor.** If the share is between half and twice the need, the factor is 1. Outside that band, and only when the cause is the rule system, choose one round factor (2, 5, 10, or a tenth, a fifth, a half) that brings the share near the need. Set it as `TREASURE_FACTOR` in `shared.mjs`, which every treasure helper applies. Write the factor and the arithmetic on the sheet.

Step 6 is a judgement, and the owner should see it. Three cases change the default:

- **The source is a B/X relative or first-edition AD&D.** Those games also award experience for treasure, so their hoards are already sized for it. Keep the factor at 1 even outside the band, and report the pace to the owner.
- **The source awards experience some other way,** for encounters survived, for monsters, or at story points. Its hoards are small by B/X standards, sometimes by a factor of 50. A factor that large makes every price in town meaningless. The alternative is to restate the source's own awards as quest rewards with `award_xp` (`awardXp` in `shared.mjs`), sized so that finishing the adventure gives the share of a level that the source gives. Ask the owner which they want: larger hoards, quest awards, or the slow pace. The default is quest awards, listed in the account as the conversion's.
- **You can't tell how the source awards experience.** Keep the factor at 1, add no award, and put the share and the question to the owner.

An award never raises a character more than one level, and the rest of it is lost. That is one more reason not to inflate a hoard.

## Time, distance, light, and weight

| The source uses | B/X and the engine |
| --- | --- |
| A round of another length (6 seconds, 1 minute) | A round is 10 seconds and there are 60 in a turn. Keep a duration counted in rounds as the same number of rounds, because it was balanced against exchanges of blows. |
| Minutes and hours | A turn is 10 minutes. One hour is 6 turns. Anything shorter than 10 minutes that isn't counted in rounds is 1 turn. The engine counts durations in rounds, turns, and days. |
| Squares of 5 feet, metres, or inches on a table | Feet, in cells of 10 feet. 3 metres is 10 feet. An inch of old-style movement is 10 feet indoors. [maps.md](maps.md) covers redrawing a map. |
| A speed per round | See the movement row under [Restate each field](#restate-each-field). |
| Its own light sources and night vision | The engine's. A torch or a lantern lights 30 feet, and a torch burns for 6 turns. Don't convert a radius or a burn time. Every level is dark at osrlib 2.13.0, so daylight and a place the module lights are description only ([engine-behaviour.md](engine-behaviour.md)). |
| Weight in pounds, slots, or "items" | Coins of weight. Ten coins weigh a pound. Give a bulky treasure its honest weight, because carrying it out is part of the game. |
| A day's travel or a day's march | `travel_turns` is time on the game's clock. A day's travel is 144 turns, the march and the night's camp, so that a party that leaves at dawn arrives at dawn. Use the hours walked, at 6 turns to the hour, only when the module says the party arrives the same day. The lead works out the hour of arrival for a party that leaves at 06:00 and checks it against what the site expects on a first visit. |

## Morale, reaction, and alignment

**Morale.** Copy a score on the 2 to 12 scale, which `srd/Morale_(Optional_Rule).md` defines. For a source with another scale, use the family file's rule. For a source with none, take the morale of the built-in creature nearest in kind. If there is none, assign by what the module says the creature does:

| The creature | Morale |
| --- | --- |
| Is mindless, bound, or said to fight to the death | 12 |
| Is a fanatic, a champion, or defending its young | 10 or 11 |
| Is a trained soldier or a confident predator | 8 or 9 |
| Is given no particular character | 7 |
| Is a bully, a conscript, or a wary animal | 5 or 6 |
| Wants no fight | 2 to 4 |

**Reaction.** Where the module states an attitude, set the `stance`, as [patterns.md](patterns.md#stance-and-the-first-round) describes. Where the module is silent, leave the reaction to the roll: a keyed encounter with `stance: null` rolls it, as a group brought in by a trigger does. A source game with no reaction roll doesn't mean that every creature attacks on sight.

**Alignment.** A source with law, neutrality, and chaos copies across. For a source with good and evil as well, use the built-in creature's alignment when the creature exists. Otherwise evil becomes `chaotic`, good becomes `lawful`, and the rest become `neutral`, which is how the B/X bestiary treats the same creatures. For a source with no alignment, a beast is `neutral` and a creature hostile to settled folk is `chaotic`. Record the module's alignment in the notes.

## Mechanics with no place in B/X

Critical hit and fumble tables, spell failure and its side effects, dice added for stunts, luck as a score to spend, advantage and disadvantage, rests that restore powers, bonus actions and reactions, feats and skills, death saves, magic resistance as a percentage, and psionics have no B/X equivalent and no engine field.

For each one the module uses:

1. Ask whether a room depends on it. A room depends on a mechanic when the room has no point without it: a shrine that restores the luck a character spent, a fountain that ends a spell's side effect.
2. If no room depends on it, drop it. The engine's own procedure replaces it without comment.
3. If a room depends on it, keep the fiction and give the room a B/X consequence that the game or the referee's panel can deliver: an item, a flag, a line in the journal, a quest objective, treasure. If there is none, keep the room as description and say in the referee's notes what the source did there.
4. List it under dropped mechanics on the sheet, with every place it appears.

**A price paid in something B/X lacks.** Some rooms are solved by giving up a point of luck, a memory, or a year of life for good, and the price is the room's point. A flag can record the result, but the price needs something the game can take. A gate with `consumes: true` takes an item each time its door is opened ([engine-behaviour.md](engine-behaviour.md) says what that does to a door that swings shut). The referee can take an item, take coins in the exact denominations a character carries, remove a character from the party, and advance the clock. Nothing can lower an ability score, hit points, a level, or experience. So restate the price as an item or treasure the party must give up, of a weight to the party that matches the source's, and keep any discount the module offers. Say in the referee's text that the price is the conversion's, list it in the account, and ask the owner.

## The record

A conversion that isn't recorded can't be audited. The auditor compares the adventure with the sheet's rule, so a number the sheet doesn't explain is a finding.

- **The sheet** (`ref/RULE-SYSTEM.md`) has one rule for each kind of number, the mapping tables for spells, items, and monsters, the dropped mechanics, and the open questions. A change to a rule is a ruling: write it in `DECISIONS.md` with the agents who must rebuild.
- **The part's account** (`notes/<part>.md`) has a row for each restated statement. The label is **Approximated**, with the module's figure, the game's figure, and the sheet row that produced it. A value that departs from the sheet's rule to make a fight play right is **Changed for play**, with the reason. A dropped mechanic is **Left out** when nothing depends on it and **Referee text** when a room keeps its fiction.
- **Referee text** uses B/X terms and numbers. It gives the module's original figure only where the referee needs it or `DECISIONS.md` says so. Text that players read never mentions a conversion.

An invented account row:

| The module says (page 12) | How the adventure carries it |
| --- | --- |
| "Two mire hounds (AC 13, HD 2d12, 13 hp, bite +3 for 1d8+1) guard the ford." | **Approximated.** Two mire hounds, a changed copy of the dire wolf: 3 hit dice with 13 hit points each, armour class 6 [13], bite 1d8+1, morale 8. The source has no morale score. Sheet: monster table, row 4. Fair in the source and fair here. |
