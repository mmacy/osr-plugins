# The play tool

`node tools/play.mjs <slot> <verb> [arguments]` plays the adventure from a terminal and prints what the players at a table would see. A second set of verbs, under `ref`, shows and does what a referee at the table could. Nothing else in the workspace is needed to play.

What changed in how a playtester works:

- Every scene and brief status line prints the number of the last command as `#N` (`Day 2, 06:10. #20. At (6, 9) ...`). Use it as `cmd` in a decision row, and it matches `log -n 1`.
- `help --all` lists every play command by the mode it is legal in. A mistyped name gets the nearest names. `help` marks `evade` and `turn_undead` as refused while the game would refuse them, with the reason.
- `ref log --prompts` prints only what a referee is told to do, without the dice behind the players' rolls and without monsters' hit points. Use the full `ref log` for an audit.
- `ref view` prints the key of the party's own area only. A feature marked within one step of the party in another area is counted, not shown, because the area that holds it is the next room's key. `ref view --near` adds the keys of those features and of the areas that hold them. `ref view --cell <x>,<y>` prints the key for any cell the party has seen. All of these are the referee's side, so they show nothing the players read.
- `PLAY_AGENT` is your name. Slot names start with it, and `slots` lists only slots that start with it.
- `go <x>,<y>` walks over cells the party has walked, not over every cell it has seen. See "go" for the route rule. `go` reopens a shut door only if the party has opened it before, and stops at any other shut door; `--stop-at-doors` stops at every shut door. A nearly spent light stops a walk once for each game turn.
- A character in a party file may have a `level`. `new` raises the character with referee experience awards, and logs them as setup, not as referee occasions. See "Start a game".
- The map's area numbers stay fixed in the order the party first saw each area, in `look` and in `map` alike. `..` is a passage cell the party walked, and `::` is a cell it has seen but not walked.
- A refused `battle` order is replaced for that member and printed. `--strict` refuses the round instead.
- An option a verb doesn't take is an error, not a silent no-op.

Contents:

- Start a game
- Read the scene
- How this differs from the bxvtt screen
- Player verbs
- Battle orders
- Referee verbs
- The log, the counts, and the ledger
- Slots on disk
- Feed text
- Options and environment
- What no command does
- The self-test

## Start a game

You need Node 20 or later, a running bxapi server, and a built adventure. The server comes from `--url`, then `$BXAPI_URL`, then the `bxapi_url` field of `workspace.json` at the workspace root, then `http://127.0.0.1:8651`. The tool prints a one-line warning on its first request when it falls back to that default, because the default port may belong to another project's server. The adventure comes from `--adventure <file>`, then `$PLAY_ADVENTURE`, then the adventure the workspace's `workspace.json` names (`<slug>.json`), then the only other `.json` file at the workspace root. A game keeps a copy of the adventure it started with, so rebuilding the adventure never changes a game in progress.

A party is a JSON list. Each character has a name, a class, and a seed. The seed decides the character's ability scores, hit points, and starting gold, so the same party file always makes the same characters.

```json
[
  { "name": "Wren", "class_id": "fighter", "alignment": "lawful", "seed": 7, "purchases": ["sword", "torch", "tinder_box"], "equip": ["sword"] },
  { "name": "Pip", "class_id": "magic_user", "alignment": "lawful", "seed": 9, "spells": ["sleep"], "purchases": ["torch", "tinder_box"] }
]
```

- `purchases` lists item ids, one entry for each lot. One `torch` is a lot of six.
- `equip` lists purchased items to wear or wield at once. Armour bought by a character who wears none stays in the pack unless you list it here.
- `spells` is required for a magic-user or an elf: one first-level spell id. `prepare` also reads it (see "prepare").
- `level` is optional, a whole number from 1 up to the class's top level, and defaults to 1. See below.
- A character that fails is named in the refusal. A seed that misses a class minimum is fixed by changing that character's `seed`, or by passing `--auto-seed` to try the next seeds. A purchase the character can't afford prints the gold the character has.

```sh
node tools/play.mjs mill-a new --party party.json 4
node tools/play.mjs mill-a new '[{"name":"Wren","class_id":"fighter","seed":7}]' 4
node tools/play.mjs mill-a new --party party.json 4 --dry-run
```

The last number is the game seed, which fixes the dice while two games send the same commands. `--dry-run` rolls each character and starts nothing, so you can see hit points and gold first. `new` prints the tool's version, the server's engine and API versions, the game seed, the character seeds, and a hash of the adventure file. The log records the same, so a report can state exactly what was played. `new` refuses a slot name that is already in use. Pass `--replace` to end the old game and start over.

