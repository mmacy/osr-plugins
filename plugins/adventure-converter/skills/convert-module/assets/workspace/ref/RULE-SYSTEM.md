# Rule-system sheet

The lead fills this in at the survey phase, following `adventure-format/references/rule-systems.md` and the file for the module's family. Every builder restates numbers by the rules here, and every auditor checks the adventure against them. A change to a rule is a ruling: write it in `DECISIONS.md` with the agents who must rebuild, and add a line to the log at the end.

Replace each line in angle brackets. Delete the invented example rows. Allow a few minutes for a B/X relative and about half an hour for a short module from another family. For a module written for plain B/X, fill in the first two sections, write "As B/X" under each rule, and use the mapping tables only for names that differ from the catalog's.

Engine versions when this sheet was written: osrlib `<version>`, bxapi `<version>` (from `ref/catalogs/versions.json`). Catalogs dumped to `ref/catalogs/` on `<date>`.

## Where the module's figures are recorded

Every restated number has a row in `notes/<part>.md` with the module's figure, the adventure's figure, and the rule here that produced it. The module's figure also goes in referee text where `<the cases this run chose, or "nowhere else">`. Text that players read never mentions a conversion.

## Source system

- **System and edition:** `<for example: a house variant of B/X>`
- **Family file followed:** `<bx-family.md, adnd.md, dcc.md, fifth-edition.md, or other-systems.md>`
- **How it was identified:** `<the cover line, the licence page, the layout of a stat block with its page, the words used for a save, which way armour class runs and what an unarmoured person has>`
- **Signals that disagree, and which one won:** `<or "none">`
- **Rulebooks the module depends on, and where their pages are in `ref/`:** `<file names and page ranges, or "none named" with an open question below>`
- **Rules the module states for itself:** see [The module's own rules](#the-modules-own-rules).

## The party

| | Levels | Size | Notes |
| --- | --- | --- | --- |
| The module assumes | `<1 to 3>` | `<4 to 6>` | `<classes it expects, a funnel, pregenerated characters>` |
| The conversion targets | `<1 to 3>` | `<5 to 7>` | `<the B/X party of the same standing as the module's: why it differs, and what the party loses>` |
| The owner will play at | `<the same, or the owner's own range>` | `<size>` | `<if it differs from the target: the danger was scaled once by the SRD's rules, each change is a row below marked "Scaled for the owner's levels", and the owner saw the table>` |

- **The adventure's `party` field:** `<min_level, max_level, min_size, max_size>`
- **What the owner was told, and what they decided:** `<date and answer>`
- **Baseline for the danger comparison, source side:** `<a starting fighter's hit points, chance to hit, damage, and armour class in the source, or "unknown: bands are read from the module's words">`
- **Baseline, B/X side:** `<the target party's front rank: hit points, THAC0, damage, armour class>`

## Armour class rule

`<The rule, as one sentence a builder can apply. For example: "The module prints ascending armour class with 10 unarmoured. Keep it up to 13, take 1 off from 14 to 16 and 2 off from 17 up, and pass 19 minus the result to monsterCopy as ac.">`

## Hit dice and attack rule

- **Hit dice:** `<what to pass to monsterCopy as hd: the count copied, or the divisor applied to average hit points, and when half a hit die is used>`
- **Hit points:** `<when the module's figure is used through hp, and when the game rolls>`
- **Attack:** `<set by hd, and the condition under which thac0 and attack_bonus are set in changes>`
- **Attacks per round:** `<copied, or how the source's figure becomes a count>`
- **Damage:** `<copied, or the scaling rule>`
- **Special attacks:** `<which of the source's effects use an automated ability, and what happens to poison, drain, paralysis, blindness, and disease>`
- **Movement:** `<the source's rate for an unencumbered human, and the multiplier>`
- **Experience:** set by `hd`. `<how asterisks are counted>`

## Save and check rule

| The module asks for | The adventure uses | Modifier |
| --- | --- | --- |
| `<a save against poison>` | `<save category death>` | `<none, or +2 where failure kills>` |
| `<a check to notice a hidden door>` | `<the engine's search, on a secret door>` | |
| `<a check to climb>` | `<referee text: 4 in 6>` | |

- **How a source chance becomes a chance in 6:** `<the arithmetic, with one worked example>`
- **Checks that are dropped:** listed under [Dropped mechanics](#dropped-mechanics).

## Treasure and experience rule

- **Money standard:** `<the source's standard coin, and what one of them becomes. On a silver standard: the count stays and the metal moves up one step.>`
- **Coin conversion:**

| Source coin | Becomes |
| --- | --- |
| `<1 silver piece>` | `<1 gp>` |

- **Units that aren't numbers:** `<the unit, the source's table for it with its page, and its entry in COIN_UNITS in src/<slug>/shared.mjs>`
- **Gems, jewellery, and goods:** `<how each gets a value and a weight. A valuable's kind is 'gem' or 'jewellery'.>`
- **Pace check:** total treasure `<gp>`, divided by `<party size>`, is `<gp>` for each character. A fighter needs `<XP>` for the levels the module covers. The share is `<ratio>` of the need.
- **Scaling factor:** `<1, or the factor>`, set as `TREASURE_FACTOR` in `src/<slug>/shared.mjs`. Reasoning: `<why, in two or three sentences>`
- **Experience from other sources:** `<none, or the quest awards: where each is, its amount, and the arithmetic>`
- **What the owner decided:** `<date and answer>`

## Time, distance, and movement

| The module's unit | In the adventure |
| --- | --- |
| `<a round of 1 minute>` | `<the same number of B/X rounds>` |
| `<a map square of 5 feet>` | `<see the map notes for each site>` |

- **Maps:** each map's page, scale, and orientation are recorded in `RUN.md` under Maps, not here.
- **Travel:** `<each journey the module states, in turns: 144 for a day's travel, or 6 for each hour walked when the party arrives the same day, with the hour of arrival for a party that leaves at 06:00>`
- **Light:** the engine's. `<any place the module lights or darkens, and what the text says about it>`
- **Weight:** `<how a source weight becomes coins>`

## Morale, reaction, and alignment

- **Morale:** `<copied, converted by a stated formula, or assigned by the method's table>`
- **Reaction:** `<how the module's words for an attitude map to a stance, and what a silent entry gets>`
- **Alignment:** `<the mapping>`

## Spell and item mapping

| The module's spell or item | Page | In the adventure | What differs |
| --- | --- | --- | --- |
| `<Message bird>` | `<14>` | `<Referee text in the bell tower>` | `<No built-in spell carries a message.>` |
| `<Blade of the ford, +1>` | `<21>` | `<sword_plus_1>` | `<The game shows the catalog's name once it is identified.>` |

## Monster mapping

One row for each kind of creature in the module. A builder who needs a creature that isn't here asks the lead for a row before building it. Write "read" beside a source band that comes from the module's words and not from arithmetic.

| The module's creature | Page | Built-in id, or copy of | What changed | Why | Band in the source | Band here |
| --- | --- | --- | --- | --- | --- | --- |
| `<Mire hound: AC 13, HD 2d12, bite +3 for 1d8+1>` | `<12>` | `<copy of dire_wolf>` | `<3 hit dice, armour class 6 [13], bite 1d8+1, morale 8 assigned>` | `<13 average hit points divided by 4.5>` | `<Fair>` | `<Fair>` |

## People with a class

| The module's class or ancestry | B/X stand-in, passed as `saveAs` | Powers that became text |
| --- | --- | --- |
| `<Ranger>` | `<fighter>` | `<tracking>` |

## The module's own rules

| The rule | Page | Who runs it now |
| --- | --- | --- |
| `<Treasure is counted in purses and strongboxes.>` | `<rulebook 30>` | `<The build rolls each one from a seed.>` |

## Dropped mechanics

| The mechanic | Every place it appears | What happens to the fiction | Label in the account |
| --- | --- | --- | --- |
| `<Luck checks>` | `<areas 3, 7, and 11>` | `<Area 7 keeps its shrine as description. The others are engine traps.>` | `<Left out, or Referee text>` |
| `<Luck given up as a price>` | `<area 9>` | `<The party gives up the silver bell from area 4. The price is the conversion's.>` | `<Approximated>` |

## Open questions for the owner

1. `<question>`. Default if unanswered: `<default>`. Blocks the pilot: `<yes or no>`.

## Log

| Date | What changed | Ruling in `DECISIONS.md` | Who rebuilt |
| --- | --- | --- | --- |
| `<date>` | Sheet written. | | |
