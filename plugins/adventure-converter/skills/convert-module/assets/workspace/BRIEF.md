# Team brief: __NAME__

<!-- The lead fills in every section marked "Lead:" at the survey and corrects this file after the pilot. Builders, reviewers, and the content designer read it before they work. Playtesters never read it: their briefs are in playtest/briefs/. Delete these comments when the brief is ready. -->

We are converting a published module into one adventure document in the osrlib adventure format, which runs under B/X rules in bxvtt and other osrlib apps. The result has to carry as much of the module as the format can hold, and it has to be fun to play.

<!-- Lead: two or three sentences on the module. What it is, how long, the rule system it was written for, the kind of play it expects. -->

The module is someone's commercial product. Everything we write from it stays in this workspace. Never copy any of it into a repository, an issue, a message to another project, or a web search.

## What you read first

| Path | What it is |
| --- | --- |
| `DECISIONS.md` | The lead's rulings. Where it differs from this brief or from a skill, it wins. Read it again at the start of each round. |
| `ref/module-text.txt` | The module as text, with a marker at each page. Text loses columns, tables, and typography, so never treat it as the whole module. |
| `ref/pages/`, `ref/crops/` | Every page as an image, and each map cropped to its own file. Read the images for your part. |
| `ref/RULE-SYSTEM.md` | How this module's numbers are restated in B/X terms: armour class, hit dice, saves, treasure, the monster and item mapping. Follow it, and tell the lead when it has no answer. |
| `ref/catalogs/` | Every built-in monster, magic item, piece of equipment, and spell, with the engine's version. Use a built-in id wherever the module's creature or item is one of these. |
| `ref/probes.txt` | Which engine behaviours hold on this server. An entry marked "changed" overrides the skill's reference. |
| `src/__SLUG__/shared.mjs` | The helpers and the ids that several parts share. Read its first section, "This run's settings", which holds what the lead decided for this module. Look the helpers up in `tools/README.md` as you need them. |
| `src/__SLUG__/sites/example.mjs` | A small working site that uses most helpers. Copy its shape, not its content. It stays in the workspace as a model after it leaves the adventure, and `node tools/build.mjs --site example` still builds it. |
| `tools/README.md` | Every command you run. |
| Your skill | The procedure for your role. If it isn't loaded, ask the lead for its path. |

## Rules for working here

- Edit only the files your message names, your account in `notes/`, and files under `scratch/<your name>/`. Don't edit `shared.mjs`, `index.mjs`, anything in `tools/`, or another agent's file. When you need a change in one of those, describe it in your report.
- Run no git command that changes anything.
- The only server you talk to is <!-- Lead: the URL -->. Never send a request to another port, and never start, stop, or restart a process.
- End only the games you started, with `node tools/play.mjs <slot> end`. Never delete a game or an uploaded adventure by its name or from a listing of the server: other agents' games have the same adventure's name as yours.
- Run the checker only through `tools/heavy.sh`, and only when a build validates. A validate call, a build, a text dump, and a play session are light and need no lock.
- A defect you find while you work is yours to handle. Fix it if it is in your own file. Otherwise report it with where it is, how to reproduce it, and the fix you propose.

## Build, check, and play

Run everything from the workspace root. Replace `<site>` with your source file's name without `.mjs`.

```sh
node tools/build.mjs --site <site> --maps
tools/heavy.sh node tools/check.mjs .build/<site>.json --no-maps
node tools/dump-text.mjs .build/<site>.json players
node tools/play.mjs <slot> new --party playtest/parties/<party>.json <seed> --adventure .build/<site>.json
```

The build validates against the server and runs the lint. Fix a lint finding in your source. Switch one off only as `tools/README.md` describes, with the reason.

## The parts

<!-- Lead: the table from RUN.md. Part, kind, the module's pages, source file, builder. -->

## What crosses parts

<!-- Lead: creatures, items, people, and facts that appear in more than one part, with the id in shared.mjs for each and the part that owns it. Flags one part sets and another reads. -->

## Fidelity, changes, and additions

<!-- Lead: from the owner's answers. The defaults follow. Edit them to match what the owner said. -->

1. Every keyed location of your part is an area. Every monster the module places is in the adventure with the module's count. Every treasure the module places is in a cache, converted as `ref/RULE-SYSTEM.md` says.
2. Don't invent content the module doesn't have: no extra monsters, treasure, traps, keyed rooms, or rewards. You will have to invent some scenery to make a playable place. Keep it plain and list it.
3. You may add a plain physical detail where it lets players discover a fact the module states or plainly implies. It adds no treasure, monster, or mechanic, and it isn't handed over on walking in. List every one in your account.
4. When the module states something the game can't run, don't drop it. Use a pattern from the skills (a referee flag, a roll made at build time, a trigger that brings a creature in, a referee prompt) or keep it as referee text, and record which in your account.
5. When the module as written isn't playable or isn't fun, change it for play, keep what the module says in the referee's text, and record the change in your account with the reason.
6. Where the module says the party is hired and names no fee, use these and mark them as the conversion's: <!-- Lead: the default fees by kind of patron -->.

## The party and the referee

- The adventure is for <!-- Lead: the party, such as six characters of levels 1 to 3 -->. Where that differs from the module's party, the rule-system sheet has already scaled the danger to it, once, by the SRD's rules. Build to the sheet. Never lower a number because characters died in your own play or in a playtest: a danger is fair when the players could have known and could have chosen, so build the warning and the way round.
- It assumes <!-- Lead: playable solo, a light referee, or a full referee -->. Wherever the game needs the referee, give the referee a prompt at that spot and moment.
- The app is <!-- Lead: bxvtt and its version, or another app -->. What each field shows to whom is in `who-reads-what.md` in the `adventure-format` skill.

## Travel

<!-- Lead: travel time in turns from the home base to each part, with the module's statement or "the lead's estimate" beside each, and the hour at which a party that leaves at 06:00 arrives. A turn is ten minutes of the game's clock, so an hour is 6 turns and a day is 144. "A day's travel" is 144 turns, the march and the night's camp, so a party that leaves at dawn arrives at dawn. Use the hours walked only when the module says the party arrives the same day. A party that arrives at night by accident meets the part's night content on its first visit. The clock starts at midnight, and the campaign layer's start of play moves it to dawn. -->

## Your report

End each round with a report in this shape:

1. What you built or changed: areas, encounters, caches, triggers, quests, with counts from the built document.
2. The checker's summary lines and any notes it printed.
3. What you saw when you played your part as a player.
4. Every addition and every change for play in this round.
5. Every flag you defined or changed.
6. Defects or limits you found in the helpers, the tools, the engine, or the format, with the fix you propose.
7. Anything in this brief, in `DECISIONS.md`, or in a skill that turned out to be wrong.