A character with a `level` above 1 is raised after the game starts, with referee experience awards (`award_xp`), one level at a time. The server scales an award by the character's prime requisite, so an award of exactly a level's threshold can fall short for a low score. `new` reads the shortfall from the server's reply, sends a larger award to make it up, and goes on until the server reports the level. Each award is written to the slot's setup log (`setup.jsonl`), which is not the command log: setup awards are not commands in `log` or `log --counts`, and not referee occasions. `log` prints one line saying what setup was done, and `log --json` has a `setup` list. `new` prints a `Setup:` line for each raised character with the level, the hit points the server rolled for the level-ups, the number of awards, and the experience, and the party lines that follow show level and hit points as usual. A character raised this way has more experience than the level's threshold when the prime requisite scaled an award up; it is never less. A level above the class's top level, or a `level` that is not a whole number, is refused before anything starts, and a game whose raising fails is ended and its slot removed. `--dry-run` says which characters would be raised and how much experience each level takes, but not their hit points, which the server rolls at level-up. A recruit made with `ref recruit` starts at level 1, and `ref recruit` refuses an entry with a `level` above 1.

```json
[
  { "name": "Brenna", "class_id": "fighter", "level": 3, "seed": 101, "purchases": ["sword"], "equip": ["sword"] },
  { "name": "Ilse", "class_id": "magic_user", "level": 2, "seed": 141, "spells": ["sleep"] }
]
```

A new game starts in town. A caster starts with nothing memorized, and `new` says so, naming each caster and the two commands that fix it. Run `prepare` before the first trip (see below), then `look` and `help`, and send commands with `do`.

## Read the scene

Every command ends with the scene. Use `--brief` for the lines that changed, and `look` for everything.

What the scene shows, all of it taken from what the game tells the players:

- **The header:** the game clock as `Day 2, 10:40` (a turn is ten minutes, a day is 144 turns, and day 1 starts at 00:00), `#N` for the number of the last command in the log, and the mode: `town`, `exploring`, `encounter`, `battle`, `game_over`, or `victory`.
- **The place:** the part's name, the level, the party's cell, and the way it faces. Then the name and description of the area the cell is in, in the game's words. A cell outside every described area prints `A passage.`, which is this tool's phrase.
- **`You see:` lines.** A feature is listed here when its handle is one the game says the party can act on from this cell, or it belongs to the party's area, or it stands on the party's cell. So a feature with a cell of its own is listed from every cell of its area. A feature with no cell belongs to its whole area. A treasure cache says how to take it: `take it with take_treasure, feature_id <handle>` when the game says it is in reach, or `not in reach from here; stand on (x, y) to take it`.
- **`Marked on your map nearby` lines.** These list the other features the game has put on the party's map, within five steps of the party along known open edges and open doors. Each gives the direction and the number of steps. A feature behind a wall, behind a closed door, or beyond a passage is not listed, because no path of open edges leads to it. `look --map-features` lists every feature on the level's map with its cell, and says `no known open way` where no path of open edges reaches it.
- **`Exits:`** one entry for each side of the party's cell: `open`, `wall`, `open door`, `closed door` with the command that opens it, `a passage that may be barred`, or `not yet seen`.
- **Stairs, trapdoors, and the way out** at the party's cell, and goods the party dropped.
- **The encounter,** with each group's id, its size, its distance, and the ids of its members, then who has to declare, how far each member stands from each group, and who is in reach of a melee attack.
- **The party:** each character's id, hit points, armour class, conditions, and memorized spells. Then the light, the supplies, the quests, and the last two journal entries.
- **The map,** from `look` and `map`: every cell the game has told the party about, with doors, areas, features, and stairs. Area numbers follow the order the party first saw each area, and don't change from one print to the next. `..` is a passage cell the party has walked. `::` is a cell the party has seen but not walked, which the game's view doesn't say is a room or a passage.
- **The battle's round:** the encounter line says `the next round is round N`, counting rounds as the game does. A battle that opens with a round of surprise counts that round, so the first round you declare is round 2, and `do engage_battle` says so.

What the scene can't know:

- Which known cells are lit right now. The game's map mixes cells the party walked, cells it remembers, and cells its light shows now, and doesn't say which is which. So the scene never says a feature is seen now, and it never says a feature is in sight.
- Whether a passage will open. The game reports a passage as open, and a gate on it shows only when the party tries to pass. The scene prints it as `a passage that may be barred`, never as open, and `go` never crosses one.
- Whether a closed door is locked or stuck. You find out by trying it.
- A secret door the party hasn't found. The game shows it as a wall.
- Anything the game hasn't put on the party's map. The tool prints nothing from the adventure file except the names of the places the party can travel to and their travel times.

With no light burning, the map shows only the cells the party has walked. The scene says so in capitals, and brief mode repeats the warning on every command until a light burns.

## How this differs from the bxvtt screen

The tool is built to show what the bxvtt client shows, from the same data by the same rules. These are the places where it can't match the client, or where it adds something:

