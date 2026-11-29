# Engine behaviour that shapes an adventure

The adventure format says what you can write. This file says what the engine does with it where you would not guess from the format's documentation. Each entry cost a builder at least one rebuild.

## How to use this file

1. Run the probes before you design anything: `node tools/probe.mjs`. Each probe plays a tiny invented adventure against your bxapi server and prints `holds` or `changed` with the engine version. A run of the convert-module skill saves that output in `ref/probes.txt`. `node tools/probe.mjs --list` prints what each probe claims and runs nothing.
2. Where a probe prints `holds`, the entry below is still true. Plan with it.
3. Where a probe prints `changed`, the engine behaves differently now. Read what the probe saw, trust it over this file, and note the change in `DECISIONS.md` so every builder plans from the same fact. A change is often good news: a limit has been lifted and a workaround is no longer needed.
4. Entries marked "no probe" were seen in play or read in the engine's source and are not tested for you. Test one yourself before a design depends on it.
5. Run the probes again whenever the server's engine version changes. They take about a second, and each makes and deletes its own games, so anyone on a run may run them at any time.

Every entry was observed at osrlib 2.13.0 and bxapi 0.4.0 on 2026-11-28. Where an entry says a fact was read in the source, the source was osrlib 2.14.0. An issue filer read osrlib at 2.14.0 plus seven commits the same day and found every filed defect still present. Issue numbers are in `mmacy/osrlib-python` unless the entry names another repository.

This file doesn't restate the B/X rules. Where an entry rests on one, it names the page of the Old-School Essentials SRD that ships with the `bx-referee` plugin, as `srd/<file>.md`. [The adventure-format skill](../SKILL.md#the-rules-themselves) says where that SRD is.

This file is about the engine. What one app shows to players and to the referee is in [who-reads-what.md](who-reads-what.md). The authoring patterns that the workarounds point to are in [patterns.md](patterns.md). The helpers that a workaround names, such as `monsterCopy`, are the ones `tools/README.md` lists.

To add a probe, copy a short one such as `tools/probes/clock.mjs`. A probe exports a `name`, a `section`, a `claim`, an `issue`, and a `run(bench)` function that returns `{ holds, saw }`. It imports only from `tools/probes/_harness.mjs`.

## Contents

