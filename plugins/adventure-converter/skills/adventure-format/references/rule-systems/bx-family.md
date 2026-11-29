# The B/X family

Use this for a module written for B/X, BECMI, Old-School Essentials, Labyrinth Lord, Basic Fantasy, Swords & Wizardry, or a house variant of one of them. Most numbers in these games mean what the engine means by them, so most of the conversion is copying. This file lists the differences that cause errors. The method is in [rule-systems.md](../rule-systems.md), which also says where the B/X rules and tables are. This file gives only the conversions.

Contents:

- [Tell the members apart](#tell-the-members-apart)
- [Conversion table](#conversion-table)
- [Worked example](#worked-example)
- [Traps](#traps)
- [Rules a module states for itself](#rules-a-module-states-for-itself)
- [Level range and party](#level-range-and-party)
- [Treasure and experience](#treasure-and-experience)
- [Not verified](#not-verified)

## Tell the members apart

| System | Armour class | Saves | Top level | Other marks |
| --- | --- | --- | --- | --- |
| B/X (1981) | Descending, unarmoured 9 | Five categories, written "Save as F1" | 14 | Movement as `120' (40')` |
| BECMI and its one-volume compilation | As B/X | As B/X | 36 | Later books print a THAC0. Optional weapon mastery and skills. |
| Old-School Essentials | Both, as `6 [13]` | Five, as `SV D12 W13 P14 B15 S16 (1)` | 14 | THAC0 with the attack bonus in brackets. An optional book separates ancestry from class. |
| Labyrinth Lord | Descending, unarmoured 9 | Five categories | 20 | Hoard classes in Roman numerals where B/X has treasure-type letters. |
| Basic Fantasy | Ascending only, unarmoured 11 | Five categories with B/X-like names | 20 | Ancestry and class are separate. No alignment. Movement as one figure, such as `40'`. |
| Swords & Wizardry | Both, as `6[13]`, unarmoured 9[10] | One number | About 20 | Movement as a bare number, such as 12. A challenge level beside the experience value. The White Box version rolls a d6 for every hit die and every weapon. |

A house variant states its base game in its introduction and then lists what it changes. Treat it as its base game plus the rows under [Rules a module states for itself](#rules-a-module-states-for-itself).

## Conversion table

| The module prints | Do this |
| --- | --- |
| Descending armour class, unarmoured 9 | Pass it to `monsterCopy` as `ac`, which sets `ac_ascending` to match. |
| Both armour classes, as `6 [13]` | Pass the descending one as `ac`. If the two don't add up to 19, trust the descending figure and record the misprint. |
| Ascending armour class only, unarmoured 10 | `ac` is 19 minus it. |
| Ascending armour class only, unarmoured 11 (Basic Fantasy) | `ac` is 20 minus it. Plate there is 17, which is B/X 3 [16]. |
| Hit dice, such as `3+1` or `2*` | Copy the count and the modifier: `hd: { count: 3, modifier: 1, asterisks: 1 }`. The asterisks are the number of special abilities the copy has. |
| Hit dice in a game that rolls d6 for monsters (White Box) | Copy the count. The engine rolls d8. A listed hit point figure still applies to a single creature. |
| "½ HD" or "1d4 hp" | `hd: { count: 1, die: 4 }`. |
| An attack bonus or a THAC0 | Ignore it. `hd` sets `thac0` and `attack_bonus`. Basic Fantasy's bonus runs one higher than B/X's because its armour class does. |
| Damage as a range, such as "2-8" | Turn it into dice: "1-6" is `1d6`, "2-8" is `2d4`, "2-7" is `1d6+1`, "3-12" is `3d4`, "1-10" is `1d10`. The low figure is the number of dice plus the modifier. |
| "Save as F3", "E1", "MU5" | `hd` sets the saves of a monster of those hit dice. If the module names a class other than fighter, or a level other than the hit dice, pass `saveAs: ['elf', 1]`, which also gives the copy that class's attack row. |
| One saving throw number | Drop it. `hd` sets the saves. |
| Morale 2 to 12 | Copy it. |
| No morale (Swords & Wizardry, and some small-press modules) | Assign one, as the method says, and record it. |
| `120' (40')` | Copy both figures. |
| "Move 12", "Mv 40'" | 12 becomes `rate_feet: 120`. A per-round figure of 40 feet becomes `rate_feet: 120`. `encounter_rate_feet` is a third. |
| An experience value | Ignore it. `hd` sets `xp` from the hit dice and asterisks. |
| Alignment as Law, Neutrality, Chaos | Copy it. For Basic Fantasy, which has none, follow the method. |
| A treasure-type letter (B/X, BECMI, Old-School Essentials) | The letter names the same table the engine rolls. A copy has no treasure and an encounter has no hoard unless you ask ([patterns.md](../patterns.md#monsters-copies-groups-and-hit-points)). Where the module leaves a lair's treasure to the dice, put the letters in the copy's `changes.treasure` and set `hoard: true` on the encounter. |
| A hoard class, or a letter from Basic Fantasy | Never copy it into `treasure.letters`. Place what the module places. For a lair the module leaves to the dice, choose the B/X letter whose `average_gp` in `ref/catalogs/tables.json` is nearest the source table's average, and record it. |
| Coins | Copy them. Check what the source says a platinum and an electrum piece are worth. |
| A named spell or magic item | Search the catalogs. These games share most of both lists. |

## Worked example

Two invented entries from a Basic Fantasy module: "Marsh orc: AC 15, HD 2, #At 1 spear, Dam 1d6, Ml 9", and "Sedge, elf thief 3: AC 13 (leather), hp 9, short sword."

```js
// The module's orc differs from the built-in orc, and in this family the module's figures win.
const MARSH_ORC = monsterCopy('orc', {
  id: `${P}_marsh_orc`,
  name: 'Marsh orc',
  display_name: 'marsh orc',
  family_id: 'marsh_orc',
  hd: 2,
  ac: 5, // 20 minus 15
  attacks: [attack('spear', '1d6')],
  abilities: 'keep',
  defenses: 'keep',
  categories: 'keep',
  alignment: 'keep',
  changes: { morale: 9 },
});
// A person with a class B/X lacks. The stand-in is the thief.
const REED_THIEF = monsterCopy('elf_monster', {
  id: `${P}_reed_thief`,
  name: 'Sedge the reed thief',
  display_name: 'Sedge',
  display_name_plural: 'Sedge',
  family_id: 'reed_thief',
  hd: 3,
  saveAs: ['thief', 3],
  hp: 9,
  ac: 7, // leather
  attacks: [attack('short sword', '1d6')],
  abilities: [ability('hide', 'Hides in reeds', 'The referee decides whether the party sees her before she strikes.')],
  defenses: 'keep',
  categories: 'keep',
  alignment: { options: ['neutral'], usual: null }, // the source has no alignment
  changes: { morale: 7 },
});
```

## Traps

**The same name, a different creature.** Two games can give one name different hit dice, armour, or attacks. In this family the module's printed figures win, because they mean what B/X means and the author chose them. Use a copy with the module's hit dice, armour class, and damage, and record what differs from the built-in creature. If the module prints no figures, use the built-in creature.

**A different name, the same creature.** Old-School Essentials renames two B/X creatures whose original names are trademarks, and the catalog uses those names (`carcass_crawler`, `warp_beast`). Labyrinth Lord and Basic Fantasy rename others. Search `ref/catalogs/monsters.json` by hit dice, armour class, and attacks before you decide that a creature is missing.

**Ascending armour class copied as descending.** An armour class of 13 is a goblin's in one notation and nearly unarmoured in the other. Decide the notation once, on the sheet, from what an unarmoured person has.

**Ancestry and class apart.** "Elf thief 3" and "dwarf cleric 5" have no B/X class. A person in an adventure is a monster template, so restate each one: start from `veteran_1` to `veteran_3`, `acolyte`, `medium`, `bandit`, `elf_monster`, `dwarf_monster`, `halfling_monster`, or `normal_human`, set `hd` to the level, `ac` from the armour, and the attack from the weapon. Pass `saveAs` with the nearest B/X class and the level, and write the stand-in on the sheet. A power the engine automates becomes an ability. Any other power is text for the referee. Pregenerated characters of a class B/X lacks can't be included.

**Spells and classes B/X lacks.** Some of these games give clerics a spell at first level, and some add spells and classes from the advanced game. Map each spell by effect. Don't give a restated cleric a spell that a B/X cleric of that level couldn't cast unless the room depends on it.

**Levels above 14.** BECMI runs to 36, and three of the others to about 20. The engine's human classes stop at 14 and the others at 8 to 12. A module for higher levels has no party to suit it. Its rules for dominions, mass battles, and immortals have no place in the engine.

**One hit die size for everything.** A White Box module's weapons all deal d6. Copy the module's damage.

**No experience for treasure.** Basic Fantasy pays experience for monsters, pays more of it than B/X does, and makes experience for treasure an optional rule. Never copy its monster awards.

**A thief's skill in room text.** "A thief may climb the shaft" is the engine's procedure where it has one (locks, treasure traps) and text for the referee where it doesn't (climbing, reading scripts).

## Rules a module states for itself

A small-press module often plays by its author's variant. Each variant rule gets a row on the sheet that says who runs it now: the engine, the referee, or nobody.

| The module's rule | What to do |
| --- | --- |
| Treasure counted in containers, loads, or ranks | Get the author's table, put it in `COIN_UNITS`, and place each pile with `hold`, as the method says. |
| A silver standard | The count stays and the metal moves up one step, as the method's first treasure step says. Convert every fee and hoard once. |
| Experience for something other than treasure and monsters | Restate it as a quest reward with `award_xp`, or drop it. Ask the owner. |
| Death, dying, and wounds at 0 hit points | The engine's rule applies. Drop it, and record it. |
| Shields that break, critical hits, weapon tricks | Drop them. |
| Encumbrance by slots | The engine's encumbrance applies. Give each valuable a weight in coins. |
| Hit points at first level, how ability scores are rolled, individual initiative, one damage die for all weapons, when experience is paid | The engine has an option for each, and the app chooses it when a game starts. An adventure can't set it. Say in the referee's guidance which option the module assumes, and tell the owner. |

## Level range and party

A level in these games is a B/X level. Target the levels and the party size the module states. At levels 1 to 9, characters in the games that reach level 20 are about as strong as B/X characters, so the target levels stay the same.

## Treasure and experience

Keep the factor at 1. These games award experience for treasure, or were written beside games that do, and their hoards are sized for it. Run the pace check from the method anyway, and report the result to the owner without acting on it.

## Not verified

These statements come from memory of the rulebooks and were not confirmed against an open text on 2026-11-28. Check each in the module's own rulebook before a row of the sheet depends on it.

- Basic Fantasy: unarmoured armour class 11, movement written as a per-round figure, and no alignment. Its five save names and its 2d6 morale were confirmed.
- Labyrinth Lord: hoard classes in Roman numerals, and a cleric spell at first level. Its top level of 20 was confirmed.
- Swords & Wizardry: no morale score in a stat block. The single save, the dual armour class, and White Box's d6 hit dice were confirmed.
- BECMI: that its treasure-type letters match B/X's amounts exactly. Compare one table before you rely on a letter.
- What each game says a platinum piece is worth.