- **The map is text.** The client draws a picture with icons, and the tool prints a grid. A cell with a feature prints `**`. Area numbers in the grid are the order of the list under the map, not the numbers in the module.
- **The list of what is here follows the client.** The tool lists a feature as here by the rule the client uses.
- **The client draws every feature the game has put on the map at its cell, always.** The tool lists only the features within five steps along open edges, so a long game stays readable. `look --map-features` lists them all.
- **The exits line, the encounter ids, and the distances are the tool's additions.** The client shows walls and doors on its map and keeps ids out of sight. The tool prints ids because a command needs them.
- **The feed is the client's only with bxvtt text on.** See "Feed text".
- **Passages are never called open.** The client has the same limit: it can't tell a barred passage from an open one before the party tries it.

When a playtest finds something about what the screen showed, check whether it is the game's, the client's, or this tool's before you report it. Feed lines, journal entries, refusals, and the area and feature descriptions are the game's words. The map, the exits line, the `Marked on your map nearby` lines, and `A passage.` are the tool's drawing.

## Player verbs

Add `--brief` to any verb to print only what changed, or `--full` to print everything when brief is your slot's default. `look` prints in full unless you pass `--brief` yourself.

### new

Starts a game. See "Start a game". `new '<party json>' <seed>` or `new --party <file.json> <seed>`; `--adventure <file>` picks the adventure and the slot remembers it; `--seed <n>` is another way to give the game seed; `--brief` makes brief the slot's default.

### look

Prints the scene with the map. `look --map-features` adds every feature on the level's map.

```sh
node tools/play.mjs mill-a look
node tools/play.mjs mill-a look --brief
```

### map

Prints the party's map alone, with the same area numbers and the same `..` and `::` cells as `look`.

### do

Sends one play command and prints the lines it produced, then the scene. A refused command prints the reason in words, the server's code, and what to do next. A command the game accepts but that prints nothing says so. A command that is missing a required field is refused in words, naming the fields (`The command parley needs character_id.`), and `help <command_type>` lists them. A referee command is refused here, because you send those under the referee's hat with `ref do`.

```sh
node tools/play.mjs mill-a do '{"command_type":"enter_dungeon","dungeon_id":"cellar"}'
node tools/play.mjs mill-a do '{"command_type":"open_door","direction":"east"}'
node tools/play.mjs mill-a do '{"command_type":"take_treasure","feature_id":"feature:abc123"}'
node tools/play.mjs mill-a do '{"command_type":"rest","kind":"night"}'
```

Where a command needs an id, the scene prints it: a feature's handle on its `You see:` line, a door's direction on the exits line, a monster group's id and its members' ids in the encounter lines, a character's id in the party lines, and a spell's id with its mode keys under `Spells:`.

### go

Walks over cells the party has already seen, along open edges and open doors, and stops at anything new, saying why. Give a cell or a list of directions. `go` with directions walks exactly those steps.

The route rule for `go <x>,<y>`: the route is the shortest path over cells the party has walked. A cell the party has seen and never walked is crossed only as the last leg, the cells after the last walked cell on the route, which must end at the destination, and the walk prints `Route: the last leg crosses N cells ...` when it does. When no route of walked cells leads to a start for such a last leg (the destination is a walked cell behind an unwalked one, or the party stands on unwalked cells), `go` takes the known path with the fewest unwalked cells and stops before the first of them, saying why and naming the cell: `Stopped before (12, 8) after N steps: no route over cells the party has walked leads to (3, 2), and the way on goes over (12, 8), a cell the party has seen and never walked.` If the party's first step would be onto such a cell, it doesn't move. To cross the cell anyway, step onto it with `go` and a direction or `do` with `move_party`. "Walked" means a cell the party has stood on since the slot began, from the slot's map memory (`map-memory.json`), so cells the party was placed on by a referee command count as walked.

```sh
node tools/play.mjs mill-a go 4,1
node tools/play.mjs mill-a go n n e e
node tools/play.mjs mill-a go 3e
```

`go` stops when an encounter opens or a battle starts, when the party enters an area or sees a feature or journal entry for the first time, when a trap or a door event happens, when hit points change, when the light is nearly spent or goes out, when there is a way up or down on the cell, when a line goes to the referee's screen, and when a step is refused. It never crosses a passage. A door the party passed through swings shut behind it. When the way lies through a shut door that the party has opened before (or walked through while it was open), `go` sends `open_door`, says `Opened the door west of (2, 1), which had swung shut.`, and walks on; if the door won't open, it stops and says so. A shut door the party has seen and never opened is not reopened: `go` stops before it, without moving if it is the first step, and says `the door north of (9, 3) has never been opened by the party, so go doesn't open it`, with the commands that listen at it or open it. A route to a cell goes through a shut door the party has opened, and goes through one it never opened only when no other way leads on, and then stops at it. Pass `--stop-at-doors` to stop at every shut door, opened before or not. What counts as opened comes from the slot's map memory (`map-memory.json`, `doors`), which the tool fills from the `door` events of accepted commands (`exploration.door.opened`, `exploration.door.forced`) and from a step through an open door. The game itself doesn't remember it: the player view's door edge says only whether the door is open now. A slot made before this was kept starts from the `open_door` and `force_door` commands in its log, so a door that `go` opened or the party walked through before then counts as never opened, and `go` stops at it once. A door a referee opened with `set_door_state` doesn't count. A door that swung shut behind the party is listed by its side and cell at the end of the walk, and doesn't stop it. A nearly spent light stops a walk once for each game turn, not once for each step. A `go` over five cells is five steps and one command in the log.