- [Encounters](#encounters): keyed, spawned, and wandering groups, stances, surprise, fleeing, morale, and how monsters fight.
- [Treasure](#treasure): what monsters carry, what players can take, and what an author can't fix.
- [Doors and traps](#doors-and-traps): gates, locks, doors that shut, noise, room traps, and passages between levels.
- [Light and sight](#light-and-sight): how far light reaches, what the players' view contains and when, and searching.
- [Triggers and flags](#triggers-and-flags): order, conditions, once-only triggers, which events fire, and what a consequence can do.
- [Time and travel](#time-and-travel): the clock, the town, the cost of walking, and what a load does.
- [The referee's commands](#the-referees-commands): what a referee can and can't do by hand.
- [Probe index](#probe-index): every probe and the entry it tests.

## Encounters

### A keyed encounter opens again on every step

- **Behaviour:** A keyed encounter is checked on every move into any cell of its area, not only on crossing into the area. If the encounter ended without every monster slain or routed, it opens again on the party's next step inside. It stops only when the area is resolved.
- **Seen at:** 2.13.0. **Issue:** #476. **Probe:** `keyed-reopens`.
- **For an author:** A friendly group in a six-cell room meets the party six times on the way across. A truce with a hostile group lasts one step.
- **Workaround:** Key a group that the party talks to or walks past on a one-cell area at the spot where the party deals with it, such as a gate or a counter, and leave the room around it without an encounter. A fight that starts on that cell is two characters wide, as [the entry on one-cell areas](#a-one-cell-area-lets-two-fight-side-by-side-whatever-room-it-is-in) says. Or bring the group in with a trigger on `area_entered`, which fires once per entry.

### A keyed group can't be absent, and nothing empties an area in advance

- **Behaviour:** A keyed encounter has no condition. `end_encounter` is refused while no encounter is open, so neither the referee nor a trigger can resolve an area before the party walks in. A trigger that ends the encounter on entry runs after the opening command, and that command can already include the monsters' free round.
- **Seen at:** 2.13.0. **Issue:** #483. **Probe:** `end-encounter-needs-open`.
- **For an author:** "This creature is out hunting half the time" can't be a keyed encounter. Cancelling an unfriendly keyed encounter on entry let the monsters strike first in 8 of 24 measured entries.
- **Workaround:** A creature that may be absent, or that comes and goes, is not keyed. A trigger on entering its area spawns it while a flag says it is there, which is what `creatureByTrigger()` builds. Only `friendly` and `indifferent` keyed encounters are safe to end from a trigger.

### A keyed group refills

- **Behaviour:** If the party kills some of a keyed group and then leaves the fight, the whole group is there again on the next visit.
- **Seen at:** 2.13.0. **Issue:** #477. **Probe:** none.
- **For an author:** A party can't wear a keyed group down over two visits.
- **Workaround:** None in the format. Tell the referee in the area's notes.

### What each stance does when the encounter opens

- **Behaviour:** `attacks` joins battle inside the command that opens the encounter. `hostile` opens the encounter and gives the party one round to engage, evade, parley, or wait, unless the game rolls that the party alone is surprised. Then battle joins at once. `uncertain` rolls the reaction again each round the party waits. `indifferent` and `friendly` never start a fight. A player can start one from any stance with `engage_battle`.
- **Seen at:** 2.13.0. **Issue:** #484 (an encounter can't say that the party is aware). **Probe:** `stance-opening`.
- **For an author:** With `attacks` the players get no decision before the fight. With `hostile` they get one about two times in three. `aware: true` only stops the monsters being surprised. Nothing you write stops the party being surprised, even by a creature it has just watched from the doorway. A party with no light is surprised on 1 to 3 on the d6, and a lit party or one where every member has infravision on 1 or 2.
- **Workaround:** Use `attacks` only where the module describes an ambush. Use `hostile` where the party would see the creature first. Never promise the round of choice in referee text or in a journal line.

### A keyed encounter with no stance rolls its reaction

- **Behaviour:** `stance` on a keyed encounter is optional. When it is `null`, the game rolls the group's reaction as the encounter opens, as it does for a wandering group. When a stance is set, the game rolls nothing.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `keyed-no-stance`.
- **For an author:** A creature doesn't have to be brought in by a trigger to get a rolled reaction. `monsters()` leaves the stance unset unless you pass one, so a keyed group with no stated stance is already a rolled one.
- **Workaround:** Where the module states an attitude, set the stance. Where it states none, key the group and leave the stance unset. Unkey a creature only for the reasons in the entries above: it may be absent, or it must be met once per entry.

### A fixed stance is only the opening reaction

- **Behaviour:** `parley` rolls the reaction again, whatever stance the encounter was keyed with. No command sets a stance afterwards.
- **Seen at:** 2.13.0. **Issue:** #484. **Probe:** `parley-rerolls`.
- **For an author:** A parley can turn a mindless creature friendly, and can turn a friendly toll collector hostile.
- **Workaround:** In the notes of an encounter with a mindless creature, tell the referee to ignore a friendly result. Don't build a scene that needs a group to stay friendly through a parley.

### A spawned group rolls its reaction, unless it joins an open encounter

- **Behaviour:** `spawn_monsters` takes no stance. A group spawned while no encounter is open opens one, and the game rolls surprise and reaction for it. A group spawned while an encounter or battle is open joins it as a new group, rolls nothing, and shares that encounter's stance. A count can't be zero.
- **Seen at:** 2.13.0. **Issue:** #484. **Probe:** `spawn-stance`.
- **For an author:** "The guard beast is sent to attack" can arrive paying the party no mind. But a trigger on entering a keyed area fires after the keyed encounter has opened, so its spawn joins that encounter with that encounter's stance.
- **Workaround:** For a group that must have a certain stance and must also be controlled by a flag, key a small anchor group with the fixed stance and let a trigger on `area_entered` spawn the rest into its encounter. For a group whose reaction the module leaves open, a plain spawn is right, and so is a keyed group with no stance.

### One template is one group

- **Behaviour:** Each monster template in an encounter is its own group, and every member of a group has the template's hit points. Two templates with the same display name read as two groups with one name, and an attack aimed at an emptied group is wasted. Each bundled non-player character is its own group too, and a band has no morale check when its leader falls. A wandering row is the exception: see the next entry.
- **Seen at:** 2.13.0. **Issue:** #483 (per-monster hit points), #501 (bands). **Probe:** none.
- **For an author:** A group whose members have different listed hit points can't be one group with those values.
- **Workaround:** Use one copy with rolled hit points for a group whose members differ, and put the module's values in the referee's notes. Keep a fixed value for a single monster or a group that shares one. Give two templates that meet in one encounter different display names.

### A wandering row's name is the players' name for a mixed group

- **Behaviour:** A wandering row that lists monsters of more than one family makes one group that mixes them. The game labels a group with its monsters' display name when they share a family, and with the row's `name` when they don't. The label is in the players' view.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `wandering-row-label`.
- **For an author:** A row's name reads as a referee's note in the table and is player text in play. A name that says where the creatures come from, or what they really are, tells the players.
- **Workaround:** Name every wandering row as you would name a monster: what the party sees, with no count. Or give each row monsters of one family, so that the display name is used.

### Evading leaves the party where it stands

- **Behaviour:** A party that evades successfully stays on the cell where it met the monsters, with no encounter open. A group that a spawn brought in is gone for good. A keyed group meets the party again on its next step.
- **Seen at:** 2.13.0. **Issue:** #478. **Probe:** `evade-in-place`.
- **For an author:** A party can evade a spawned guardian and then take what it guarded. A creature the schedule placed for this visit is not there when the party comes back in.
- **Workaround:** Record in a flag that a spawned creature has been met, and say in referee text how to bring it back. Don't key treasure to "the monster must be beaten first" unless the monster is keyed.

### A chase rarely works as an escape

- **Behaviour:** An evade succeeds at once only when the party's running rate is strictly greater than the slowest pursuer's, or when no group pursues. A slower party is caught in the first round. A party and a pursuer of equal speed run a chase of 30 rounds, one command each. A party with anyone in metal armour runs at 60 feet. After a battle has started, `evade` is refused.
- **Seen at:** 2.13.0. **Issue:** #475. **Probe:** none.
- **For an author:** "The party can run from it" is true only of a monster slower than a party in plate.
- **Workaround:** Where the module expects a retreat, make the creature slow, or give the referee the exact steps: End encounter with the ending that leaves the area unresolved, then place the party.

### A monster moves at its ground rate

- **Behaviour:** In an encounter the game moves a monster at the movement mode that has no descriptor, which is its ground rate. A stirge closes at 10 feet a round, not 60.
- **Seen at:** 2.13.0. **Issue:** #474. **Probe:** `flier-ground-rate`.
- **For an author:** A fight with bats or stirges takes dozens of rounds while they crawl toward the party.
- **Workaround:** Bundle a copy whose only movement mode is the flying one with `descriptor: null`, which `monsterCopy(base, { flies: true })` makes. Decide each flier on what the scene needs: a creature at its flying rate can't be outrun.

### A monster attacks only in melee, apart from a breath weapon

- **Behaviour:** A monster's attacks are melee attacks. Archers close and fight hand to hand. The one exception is a breath weapon: a monster with a `breath_weapon` ability can breathe on the party from any distance shorter than the ability's `length_feet`, and from any distance when the ability gives no length.
- **Seen at:** 2.13.0 for melee. The breath weapon's reach was read in the source (`_breath_usable` in `crawl/battle.py`). **Issue:** #492. **Probe:** none.
- **For an author:** "The defenders shoot at anyone on the path" can't run, and the referee has no command to wound a character. A breath weapon is the only harm a monster does to a party it hasn't reached.
- **Workaround:** Describe the arrows in referee text as something the referee narrates, and say plainly that the game applies no damage. Make the consequence of being seen something the game can do, such as a spawn or a flag. [rule-systems.md](rule-systems.md) says when a creature's one ranged power can be restated as a breath weapon.

### Encounter distance ignores the room

- **Behaviour:** The game rolls 2d6 times 10 feet for a keyed group and caps it at the longest sight line from the party's cell, so a group can be "60 feet away" in a 30-foot room or "40 feet away" on a one-cell post. A spawn uses the `distance_feet` you give it.
- **Seen at:** 2.13.0. **Issue:** #495. **Probe:** none.
- **For an author:** The meeting line can contradict the room's description.
- **Workaround:** None for a keyed group. For a spawn, choose a distance that fits the place.

### A one-cell area lets two fight side by side, whatever room it is in

- **Behaviour:** The number of characters who can fight side by side is twice the side of the largest square of cells that holds the party's cell and lies inside the party's own area, joined by open edges. Only the area the party stands in counts, and the room around a one-cell area doesn't. A one-cell area gives 2. An area 1 cell wide gives 2 however long it is. An area 2 by 3 gives 4, and an area 3 by 3 gives 6. The same number limits each group of monsters: of six kobolds, two attacked in a round on a one-cell area and all six in the open room. In the source, cells that belong to no area count together as one space, so a passage 1 cell wide gives 2, missile attacks are not limited, and the ruleset flag `formation_width_limit` turns the limit off.
- **Seen at:** 2.13.0. **Issue:** #496. **Probe:** `front-rank-width`.
- **For an author:** A one-cell area cut for a meeting, a prompt, or a thing to act on also sets the width of any fight that starts on it. Against one strong monster, two attackers in place of six can turn a fair fight into one the party can't win. Against a crowd the same cell protects the party, because only two of the crowd can strike. In an open room the marching order protects nobody: a whole first-level party is in the front rank and can lose its weak members in the first round.
- **Workaround:** Decide where each fight happens before you cut areas. Where the module's fight is in the open, key the encounter on an area as wide as the party needs, which is 3 by 3 for six characters. Keep a one-cell area for a creature the party talks to and for a spot nobody fights over. Where a prompt or a line must come at the door of such a room, put it on a trigger for entering the room's area. Keep the choke points the source draws.

### What the regeneration parameters do

- **Behaviour:** `per_round` is the hit points the monster regains at the end of each round while it is hurt. `delay_rounds` is the wait after it was last hurt: with 2 it regains nothing at the end of a round it was hurt in and starts at the end of the next, and with 0 it regains at the end of the round it was hurt in. `revive` is a dice expression that is rolled when the monster dies. The monster gets up with 1 hit point at the end of the round that is the roll less 1 after the round it died in. So it fights again that many rounds after it fell, and a roll of 1 puts it back up before the party's next action. `blocked_by` lists the elements whose damage is never regained. A monster with `revive` stays dead only when damage of those elements alone has reached its full hit points, so fire that kills a monster already hurt by weapons doesn't stop it getting up. A monster that is down can't be attacked, so the party can't burn it where it lies. When every monster in the fight is down at once the fight ends, and a regenerating monster that is down then stays dead.
- **Seen at:** 2.13.0. **Issue:** #508. **Probes:** `regeneration-heal`, `regeneration-revive`, `regeneration-fire`.
- **For an author:** `revive` is not "a body that rises again unless it is burned". With `revive: '1d3'` a third of the bodies are standing again before the party acts (91 of 256 deaths in a test), and two such monsters end a fight only when both fall in one round. A lone regenerating monster stays dead the first time it falls, because the fight ends. `per_round: 0` with `revive` gives a monster that gets up with 1 hit point and stays at 1.
- **Workaround:** For a creature that rises unless the party burns the remains, leave `revive` out. Let it die, and bring it back with a trigger or with the referee's spawn, guarded by a flag that the referee sets when the party burns it. Keep `revive` for a creature that works as a troll does. Give it a die whose smallest roll is 2 or more, such as `1d2+1`, so that every death costs it a turn, and count the fire the party can deal against its full hit points.

### The game checks morale, and only the referee sees the roll

- **Behaviour:** In a battle the game rolls morale for a group of monsters against its template's `morale`, at the moments `srd/Morale_(Optional_Rule).md` gives. The roll is a referee event. A group that fails flees, and the players see it go. A group that holds shows the players nothing.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `morale-checked`.
- **For an author:** A report from the players' side that "the game never applied morale" means only that no group failed a roll in that play. The `morale` on a bundled monster is a real control over how long its fights last. A group that flees counts as defeated, as [the entry on `monster_defeated`](#monster_defeated-fires-at-the-end-for-slain-routed-and-turned-alike) says.

### A monster's paired numbers can disagree

- **Behaviour:** A bundled monster validates when its `ac` and `ac_ascending` disagree, and when its `thac0` and `attack_bonus` disagree. The fight uses `thac0` and the descending `ac`. An app that shows ascending numbers reads the other two.
- **Seen at:** 2.13.0. **Issue:** #505. **Probe:** `monster-pairs`.
- **For an author:** A copy of a built-in monster with a new `ac` or `thac0` keeps the base monster's other number. The players then read one value while the dice use another, and nothing reports it. In a consistent template `ac + ac_ascending` is 19 and `attack_bonus` is `19 - thac0`.
- **Workaround:** Make every copy with `monsterCopy`, which sets both numbers of each pair, and fix what the lint rule `monster-numbers` reports.

### Other combat behaviour on file

No probe covers these. Each was seen in play at 2.13.0.

| Behaviour | Issue |
| --- | --- |
| A second sleep spell lands on creatures that are already asleep, and missiles and melee go to helpless creatures first. | #498 |
| A monster whose attack is a spell hits and nothing happens. | #500 |
| Thrown oil and holy water roll damage twice in the round they land. | #480 |
| Zombies can win initiative. | #497 |
| A group whose morale is 2 leaves a battle the moment it starts, which is the rule in `srd/Morale_(Optional_Rule).md`. | none |
| Morale alternates on a template are not applied, except that one whose condition text mentions fire is used once the group has taken fire damage. | #545 |
| Read magic and knock print that the referee adjudicates the effect, and do nothing to a door. | #503 |

## Treasure

### Monsters carry treasure even when `hoard` is false

- **Behaviour:** The game rolls carried treasure (types P to V) for every keyed and wandering monster. `hoard: false` stops only the lair hoard.
- **Seen at:** 2.13.0. **Issue:** #488. **Probe:** `carried-treasure`.
- **For an author:** A module that places all its treasure by hand gets extra coins on every monster of a type that carries some.
- **Workaround:** Bundle a copy with an empty treasure entry for every monster the module places. `monsterCopy` makes one unless you pass `carried: true`. Let wandering monsters from a general table keep what they carry, unless the module says otherwise.

### A cache is visible and can be emptied on sight

- **Behaviour:** A `treasure_cache` feature in the party's area is in the players' view, and `take_treasure` empties it with no search. Naming it after its hiding place hides nothing. A cache with a `cell` can be taken only from that cell.
- **Seen at:** 2.13.0. **Issue:** #486. **Probe:** `cache-on-sight`.
- **For an author:** "Buried under the rubble" is one command away the moment the party walks in.
- **Workaround:** Put a hidden cache on a level feature in a one-cell space behind a secret door, outside the room's drawn footprint, and add a referee flag that reveals the door when the party says it searches there. `hiddenSpace()` builds it, and the pattern is in [patterns.md](patterns.md#hidden-treasure-and-hidden-things).

### An author can't fix a magic item's details

- **Behaviour:** The game rolls a magic item's details when the cache is emptied. A scroll's spells can't be authored. An item a trigger grants arrives unidentified.
- **Seen at:** 2.13.0. **Issue:** #491. **Probe:** none.
- **Workaround:** Tell the referee in the cache's notes which spells the module's scroll holds, and that the game's roll is to be overruled.

### A dead member's goods are lost

- **Behaviour:** `give_items` needs both members alive, so a party loses whatever a dead member carried, including its only light.
- **Seen at:** 2.13.0. **Issue:** #481. **Probe:** none.
- **For an author:** Don't make progress depend on one carried item unless a trigger or the referee can give it again.

## Doors and traps

### A gate is checked when the party opens the door

- **Behaviour:** A `requires` gate refuses `open_door` and `force_door` with its authored refusal text while its condition fails. It is not checked when the party walks through a door that is already open. A lock and a gate are independent: `pick_lock` clears only the lock, and `set_door_state` ignores both.
- **Seen at:** 2.13.0. **Issue:** #490 (no "this key opens this lock"). **Probe:** `gate-on-open`.
- **For an author:** A gated door is a door only the right party can open, each time it is shut. A gate with `consumes: true` takes an item at every opening, so a door that shuts behind the party can lock it in.
- **Workaround:** For a gate that a guard opens for a toll, gate it on a flag that the referee sets, and let triggers set the flag back. Don't combine `locked` with a `has_item` gate and expect the key to matter to a thief.

### A door the party opened swings shut

- **Behaviour:** A door the party opened shuts once the party stands on neither cell beside it, and on leaving the level. It keeps doing so after the referee reopens it. A door that only `set_door_state` ever opened stays open. A wedged door stays open, and a player can wedge any door the party opened.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `door-swings-shut`.
- **For an author:** "The door stands open afterwards" is false for any door the party opened. A stuck door is stuck again each time it shuts.
- **Workaround:** To hold a door open for good, have a trigger send `set_door_state` with `open: true` and `wedged: true`. Say in referee text what the guard does about a door the players wedge.

### Stuck and locked are different

- **Behaviour:** A stuck door refuses `open_door` and takes `force_door` from anyone, any number of times. A locked door refuses `force_door` and opens only to a thief's `pick_lock` or to `set_door_state`.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** none.
- **For an author:** A locked door with no thief in the party is closed unless a trigger or the referee opens it.

### Forcing a door brings wandering monsters, even at 0 in 6

- **Behaviour:** Any attempt to force a door sets a noise flag that adds 1 in 6 to the level's next wandering check. A level set to `chance_in_six: 0` then checks at 1 in 6. If the level has no table, the game rolls on its built-in table for that level number.
- **Seen at:** 2.13.0. **Issue:** #494. **Probe:** `noise-wandering`.
- **For an author:** One stuck door on a site with "no wandering monsters" can bring any monster from the engine's first-level table.
- **Workaround:** On a level that should have no wandering monsters, nothing is a stuck door. Use a plain door for a thing the party opens by effort, and say in its notes what opening it stands for.

### A room trap rolls 2 in 6 on every step and springs once

- **Behaviour:** A room trap with `trigger: 'enter'` rolls a 2 in 6 chance on every move into a cell of its area, including moves inside it, until it springs or a `room_traps` search finds it. After either it never rolls again. With `trigger: 'open'` it rolls when a door on the area's edge is opened. The chance can't be authored. The event that reports a sprung trap names the area's id, and an app may print it.
- **Seen at:** 2.13.0. **Issue:** #489. **Probe:** `room-trap`.
- **For an author:** A trap "at the north entrance" that is keyed to a whole room can spring in the far corner. A module that states its own odds can't be matched. A trap with `affects: 'party'` and 1d6 damage can kill most of a first-level party on one roll.
- **Workaround:** Put a trap that belongs to a spot on a one-cell area of its own, hitting the one who steps there, with an area id that names what springs and a visible feature that hints at it. A room trap is the only way to make the game deal damage at a place. The next entry says where a search for it works.

### A room trap can be searched for only from inside its area

- **Behaviour:** A search for room traps looks at the area the party's cell belongs to, and at traps with `trigger: 'open'` behind the doors of that cell. From a cell beside a trapped area the search rolls, can pass, and finds nothing, and the players read the same "finds nothing" as for a failed roll. So a trap with `trigger: 'enter'` has rolled its 2 in 6 before the party stands anywhere it can be found from. It rolls again on every entry until it springs or is found, and that includes the step back from a cell beyond it. A trap with `trigger: 'open'` can be found from the cell outside its door before the door is opened, and a trap that has been found never springs.
- **Seen at:** 2.13.0. **Issue:** #544. **Probe:** `trap-search-cell`.
- **For an author:** For a trap that springs on entry, "warn, then search" doesn't exist. The players' choices are to go round, to send one character first, or not to go. Anything that lies beyond a trapped one-cell area costs two rolls, one in and one out, so a treasure or a hidden space behind the cell doubles the trap's chance.
- **Workaround:** Where the module expects a careful party to find a trap first, put a door in front of it and use `trigger: 'open'`. Never put the only way to something the party should reach through a trapped one-cell area: open a hidden space off the next cell. Say in the trap's notes where a search works.

### A gate does not hide a transition

- **Behaviour:** A transition on a cell the party knows is in the players' view whether or not its gate is met.
- **Seen at:** 2.13.0. **Issue:** #547. **Probe:** `gated-transition-listed`.
- **For an author:** A gated trapdoor shows on the map the moment the party walks onto its cell.
- **Workaround:** Hide a way down behind a secret door, in a one-cell space that is not otherwise drawn.

### A passage stands on a wall, and the cell beyond it is sealed

- **Behaviour:** A `passage` transition names a `position` and a `side`. That side of the cell must be a wall: validation refuses an open edge or a door there. The cell across the wall is the passage's far cell. It must be on the grid, belong to no area, and have a wall on all four sides. A move through the wall takes the party to `to_position` on the destination level, and the party never stands on the far cell.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `passage-far-cell`.
- **For an author:** A passage on the edge of a level needs a row or a column of rock beyond it, so leave a margin when you size the grid. A door can't stand on the passage's own side, so "the door to the lower caves" is a door one cell earlier and a passage behind it. A passage is one way: the way back is a second passage on the landing cell, on the side the party arrived through.
- **Workaround:** Use `passagePair()`, which makes both legs. [maps.md](maps.md#stairs-other-transitions-and-several-levels) has the drawing rules.

## Light and sight

### Every level is dark

- **Behaviour:** A level has no field for daylight. A search is refused for a character with no light and no infravision, and the map shows only what light or infravision reaches.
- **Seen at:** 2.13.0. **Issue:** #487. **Probe:** `dark-levels`.
- **For an author:** A hillside at noon plays like a cave. A rule such as "a light gives the party away" punishes the party twice.
- **Workaround:** Put what the party must notice outdoors in a journal entry from a trigger, which needs no light. Don't rely on a feature being seen from a distance outdoors.

### When the players' view shows a feature

- **Behaviour:** A feature with a `cell` is in the players' view as soon as the party's light reaches that cell, from outside its area. A feature with no `cell` is in the view only after the party has entered its area. An unlit party sees neither from outside. Light spreads from the party's cell through open edges and open doors, round corners, to every cell within the light's radius, which is 3 cells in each direction for a torch. A wall, a shut door, and an undiscovered secret door stop it. In the source, light also fills the whole of the area the party stands in, however large.
- **Seen at:** 2.13.0. The filling of the party's own area was read in the source. **Issue:** none. **Probe:** `feature-sight`.
- **For an author:** "What the party sees from the doorway" must be a feature with a cell in the room, within 3 cells of the doorway cell, with no shut door between. The cell doesn't have to be in a straight line from the party. If a tool prints a feature through a wall, the tool is wrong: this was once reported as an engine defect and was not one.
- **Workaround:** Give every feature that warns of a room's danger a `cell`. Give a detail that should wait until the party is inside no cell. What an app does with a feature once the game has revealed it is a separate matter: [who-reads-what.md](who-reads-what.md) says where bxvtt lists it and for how long.

### An undiscovered secret door is a wall

- **Behaviour:** Until it is found, a secret door blocks movement and light and is drawn as a wall. The cell behind it and anything on that cell are not in the players' view.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `secret-door-hides`.
- **For an author:** This is the one way to hide a thing from the players' screen. A hidden cell in the middle of a room shows as a hole in the map, so place it outside the room's footprint.

### A search is one roll for each character on each cell

- **Behaviour:** Each character gets one search of each kind on each cell for the whole game. A second try is refused. A search for secret doors covers only the four sides of the party's own cell. The roll is the game's, by the rule in `srd/Dungeon_Adventuring.md`. It is a referee event that carries the chance, which was 1 in 6 for a dwarf. The players read only that nothing was found.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `search-once`.
- **For an author:** A whole party can fail at the right cell, and the door is then unfindable by the game's own rules.
- **Workaround:** Wherever a clue points at a secret door, add a referee flag and a trigger that sets the door discovered, so that a party which says it searches there can't be stopped by one roll.

## Triggers and flags

### Triggers fire in document order and read flags live

- **Behaviour:** When one event matches several triggers, they are tried in document order. Each trigger's conditions are tested when its turn comes, after the earlier triggers have run. A trigger that writes a flag sets off any later trigger in the list that waits for that value, inside the same event.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `trigger-order`.
- **For an author:** A ring of counter triggers, each moving a flag one step, runs right round the ring on one event. Order is also the only way to write an exception.
- **Workaround:** Give a counter a second flag with two values. The arrival sets it to `due`, and each step trigger requires `due` and sets it to `counted`. One arrival then moves the counter one step, whatever the order. `counter()` builds a count that moves once on each event.

### A condition can only test that a flag equals a value

- **Behaviour:** Conditions are `flag_equals`, `has_item`, and `effect_active`. A flag that was never written equals nothing, not even false or the empty string. There is no "not", no "or", and no count.
- **Seen at:** 2.13.0. **Issue:** #485. **Probe:** `flag-unset`.
- **For an author:** Every "unless" and every "until" needs a named value for each state, and a starting value set by a once-only trigger on the party's first arrival.
- **Workaround:** Enumerate the positive states. Where a rule needs a negative, put a trigger earlier in the list that changes the state first.

### Flag values are typed

- **Behaviour:** A flag value is a string, a whole number, or a boolean, and a match is strict. The number 7 does not match the text "7".
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `flag-typed`.
- **Workaround:** Use words for every value, such as `one`, `two`, `three`. A referee's form may send a number where your condition expects text.

### A once-only trigger fires once in a game

- **Behaviour:** A trigger with `repeatable: false` fires the first time its event matches while its conditions hold, and never again in that game. A match while a condition fails doesn't use it up. The referee can mark one as fired by hand. That runs none of its consequences, and it then never fires.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `once-only`.
- **For an author:** Nothing sets a once-only trigger back, so it can't carry anything that should happen on a second visit or after a retreat. A once-only trigger on arriving at a dungeon or a level is used up by a referee's placement, as [the entry on placement](#a-referees-placement-counts-as-arriving) says. A once-only `monster_defeated` trigger on a group of four fires for the first creature only.
- **Workaround:** Make once-only what is true for good, such as a discovery, a first arrival, or a death. Make everything else repeatable and guard it with a flag that a later trigger or the referee can set back.

### Writing a flag fires its trigger every time

- **Behaviour:** `set_flag` emits its event even when the value doesn't change, and a `flag_set` pattern matches the write, not the state.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `flag-set-again`.
- **For an author:** A referee can set the same value again to make a repeatable trigger fire again, which is how a "bring it now" flag works.

### `area_entered` fires on crossing in

- **Behaviour:** An `area_entered` trigger fires when the party crosses into the area from outside, and not on a step inside it.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `area-entered-from-outside`.
- **For an author:** It is the once-per-entry event that a keyed encounter lacks.

### Arriving on a level fires `level_entered`, then `area_entered`

- **Behaviour:** Arriving on another level by a passage or by stairs fires `level_entered` triggers and then `area_entered` triggers for the area of the landing cell. Arriving from town fires `dungeon_entered`, which a `level_entered` pattern for that level also matches.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `level-arrival-events`.

### A referee's placement counts as arriving

- **Behaviour:** `place_party` inside a dungeon emits a dungeon-entered event even when the party was already there. It fires `dungeon_entered` and `level_entered` triggers that can still fire. It emits no area event and runs no arrival checks, so no encounter, trap, or `area_entered` trigger happens on the cell.
- **Seen at:** 2.13.0. **Issue:** #479. **Probe:** `place-party-events`.
- **For an author:** A counter that advances on arriving at a dungeon or a level also advances each time the referee places the party, and the checker places the party before nearly every step.
- **Workaround:** Advance a counter on `town_entered`, or on `area_entered` for an area just inside the way in, guarded by the `due` and `counted` pair.

### `monster_defeated` fires at the end, for slain, routed, and turned alike

- **Behaviour:** A `monster_defeated` trigger fires once for each creature of the template, and all of them fire when the encounter ends, not when each creature falls. A creature that fails morale and flees counts as defeated. So does an undead creature that a cleric turns: the encounter ends, the trigger fires, and the creature doesn't meet the party again. Nothing fires if the party dies.
- **Seen at:** 2.13.0. **Issue:** #485. **Probes:** `defeat-at-end`, `defeat-on-turning`.
- **For an author:** A trigger that gives the party what a monster carried also fires when the monster ran away with it, or was driven off by a holy symbol. A once-only trigger on a group of four fires once, and a repeatable one fires four times.
- **Workaround:** Say in the trigger's referee text how to undo it after a rout or a turning. Word the journal line so it is true either way.

### A trigger's journal entry comes last

- **Behaviour:** A trigger's journal entry is written after its consequences and after everything they cause.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `journal-order`.
- **For an author:** After a spawn the players read the game's meeting line first and your journal line second. To put a line before what the consequences cause, use two triggers on the same event: the first has the journal entry and no consequence.

### What a consequence can do

- **Behaviour:** A trigger or quest reward can grant or remove an item, grant or remove coins, award experience, set a flag, spawn monsters or an NPC party, set a door's state, place the party, advance time, and end an open encounter. Nothing rolls a die, wounds or heals, applies a condition, sets a stance, sets hit points, or gives a gem. Reactions deeper than four levels of triggers causing triggers are noted and not acted on.
- **Seen at:** 2.13.0. **Issue:** #549 for a die and a gem. **Probe:** none.

## Time and travel

### The clock starts at midnight

- **Behaviour:** A new game's clock is 0 rounds, which the apps show as midnight of day 1. Entering a dungeon adds its `travel_turns` at 60 rounds a turn. Nothing in the format marks day or night.
- **Seen at:** 2.13.0. **Issue:** #548. **Probe:** `clock`.
- **For an author:** A site 18 turns from town is reached at three in the morning by the clock, whatever the story says about setting out at dawn. A site whose content depends on the hour can't read it.
- **Workaround:** Use a referee flag for night, remind the referee on every arrival with a prompt, and write arrival text that doesn't assume the hour.

### The town

- **Behaviour:** A new game starts in town with no `town_entered` event. `travel_to_town` and a placement in town both fire it. `spawn_monsters` is refused in town: as a trigger's consequence it is dropped with a note, and the trigger's other consequences and its journal entry still happen.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** `town-events`.
- **For an author:** Anything that must happen at the start of play needs a flag the referee sets, not `town_entered`. A journal line about monsters arriving must not sit on a trigger that can fire in town.

### Walking costs one command a cell

- **Behaviour:** One move is one cell. The game charges 30 feet of the turn's movement for an unexplored cell and 10 for an explored one. A wandering check runs as turns pass in play. The referee's `advance_time` produced no check in three turns.
- **Seen at:** 2.13.0. **Issue:** none. **Probe:** none.
- **For an author:** A 26-cell tunnel is 52 commands for a round trip. Players count commands, not turns.
- **Workaround:** Count the commands of each site's main loop before you polish it, and shorten connectors. The method is in [maps.md](maps.md).

### A load never slows the party, and one overloaded member stops it

- **Behaviour:** Under basic encumbrance, which is the default, a character's movement rate comes from the armour worn, and the party moves at its slowest member's rate. Carried treasure doesn't lower a rate. The step for a character who carries treasure exists as the field `carrying_treasure` on the character, and no command sets it during a game. A member who carries more than the maximum load has a rate of 0, and the game then refuses every move with the reason `overloaded` until that member carries less. A game started with the ruleset option `encumbrance: 'detailed'` lowers the rate by weight carried.
- **Seen at:** 2.13.0. **Issue:** #506. **Probe:** `load-stops`.
- **For an author:** A hoard doesn't make the walk out slower or more dangerous. One share too many stops the party where it stands. In the probe 1,400 gp more left a character's rate alone and 1,800 gp more stopped the party. `srd/Time%2C_Weight%2C_Movement.md` has the rule and the limit.
- **Workaround:** Where a cache holds more than one character can carry, say so in its notes, so the referee can tell the players to divide it before they are stopped.

## The referee's commands

### No command wounds, heals, or sets a stance

- **Behaviour:** The referee's commands are: grant and remove items and coins, award experience, set a flag, spawn monsters or an NPC party, set a door's state, place the party, advance time, identify an item, roll dice, mark a trigger fired, add a journal entry, record a note, activate and complete quests and objectives, end an encounter, and add or remove a member. None changes a character's or a monster's hit points, a roll, an encounter's stance, or a trap's state.
- **Seen at:** 2.13.0. **Issue:** #482 for hit points and conditions, #507 for traps. **Probe:** `referee-commands`.
- **For an author:** "Apply 1d6 damage by hand" asks for the impossible. The only way to record a death by ruling is to remove the member. A referee who rules that the party has made a trap safe can't disarm it either: the trap keeps rolling on each entry until it springs.
- **Workaround:** For every by-hand instruction, either mechanise it with what the format has, or write "The game can't apply this" and say what the referee can do. Never leave one that can only be carried out by removing a character.

### `end_encounter` works only on an open encounter

- **Behaviour:** `end_encounter` is refused while the party is exploring. With `resolve_area: true` it resolves the open encounter's area for good, and with `false` the keyed group meets the party again on its next step.
- **Seen at:** 2.13.0. **Issue:** #483. **Probe:** `end-encounter-needs-open`.
- **For an author:** When referee text says to end an encounter, it must say which ending. See [who-reads-what.md](who-reads-what.md) for the names an app gives them.

### `remove_coins` makes no change

- **Behaviour:** `remove_coins` takes the exact denominations named. A fee of 10 sp fails for a character who carries only gold, and as a trigger's consequence it is skipped with a note.
- **Seen at:** 2.13.0. **Issue:** #493. **Probe:** `remove-coins-exact`.
- **Workaround:** Leave a fee to the referee, with a prompt that gives the price in two denominations. Don't charge it from a trigger.

### A quest the referee completes pays nothing

- **Behaviour:** A quest's rewards are paid when an objective's event completes it. `complete_quest` from the referee completes it without the rewards.
- **Seen at:** 2.13.0. **Issue:** #546. **Probe:** `quest-reward-by-hand`.
- **Workaround:** Where the referee may have to complete a quest by hand, state the reward in the guidance so the referee can pay it.

### Adding a character needs a whole character document

- **Behaviour:** `add_member` takes a complete character, so a referee has no quick way to bring in a replacement or a retainer.
- **Seen at:** bxapi 0.4.0. **Issue:** `mmacy/bxapi` #71. **Probe:** none.
- **For an author:** Don't design a site around hiring help mid-adventure.

## Probe index

| Probe | Entry |
| --- | --- |
| `area-entered-from-outside` | `area_entered` fires on crossing in |
| `cache-on-sight` | A cache is visible and can be emptied on sight |
| `carried-treasure` | Monsters carry treasure even when `hoard` is false |
| `clock` | The clock starts at midnight |
| `dark-levels` | Every level is dark |
| `defeat-at-end` | `monster_defeated` fires at the end, for slain, routed, and turned alike |
| `defeat-on-turning` | `monster_defeated` fires at the end, for slain, routed, and turned alike |
| `door-swings-shut` | A door the party opened swings shut |
| `end-encounter-needs-open` | A keyed group can't be absent, and `end_encounter` works only on an open encounter |
| `evade-in-place` | Evading leaves the party where it stands |
| `feature-sight` | When the players' view shows a feature |
| `flag-set-again` | Writing a flag fires its trigger every time |
| `flag-typed` | Flag values are typed |
| `flag-unset` | A condition can only test that a flag equals a value |
| `flier-ground-rate` | A monster moves at its ground rate |
| `front-rank-width` | A one-cell area lets two fight side by side, whatever room it is in |
| `gate-on-open` | A gate is checked when the party opens the door |
| `gated-transition-listed` | A gate does not hide a transition |
| `journal-order` | A trigger's journal entry comes last |
| `keyed-no-stance` | A keyed encounter with no stance rolls its reaction |
| `keyed-reopens` | A keyed encounter opens again on every step |
| `level-arrival-events` | Arriving on a level fires `level_entered`, then `area_entered` |
| `load-stops` | A load never slows the party, and one overloaded member stops it |
| `monster-pairs` | A monster's paired numbers can disagree |
| `morale-checked` | The game checks morale, and only the referee sees the roll |
| `noise-wandering` | Forcing a door brings wandering monsters, even at 0 in 6 |
| `once-only` | A once-only trigger fires once in a game |
| `parley-rerolls` | A fixed stance is only the opening reaction |
| `passage-far-cell` | A passage stands on a wall, and the cell beyond it is sealed |
| `place-party-events` | A referee's placement counts as arriving |
| `quest-reward-by-hand` | A quest the referee completes pays nothing |
| `referee-commands` | No command wounds, heals, or sets a stance |
| `regeneration-fire` | What the regeneration parameters do |
| `regeneration-heal` | What the regeneration parameters do |
| `regeneration-revive` | What the regeneration parameters do |
| `remove-coins-exact` | `remove_coins` makes no change |
| `room-trap` | A room trap rolls 2 in 6 on every step and springs once |
| `search-once` | A search is one roll for each character on each cell |
| `secret-door-hides` | An undiscovered secret door is a wall |
| `spawn-stance` | A spawned group rolls its reaction, unless it joins an open encounter |
| `stance-opening` | What each stance does when the encounter opens |
| `town-events` | The town |
| `trap-search-cell` | A room trap can be searched for only from inside its area |
| `trigger-order` | Triggers fire in document order and read flags live |
| `wandering-row-label` | A wandering row's name is the players' name for a mixed group |
