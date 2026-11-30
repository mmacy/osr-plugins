# Authoring patterns

Read this before you write a site, and keep it open while you do. It is the builder's guide to turning what a module says into what the adventure format can run. Each pattern gives the situation in the module that calls for it, the pattern, an invented example, the reason, and when not to use it.

Contents:

- [Sort every statement first](#sort-every-statement-first)
- [Naming](#naming)
- [Areas, cells, and where text shows](#areas-cells-and-where-text-shows)
- [Monsters: copies, groups, and hit points](#monsters-copies-groups-and-hit-points)
- [Keyed or brought in by a trigger](#keyed-or-brought-in-by-a-trigger)
- [Stance and the first round](#stance-and-the-first-round)
- [A creature that might be absent, returns, or arrives later](#a-creature-that-might-be-absent-returns-or-arrives-later)
- [A creature the referee sends after the party](#a-creature-the-referee-sends-after-the-party)
- [The module's wandering table](#the-modules-wandering-table)
- [A fact only the referee can decide](#a-fact-only-the-referee-can-decide)
- [Roll each visit](#roll-each-visit)
- [Hidden treasure and hidden things](#hidden-treasure-and-hidden-things)
- [Clues](#clues)
- [What the game can't do by hand](#what-the-game-cant-do-by-hand)
- [Referee prompts](#referee-prompts)
- [Text that changes with state](#text-that-changes-with-state)
- [Quests from scenario text, and fees](#quests-from-scenario-text-and-fees)
- [Additions and how to list them](#additions-and-how-to-list-them)
- [Before you report](#before-you-report)
- [Patterns from osrlib 2.18.0](#patterns-from-osrlib-2180)

The examples are parts of one invented site, the Old Mill. That site was built with `node tools/build.mjs`, passed the lint with no finding, and passed `tools/check.mjs`, at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. Every example imports its helpers from `../shared.mjs` and assumes these two lines at the top of the site file:

```js
const D = 'old_mill'; // the dungeon id
const P = 'old_mill'; // the prefix for everything global: monsters, items, triggers, quests, flags
```

Each helper is defined in `src/<slug>/shared.mjs` under a comment that says how to call it, and `tools/README.md` lists them all. `src/<slug>/sites/example.mjs` is a second working site. Where a helper covers a pattern, the example uses it. An example shows a trigger written out only where the helper can't express the case.

**Read this first at osrlib 2.18.0.** The patterns below were written at 2.13.0, and several work round limits that 2.18.0 lifted. A keyed group no longer opens again on a step inside its area, so it doesn't need a one-cell area. A one-cell area no longer narrows a fight to two. A creature that may be absent is a keyed encounter with `requires`. A hidden thing is a cache with `hidden: true`. A count is `countFlag`. A trap can state its chance, reset, and be found from the next cell. A keyed group can have `party_aware`, `stance_fixed`, `distance_feet`, and `carried_treasure: false`, and a spawn can have a stance. Where a pattern below and [Patterns from osrlib 2.18.0](#patterns-from-osrlib-2180) differ, the later section wins. The older patterns still build and still play.

The reasons given here are short. The behaviour behind each one, the issue that covers it, and the probe that tests whether it still holds are in [engine-behaviour.md](engine-behaviour.md). Run `node tools/probe.mjs` before you trust a pattern on a later version. Who reads each text field is in [who-reads-what.md](who-reads-what.md). Drawing the level is in [maps.md](maps.md). If the module is not written for B/X, read [rule-systems.md](rule-systems.md) before you copy any number from it. This file states no rule of the game. When a rule matters to a decision, read it in the rules text that [the adventure-format skill](../SKILL.md) points to under "The rules themselves".

## Sort every statement first

**Situation.** You have the key for a site and are about to write its first area.

**Pattern.** Before you write anything, put every sentence of the key into exactly one of five carriers. Write the list down. It becomes the statement table in your account of the site.

| Carrier | Use it when | Where it goes |
| --- | --- | --- |
| The game runs it | The format has a field for it: a keyed encounter, a cache, a door, a room trap, a gate | The level |
| A trigger runs it | The game can detect the moment: an area entered, a monster defeated, an item acquired, a flag set, town entered | `triggers` |
| The referee decides, then the game runs it | Only a person can judge the moment, and the game can do the result | A referee flag and its trigger |
| The referee does it, prompted | The result is something the referee's controls can do, and no flag can do it | A referee prompt, and the notes of a feature |
| The game can't do it | It needs a wound, a cure, a condition, a changed roll, or a limit on sight | The notes of a feature, stated as a limit, with what the referee can do in its place |

Then ask of every row in the last three carriers: can it move up one row? Most of the rework in a conversion is statements that were filed as referee text and later given a flag, a trap, a prompt, or a journal line.

**Reason.** An adventure that only works when the referee has read every note in advance does not work at most tables, and does not work at all for one person playing both sides.

**When not to use it.** Never skip it. For a site of three areas it takes ten minutes.

## Naming

**Situation.** You are about to name the first area, monster, flag, or trigger.

**Pattern.**

| Thing | Rule | Example |
| --- | --- | --- |
| Area `name` | The place first, then the module's key in brackets. An area with no key has a plain place name. | `Wheel room (4)`, `Mill yard` |
| Area `id` | Neutral words for the place. It reaches the players' side as data. | `wheel_room`, not `wraith_lair` |
| The `id` of a one-cell area with a trap | Safe to read aloud. bxvtt 0.7.0 printed a sprung trap's area id as words; 0.9.0 prints the area's name. | `scalding_steam` |
| Feature `id` | The visible thing, never what it hides. | `hearthstone`, not `hidden_coins` |
| Monster `id` | `<site>_<neutral word>`. | `old_mill_miller` |
| Monster `name` | What the referee searches for. Make it differ from the built-in monster's name. | `Wraith of the mill` |
| Monster `display_name` and `family_id` | What the players see. For a disguise, the false kind. | `miller`, `normal_human` |
| Flag key | `<site>.<thing>`, in words. The referee's feed prints the words of the key. | `old_mill.wolves` |
| Flag value | One word or hyphenated words. No underscore, no boolean, no bare number. A state a referee can read. | `home`, `cleared`, `wolves-return` |
| Trigger and quest `id` | `<site>_<what happens>`. | `old_mill_wolves_return` |

Read every area name once inside the sentence the feed writes. `node tools/dump-text.mjs` prints each one that way: "The party enters the wheel room (4)." Rename any that reads badly.

**Reason.** A key in front of a name reads as "enters the 4. Wheel room", and the lint rule `area-name-number` fails the build. An underscore in a flag value is shown as a space, the referee then types the wrong value, and the rule `flag-underscore` fails the build. A number can be entered as the wrong type and never match.

**When not to use it.** Keep the module's own spelling of a proper name, whatever these rules say.

## Areas, cells, and where text shows

**Situation.** You have a mask and are deciding which cells belong to which area, and where each sentence goes.

**Pattern.**

1. Put every cell a party can stand in into an area. A passage, an approach, a slope, and an unnumbered room each get a plain name and one or two sentences. A cell outside every area has no text at all.
2. Write an area's `description` about the place: impersonal, present tense, two to four full sentences, and true on every visit. Keep out of it anything that can change: a creature that can die, water that can drain, a door that can open.
3. Put each thing worth looking at in a `custom` feature. A feature whose text repeats a sentence of its area means the area's sentence should go.
4. Give a feature a `cell` when the party should read it from outside the area, such as from a doorway. The players get it as soon as the party's light reaches that cell. Light stops at walls, shut doors, and undiscovered secret doors, so choose a cell in line with the way in. A feature with no `cell` is shown only after the party enters its area.
5. Don't rely on a `cell` to say where in a large area a thing is. In bxvtt 0.7.0 a feature is listed as here anywhere in its own area, even when it has a cell of its own, and it stays drawn on the map at its cell once the players have it. Word the feature so that it locates itself ("at the foot of the north wall"), or use the next step.
6. Cut a one-cell area out of a larger one whenever one of these is true:
   - The party must find, search, or act on something at that spot.
   - A trap there should name itself in the feed. [What the game can't do by hand](#what-the-game-cant-do-by-hand) says where a trap may stand.
   - An encounter there should open when the party approaches the spot, and not on every step in the room.
   - A description should be read only on arrival, such as the far end of a long corridor.
7. Weigh what a one-cell area costs before you cut one. A fight that opens while the party stands in it is fought two abreast, even when the cell lies in the middle of an open room: in a measured nine-cell room six could fight side by side, and on a one-cell area cut from that room two could. Don't cut one where the module sets a fight in the open. [engine-behaviour.md](engine-behaviour.md) has the entry.
8. Give a treasure cache a `cell` only in a one-cell area. In a larger area the lint rule `cache-cell` fails the build.

```js
level
  .area('W', {
    id: 'wheel_room',
    name: 'Wheel room (4)',
    description: 'The great wheel fills the north side of this room, and the race runs loud under the floor.',
    encounter: monsters([[MOTH, '1d4']], { stance: 'attacks' }),
    features: [
      {
        id: 'jammed_wheel',
        kind: 'custom',
        cell: [7, 2], // seen from the door at (7, 3), before anyone steps in
        description: 'A beam as long as a man is thrust through the spokes of the wheel, and the wheel strains against it.',
        referee_notes: `Pulling the beam out frees the wheel. When the party does it, set the flag ${WHEEL} to turning.`,
      },
    ],
  })
  // One cell cut from the wheel room: the party knows where to stand to look at the axle.
  .area('x', {
    id: 'wheel_axle',
    name: 'Foot of the axle',
    description: 'The axle of the great wheel comes through the wall here at knee height.',
  })
```

`level.join('W', 'x')` then opens every edge between the two symbols.

In a played game of this site, a feature with a `cell` two cells inside the kitchen was listed under `Marked on your map nearby` as soon as the kitchen door was open, while the party still stood in the yard.

**Reason.** Players read the area description on entry and each feature when the game first shows it. A party that reads nothing from the doorway has no decision to make before the fight, and a party that can't tell where a thing is spends its searches finding out.

**When not to use it.** Don't cut a room into many one-cell areas for flavour. Each one writes a line in the feed as the party steps on it.

## Monsters: copies, groups, and hit points

**Situation.** The module places a monster with listed hit points, a group whose members have different hit points, a creature "as" another creature, a creature in disguise, or a creature that fights on the wing.

**Pattern.**

1. Never put a built-in monster id straight into an encounter, a spawn, or a wandering table. Bundle a copy with `monsterCopy`. A copy has no carried treasure unless you pass `carried: true`, and the module places its treasure by hand.
2. A single monster, or a group whose members all have the same hit points, gets `hp`.
3. A group whose members have different hit points is one copy with no `hp`, and one line in the encounter. The game rolls each member's hit points. Put the module's values in the feature notes as information. Don't tell the referee to set them, because no control does. One line for each value fails the build under the lint rule `split-group`.
4. Two groups of the same kind that a trigger must tell apart get one copy each.
5. A creature the module describes "as" another creature is a copy of that creature with new labels, and with a new `family_id` when the players can tell it apart. A relabelled copy keeps the base monster's abilities, defences, categories, alignment, morale, movement, and morale alternates. Pass `'keep'` for each one that is meant, or a replacement. The build warns (`monster-inherits`) about one you left unsaid.
6. A disguised creature keeps the false kind in `display_name` and `family_id`, and the truth in `name` and `intro`. Narrate the false kind plainly in player text, and give the disguise one clue (see [Clues](#clues)).
7. A creature that fights on the wing gets `flies: true`, which gives it its flying rate. Decide each flier on what the scene needs: a fast flier can't be outrun, and a slow creature the party is meant to walk away from keeps its ground rate.
8. A creature that can do nothing in this game, because its only ability is one the game doesn't apply, is not a combatant. Make it scenery with a `cell`, and give it a trigger that does what it is for, such as an alarm.

```js
// Three guards with 7, 5, and 4 hit points in the module: one copy, one group, rolled hit points.
const GUARD = monsterCopy('bandit', { id: `${P}_guard`, name: 'Guard of the mill' });
// One named creature with its listed hit points.
const MILLER = monsterCopy('wraith', {
  id: `${P}_miller`,
  hp: 14,
  name: 'Wraith of the mill',
  intro: 'The dead miller, who keeps to the boiler room.',
});
// "As stirges": a relabelled copy that fights on the wing.
const MOTH = monsterCopy('stirge', {
  id: `${P}_moth`,
  name: 'Flour moth',
  display_name: 'flour moth',
  display_name_plural: 'flour moths',
  family_id: 'flour_moth',
  flies: true,
  // A relabelled copy keeps what the base monster has. Say that each is meant, or replace it.
  abilities: 'keep',
  alignment: 'keep',
  morale: 'keep',
});

encounter: monsters([[GUARD, 3]], { stance: 'hostile' }),
```

**Reason.** One line per hit point value makes one group per value. Players then face "a guard, a guard, and a guard", and attacks aimed at an emptied group are wasted while enemies stand beside it. That plays worse than a rolled total is unfaithful.

**When not to use it.** If the module's monster has no near match in the catalogs, or comes from another rule set, read [rule-systems.md](rule-systems.md) first. It says how to restate a creature with `monsterCopy`'s `hd`, `ac`, and `attacks`, which keep the copy's attack row, saves, and experience value in step with its hit dice.

## Keyed or brought in by a trigger

**Situation.** The module puts a creature in a room.

**Pattern.** Choose the carrier before the stance.

| The creature | Carrier |
| --- | --- |
| Is always in its room, and the module fixes its attitude | A keyed encounter with a `stance`. Any stance but `attacks` needs a one-cell area. |
| Is always in its room, and the module leaves its attitude open | A keyed encounter with no stance, in a one-cell area. The game rolls its reaction each time the meeting opens. |
| Talks, trades, or keeps a door, and the party passes it often | A keyed encounter with a fixed stance, in a one-cell area at the spot where the party deals with it |
| Might be absent, comes and goes, moves between rooms, or arrives on a signal | Not keyed. A flag says where it is, and a trigger brings it in |

The second row was tested at osrlib 2.13.0. A keyed encounter with `stance: null`, which is what `monsters()` gives when you pass no stance, rolled a reaction on 12 entries of 12, with three different results. The same encounter keyed `hostile` rolled nothing. The roll is made again each time the meeting opens: one group was uncertain on the first entry, friendly on the second, and uncertain on the third. Tell the referee in the notes to end the meeting in the way that resolves the area once the party has settled with the group.

What a keyed encounter can't do:

- At 2.13.0 it couldn't be absent, removed in advance, or conditional. From 2.18.0 `requires` makes it present only while a condition holds, and `resolve_area` removes it in advance.
- It blocks the way while its encounter is open, whatever its stance: the party can't walk past it (2.18.0).
- At 2.13.0 it opened again on every step inside its area, so a keyed encounter whose stance was anything but `attacks` went in a one-cell area. At 2.18.0 it opens again only when the party walks in from outside, and the lint rule `reopening-encounter` is off. A one-cell area no longer narrows the fight ([engine-behaviour.md](engine-behaviour.md)).

What a group brought in by a trigger can't do:

- It can't have a fixed stance. The game rolls its reaction.
- It isn't on the referee's map before it appears.
- It doesn't come back after the party evades it. A keyed group does.

```js
level
  // One cell, at the spot where the party deals with the guards.
  .area('g', {
    id: 'yard_gate',
    name: 'Covered way (1)',
    description: 'The covered way narrows here to a gate of iron bars, which stands open.',
    encounter: monsters([[GUARD, 3]], { stance: 'hostile' }),
    features: [
      {
        id: 'gate_bench',
        kind: 'custom',
        description: 'A bench stands beside the gate, with three cups on it.',
        referee_notes: notes(
          'Three guards keep the gate. The module gives them 7, 5, and 4 hit points. The game rolls each one\'s hit points, so that the players fight one group.',
          'They wait at the gate, so unless the game rolls that the party is surprised, the players get one round to choose before the guards attack.',
        ),
      },
    ],
  })
  // The module puts two tinkers in the cart shed and doesn't say how they take to strangers.
  .area('t', {
    id: 'cart_shed',
    name: 'Cart shed',
    description: 'A lean-to shed opens off the passage, with a handcart tipped on its shafts.',
    // No stance: the game rolls the reaction when the meeting opens.
    encounter: monsters([[TINKER, 2]]),
  })
```

An area has no field for referee text, so the gate carries its notes on a feature that the party can see there.

**Reason.** A keyed encounter is the only thing that works with no referee and a stance you choose. A trigger is the only thing that can leave a room truly empty.

**When not to use it.** Don't unkey a creature to get a rolled reaction. A keyed encounter with no stance rolls. For a group that needs a fixed stance and must also answer a flag, [engine-behaviour.md](engine-behaviour.md) describes a keyed anchor group that a trigger adds to.

## Stance and the first round

**Situation.** You are setting `stance` on a keyed encounter.

**Pattern.** Read what the module says the creature does when the party appears, and choose by this table. The right-hand column is what the choice does to a first-level party.

| The module shows | Stance | What a first-level party gets |
| --- | --- | --- |
| It attacks the instant anyone appears, and nothing suggests the party sees it first | `attacks` | No decision. Battle is joined inside the move that enters the area. If the party is surprised, the monsters also act first. |
| It waits, sleeps, is trapped, or is slow, then attacks and may give chase | `hostile`, in a one-cell area | One round to fight, flee, or talk, unless the game rolls that the party alone is surprised. Then the battle starts at once. |
| It defends a place and would let intruders back out | `uncertain`, in a one-cell area | A round in every case: 24 measured entries of 24 opened with the party free to choose, 10 of them with the party alone surprised. The game rolls the reaction again each round the party waits. A party that left was let go at once in 21 of those 24 and pursued in 3. |
| It talks, trades, ignores the party, or helps | `indifferent` or `friendly`, in a one-cell area | No fight unless the party starts one. |
| The module doesn't say | No stance, in a one-cell area | Whatever the reaction roll gives. |

At 2.13.0 every row but the first put the fight on a one-cell area, where two could fight side by side. At 2.18.0 neither the one-cell area nor its narrowing is needed: key the group in its room. Add `party_aware: true` for a creature the party sees first or is warned of, and `stance_fixed: true` for one a parley must not change.

Then:

1. Set `aware: true` only when the module says the creature expects the party. It stops the monsters being surprised and does nothing else.
2. Never promise the players' round in referee text. Surprise is the game's roll, and [engine-behaviour.md](engine-behaviour.md) gives its odds.
3. For a mindless creature with any stance but `attacks`, add one sentence to its notes: a parley can turn its reaction friendly, and the referee should ignore that and start the fight. No control sets a stance. In bxvtt 0.7.0 the referee starts a fight with Fight, the same control the players have.
4. For a creature the party talks to, tell the referee which way to end the meeting. The ending that resolves the area stops the meeting opening again. Any other ending reopens it the next time the party steps into the area.
5. Put the players' decision before the room when the stance is `attacks`: a feature with a `cell` that can be read from the doorway, or a journal line on entering the approach.

```js
level
  // The module has guard dogs that keep strangers out of the run and never leave it.
  .area('q', {
    id: 'dog_run',
    name: 'Dog run (8)',
    description: 'The passage ends in a walled run, open to the sky.',
    encounter: monsters([[DOG, 2]], { stance: 'uncertain' }),
  })
```

**Reason.** For players the fun stops at "The monsters attack. Battle is joined." when nothing came before it. A stance is the only control you have over whether the players get a moment to choose.

**When not to use it.** Don't soften a creature the module makes an ambusher. Use `attacks` and move the warning to where the party can read it first.

## A creature that might be absent, returns, or arrives later

**Situation.** The module says a group "may be out", "returns at dusk", "arrives if the alarm is raised", or moves between two rooms.

**Pattern.**

1. Bundle one copy for the group.
2. Give it a state flag with a value for "here" and a value for "gone". A once-only trigger on first arrival at the site sets the starting value, because a flag that was never written equals nothing.
3. Call `creatureByTrigger`. It returns two triggers. The first spawns the group each time the party enters the area from outside while the flag reads the "here" value. The second sets the "gone" value when one of the creatures is defeated.
4. Choose the spawn distance for the room, not the game's default.
5. Say in the `fired` text that the game rolls the reaction, and what the referee does about a roll that makes no sense. No control sets a stance, so the instruction is to start the fight or to end the meeting.

```js
const RATS = flag('old_mill.rats', {
  nesting: { setBy: 'game', meaning: 'Giant rats come out of the sacks each time the party enters the loft.', when: 'the party first arrives' },
  cleared: { setBy: 'either', meaning: 'The rats are gone from the loft.', when: 'the party smokes the rats out' },
});

// The simple case: rats that are there until they are driven off.
const [ratsAppear, ratsGone] = creatureByTrigger({
  id: `${P}_rats`,
  flag: RATS,
  home: 'nesting',
  gone: 'cleared',
  dungeon: D,
  level: 1,
  area: 'loft',
  template: RAT,
  count: '2d4',
  distance: 20,
  fired: `While the flag ${RATS} reads nesting, each time the party enters area 5 from outside, 2d4 giant rats come out of the sacks, 20 feet away. The game rolls their reaction.`,
});
```

The second trigger repeats, so a group that the referee brings back can be defeated again. It fires once for each creature when the encounter ends. A trigger of yours that answers the "gone" value therefore fires that many times unless you make it once-only.

For a group that is at home unless it is away on this visit, two flags decide. Pass the test of the second flag as `conditions`, which `creatureByTrigger` adds to the trigger that brings the group in, and add the rest yourself:

1. A condition can only test that a flag equals a value. To say "at home unless it is away", name the value that leaves it at home: `conditions: [AWAY.is('none')]`. Where several values leave it at home, write one more trigger for each of the others.
2. Write a once-only journal line for a party that finds the place empty, so the players know that someone lives there.
3. Give the referee a flag value that brings the group home while the party is on site.
4. Never put a journal line on a trigger that spawns. The lint rule `journal-and-spawn` fails the build, because the line is written after the game's own lines about the monsters, and it is still written when the spawn is dropped in town. Use two triggers on the same event, with the journal line on the first. The play tool then prints "Journal: The pack comes loping back to the mill." and, after it, "Encounter: 4 wolves at 60'."

```js
const WOLVES = flag('old_mill.wolves', {
  home: { setBy: 'game', meaning: 'The pack lairs in the den unless it is away.', when: 'the party first arrives' },
  cleared: { setBy: 'either', meaning: 'The pack is beaten and stays away.', when: 'the party gets rid of the pack some other way than by a fight' },
});
const AWAY = flag('old_mill.away', {
  none: { setBy: 'either', meaning: 'No one is away from the mill on this visit.', when: 'you want the pack at home on this visit' },
  wolves: { setBy: 'either', meaning: 'The pack is away from the den on this visit.', when: 'you want the den empty on this visit' },
  'wolves-return': { setBy: 'referee', meaning: 'The pack comes home, 60 feet from the party.', when: 'the pack comes back while the party is at the mill' },
});

// The pack is in the den when its flag reads home and it is not away on this visit. `conditions`
// adds the second flag to the trigger that brings the pack in.
const [wolvesAppear, wolvesGone] = creatureByTrigger({
  id: `${P}_wolves`,
  flag: WOLVES,
  home: 'home',
  gone: 'cleared',
  conditions: [AWAY.is('none')],
  dungeon: D,
  level: 1,
  area: 'den',
  template: WOLF,
  count: 4,
  distance: 30,
  fired: `While the flag ${WOLVES} reads home and the flag ${AWAY} reads none, each time the party enters area 3 from outside, the four wolves are there, 30 feet away. The game rolls their reaction.`,
  goneFired: `When a wolf is slain or routed, the game sets the flag ${WOLVES} to cleared, and the pack stays away. If the pack was only scattered, set the flag back to home.`,
});

const wolfTriggers = [
  wolvesAppear,
  wolvesGone,
  // The empty den is a trigger of its own, because a condition can only test that a flag equals a value.
  trigger(`${P}_den_empty`, areaEntered(D, 1, 'den'), {
    conditions: [WOLVES.is('home'), AWAY.is('wolves')],
    fired: `When the party first enters area 3 while the pack is away, the players read that the stable is empty and in use. To bring the pack home while the party is at the mill, set the flag ${AWAY} to wolves-return.`,
    journal: 'No wolf is in the stable, but the bones in the straw are fresh.',
  }),
  // Two triggers on one event, in this order: the journal line first, then the spawn. A journal
  // line on the trigger that spawns would be written after the game's own lines about the monsters.
  onFlag(`${P}_wolves_heard`, AWAY, 'wolves-return', {
    conditions: [WOLVES.is('home')],
    fired: `When you set the flag ${AWAY} to wolves-return, the players first read that the pack is coming.`,
    journal: 'The pack comes loping back to the mill.',
  }),
  onFlag(`${P}_wolves_return`, AWAY, 'wolves-return', {
    conditions: [WOLVES.is('home')],
    consequences: [spawn(WOLF, 4, 60), AWAY.set('none')],
    fired: `When the pack comes home while the party is at the mill, set the flag ${AWAY} to wolves-return. The wolves appear 60 feet from the party, and the game sets the flag to none. Nothing happens once the flag ${WOLVES} reads cleared.`,
  }),
];
```

For a creature that arrives when the referee calls a condition, such as a storm or the hour:

- If the referee sets the flag while the party is on site and the creature should appear at once, put the spawn on the trigger that answers the flag, as `old_mill_wolves_return` does.
- If the referee might set the flag while the party is in town, put the spawn on a repeatable trigger on entering each area where the creature can appear, conditioned on the flag. Have that trigger change the flag to a "met" value, so the creature appears once for each time the referee sets the flag. A spawn that fires while the party is in town is dropped.

**Reason.** A band the players are told about and then told isn't there is worse than no band, and a truce with a keyed group lasts until the party's next step.

One creature that may be absent and must attack has no pattern at osrlib 2.13.0. A creature a trigger brings in rolls its reaction, and the anchor group that [engine-behaviour.md](engine-behaviour.md) describes needs a group that is always there. For such a creature:

1. Use this pattern, and say in the trigger's `fired` text that the creature attacks whatever the roll says, and that the referee starts the fight, with the control by its label.
2. Never state the creature's attitude in the journal line that announces it. The game rolls the reaction after the line is written, and in play "The moths come for the light" was followed by the game's "The monsters pay the party no mind". Say what the party perceives: "Moths rise from the sacks in a cloud."
3. Record the limit in the account of the part: a table with no referee can meet this creature and be ignored by it.

**When not to use it.** Don't use it for a group whose attitude must be fixed and which is always there. Key that group, or key an anchor group for it.

## A creature the referee sends after the party

**Situation.** The module gives a creature a room and also has it hunt, roam, or answer a noise: it follows the party from room to room, or it is the one creature that roams the level.

**Pattern.** Keep it keyed in its room, in a one-cell area, so that it is right with no referee. The fight there is two abreast ([engine-behaviour.md](engine-behaviour.md)). Add four triggers.

1. A trigger that answers a flag value the referee sets, with a journal line and no consequence.
2. A second trigger on the same value, listed after the first, that spawns a copy near the party.
3. A trigger on the creature's defeat that sets the flag to a "destroyed" value. Keep that value settable by hand as well.
4. A trigger on entering the creature's own room, conditioned on "destroyed", that ends the encounter and resolves the area. Without it the party meets the creature a second time in its room.

```js
const HOUND = flag('old_mill.hound', {
  comes: { setBy: 'referee', meaning: 'The hound appears 20 feet from the party.', when: 'the hound reaches the party' },
  destroyed: { setBy: 'either', meaning: 'The hound is dead, and its kennel is empty.', when: 'the party disposes of the hound without a fight' },
});
```

```js
level
  // The hound is keyed in its kennel, one cell, so that it is right with no referee.
  .area('k', {
    id: 'kennel',
    name: 'Kennel (9)',
    description: 'A brick kennel as big as a horse stall opens off the passage.',
    encounter: monsters([[HOUND_COPY, 1]], { stance: 'hostile' }),
    features: [
      {
        id: 'bitten_chain',
        kind: 'custom',
        description: 'A chain as thick as a wrist is bolted to the wall, and its last link is bitten through.',
        referee_notes: `The hound follows the party about the mill. When it reaches the party, set the flag ${HOUND} to comes. If a parley turns its reaction friendly, ignore the result and start the fight with Fight.`,
      },
    ],
  })
```

```js
const houndTriggers = [
  onFlag(`${P}_hound_heard`, HOUND, 'comes', {
    fired: `When you set the flag ${HOUND} to comes, the players first read that something is coming.`,
    journal: 'Something heavy comes padding along the passage.',
  }),
  onFlag(`${P}_hound_comes`, HOUND, 'comes', {
    consequences: [spawn(HOUND_COPY, 1, 20)],
    fired: `When the hound reaches the party, set the flag ${HOUND} to comes. It appears 20 feet away. The game rolls its reaction. If the roll is not an attack, start the fight with Fight. Do not set this once the flag reads destroyed.`,
  }),
  trigger(`${P}_hound_destroyed`, monsterDefeated(HOUND_COPY), {
    consequences: [HOUND.set('destroyed')],
    fired: `When the hound is slain or routed, in its kennel or anywhere else, the game sets the flag ${HOUND} to destroyed.`,
  }),
  trigger(`${P}_kennel_empty`, areaEntered(D, 1, 'kennel'), {
    conditions: [HOUND.is('destroyed')],
    consequences: [endEncounter('departed', true)],
    fired: `When the party enters area 9 while the flag ${HOUND} reads destroyed, the game makes sure the kennel is empty. If the hound died elsewhere, the game places another as the party walks in, and this removes it. When the game rolls that the party is surprised, that hound attacks before it is removed, and the game can't undo the wounds.`,
    journal: 'The kennel is empty now.',
  }),
];
```

The fourth trigger has a cost, and the stance of the keyed encounter sets it. The game places a fresh creature as the party walks in, and the trigger removes it afterwards. In 24 measured entries for each stance:

| Stance of the keyed encounter | Entries in which the placed creature attacked before it was removed |
| --- | --- |
| `hostile` | 10 of 24, each one an entry where the party alone was surprised |
| `uncertain` | 0 of 24 |
| `indifferent` | 0 of 24 |

This happens only at a table whose referee sent the copy and where the copy died outside the room. Say in the trigger's `fired` text what the players will then see, as the example does. Where that free attack could kill a character, don't key the creature at all: bring it in at its room with `creatureByTrigger` on the same flag, and accept a rolled reaction there.

The checker prints a note that the `end_encounter` of the fourth trigger was dropped. The game refuses that command when no encounter is open, which is the case when the creature died in its own room.

Turn the level's wandering checks off (`NO_WANDERING`) when the module's only wandering monster is one unique creature. A wandering table covers the whole level, never stops, and would bring a second one after the first is dead. Give the referee the odds to roll by hand, and mark the rate as the conversion's if the module gives none.

**Reason.** The game places a keyed monster in its room every time the party enters, until it dies there. A copy that dies elsewhere is a second monster to the game.

**When not to use it.** If the creature has no fixed room, don't key it at all. Use the pattern before this one.

## The module's wandering table

**Situation.** The module gives a level a wandering monster check and a table: a d6 or d8 of results, some of them conditional ("from dusk to dawn only", "if it is not in its den") and some of them "nothing".

**Pattern.**

1. State the level's wandering every time: `NO_WANDERING`, or `wandering(chance_in_six, interval_turns, table)`. A level that states nothing gets the game's default checks on its built-in table.
2. The game rolls a d20 on every table, so the rows cover the rolls 1 to 20 in order, with no gap and no empty row. Write a d20 table as it stands. For a table on another die, keep the module's own numbers and pass the die: `wanderingTable(id, label, level, rows, { die: 6 })` spreads the rows over the 20 rolls as evenly as it can. The odds shift a little, so the account of the part calls the table Approximated.
3. A row can't be "nothing". Take those rolls out of the table and carry them in the chance: lower `chance_in_six`, or lengthen `interval_turns` by the same share when the module's chance is already 1 in 6.
4. A row can't be conditional, and the game doesn't know the hour. Take each conditional result out of the table and make it a referee flag whose trigger spawns the creature. Tell the referee how to roll for it in the level's guidance, under "By hand".
5. One unique creature is never a row, because the table would bring it again after it is dead. Use [A creature the referee sends after the party](#a-creature-the-referee-sends-after-the-party).
6. When rolls have been taken out, number the rows that remain from 1, and pass the count of their rolls as the die.
7. Use a bundled copy for every row. A creature the module takes from the general rules, with no treasure of its own, keeps what such a creature carries: `carried: true`.
8. Give each row a name that is safe for players to read. The game shows it to them as the group's label when the row's monsters come from more than one family.
9. In the level's guidance, the part labelled "Wandering monsters" gives the chance and the interval, and says whether they are the module's or the conversion's. The module's table, and what you did to it, go in the account of the part.

```js
// The module: "Check every 2 turns, 1 in 6. Roll d6: 1-2 giant rats (1d6), 3 flour moths (1d4),
// 4 nothing stirs, 5 the hound, if it is not in its kennel, 6 bats (2d4), from dusk to dawn only."

const BATS = flag('old_mill.bats', {
  come: { setBy: 'referee', meaning: 'Bats come down on the party, 30 feet away.', when: 'your own roll at night brings the bats' },
});

// A creature from the general rules keeps what such a creature carries.
const WANDERING_RAT = monsterCopy('giant_rat', { id: `${P}_wandering_rat`, name: 'Wandering giant rat', carried: true });
const BAT = monsterCopy('normal_bat', { id: `${P}_bat`, name: 'Bat of the mill', flies: true });

// Rolls 4, 5, and 6 can't be rows, so three rolls are left, and the rows are numbered on a die
// of 3. The helper spreads them over the game's 20 rolls: 13 for the rats and 7 for the moths.
const table = wanderingTable(
  `${P}_wanderers`,
  'Wanderers in the old mill',
  1,
  [
    [1, 2, 'Giant rats from the sack loft', WANDERING_RAT, '1d6'],
    [3, 3, 'Flour moths', MOTH, '1d4'],
  ],
  { die: 3 },
);
// Half the module's rolls bring nothing the game can roll, and its chance is already the lowest
// the game has, so the game checks half as often: 1 in 6 every 4 turns.
const levelWandering = wandering(1, 4, table);

// The hound is one creature, so its row is the flag of its own pattern. The bats need the hour,
// which the game doesn't know, so their row is a flag too.
const batsCome = onFlag(`${P}_bats_come`, BATS, 'come', {
  consequences: [spawn(BAT, '2d4', 30)],
  fired: `When your own roll at night brings the bats, set the flag ${BATS} to come. 2d4 bats appear 30 feet from the party. The game rolls their reaction.`,
});
// Two parts of the level's guidance. The module's table itself goes in the account of the part.
const byHand = [
  'By hand',
  `Every 2 turns roll a d6 with Roll dice, and on a 1 roll again. A 5 brings the hound: set the flag ${HOUND} to comes, unless it reads destroyed. A 6 at night brings the bats: set the flag ${BATS} to come.`,
];
const wanderGuide = [
  'Wandering monsters',
  `1 in 6 every 4 turns, for giant rats and flour moths. The module checks every 2 turns on a table half of which the game can't roll, so the interval is this conversion's choice.`,
];
```

The level is then built with `wandering: levelWandering`, `batsCome` goes in the site's `triggers`, and `byHand` and `wanderGuide` are parts of the level's `guide(...)`. The `instructions` export tags the guidance with the flag it tells the referee to set: `{ at: 'old_mill/1', needs: BATS.set('come') }`.

**Reason.** A table the game rolls works with no referee. A result the game can't roll is lost at most tables, so it is worth a flag only when the module's site depends on it.

**When not to use it.** When the module's only wandering monster is one unique creature, turn the checks off, as [A creature the referee sends after the party](#a-creature-the-referee-sends-after-the-party) says.

## A fact only the referee can decide

**Situation.** The module depends on something no game can see: whether a character spoke the password, whether the party dug in the right place, whether an NPC took offence, whether the storm has broken.

**Pattern.** A referee flag: a flag the referee sets by hand, and a trigger that answers it.

1. Declare the flag once with `flag()`. Name it for the thing and its values for states: `old_mill.horn` = `blown`. Each value says who sets it (`setBy` is `'referee'`, `'game'`, or `'either'`), what it does (`meaning`), and when it is set (`when`). For a referee's value, `when` is the instruction.
2. Use the declaration everywhere: `HORN.set('blown')` is the consequence, `HORN.is('blown')` the condition, and `HORN.whenSet('blown')` the pattern. A value you didn't declare stops the build.
3. Write one trigger for each value with `onFlag`. It repeats unless you say otherwise.
4. Put what the game can do in `consequences`: change a door with `doorState` or `revealDoor`, spawn a monster, give an item or coins, set another flag, end an encounter.
5. Write `fired` for the referee. It is read before the trigger fires as well as after, so open it with the condition ("When a character blows the horn, set the flag ... to blown.") and then say what follows. The build warns (`text-fired-opening`) unless it opens with "When", "While", "Each time", or "Set the flag".
6. Write `journal` for the players: what the party now knows, true whichever way the event came about.
7. Pass `repeatable: false` when the trigger writes a journal entry or gives something. Leave it repeatable when the referee may need it again.
8. Export the declarations with `exportFlags`. The referee's guide and the build's checks are made from that export, and a flag that a trigger uses and no file exports fails the build (`flag-unknown`).
9. State a flag the referee sets at one spot in a prompt at that spot and in the notes of a feature there. Only a flag that isn't tied to one spot goes in the level's guidance, under the label "By hand". [The level guidance rules](../../adventure-text/references/referee-text.md) say what a level's guidance holds.
10. List each instruction to the referee in the `instructions` export, with the command it needs. The build then fails (`referee-instruction`) if the referee is told to set a value that nothing answers.

```js
const HORN = flag('old_mill.horn', {
  blown: {
    setBy: 'referee',
    meaning: 'Someone inside unbars the loft door.',
    when: 'a character blows the horn that hangs in the mill yard',
    once: true,
  },
});

const hornBlown = onFlag(`${P}_horn_blown`, HORN, 'blown', {
  consequences: [doorState(D, 1, [12, 3], 'south', { unlocked: true })],
  repeatable: false,
  fired: `When a character blows the horn in the mill yard, set the flag ${HORN} to blown. Someone inside unbars the loft door, and the game unlocks it.`,
  journal: 'The horn sounds, and a bar is drawn back somewhere above.',
});
```

At the end of the file:

```js
export const flags = exportFlags(HORN, WOLVES, AWAY, VISIT, RATS, HOUND, HEARTH, WHEEL, SHEPHERD, BATS, FLOOR);
// Caches the site says are hidden. The lint checks that each lies behind a secret door or a gate.
export const hidden = [...hearth.hidden];
// Referee instructions, each tagged with the command the referee needs to carry it out.
export const instructions = [
  { at: `${P}_shepherd_prompt`, needs: SHEPHERD.set('fled') },
  { at: 'hearthstone', needs: HEARTH.set('lifted') },
  { at: 'yard_horn', needs: HORN.set('blown') },
  { at: 'bitten_chain', needs: HOUND.set('comes') },
  { at: 'jammed_wheel', needs: WHEEL.set('turning') },
  { at: 'sagging_boards', needs: FLOOR.set('searched') },
  { at: `${D}/1`, needs: BATS.set('come') }, // an instruction in the level's guidance
];
// Lint findings this site accepts, each with a reason.
export const allow = [];
```

When the game can detect one way to the result and only the referee can judge another, let both set the same flag value. A trigger on the detectable event sets the flag, and one once-only trigger on that value does the work. The result then happens once however the flag came to be set.

**Reason.** The referee's controls include setting a flag, and a flag is the only bridge between a judgement at the table and something the game does.

**When not to use it.** Don't use a flag where a trigger alone can detect the moment. Each flag is one more thing for a referee to remember.

## Roll each visit

**Situation.** The module says to roll each time the party visits: a chance that a group is away, or a table for what has moved in since the last visit.

**Pattern.** Roll it once, when the adventure is built.

1. Roll the module's dice for a fixed number of visits, 6 to 12, with `scheduleFromSeed`. Its `roll` function makes one line of the schedule from a seeded generator, so every build gives the same schedule.
2. State the conditions a schedule must meet in its `fits` function. A short run of rolls can come out lopsided. Conditions that have been needed:
   - The share of visits on which the thing happens is near the module's chance.
   - It happens on the first visit, when it is the site's main attraction.
   - Nothing happens twice running, when a second empty visit would stall a quest.
   - Only the weaker results come up in the first visits, when the table has results that would kill a new party.
3. `scheduleFromSeed` tries seeds from 1 upward and returns the first schedule that fits, with its seed. Record the conditions in a comment, in the notes that hold the schedule, and in the account of the part.
4. Keep the current line of the schedule in a counting flag whose values are words, and move it on with `counter`. A trigger can't add, so `counter` writes one trigger for each step, in the order that works: from last to first, with a spare value for the wrap from the last line to the first.
5. Count on `townEntered()`. Don't count on arrival at the site: the game reports an arrival every time the referee places the party there, so one visit would run through several lines.
6. Set the first line in the once-only first-arrival trigger, and list that trigger before the counter's triggers. Nothing in `counter` sets it.
7. Print the schedule beside the module's own procedure in the notes of a feature at the place the schedule governs, where the referee wants it. The level's guidance gets one sentence under the label "Schedules": what comes and goes, where its notes are, and the flag that overrules it. [The level guidance rules](../../adventure-text/references/referee-text.md) give the parts of a level's guidance and the 250-word limit.

```js
const VISITS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const VISIT = flag('old_mill.visit', {
  ...countedValues(VISITS, (name) => `The party is on its ${name} visit of the schedule.`, { when: 'the party returns to town' }),
  rest: { setBy: 'game', meaning: 'The schedule of visits is starting again.' },
});

// The module gives an even chance, on each visit, that the pack is away.
const { schedule: AWAY_ON, seed: AWAY_SEED } = scheduleFromSeed(`${P}.away`, {
  visits: VISITS.length,
  roll: (random) => (random.chance(50) ? 'wolves' : 'none'),
  // Conditions: away on the first visit, away on 2 to 4 of the 6, and never twice running.
  fits: (s) => {
    const away = s.filter((who) => who === 'wolves').length;
    const twice = s.some((who, n) => who === 'wolves' && s[(n + 1) % s.length] === 'wolves');
    return s[0] === 'wolves' && away >= 2 && away <= 4 && !twice;
  },
});

const visit = counter({
  id: `${P}_visit`,
  flag: VISIT,
  values: VISITS,
  spare: 'rest',
  on: townEntered(), // never on arrival at the site: a referee's placement counts as an arrival
  each: (to, n, from) => ({
    consequences: [AWAY.set(AWAY_ON[n])],
    fired: `When the party returns to town while the flag ${VISIT} reads ${from}, the game moves it on to ${to} and sets the flag ${AWAY} to ${AWAY_ON[n]} for the party's next visit.`,
  }),
});

// Nothing in counter() sets the first value. The once-only first-arrival trigger does, and it is
// listed before the steps.
const firstArrival = trigger(`${P}_first_arrival`, dungeonEntered(D), {
  consequences: [VISIT.set(VISITS[0]), AWAY.set(AWAY_ON[0]), WOLVES.set('home'), RATS.set('nesting')],
  fired: `When the party first arrives at the mill, the game sets the flags the site runs on: ${VISIT} to ${VISITS[0]}, ${AWAY} to ${AWAY_ON[0]}, ${WOLVES} to home, and ${RATS} to nesting.`,
});

// The schedule's lines, its conditions, and the module's own procedure go in the notes of a
// feature at the place the schedule governs. The level's guidance gets one sentence.
const AWAY_TEXT = AWAY_ON.map((who, n) => `${VISITS[n]} ${who === 'wolves' ? 'away' : 'at home'}`).join(', ');
const wolvesNotes = `The module gives an even chance on each visit that the pack is away. This conversion rolled that once for six visits (seed ${AWAY_SEED}), with the pack away on the first and never twice running: ${AWAY_TEXT}. The count moves on each time the party returns to town.`;
const wolvesGuide = [
  'Schedules',
  `The wolves of area 3 are away on some visits. The notes on the grey fur have the schedule. To overrule it, set the flag ${AWAY} to wolves or to none.`,
];
```

The site's `triggers` list is then `[firstArrival, ...visit.triggers, ...]`. `wolvesNotes` is a paragraph of the notes on the grey fur in area 3, and `wolvesGuide` is one part of the level's `guide(...)`.

A schedule that moves on each return to town moves on when the party comes home from any site. If a schedule must move only when the party visits this one site, `counter` doesn't fit. Use a pair of flags: a trigger on arrival sets an "arrival" flag to `due`, and each step fires on the party's first walk off the entrance area, requires `due`, and sets it to `counted`. A placement then moves nothing.

**Reason.** Nothing in the game rolls a percentage, a referee who has to roll before every visit often won't, and a single build-time roll that comes up "no" removes the event from every table.

**When not to use it.** Don't use it for something that changes within a visit. Each step is one trigger, so a long schedule is a long list for the referee to scroll past, and the checker reaches step N by repeating the event N times.

## Hidden treasure and hidden things

**Situation.** The module says a thing is found by doing something: it turns up when the woodpile is searched, it is buried under the hearth, or it is inside each of a row of jars.

**Pattern.** A `treasure_cache` in a room is not hidden. The players see it listed and empty it with one command. To hide a thing:

1. Take one cell for it in the mask, outside the room's drawn outline: in the thickness of a wall, or a corner cut from the room when the building has no spare rock. A cell inside the room draws as a hole in the map.
2. Call `hiddenSpace`. It makes the cell a one-cell area, puts a secret door on each side you list, and returns the trigger that reveals those doors when the referee's flag is set.
3. Put the cache in that area with no `cell`. Its description is read only by a party that has found it, so it can say what the thing is.
4. Leave a plain `custom` feature in the room for the hiding place, with one clue, so the players have something to decide to search.
5. Declare the referee flag for a party that says it searches the right place. The game's own search is one roll for each character on each cell for the whole game, and every character can fail it.
6. Export the cache in `hidden`. The lint rule `hidden-cache` then fails the build if the party can walk to it without finding a secret door or passing a gate.
7. When the thing must not be reachable before some event, such as the creatures that contain it being broken, also pass `requires: gate(FLAG.is(value), { refusal })` to `hiddenSpace`. Every secret door into the space then needs it. Have the event's trigger set the flag.
8. On a level with no wandering monsters, never make the way in a stuck door. Forcing a door makes noise, the game then checks for wandering monsters even where the chance is zero, and the lint rule `stuck-door` fails the build.

In the mask, `h` is one cell west of the kitchen. In the kitchen's features:

```js
const HEARTH = flag('old_mill.hearth', {
  lifted: { setBy: 'referee', meaning: 'The hollow under the hearthstone opens on the map.', when: 'the party says it lifts the raised hearthstone in area 2', once: true },
});

{
  id: 'hearthstone',
  kind: 'custom',
  cell: [2, 1],
  description: 'One hearthstone sits a finger higher than the rest, and the soot around it is scuffed.',
  referee_notes: notes(
    `The miller's savings are under this stone. The players see no treasure in this room until the stone is lifted. The raised stone is this conversion's clue.`,
    `When the party says it lifts the stone, set the flag ${HEARTH} to lifted. A hollow opens on the map, and the party steps into it. The game's own search for secret doors can also find it, and that search is a roll that every character can fail.`,
  ),
},
```

After the level's areas:

```js
// `h` is one cell in the chimney breast, outside the kitchen's outline.
const hearth = hiddenSpace(level, {
  symbol: 'h',
  area: {
    id: 'under_the_hearth',
    name: 'Hollow under the hearthstone',
    description: 'A hollow lined with slate lies under the lifted stone.',
    features: [
      {
        id: 'slate_hollow',
        kind: 'treasure_cache',
        // Only a party that has found the hollow reads this, so it can say what the thing is.
        description: 'A leather bag sits in the hollow, stiff with age.',
        referee_notes: 'The module says "a sack of gold". The sack is converted with the treasure units in shared.mjs, rolled once when the adventure was built.',
        coins: hold(`${P}.hearth`, [[1, 'sack', 'gp']]),
      },
    ],
  },
  doors: [[[1, 1], 'east']],
  reveal: {
    id: `${P}_hearth_lifted`,
    flag: HEARTH,
    value: 'lifted',
    fired: `When the party says it lifts the raised hearthstone in area 2, set the flag ${HEARTH} to lifted. A hollow opens under the hearth on the players' map.`,
    journal: 'The hearthstone comes up, and there is a hollow under it.',
  },
});
```

`hearth.trigger` goes in the site's `triggers`, and `hearth.hidden` in the `hidden` export. Coins the module counts in a unit, such as a sack, come from `hold`, which rolls the unit from `COIN_UNITS` in `shared.mjs` and applies `TREASURE_FACTOR`. Never convert a unit by hand.

Test it as a player with `node tools/play.mjs`. Before the find, the scene lists only the hiding place, and the exit toward the hidden cell reads `wall`. After `ref flag old_mill.hearth lifted`, the exit reads `open door`, the party steps in, and the scene lists the cache with the command that takes it.

The same pattern hides a secret room that the story needs. Wherever a clue points at a secret door, add the flag that reveals it.

Nothing can be reached only after a trap has sprung. No trigger pattern matches a sprung trap. A cache in the trap's area is listed as soon as the party stands there, whether or not the trap sprang. A hidden space can't share the trap's cell, and must not open off it, because every step onto a trapped cell rolls again. So a thing the module puts at the bottom of a pit is given by a referee flag. Its trigger gives the coins or the items and writes the journal line, and the notes of the warning feature tell the referee when to set it. The trap's line in the feed is the referee's cue. A consequence can give coins and bundled items, and it can't give a gem or a piece of jewellery.

```js
const FLOOR = flag('old_mill.floor', {
  searched: { setBy: 'referee', meaning: 'The first character gets the pouch from under the grain store.', when: 'the floor of the grain store has given way and the players search the hole', once: true },
});
```

```js
level
  // The module: the floor of the grain store gives way, and a pouch lies in the race beneath it.
  .area('o', {
    id: 'rotten_floor', // what springs
    name: 'Grain store',
    description: 'A store no bigger than a cupboard opens off the passage, with empty bins along its back wall.',
    trap: trap({ kind: 'room', trigger: 'enter', damage_dice: '1d6' }),
    features: [
      {
        id: 'sagging_boards',
        kind: 'custom',
        cell: [10, 5], // read from the passage, before anyone steps in
        description: 'The floorboards of the store sag in the middle, and water runs loud beneath them.',
        referee_notes: `The floor gives way under whoever steps on it: 1d6, on 2 in 6, once. The module puts a pouch of 30 gp in the race below. The game can't tell that the floor has gone, so when it has and the players search the hole, set the flag ${FLOOR} to searched. The sagging boards are this conversion's warning.`,
      },
    ],
  })
```

```js
const pouchFound = onFlag(`${P}_pouch_found`, FLOOR, 'searched', {
  consequences: [grantCoins(stated({ gp: 30 }))],
  repeatable: false,
  fired: `When the floor of the grain store has given way and the players search the hole, set the flag ${FLOOR} to searched. The game gives the first character the pouch of 30 gp.`,
  journal: 'A leather pouch is wedged between the stones of the race, under the broken floor.',
});
```

**Reason.** Treasure the players can see from the doorway is not found, it is collected. And a secret that closes the story can't hang on one roll.

**When not to use it.** Treasure the module puts in plain sight stays a plain cache in the room. Say in its notes that the players see it and can take it with one command.

## Clues

**Situation.** The module tells the referee something the players would enjoy working out: who a creature was, what a thing is for, where a door is, what will hurt them, what an NPC wants. Nothing on the players' side says it. A referee at the table would let it slip. Most tables have a referee who reads no more than the screen shows.

A clue is a plain physical detail that lets a player reason before acting. It is the cheapest thing you can add to a conversion and it does the most.

### Find the clues a site needs

1. List every fact the key states to the referee and not to the players. Sort them into five kinds:

   | Kind | The fact | What the clue lets a player do |
   | --- | --- | --- |
   | Warning | Something here will hurt | Choose who goes first, search, or go around |
   | Pointer | Something is hidden here | Search the right place |
   | Meaning | A thing does something, or a creature wants something | Try the right action |
   | Identity | A creature is not what it seems, or can't be hurt by ordinary means | Prepare, or leave and come back |
   | History | Who lived here and what happened | Connect this place to another |

2. List every secret your own patterns created: each hidden cache, each referee flag that waits for the party to do something, each trap, each trigger that needs an item from elsewhere. Each needs a clue too, or no party will ever cause it.
3. For each fact, ask one question: what trace would this have left in the place, that a person standing there could see, hear, smell, or pick up, and that is still true after the creature is dead and the treasure is gone?
   - A habit leaves wear: a track worn in a floor, a polished patch on a wall, a seat hollowed in stone.
   - Work leaves tools, offcuts, and stains.
   - Violence leaves damage, and failed violence leaves broken tools beside an unmarked surface.
   - A danger that has sprung before leaves its mark: scorching, old stains, bones that stop at a line.
   - Movement leaves tracks, and tracks have a size and a direction.
   - Something that passes through a hidden way leaves litter on the near side of it.
   - Waiting leaves a thing kept ready. Ownership leaves a name on an object.
   - A thing that is not what it seems behaves wrongly in one small way: it makes no sound, casts no shadow, leaves no print.

### Write the clue

1. Write the trace as one sentence of plain description, in the house style of [the adventure-text skill](../../adventure-text/SKILL.md). State what is there. Don't say what it means, and don't hedge: the build warns (`text-hedge`) about "seems", "appears", "looks like", "what might be", and "as if" in text players read.
2. Hold it to these limits:
   - It reveals only what the module states or plainly implies.
   - It adds no treasure, no monster, no rule, and no new fact about the world.
   - It is a detail and not a signpost. "The candle flames stand straight in the draught" is a clue. "The feast is not what it seems" is a signpost.
   - It is one detail for one fact.
   - It doesn't spoil a surprise the module sets up on purpose.
   - It points the right way. A warning on a thing that is nearly always a gift stops every party using it. Match the clue to the odds.
3. Choose the carrier by how the party should come to it:

   | The party should learn it | Carrier |
   | --- | --- |
   | From the doorway, before it commits | A `custom` feature with a `cell` |
   | Once inside, by looking | A `custom` feature of the area |
   | At one exact spot | A feature of a one-cell area |
   | At close quarters, after a fight | A `journal` line on a `monster_defeated` trigger, true for a rout as well as a kill |
   | When a creature first appears | A `journal` line on a trigger of its own, listed before the trigger that brings the creature. It says what the party perceives, never what the creature does next, because the game rolls its reaction afterwards |
   | When an item changes hands | A `journal` line on the trigger that gives it |
   | From an NPC who would say it | A once-only `journal` line on first entering the NPC's area, in reported speech, with only what the module has it know |

4. Make pairs when you can. A detail in one room that matches a detail in another lets the players make the connection themselves: sawdust on a passage floor, and a joiner's shop behind the wall. A crest scraped off a shield, and the same crest whole on a tomb at another site. A pair is worth more than either half.
5. Put the clue where the party stands when the fact matters, not at the entrance to the site.
6. In the feature's `referee_notes`, say that the detail is the conversion's and what it points at: "The raised stone is this conversion's clue." The owner can then find and strike it, and a referee knows what it is for.

```js
// The module tells the referee: the water in the well of area 6 is poisoned.
{
  id: 'well_rim',
  kind: 'custom',
  cell: [12, 5], // read from the passage, before anyone draws water
  description: 'A crow lies dead on the rim of the well, and another floats in the bucket.',
  referee_notes: "The well water is poisoned. The dead crows are this conversion's warning of that. The module gives none.",
},
```

### What a clue may not do

- It may not be the only way to learn something the party needs in order to go on. Pair it with a referee flag, so a party that reasons correctly and says so always succeeds.
- It may not sit in an area `description` if it can stop being true.
- It may not name the machinery. No flag, no trigger, no rule term.
- It may not be withheld to keep a secret safe. A disguise the players never have a chance to see through is the same, at the table, as no disguise.

### Test a clue

1. Read only what the players read: `node tools/dump-text.mjs .build/<site>.json players`. For each clue, ask whether a player who reads that line and nothing else could name one thing to try. If not, it is flavour, not a clue.
2. Play to the spot with `node tools/play.mjs`, as a player. Check four moments in order: outside the area, on stepping in, during and after the fight, and in the journal afterwards. Outside its area, a clue with a `cell` is under `Marked on your map nearby`, and inside it is under `You see:`. The tool can't say whether a feature is lit at this moment. If the line is false at any of the four moments, reword it.
3. Check that the thing the clue points at then works: the search can succeed, the flag is listed, the action has a result.
4. After a blind playtest ([the playtest-adventure skill](../../playtest-adventure/SKILL.md)), read the report for what the playtester tried next at each clue. A clue worked if they acted on it. A clue failed if they walked past the thing it points at, or learned of it only from the referee's side afterwards. For each secret no playtester found, add or sharpen one clue.

**Reason.** A clue turns a roll into a decision. A party that sees webs across a stair and climbs it has chosen. A party that meets the same spider with no sign has only been told.

**When not to use it.** Don't add a clue for a fact that the game already shows, such as a monster that is plainly there. Don't add a second clue for the same fact until play shows that the first one failed.

## What the game can't do by hand

**Situation.** The module tells the referee to apply something: damage from a hazard, a penalty to attacks, a save, a poison, a charm, a duel that stops at the first wound.

**Pattern.**

1. Search your referee text for "by hand", "apply", "yourself", "roll", and "resolve". For each instruction, ask whether one of the referee's controls can carry it out. The referee can give and take items and coins, award experience, set a flag, spawn monsters, change a door, place the party, advance time, end an encounter, and add or remove a member. The referee can't wound, heal, poison, or charm a character, set a monster's hit points or stance, or change a roll. [engine-behaviour.md](engine-behaviour.md) has the full list.
2. If a control can do it, name the control by its label, and add the instruction to the `instructions` export with the command it needs.
3. If none can, look for a mechanism:
   - A room trap deals damage, kills with or without a save, applies a condition for a duration, drops the victim down a pit, or moves the party. Put it on a one-cell area at the spot, give the area an id that names what springs, and give the players a feature that warns of it. At 2.13.0 a search found a trap only from the trap's own cell. At 2.18.0 a passed search from the next cell finds it and a found trap never springs, so a warning lets a careful party make the trap safe from outside. The trap's `chance_in_six` and `resets` can state the module's odds. A trap that springs on a door can be searched for from its cell before the door is opened. [engine-behaviour.md](engine-behaviour.md) has the entries.
   - A trap that springs on entry rolls on every step onto its cell until it springs, the way back included. Never make a trapped cell the only way to something the party should reach, and never open a hidden space off it.
   - A second copy of a monster, swapped in by a flag, gives a creature a different attack.
   - A spawn stands for "arrives". A gate stands for "can't pass until".
4. Make a trap strike the one who triggers it (`affects: 'triggerer'`, the default) unless you have played it against the party the module is written for. A trap on the whole party can end a first-level session.
5. If nothing fits, write it as a limit: "The game can't apply this." Then say what the referee can do, and what that does and doesn't change.
6. Never leave an instruction that can only be carried out by removing a character from the party.
7. List the differences between the module's rule and the game's mechanism in the notes: the odds, who is struck, how often.

```js
level
  // The module: steam from a split pipe scalds whoever opens the boiler room door.
  .area('b', {
    id: 'scalding_steam', // what springs: one app prints a sprung trap's area id as words
    name: 'Boiler room passage',
    description: 'The passage ends at an iron door that is warm to the touch.',
    trap: trap({ kind: 'room', trigger: 'open', damage_dice: '1d6' }),
    features: [
      {
        id: 'blistered_paint',
        kind: 'custom',
        description: 'The paint on the door has blistered and peeled around its edges, and the floor before it is wet.',
        referee_notes:
          "The game runs the steam as a trap: 1d6 to the character who opens the door, on 2 in 6, once. A search for traps finds it and makes it safe, and it works only from this cell, before the door is opened. The module scalds on every opening. The blistered paint is this conversion's warning.",
      },
    ],
  })
```

**Reason.** A note that asks for the impossible is either skipped or carried out by killing a character with no warning the players could act on.

**When not to use it.** Don't mechanise a thing only to make it automatic if the mechanism changes what happens badly. Say what differs, and let the owner choose.

## Referee prompts

**Situation.** At a particular spot the referee must do something: speak for an NPC, track a hunter, make a check, rule on what a character tries. The instruction is in a feature's notes, and nothing tells the referee to read them now.

**Pattern.** A `prompt`: a repeatable trigger on entering the place, with no consequence and no journal line.

1. Its text opens with the moment ("Each time the party ...").
2. It says in two or three sentences what to do now. It names the control or the flag and value. Control labels belong to one app: the examples here use bxvtt 0.7.0's, and [who-reads-what.md](who-reads-what.md) says what to check for another.
3. It ends there. The rule's detail stays in the notes of the area's feature.
4. Where several things can happen at one spot, such as every way through a door, list each with its flag in the one prompt.
5. For a count the referee would otherwise have to track, give a shortcut and mark it as the conversion's: "after the party's third search here, the watcher has noticed it".
6. Add an entry to the `instructions` export for each flag the prompt tells the referee to set: `{ at: 'old_mill_shepherd_prompt', needs: SHEPHERD.set('fled') }`.

```js
const shepherdPrompt = prompt(
  `${P}_shepherd_prompt`,
  areaEntered(D, 1, 'sheepfold'),
  `Each time the party is at the sheepfold, speak for the shepherd. He trades what he knows for food: take a ration with Give or take an item. If the party threatens him, set the flag ${SHEPHERD} to fled, and he is gone.`,
);
```

**Reason.** A referee who has not read the key in advance never runs the part of the site that depends on them, and that part is often the site's best idea.

**When not to use it.** Don't add a prompt where a trigger can do the thing. Don't put a prompt on an area the party crosses constantly: use a one-cell area at the spot.

## Text that changes with state

**Situation.** The module describes a place that changes: the flood drains, the guards are gone, the tide covers the causeway, the creature that slept here is dead.

**Pattern.** An area's `description` and a feature's `description` never change. So:

1. Keep everything that can change out of descriptions. Describe the room, and let the encounter name the creature.
2. Write the change as a `journal` line on the trigger for the event that causes it.
3. For "the place is different the next time the party comes", write a once-only trigger on the next arrival, conditioned on the flag that records the change.
4. For a fact the party should learn on arrival, such as how long the tide leaves the causeway dry, write it as a journal line on first arrival and repeat the reminder to the referee on every arrival with a prompt.
5. Word a journal line so that it is true however the event came about: for a kill and a rout, for the referee's flag and the game's trigger, and whichever of two events came first.
6. A trigger's journal line is written after its consequences and everything they cause. When a line must come before the game's own line, or before a quest's line, split the trigger in two on the same event: first the one with the journal line and no consequence, then the one with the consequences.
7. A journal line beside a spawn never states the creature's attitude. The game rolls the reaction after the line is written.
8. Where a description still mentions something that has ended, tell the referee so in the notes of the thing that ends it.

```js
// The wheel is freed in area 4. The next time the party crosses the yard, the place has changed.
const wheelOnReturn = trigger(`${P}_wheel_turning_on_return`, areaEntered(D, 1, 'mill_yard'), {
  conditions: [WHEEL.is('turning')],
  fired: `When the party next enters the mill yard after the flag ${WHEEL} has become turning, the players read that the wheel is running.`,
  journal: 'The great wheel is turning, and the whole mill hums with it.',
});
```

Use the entry of the first area for "on arrival", not the arrival event, when the trigger must not fire on a referee's placement. See [engine-behaviour.md](engine-behaviour.md) for which events a placement fires.

**Reason.** Players read a description every time they walk in. One that says a creature stands there after they have killed it teaches them that the text is not to be trusted.

**When not to use it.** Don't journal every small thing. A journal that fills with lines about doors is not read.

## Quests from scenario text, and fees

**Situation.** The module gives a site a hook: "a patron hires the party to ...", "the villagers want ...".

**Pattern.**

1. Write one quest for each hook. Activate it with `scenarioOffered(D)`, and add `scenarioOnArrival(D, { quest })` to the site's triggers, so that a patron can offer it in town and a party that turns up unasked still gets it. Both need an entry for the dungeon in `SCENARIOS` in `shared.mjs`, such as `old_mill: { value: 'mill', name: 'the old mill', site: 'old-mill' }`: the value of the scenario flag, the dungeon's name as a referee reads it in a sentence, and the site file that builds it.
2. Write the `offer` as the patron speaking, with `speaker` set. Its first sentence says who is speaking. An offer with no speaker fails the build (`offer-speaker`).
3. Make the objectives visible from the start, and word them by place and not by monster, so that their names spoil nothing: "Clear the cellar", not "Kill the wight".
4. Complete each objective on something the game can detect: a flag set, an area entered, an item acquired, town entered with a condition. Hang an objective on a flag when the referee may need to complete it by hand, and say which flag in the text of the trigger that starts the quest, through `scenarioOnArrival`'s `more`.
5. End a quest that pays in town: its last objective is `townEntered()`, conditioned on the flags of the others.
6. Where the module says the party is paid and names no sum, pay `fee(kind)` on completion, and pass `fee` and `payer` to `scenarioOnArrival`. It then adds the fee's note, which says that the sum is the conversion's, to the text of the trigger that starts the quest. The note doesn't go in a level's guidance, because the quest is paid in town, where no level's guidance is on screen. The kinds and their sums are in `FEES` in `shared.mjs`: an institution, a community, or one person. Ask the owner before work starts if the sums should differ. Where the module names a sum, pay it with `grantCoins`.
7. Write the completion line about what changed for the people who asked. Never have it say the party learned something the game didn't show them, or was paid something the game didn't give. Don't state the sum in it: the sum is a setting.
8. Set `concludes_adventure` to false unless the module has an ending.

```js
const quests = [
  {
    id: `${P}_clear_the_mill`,
    name: 'Clear the old mill',
    activation: scenarioOffered(D),
    objectives: [
      // Worded by place, so the names can be visible from the start.
      objective('stable', 'Drive the wolves from the stable', clause(WOLVES.whenSet('cleared')), {
        progress: 'The wolves are gone from the stable of the mill.',
      }),
      // A quest that pays ends in town.
      objective('report', 'Bring word to the reeve', clause(townEntered(), [WOLVES.is('cleared')]), {
        progress: 'The party is back with its news.',
      }),
    ],
    // The module names no sum, so the quest pays the conversion's default for a village.
    rewards: [fee('community')],
    completion: 'all',
    concludes_adventure: false,
    narrative: narrative({
      offer: 'I am the reeve of this village. Wolves have taken the old mill, and no one will carry grain there. Drive them out, and the village will pay.',
      completion: 'Carts roll to the mill again, and the reeve counts out the village\'s coin.',
      speaker: 'The reeve',
    }),
  },
];

// The trigger that starts the quest carries the fee's note and how to complete an objective by hand.
const questStarts = scenarioOnArrival(D, {
  quest: 'Clear the old mill',
  fee: 'community',
  payer: 'a village',
  more: `If the party rids the mill of the wolves without a fight, set the flag ${WOLVES} to cleared.`,
});
```

`questStarts` goes first in the site's `triggers`. A quest that the referee completes by hand pays nothing, so the fee's note is also how the referee knows what to pay.

**Reason.** A quest that appears on arrival, hides its objectives, and pays nothing gives a session no shape and no ending.

**When not to use it.** Don't write a quest for referee text or for a procedure. The offer is player text, and the checker makes every quest activate and complete.

## Additions and how to list them

**Situation.** You are about to write something the module doesn't contain.

**Pattern.** You may add what a table needs in order to enjoy what the module already contains. The policy:

| You may add | You may not add |
| --- | --- |
| Scenery: areas and text for passages, approaches, and unnumbered rooms | Rooms with a key of their own |
| A plain physical detail that reveals a fact the module states or plainly implies | A new fact about the world |
| A journal line that says what the party sees or is told, from what the module gives | Dialogue or motives the module doesn't give |
| A mechanism that makes a module rule run: a flag, a schedule, a prompt, a trap that stands for a hand ruling | A new hazard, monster, or treasure |
| A default fee where the module says the party is paid | A reward the module doesn't imply |
| A reading, where the module is ambiguous, marked as a reading | A silent change to what the module says |

Mark every addition in three places.

1. **In the referee's text**, in the notes of the feature or the `fired` text of the trigger: "This conversion's clue", "This conversion reads ...", "The rate is the conversion's choice, because the module gives none". A referee can then tell the module's voice from yours.
2. **In your report to the lead**, as a list.
3. **In the account of the part**, `notes/<part>.md`, under "What the conversion added", grouped by kind: scenery, details that let players discover what the module tells only the referee, journal lines and quest text, mechanisms, fees and values, readings. One row for each, saying what it is and why it is there. The owner reads that list to decide what to strike, so leave nothing out. [site-account.md](../../build-adventure/references/site-account.md) has the template.

In the same account, every statement of the module gets one row that starts with exactly one of these: **As written**, **Approximated** (say how), **By a flag** (name it and who sets it), **Referee text**, **Changed for play** (say what and why), **Left out** (say why).

```markdown
| Addition | What it reveals, or why it is there |
| --- | --- |
| Two dead crows at the well of area 6 | That the water is poisoned. The module tells only the referee. |
| The flag `old_mill.hearth` = lifted | Makes the find under the hearth certain for a party that lifts the stone. The game's search is a roll. |
| The default fee from the reeve | The module says the village pays and names no sum. |
```

**Reason.** The owner asked for the module. Everything else is yours, and the owner can only judge it if they can see it.

**When not to use it.** There is no case where an addition goes unlisted.

## Before you report

1. Build with `node tools/build.mjs --site <name> --maps`. Fix every lint error in your file. For each warning, fix it or accept it in the `allow` export with a reason.
2. Print the players' text with `node tools/dump-text.mjs .build/<name>.json players`. Search it for "you", for a creature named in an area description, and for any word of machinery.
3. Print the referee's text with `node tools/dump-text.mjs .build/<name>.json referee`. Search it for "by hand", "apply", and "yourself", and check each against [What the game can't do by hand](#what-the-game-cant-do-by-hand). The print gives each text's word count, and the build warns (`text-length`) when a level's guidance is over 250 words or a paragraph of notes is over 80.
4. Play the site as a player in a new slot: `node tools/play.mjs <slot> new --party playtest/parties/standard-level-1.json <seed> --adventure .build/<name>.json`. Read every feed line. Use the `ref` verbs only where a prompt tells you to, and count how often.
5. Run the checker under the lock: `tools/heavy.sh node tools/check.mjs .build/<name>.json --no-maps`. Change nothing between the build and the check, and match the hash the two print.
6. Run `node tools/flags.mjs` and act on what it prints: a value the adventure uses that no file exports, or a value a file exports that nothing uses.

## Patterns from osrlib 2.18.0

These were built and played in a conversion run at osrlib 2.18.0, bxapi 0.10.0, and bxvtt 0.9.0 on 2026-11-29. The examples are invented. Each uses helpers from `shared.mjs`.

### A creature that might be absent

**Pattern.** Key it in its room with `requires`. The game reads the condition each time the party walks in, and the group is there only while it holds.

```js
const HUNT = flag(`${P}.wolves`, {
  home: { setBy: 'game', meaning: 'The wolves are in the yard.', when: 'the party first arrives' },
  out: { setBy: 'game', meaning: 'The wolves are out hunting.', when: 'the party rings the bell' },
});
level.area('Y', { id: 'yard', name: 'Mill yard (2)', encounter: monsters([[WOLF, 3]], { stance: 'hostile', requires: HUNT.is('home'), party_aware: true }) });
```

To remove a creature for good on an event, put `resolveArea(D, 1, 'yard')` on that event's trigger. `creatureByTrigger()` is still right for a creature that arrives during a visit.

### A hidden thing

**Pattern.** A cache with `hidden: true` and a `cell` where a search should find it. A passed search for secret doors on that cell reveals it, and `setHiddenState(D, 1, id)` on a trigger reveals it on an event, such as the miller's ghost pointing at the hearth.

```js
level.feature({ id: 'hearth_stone', kind: 'treasure_cache', cell: [4, 2], hidden: true, guarded: false, coins: hold(`${P}.hearth`, { gp: 40 }),
  description: 'A loose hearthstone lifts to show a hollow and a purse.' });
trigger(`${P}_ghost_points`, monsterDefeated(GHOST), { consequences: [setHiddenState(D, 1, 'hearth_stone')], journal: 'The last wisp of the ghost sinks into the hearth.' });
```

Write the description as what the party sees once it has found the cache. Give the clue in the room's own text. `hiddenSpace()` is for a hidden space, not a hidden thing.

### A count

**Pattern.** `countFlag` holds a whole number. One trigger per counted thing does the increment, a trigger on `whenReaches(n)` carries each "k of N" line, and the objective tests `atLeast(N)`.

```js
const CANDLES = countFlag(`${P}.candles`, 4, { meaning: (n) => `${n} of the mill's four candles are lit.`, when: 'a candle is lit' });
const lit = (id, area) => trigger(`${P}_${id}_lit`, areaEntered(D, 1, area), { consequences: [CANDLES.increment()] });
const lines = [2, 3].map((n) => trigger(`${P}_candles_${n}`, CANDLES.whenReaches(n), { journal: `${n} candles burn. Any not yet lit still stand cold.` }));
objective('candles', 'Light the four candles', clause(CANDLES.whenSet(), [CANDLES.atLeast(4)]));
```

A journal line on a count must be true in every order: "any not yet lit" is true when none are left. Tell the players where every counted thing is, in the scenery of each room's first description, and state the count at the start.

### A thing the party must destroy

**Pattern.** A keyed creature in a one-cell area: a monster copy with no attacks (`attacks: []`), speed 0, and morale 12, not undead so it can't be turned; the encounter `indifferent`, `stance_fixed`, and `party_aware`. The party starts the fight with `engage_battle`. A keyed creature blocks the way, so put it where the party doesn't need to walk past. Use separate copies with the same numbers wherever a trigger must tell groups apart.

### A hazard that grows with the time spent in it

**Pattern.** A room trap over the area with `trigger: 'enter'`, `affects: 'party'`, `resets: true`, a condition with a save, and `chance_in_six` 1 or 2. It rolls on every step in. Its counterplay is a passed search, from inside or from the next cell, and `setTrapState(D, 1, { area }, 'disarmed')` on the trigger of an event elsewhere. The game's line names no cause, so the area's text must show it: something that bursts where feet pass. At 1 in 6, seven steps spring it about 72% of the time.

### Text that stays true after the state changes

**Pattern.** A description states a trace, not a state: footprints, scorch, carved names, a smell, not "is alive", "blocks the way", or "the air is foul". The change goes in a once-only journal line at the moment it happens, conditioned with `not(FLAG.is(...))` where the order of play matters, and paired lines cover each order ("burnt before the boss died", "withered after"). Read every area and feature description in the state after the last trigger before you report.

### Building for no referee

When `workspace.json` has `"referee": "none"`, replace each kind of referee prompt with something the game does:

| The module leaves to the referee | Build |
| --- | --- |
| When a hidden thing is found | A hidden cache, revealed by a search on its cell or by `setHiddenState` on the event that uncovers it |
| A creature that leaves or is gone | `resolveArea` on the leaving event's trigger |
| A hazard that stops | `setTrapState` disarmed on the stopping event's trigger |
| A creature that might be absent | A keyed encounter with `requires` |
| What the players learn | A journal line on the defeat or the arrival that shows it |
| A count | `countFlag` with `increment()` and `atLeast(n)` |
| The quest's start | A `start` scenario: active from the first command, with the offer restated in a once-only journal line on first arrival |

Every flag value is `setBy: 'game'`, `instructions` is empty, and there is no prompt. The lint rules `no-referee` and `no-referee-text` and the checker hold the adventure to it.