### battle

Plays one battle round for the party from short orders. See "Battle orders". It never plays more than one round, so you decide again after every round.

### light

Tries to light a torch or lantern until it catches, up to ten attempts, and stops as soon as a light burns. It refuses when a light already burns, because lighting another uses a second torch or flask. Pass `--force` to light one anyway: the first light keeps burning, so two burn together, and `light --force` says so after the new one catches, naming the carrier of the earlier light and its time left (from the game's list of effects, because the events say nothing about it). It picks the character who carries a tinder box, or name one; add `torch` or `lantern` to choose the source.

```sh
node tools/play.mjs mill-a light
node tools/play.mjs mill-a light Pip lantern --tries 5
```

### prepare

Rests the party a night, then prepares spells for every caster. `prepare` fills every slot the server says the caster has, one `prepare_spells` command for each caster, so the second slot of a level 2 caster is filled in the same night. For each spell level that has slots, the spells come from the party file's `spells`, in order, that the server offers at that level, and repeat when the list is shorter than the slots: `"spells": ["sleep"]` fills two slots with `sleep`. A caster with no listed spell at a level gets the first spell the server offers for it, from `preparable_spells`, so a cleric needs no list; a spell level with a slot and no spell offered is named and its slot stays empty. It prints each caster's spells and then the game clock. A night's rest is 48 turns and each preparing takes more, so the clock can read 09:00 or later by the time the party leaves town, and the town list below shows the arrival hour. It does nothing when every caster's slots are already filled as it would fill them, so a second run doesn't spend another night. `--no-rest` skips the rest, and `--force` prepares again.

```sh
node tools/play.mjs mill-a prepare
```

### sheet

Prints each character's full sheet, pack, purse, valuables, spell book, and the mode key each memorized spell takes. `sheet Pip` prints one character.

### journal

Prints the whole journal with the game time of each entry.

### help

`help` lists the commands the server accepts now with the fields each needs, from the server's own descriptions. A `*` marks a required field. It also lists every memorized spell with its mode keys and what each mode takes as a target, and the referee commands the server accepts. `help <command_type>` gives one command's fields, an example body, and the nested types. `help <command_type> <field>` gives one field in full. `help --all` lists every play command by the mode it is legal in, with no game needed. A command name that doesn't exist prints the nearest names. While a chase makes the game refuse `evade`, `help` marks it `[refused now: ...]` with the reason.

```sh
node tools/play.mjs mill-a help
node tools/play.mjs mill-a help cast_spell
node tools/play.mjs mill-a help resolve_battle_round declarations
```

### log

Prints the slot's command log. See "The log, the counts, and the ledger".

### ledger

Prints one row for each return to town, with the experience, the treasure, the coins a quest or a trigger granted (`340 granted by a quest or trigger`, a referee's own `grant_coins` or `grant_item` is left out), the coins spent, the deaths, and the quests completed, including a quest reported in town after the return.

### slots

`node tools/play.mjs slots` lists your slots with their status and command count. Set `PLAY_AGENT` to your name: slot names must start with it, and `slots`, and every message that names slots, show only the ones that do. With `PLAY_AGENT` unset, `slots` lists all of them.

### brief

`brief on` makes brief the default for the slot. `brief off` turns it back. `brief` alone says which it is.

### fork

`fork <new-slot>` copies the game as it stands, with its log and notes, into a new slot. The dice continue from the same state, so the same commands give the same rolls and a different choice branches from here. Use it to test one decision twice without risking the party.

```sh
node tools/play.mjs mill-a fork mill-a-retreat
```

### end

Deletes the game from the server and marks the slot ended. The log, the ledger, and the notes stay readable.

## Battle orders

`battle` takes a default order for everyone who has to declare, and exceptions by name. It declares the round for the party, sends it, and prints the round.

```sh
node tools/play.mjs mill-a battle "attack g1"
node tools/play.mjs mill-a battle "attack g1 close" Pip="cast sleep hd_budget g1" Moss=hold
node tools/play.mjs mill-a battle front="attack g1" back="throw oil_flask g1"
node tools/play.mjs mill-a battle "hold" Wren="withdraw swap Moss"
node tools/play.mjs mill-a battle "attack g1" --dry
```

- A bare order is the default. `name=order` names one character, by name (a name with spaces works, quoted as the shell needs), by id, or by 1-based marching-order number (`2` is the second character in the `Party:` list). An order that names nobody is refused before anything is sent, and the refusal lists the party, so an order is never dropped silently. `front=order` names the members in melee reach of the group and `back=order` names the others. A named character beats `front` and `back`, which beat the default.
- Quote an order that has spaces.
- A character who has to declare and has no order holds, and the output says so. A character who can't declare (dead, or unable to act) is skipped, and the output says so.
- A group is `g1`, `1`, `group-0001`, or its label (`goblins`). With one group left, you can leave the group out.
- Before it sends anything, `battle` prints each declaration in words with its target, so you see every target. After the round it prints every roll the game made (attacks with the roll, the modifier, the number needed, and the armour class), every change in hit points, and whether the battle goes on.
- `--dry` asks the server whether it would accept the orders and plays nothing.
- One member's order never sinks the round. Before it sends, `battle` asks the server about every order. An attack that is too far away becomes an advance on the same group for that member, and any other order the game would refuse becomes a hold. Every replacement is printed as a note that gives the reason, and the order list marks the member `[substituted]`. The call still plays at most one round. Pass `--strict` to refuse the round instead: nothing is played, the refusal names the character and the reason, and you change the orders and send again. A round the server still refuses after the replacements is refused the same way.

| Order | Declares |
| --- | --- |
| `attack [group] [close] [with <weapon>] [backstab]` | Strike or shoot. `close` moves up first. A character in the back rank needs a missile weapon named with `with`. |
| `close [group]` | The same as `attack ... close`. |
| `advance [group]` | Move toward the group without attacking. |
| `hold` | Do nothing this round. |
| `retreat` | Fall back. The whole party must retreat to leave the battle, and then a chase begins. |
| `withdraw [swap <member>]` | Fighting withdrawal, optionally trading places with another member. |
| `turn` | Present a holy symbol to turn undead. |
| `throw <item> [group]` | Throw a splash weapon, such as `oil_flask` or `holy_water`. |
| `use <item> [target ...]` | Use a magic item by its item id. |
| `cast <spell> [mode] [target ...] [reversed]` | Cast a memorized spell. Name the mode when the spell has more than one. A target is a group (`g1`), a monster id (`monster-0002` or `m2`), or a party member. |
| `hide` | Hide, for a class that can. |
| `{"action": ...}` | A raw declaration, for anything else. `help resolve_battle_round declarations` lists the fields. |

The spell ids and mode keys are under `Spells:` in the scene and in `help`. When a spell fires one missile for each target, such as a missile spell, one target is repeated for every missile.

## Referee verbs

Use these only at the moments a referee at a table would act. Every use counts in the log as one referee-hat occasion with the commands it sent. `--no-referee` (or `$PLAY_NO_REFEREE`) refuses every `ref` verb, for a session where an agent must stay on the players' side.

A line on the referee's screen that holds a "stop reading here" marker is cut at the start of the sentence that holds it, so a referee who only needs the first part isn't handed the rest. Pass `--all` to read the whole line.

### ref view

Prints the referee's view: the flags, the notes count, and the key for the area the party stands in. The key lists what the players read, what is there, what is hidden, what each feature holds, and what the referee is told to do. In town it prints the hooks, which is what the bxvtt referee panel shows there, and the first hook says how to begin play. It then says how many rules can start from town and doesn't print them, because they can hold a part's secrets. `ref view --all` lists them.

- `ref view --level` prints the whole key for the party's level, with its guidance and a referee map of every cell. It holds every secret of the level, so use it only when a ruling needs it.
- `ref view --level 2` prints level 2 of the party's part. `ref view --all-levels` prints every level. `--dungeon <id>` picks another part.
- `ref view` prints the key of the party's own area and of any feature on the party's cell, and nothing from another area. When a feature marked on the map (`Marked on your map nearby`) is within one step of the party outside its area, `ref view` counts those features and says that `--near` shows them. `ref view --near` prints the key of each such feature under the label `Next to the party`, and the key of the area that holds it, which can hold the next room's secrets. A prompt filed on a one-cell area beside a room is invisible from the room without it. Features marked up to five steps away are listed by cell, with no key, and `ref view --cell <x>,<y>` prints the key for any cell the party has seen (an error for a cell it hasn't).
- From town, or from a party that has died, `ref view --dungeon <id> --level <n>` prints that level, and `ref view --dungeon <id> --cell <x>,<y>` prints one cell's key. Without `--dungeon` in town it says which part to name. An option the verb ignores is an error.
- While an encounter is open, `ref view` also shows the monsters of that encounter as the referee sees them, and no others.

### ref log

Prints the lines that went to the referee's screen alone and that you haven't read yet. `ref log --prompts` prints only the ones that tell the referee something to do, and leaves out the dice behind the players' own rolls, the effects of the game's own bookkeeping, and the monsters' hit points. Use it for a `ruling` or `stuck` look, and the full log for an `audit`. A `do`, `go`, `battle`, or `light` that produced such lines tells you how many, without printing them, and how many of them ask the referee to do something: `(3 new lines on the referee's screen only: nothing for a referee to do. They report what the game has already done.)` when none does, and `...; 1 asks the referee to do something. Read it under the referee's hat with: ref log --prompts` when one does. A trigger's line asks when its text has an instruction in it, such as `set the flag ...`, `start the fight ...`, or `describe ...` (a clause that starts with an instruction verb, with `you`, or with `the referee`), by the adventure text's own style; a line about something the game did (`the game sets ...`, `the players read ...`) and a note on why a line exists do not. Only a trigger's authored text can ask. Every other referee-only line is the game reporting its own work (dice, the targets a spell chose, hit points, effects, flags, trap and door states, spawns), whatever its type, so a type the tool doesn't know asks nothing. The rule reads wording, so a trigger written another way can be missed: `ref log --prompts` prints every line. `ref log -n 10` prints the last ten again. `ref log --all` prints lines without the cut.

