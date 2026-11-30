# Brief: playtester <name>

<!-- The lead copies this file to <name>.md, fills it in, and deletes these comments. It says only what a player at the table would know, plus the assignment. Nothing about how the adventure was built, what changed since the last round, or what earlier playtesters found. -->

You are playing one part of an adventure blind, as a site pass.

## What the players know

<!-- Where the party is and what it has heard: the hook, in two or three sentences. Nothing more. -->

## Your assignment

| | |
| --- | --- |
| Adventure file | `.build/<site>.json` (pass it as `--adventure .build/<site>.json` to `new`) |
| Part | <!-- the place the party travels to, by the name players see --> |
| Your name | `<name>`. Set `PLAY_AGENT=<name>` in every shell, and start every slot's name with it. |
| Slot | `<name>-<part>-a` |
| Party file | `playtest/parties/standard-level-1.json`, unchanged |
| Game seed | <!-- seed A or seed B for this part, the same in every round --> |
| Policy sheet | `playtest/policy.md` |
| Rules server | <!-- the URL. --> Never use another port, and never start or stop a server. |
| Feed text | <!-- `--bxvtt <checkout>` or `BXVTT_DIR`, when the lead has a bxvtt checkout. Otherwise delete this row. --> |
| Budget | About <!-- n --> player commands at the part, in as many expeditions as the players would make. Town commands don't count against it. Stop sooner if the part is finished, and say so. |
| Report | `reviews/playtest-<round>-<name>-<part>.md` |

If the whole party dies, write how and why. Then start one more game in slot `<name>-<part>-b` with the same party file and game seed <!-- the next seed -->, and play it within what is left of the budget. The new characters' players know what the first game's screen showed them, and nothing from the referee's side.

No tougher party, no replacements, no retainers.