### ref flag

`ref flag <key> <value>` sets a flag, a named switch the adventure's rules read. A whole number or `true` or `false` is sent as that type, and anything else as text. Pass `--string` to force text.

```sh
node tools/play.mjs mill-a ref flag cellar.lamp lit
```

### ref do

`ref do '<command json>'` sends any command the server accepts from a referee. `help` lists them.

```sh
node tools/play.mjs mill-a ref do '{"command_type":"end_encounter","outcome":"departed","resolve_area":true}'
node tools/play.mjs mill-a ref do '{"command_type":"remove_coins","character_id":"character-0001","coins":{"pp":0,"gp":1,"ep":0,"sp":0,"cp":0}}'
```

### ref note and ref notes

`ref note <text>` records a note in the game's own log and in the slot. Open every use of the referee's hat with one, so the log can class it. `ref notes` lists the notes so far.

```sh
node tools/play.mjs mill-a ref note "ruling: the rat is asleep; I roll 1d6 and it wakes on a 1"
```

### ref story

Prints every quest and every rule the referee is told about, with the referee's text. It spoils the adventure. `ref story --site <part>` limits it to one part: the quests and triggers that name the part (its id, or a flag key that starts `<part>.`), and every quest and trigger that shares a flag key or a quest with one of those, such as the triggers that count toward a quest and the quest itself. A flag two parts share pulls both parts in. A consequence prints as the game applies it: `increment_flag cellar.rats +1`, `set_flag key=value`.

### ref roll

`ref roll 1d6 2d6+1` rolls dice through the game, so each roll is seeded and logged.

### ref recruit

`ref recruit '<party entry json>'` makes a character from the same entry that `new` reads and adds it to the party. Use it to replace the dead or to hire a retainer, as a table would.

## The log, the counts, and the ledger

The log records a command after the server accepts it. A refused command is kept in a separate file and counted apart, so the log holds only what the game accepted. Each entry carries:

- its number, and the game clock after it;
- the part and the area the command was given in, and the cell;
- the command type, with a class (`walk`, `act`, or `upkeep`) and a kind (`moving`, `acting`, `fighting`, `town`, or `referee`);
- the cells entered (`go` over five cells is one entry with five cells);
- whether the command printed text the players hadn't read before in this slot: an area description, a feature line, or a journal entry;
- whether an encounter opened, whether the feed held anything besides movement and upkeep, the deaths, and hit points before and after;
- whether it was given as the referee, with the commands sent.

The classes follow the measurement file of the playtest skill. Walk is moving, turning, stairs, and travel. Act is doors, listening, searching, treasure, encounter commands, battle rounds, casting, and using an item. Upkeep is lighting, resting, equipping, giving, dropping, reordering, buying, and preparing spells.

`log` prints one line for each entry and the header. `log -n 20` prints the last twenty. `log --json` prints the header, every entry, and every refused command for a script. `log --counts` prints these totals for each part and for town, under these names: Commands, Steps, Walk, act, upkeep, New-text commands, Longest empty run, Encounters opened, Fights (with their rounds), Deaths, Wounded to 1, Hat occasions (by the reason the opening `ref note` starts with: `start`, `key`, `stuck`, `ruling`, `voice`, `audit`), Referee load per 100 commands (`stuck`, `ruling`, and `voice` only, so `start`, `key`, and `audit` stay out of it), and Refusals. The log can't see your decision rows, so its longest empty run ignores them. `--counts` also prints, for each part:

- the commands to the first encounter or new text, counted from the first command given at that part (so a part whose first command printed something new reads 1);
- how each encounter ended, from the game's own outcome: `fought` (the monsters were beaten), `evaded` (the party got away, or escaped a chase), `turned` (undead were driven off), or `closed by the referee` with the outcome the referee gave (`parley` or `departed`), and `still open` for one that has not ended;
- the rounds in each fight, as the number of battle rounds the game resolved in it;
- the refusals given at that part, besides the slot's total.

Each count has one definition, so they reconcile:

- **Encounters opened** counts every `encounter started` event, whether a step opened it or the referee spawned it. It is the same number as the endings below plus `still open`.
- **How encounters ended** counts every `encounter ended` event by the game's outcome, whoever sent the command that ended it.
- **Fights** counts the battle rounds of one encounter as one fight. A chase that interrupts a battle (the party retreats and the game goes back to an encounter) doesn't end it, so the rounds before and after the chase are one fight, shown as `5 with a chase`. A fight ends when its encounter ends, when the party leaves it, or when another encounter opens. The game restarts its own round numbers after a chase, which is why the log counts rounds, not the game's numbers.
- **Longest empty run** doesn't count opening, closing, or reopening a door as a feed line, so a run of walking through known doors isn't broken by them. A trap, a journal entry, or a new area description does break it.

Two endings can't be told apart from the events, so the tool doesn't count them. The game ends a talk only through the referee's `end_encounter`, so `talked` appears as a closing by the referee with the outcome `parley`, whatever the table said. And no event marks an encounter that was waited out. Count those by hand from your notes, and count decisions, discoveries, and death tags by hand too, as the measurement file says. A hat occasion is a run of referee verbs with no player command between them, and `log` and `log --counts` count it the same way.

`ledger` prints one row for each return to town: the return's number and the command it came at, the game day and hour, the parts visited, experience for each survivor (with the monster and treasure parts), the treasure brought home in gold pieces, the coins spent in town (including a fee the referee took), the deaths, the quests completed, the commands since the last return, and the referee actions since the last return. A return the referee makes by placing the party in town counts too.

## Slots on disk

Each slot is a directory, `.build/play/<slot>/`, under the workspace. Nothing is shared between slots.

| File | Holds |
| --- | --- |
| `slot.json` | The session id, the adventure file and its hash, the versions, the seeds, the party, the brief default, and the status. |
| `adventure.json` | The copy of the adventure the game started with. |
| `log.jsonl` | The command log. |
| `refused.jsonl` | The refused commands. |
| `setup.jsonl` | What `new` did to the party before play began: the experience awards that raise a character to a `level`. Never counted as commands or referee occasions. |
| `referee-log.jsonl` | Every line that went to the referee's screen alone. |
| `notes.jsonl` | The referee's notes. |
| `seen.json`, `last-scene.json` | What the players have read, and what the last scene printed, for new-text counts and brief mode. |

Don't edit these files by hand.

## Feed text

The feed is the list of lines a command produces. With `--bxvtt <checkout>` or `$BXVTT_DIR`, the lines come from bxvtt's own text module, so you read what a bxvtt player reads. That module is TypeScript, which plain Node can't load, so the tool runs it through the `tsx` that the checkout already has in `node_modules/.bin`. Nothing is installed in the workspace. If the checkout isn't there, or has no `tsx`, the tool stops before it sends a command and says what to do. `new` records which feed you used.

Without the option, a plain renderer in the tool writes one line for each event from the event's own fields, with names in place of ids. Its wording differs from bxvtt's. The two read the same events, so the facts are the same. For the events that matter most it follows bxvtt 0.9.0's text module: a taken item reads `Brenna takes a silver comb set with river pearls.` (a valuable by the phrase the server states for it, an item by its name, coins by denomination, `buys` for a purchase, `receives` for a grant); a sprung trap `A trap springs on Brenna. (Trap: Entrance hall (2).)`, or `A trap springs on the party.` when the saves, damage, or conditions that follow it in the same result fall on more than one member (the event names only the member who set it off, even when the trap hits everyone, and has no field for whom it hits, so the tool reads the events after it; bxvtt says `on <member>` either way); a condition `Brenna falls ill with disease.`, `Brenna is cured of disease.`; and damage `Brenna takes 8 damage from hellhound (dice 1, 6, 1; damage type fire).` The server sends no event that says a monster breathed. A breath is a saving throw versus breath for each member and a `damage_dealt` event whose `attacker_id` is the monster and whose `keys` hold the element, so the line names the monster and the element and the saving throw line names the breath. The party lines and `Hit points`/`Condition` lines show a condition a character has several times once with its count (`diseased x3`), and the `Effects:` line says them in words, one clause for each character (`Effects: Brenna: trap diseased x2; Tam: trap diseased.`). `sheet` shows a valuable as its name with the phrase the feed uses for it, so the two can be matched.

## Options and environment

| Option | Meaning |
| --- | --- |
| `--url <address>` | The bxapi server. Else `$BXAPI_URL`, else `bxapi_url` in `workspace.json`, else `http://127.0.0.1:8651` with a warning. |
| `--bxvtt <checkout>` | Read feed text from bxvtt. Else `$BXVTT_DIR`. |
| `--adventure <file>` | The adventure for `new`. Else `$PLAY_ADVENTURE`, else the workspace's only `.json` file. |
| `--brief`, `--full` | Print what changed, or everything, for this call. |
| `--strict` | For `battle`: refuse the round when an order can't be carried out, rather than replacing it. |
| `--no-rest` | For `prepare`: skip the night's rest. |
| `--no-referee` | Refuse every `ref` verb. Also `$PLAY_NO_REFEREE`. |
| `--stop-at-doors` | For `go`: stop at every shut door, including one the party opened before. |
| `--prompts` | For `ref log`: only what a referee is told to do. |
| `--cell <x>,<y>` | For `ref view`: the key for one cell the party has seen. |
| `--near` | For `ref view`: also the keys of features one step away in another area, and of the areas that hold them. |
| `PLAY_AGENT` (environment) | Your name. Slot names start with it, and `slots` lists only those. |
| `-n <count>`, `--all`, `--counts`, `--json` | For `log`, `ref log`, `ref view`, and `help`, as described under each verb. |
| `--root <dir>` | The workspace root, for tests. Else `$PLAY_ROOT`, else the parent of `tools/`. |

## What no command does

Brought up to date at bxapi 0.10.0 (engine 2.18.0) from `ref/catalogs/commands.json`, which lists every command with its mode and its summary. `help` lists what the server accepts today, so check it when the version changes. The referee commands at 0.10.0 are:

- Party and goods: `grant_item`, `grant_coins`, `remove_item`, `remove_coins`, `add_member`, `remove_member`, `set_carrying_treasure`, `identify_item`.
- Hit points and conditions: `damage_member` (an amount of 1 to 1,000, optionally an element and whether a kill destroys what the member carried), `heal_member` (1 to 1,000 hit points), `set_member_condition` (a condition, optionally for a number of rounds), `clear_member_condition`. They apply to a party member, in any mode, and `damage_member` is for a ruling that the engine doesn't model. `award_xp` gives one character experience, scaled by the character's prime requisite, and raises one level at once when the total reaches the next level.
- Encounters: `spawn_monsters`, `spawn_npc_party`, `end_encounter` (with `resolve_area` to clear the area for good), `resolve_area`.
- The map: `set_door_state`, `set_trap_state` (arm, disarm, or spring a room trap or a treasure trap), `set_hidden_state` (find or hide a cache or a hidden transition), `place_party`.
- Story and clock: `set_flag`, `increment_flag`, `mark_trigger_fired`, `add_journal_entry`, `record_note`, `activate_quest`, `reveal_objective`, `complete_objective`, `complete_quest`, `advance_time`, `roll_dice`.

What still has no command:

- No referee command deals damage to a monster, sets a monster's hit points, or changes the stance of a group that is already in an encounter (`spawn_monsters` takes a `stance` only when it creates a group). A ruling about a monster's hurt is a note.
- No referee command sets a party member's hit points to a number: use `damage_member` or `heal_member` for the difference.
- `end_encounter` without `resolve_area` leaves the area's creatures to return at the party's next step inside the area. With `resolve_area` set, they are gone for good.
- Playtesters at bxapi 0.4.0 reported that a full retreat starts a chase, that `wait` resolves each chase round, and that only the referee's `end_encounter` closed a chase that ran long. That has not been rechecked at 0.10.0.

## The self-test

`node tools/play.mjs --self-test` runs the tool's own tests. The scene tests use invented adventures and canned views, so they need no server. They check that a feature behind a wall or a closed door is never listed, that one around a corner is, that a feature of a multi-cell area is listed from every cell of the area, that a passage is never printed as open and never crossed, and that nothing is labelled as seen now. The order, ledger, log, brief, slot, and renderer tests need no server either.

The fix tests (route of `go`, `map` numbers, `prepare`, setup awards for a `level`, feed wording, effects, distances, `turn_undead` in `help`, the referee cue, `light --force`, `--near`) need no server. The online test plays a tiny invented adventure from party creation to a return to town, and says `skip` when no server answers at `--url` or `$BXAPI_URL`. The bxvtt test runs only when `--bxvtt` or `$BXVTT_DIR` names a checkout. Run the self-test before a round of play, and again after you patch the tool.
