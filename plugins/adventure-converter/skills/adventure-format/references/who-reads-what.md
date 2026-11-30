# Who reads what

Read this before you write any string into an adventure, and again before you review one. It says, for each text field of the format, who sees it, when, and in what form. Put a sentence in the wrong field and a player reads a secret, or a referee never reads an instruction.

Contents:

- [Two questions for every string](#two-questions-for-every-string)
- [The fields, one by one](#the-fields-one-by-one)
- [How bxvtt names flags and triggers](#how-bxvtt-names-flags-and-triggers)
- [Text is never read alone](#text-is-never-read-alone)
- [What follows for an author](#what-follows-for-an-author)
- [The solo player who holds the referee's panel](#the-solo-player-who-holds-the-referees-panel)
- [How to check this yourself](#how-to-check-this-yourself)

Every fact about an app here was first observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. On 2026-11-29 a run at osrlib 2.18.0 and bxvtt 0.9.0 rechecked the quest, journal, trap, service-line, and feature rows against the bxvtt 0.9.0 source and corrected them: those rows say 0.9.0. A row that still says 0.7.0 was not rechecked. Test a fact before you rely on it at a later version. The app's source is the authority on what a player reads: [How to check this yourself](#how-to-check-this-yourself) lists the files, and a row this page lacks is found by searching `packages/shared/src/text/events.ts` for the engine's event type.

At the start of play in town, with no click, bxvtt 0.9.0 shows the town panel: the town's description, each active quest's name and current objective only, and the last three journal lines (`features/town/Glance.tsx`). Everything else (the quest's offer, older journal lines) is behind a click.

## Two questions for every string

1. **What does the format mean by this field?** The engine decides this. It puts each string on an event with player or referee visibility, in the player view, or nowhere. Every app that reads the format inherits it.
2. **What does this app do with it?** An app can show less than the format allows, show it late, or reshape it. bxvtt 0.7.0 does all three in places.

Write to the first answer, then check the second. A string that is safe by the format's meaning is safe in every app. A string that is safe only because one app hides it is a leak in the next app.

## The fields, one by one

"Players" means every player at the table. "Referee" means a table member with the referee role, on the referee's panel.

### The adventure and the town

| Field | The format's meaning | In bxvtt 0.7.0 |
| --- | --- | --- |
| Adventure `name` | Public. | Players: the top of the Journal and the town screen. |
| Adventure `description` | Public. | Players: the top of the Journal, at all times. The referee: the lobby's adventure list. |
| `hooks` | Public. The engine lists them with the adventure's public information. | The referee only: the lobby's adventure list, and the Now tab while the party is in town. Players never see them (checked at 0.9.0). `dump-text.mjs` labels them so. |
| `party` (recommended levels and size) | Public. | The referee, in the lobby. |
| Town `name` | In the player view. | Players, as a heading and inside sentences the app writes, such as "The party returns to Saltmarket." |
| Town `description` | In the player view. | Players: the first page of the town screen and the top of the Journal. |
| Town `services` | In the player view. The engine doesn't read them. | Players, as a list. In 0.9.0 each whole line decides which part of the town screen it opens, and a part no line reaches is hidden: see [Text is never read alone](#text-is-never-read-alone). |
| Town `healing_prices` | In the player view as prices. | Players, at the temple. |
| Town `travel_turns` | The clock moves by this many turns on each trip. | Players see the list of places to travel to, by dungeon `name`. |

The format has no field for rumours, town events, or non-player characters. [The campaign layer](../../build-adventure/references/campaign-layer.md) says how to carry them.

### Dungeons, levels, areas, and features

| Field | The format's meaning | In bxvtt 0.7.0 |
| --- | --- | --- |
| Dungeon `name` | In the player view. | Players: the travel list and the feed ("The party enters the Mill, level 1."). |
| Level `guidance` | Never sent to players. Written for a narrator. | The referee: the Now tab while the party is on that level, and the Key tab. One block with line breaks dropped (bxvtt#95). |
| Wandering table `label` | Never sent to players. | The referee, with the table on the Now tab. |
| A wandering row's `name` | The players' label for the group when the row's monsters come from more than one family. Otherwise never sent to players. Read in the engine's `_group_labels` at osrlib 2.14.0. | Players, as the group's name in the encounter, for a mixed row. The referee, in the table, always. |
| Area `name` | In the player view once the party has been there. | Players, inside a sentence: "The party enters the cellar stair." See below. |
| Area `description` | In the player view on entry. | Players, when the party walks in. It arrives after the lines of any encounter that opens on entry, and it never changes afterwards. |
| Feature `description`, feature with no `cell` | In the player view once the party has entered the feature's area. | Players, with the area. It never changes, even after a cache is emptied. |
| Feature `description`, feature with a `cell` | In the player view once the party's light reaches that cell. Light stops at walls, shut doors, and undiscovered secret doors. | Players, often from the doorway, before the party steps in. From then on the feature stays drawn on the map at its cell, and it is listed as here whenever the party is anywhere in its area. |
| Feature `referee_notes` | Never sent to players. The engine doesn't read it. | The referee: the Now and Key tabs, with line breaks kept, and the first 120 characters in the map's tooltip. |
| A cache's `coins`, `valuables`, `item_ids`, `magic_item_ids` | Hidden until taken. | The referee sees the contents. Players see the cache by its `description` and can empty it with one command unless you hide it (osrlib-python#486). |
| A valuable's `name` and `phrase` | Shown to players when it is taken. | Players: the feed line and the pack. |
| A gate's `narrative.refusal` and `narrative.success` | On the rejection or the event the player gets. | Players, when they try the door or the way. |
| A keyed encounter's monsters, `stance`, `aware`, `hoard` | Never sent to players as authored. | The referee. Players learn of the monsters when the encounter opens. |
| A trap's effect | Hidden until found or sprung. | The referee. In 0.9.0 players read "A trap springs on {character}." with the detail "Trap: {area name}.", the area's name only once the party has entered it. The line never says what kind of trap it was, and no trigger can answer it, so the cause must be in the area's or a feature's text (`events.ts`, `sprungTrapDetail`). |

### Monsters and items you bundle

| Field | The format's meaning | In bxvtt 0.7.0 |
| --- | --- | --- |
| Monster `display_name`, `display_name_plural` | The player view's label for a group. | Players, in the encounter and in every feed line about the monster. |
| Monster `family_id`, `categories` | In the player view, so an app can tell what kind of creature it is. | Sent to the player's browser. |
| Monster `name` | For the referee and the catalog. | The referee: the monster picker and the Story tab. |
| Monster `intro`, `abilities`, statistics | Not in the player view. | The referee. |
| Item `name` | In the player view when carried. | Players: the pack and the feed. |

### Triggers

| Field | The format's meaning | In bxvtt 0.7.0 |
| --- | --- | --- |
| `narrative.fired` | A line for the referee. It goes on a referee-only event when the trigger fires. | The referee, in two places. On the Story tab under "For you", at all times, whether or not the trigger has fired. And in the feed and the Log when it fires, after "The trigger for ... fires." It is one paragraph: line breaks are dropped (bxvtt#95). |
| `narrative.journal` | A line for the players. The engine adds it to the journal when the trigger fires. | Players: the feed, printed in 0.9.0 as "Journal entry: {text}", the Journal, and the town panel's last three lines. The referee also reads it on the Story tab beforehand. It can't be removed once written. |
| `narrative.guidance` | For a narrator. No event carries it. | Nobody (bxvtt#98). Text you put here is lost, and the lint rule `narrative-guidance` fails the build. |
| `when`, `conditions`, `consequences` | Never sent to players. | The referee, as generated sentences on the Story tab. |
| The other narrative parts on a trigger | Ignored by the engine. | Nobody. |

### Quests and objectives

| Field | The format's meaning | In bxvtt 0.7.0 |
| --- | --- | --- |
| Quest `name` | In the player view once the quest is active. | Players. In 0.9.0, a quest with an activation prints the feed line "New quest: name. offer" when it starts. The town panel shows the name and the current objective only. The referee sees every quest on the Story tab from the start. |
| Quest `narrative.offer` | Shown to players at activation, and in the player view while the quest is active. | Players. In 0.9.0, on the Journal's quest card under "From {speaker}", clamped to three lines with a "Read more" button when it is over 180 characters (`journal/Quests.tsx`, `LONG_NARRATIVE = 180`), and in the "New quest" line when the quest has an activation. A quest with no activation is active from the first command and sends no activation event (probe `quest-no-activation`), so its offer is never in the feed: it is only on the card, behind a click. Put the task, the pay, and the main danger in the first 180 characters, and for a quest with no activation repeat the offer in a once-only journal line on first arrival. |
| Quest `narrative.speaker` | In the player view with the quest. | In 0.9.0, printed as "From {speaker}" above the offer on the quest card, and still not in the "New quest" feed line (bxvtt#108). Don't repeat the speaker in the offer's first sentence, which costs characters of the 180. A speaker that is a common noun reads best lower case: "From the reeve of Wickstead". Set the field: the lint rule `offer-speaker` fails a quest that has an offer and no speaker. |
| Quest `narrative.completion` | Shown to players at completion. | Players. |
| Quest `rewards` | Paid by the engine when its own rule completes the quest. Not paid when the referee completes it by hand. | The referee sees them on the Story tab, each with a Give button. |
| Objective `name` | In the player view while the quest is active, unless the objective is `hidden` and not yet revealed or completed. | Players, in the quest list. |
| Objective `narrative.offer` and `narrative.progress` | Shown at reveal and at completion. | Players. |

### Flags

A flag's key and its values are never sent to players. The event for a flag write has referee visibility. The feed tells the referee "The referee sets the mill sluice flag to "open"", with the name made from the words of the key, so choose keys that read as words: `mill.sluice`, not `m1.f3`.

### Ids

Ids are not prose, and some still reach a player's browser.

- Area ids, quest ids, and objective ids are in the player view.
- A feature's id is in the player view once its cache is emptied.
- At 0.7.0 a sprung trap's feed line printed the trap's area id as words (bxvtt#100). At 0.9.0 it prints the area's name, and only once the party has entered the area.
- A monster's id can reach the referee and some events.

Give every id a name that would be safe to read aloud: `altar_box`, not `false_bottom_with_needle`. The lint rule `machinery` fails the build on an id or a flag key in text players read.

## How bxvtt names flags and triggers

The format gives a trigger an id and a flag a key, and neither has a title. bxvtt 0.7.0 writes its own.

- **A trigger's row on the Story tab** is titled from its `when`: "The party enters the cellar stair", or "A story flag is set to "open"" (bxvtt#101). The id shows only when the referee turns on Show IDs.
- **A flag's row** shows a generated sentence and not the key. Every flag that only the referee sets reads "Setting it fires a trigger." The key shows only with Show IDs on (bxvtt#96). Tell the referee to turn Show IDs on, in the first text the referee reads.
- **An underscore in a flag value is printed as a space** (bxvtt#97). A referee who types what they read writes a value that matches nothing, and nothing reports it. Never put an underscore in a value. Use a hyphen. The lint rule `flag-underscore` fails the build.
- **A trigger that answers a flag is titled after whatever sets that flag from a real event.** If a trigger on `dungeon_entered` sets `mill.visitors` to `here`, the trigger that answers that write is titled "The party enters the Mill", and so is every other trigger on the same key in a looser form. A setter that itself answers a flag is skipped. So when the game sets a flag that the referee also sets by hand, write to it from a trigger that answers another flag.
- **The form for setting a flag** asks for a kind of value: Text, Whole number, or True or false. Text is the default, and comparison is strict, so the number 7 doesn't match the text `7`. For a numbered table, use values that can't be numbers, such as `r7`.

## Text is never read alone

Several fields are read inside a sentence or a layout that the app builds. Read your string there, not in your source file.

- **Area names.** The feed lowers the first letter and adds "the": "The party enters the collapsed pantry (4)." A name that starts with a key number reads "enters the 4. Collapsed pantry" (bxvtt#99). Put the key number after the name, in brackets. The lint rule `area-name-number` fails the build, and `node tools/dump-text.mjs` prints each area name inside that sentence. A name that is a heading or a verb phrase reads worse still.
- **Town name.** It follows "returns to" and "Nobody in". A name that starts with "The" reads "returns to The Fort".
- **Monster display names.** They follow a count or an article: "2 goblins", "a goblin". A capitalised display name that equals the monster's `name` is treated as one named creature and takes no article. In 0.9.0 the meeting line is "The party meets {company}, {distance} away.", several groups joined with commas and "and", with whether either side is surprised added (`encounterCompany`, `countedLabel`).
- **Area descriptions.** In 0.9.0 an area's description travels as the narrative of "The party enters {name}." and prints right after it, so a name and the description's first sentence are read as one run. A player's context names only areas the party has entered (`context.ts`), so an area's name is read on first entry and only afterwards serves as a label.
- **Features.** A feature with a cell enters the view once light reaches the cell. bxvtt 0.9.0 then lists it on every cell of its area (`app/here.ts`, `partyHere`). A feature with no cell is listed once the party is inside the area.
- **Monster prose.** The adventure document is referee-only (`apps/server/src/game/routes.ts`), so a bundled monster's `intro` and `abilities` prose never reach a player. A player can still open the built-in catalogue in the compendium. A clue about a monster has to be a sight.
- **Service lines.** bxvtt 0.9.0 splits each line at its first colon into a name and an offer, and matches the whole line, name and offer, to one part of its town screen by keyword lists tested in the order temple, treasure, outfitter, rest (`features/town/services.ts`, `KEYWORDS`, `ORDER`, `sectionOf`). A word of an earlier list anywhere in the line wins. Temple words include temple, shrine, healing, healer, cure, chapel, church, priest, and cleric, so "The church stores: oil and rope" is a temple line. When the town lists any readable service and none is an outfitter, the app says "Nobody in {town} sells equipment." and the party can buy no light or oil (`townListsService`, `hooks.ts`). The same holds for the temple and the treasure buyers. Name the keeper, not the institution, keep each line to one service's words, and read the lint rule `town-service-section`, which applies the app's lists.
- **Referee text.** Level guidance and a trigger's `fired` text are one paragraph. Write labelled sentences ("The night watch: ..."), not lists. Only a feature's `referee_notes` keeps line breaks.

## What follows for an author

**A secret may be written in:** a feature's `referee_notes`, a level's `guidance`, a trigger's `narrative.fired`, a cache's contents, a keyed encounter, a monster's `name` and `intro`, and a wandering table's row names.

**A secret may never be written in:** any name or description of an adventure, town, dungeon, area, or feature. A service line. A hook, because the format treats hooks as public even though bxvtt shows them only to the referee. A monster's display name or family. An item's or a valuable's name. A quest's or an objective's name, offer, progress, or completion. A journal entry. A gate's refusal or success. Any id.

Rules that follow from the tables:

1. **An area has no field for referee text.** Give a keyed area that needs notes a feature whose `description` is something the party sees there, and put the notes in that feature's `referee_notes`.
2. **Never use `narrative.guidance`.** No app in this family shows it for a trigger or a quest.
3. **Open a trigger's `fired` text with its condition.** The referee reads it before it fires. "When the party first stands on the bridge, ..." is true at both moments. "The party has crossed the bridge." is false until it fires. The lint rule `text-fired-opening` warns unless the text opens with "When", "While", "Each time", or "Set the flag".
4. **A description describes a place, not a moment.** It is shown on every later visit, after the monsters are dead and the chest is empty. Leave living creatures out of area descriptions.
5. **What the party should see from the doorway goes in a feature with a `cell`,** on a cell the party's light reaches from the doorway. The area's own description arrives after the party steps in, and after a fight has opened if the creatures attack on sight.
6. **A journal entry is permanent.** Word it so that it stays true however the event came about, and write none on a trigger that spawns: the spawn is refused while the party is in town, and the entry is still written. The lint rule `journal-and-spawn` fails the build.
7. **A trigger's own journal entry is written after the entries its consequences cause.** To make two entries read in order, use two triggers on the same event, listed in that order.
8. **A disguised monster keeps the disguise in `display_name` and `family_id`.** Tell the referee in notes what the players see it as.
9. **Set a quest's speaker, and don't repeat it in the offer.** bxvtt 0.9.0 prints "From {speaker}" above the offer (at 0.7.0 it printed no speaker, and this rule said to name the speaker in the first sentence).
10. **Name an objective so that it can be visible.** Name it by place, not by what waits there.

## The solo player who holds the referee's panel

One person can be referee and party at once. bxvtt has a referee lens that hides the referee's lines and tools, and a careful solo player turns it off. Many don't, and a referee who also plays a character at a table reads the same lines. Assume that referee text can be read by someone who would rather not know.

- **In a line the game posts by itself, put what the referee must do first and the secret last.** A rumour's referee line says where the rumour points, then a sentence such as "The rest of this text gives away what the module's key says, so stop here if you only want to know where the rumour points.", then the verdict. Use the words "stop here" or "stop reading here" in that sentence: the play tool's `ref log` cuts a referee line at them unless it is run with `--all`.
- **Don't make play depend on a referee line.** If the players need a fact to enjoy the site, a journal entry or a feature has to give it to them. Referee text then explains and adds, and nothing breaks when nobody reads it.
- **Level guidance is on screen from the moment the party arrives.** Put first what the referee must do by hand at that site, then what spans several areas, then background.
- **Hooks are on the referee's screen in town.** Keep them free of secrets for this reason as well.

## An adventure with no referee

When the owner plays with nobody as referee (`"referee": "none"` in `workspace.json`), there is no second reader.

- Every fact the player needs to play well (the task, a danger, its cause, its cure, how to beat an obstacle, which thing is the goal, how many there are) must be on a player surface: an area or feature description, a journal line, quest text, or a gate's message.
- Ask of each such fact on which screen it is read, whether that screen is on top without a click, and whether it arrives before the moment it matters. A fact on a quest card behind a click is, for a solo player who plays on, a fact that may never be read. The town panel and the feed are the surfaces that are always read.
- The usual risk of a clue is reversed. With a referee the risk is a clue that gives a secret away; with none, the larger risk is a fact that arrives late or never.
- Referee text (notes, guidance, `fired`) is still written, briefly, as a record of what the module says and how the conversion carries it. Nothing may depend on anyone reading it.
- A hook is read by nobody: put what it says in the adventure's or the town's description.

## How to check this yourself

Do this at the start of a conversion if any of the three versions has changed, and before you trust this file for an app other than bxvtt.

1. **Print the split.** `node tools/dump-text.mjs <slug>.json players` prints every string the format gives to players, each with a label that says where it comes from. `node tools/dump-text.mjs <slug>.json referee` prints the rest. Add `--site <name>` for one part. Search the players' half for each secret word of your site. The split follows the format's meaning, so it is right for every app.
2. **Read the players' side in play.** Start a game with `node tools/play.mjs <slot> new --party playtest/parties/standard-level-1.json 4 --adventure .build/<site>.json`, walk to the place with `do` and `go`, and read what is printed at four moments: outside the room, on stepping in, during a fight, and in `journal` afterwards. A string that is wrong at any of the four needs rewording. The tool prints only what the game gives the players. `ref log` and `ref view` show the referee's side.
3. **Run the probes** with `node tools/probe.mjs`. [Engine behaviour](engine-behaviour.md) has an entry for each. The ones this page rests on are `feature-sight` (when a feature enters the players' view), `journal-order` (a trigger's own entry comes last), `trigger-order`, `flag-typed`, `town-events` (no event when a game starts), and `quest-reward-by-hand`.
4. **Read the app.** For bxvtt, with a checkout at `$BXVTT_DIR`, these files decide what this page describes:

   | What | File under `apps/web/src/` |
   | --- | --- |
   | The Story tab: quests, flags, triggers | `features/referee/sections/StoryState.tsx` |
   | The Now tab: town, hooks, level guidance, wandering table | `features/referee/sections/HereNow.tsx` |
   | The Key tab and feature notes | `features/referee/sections/AreaKey.tsx`, `AreaDetails.tsx` |
   | Generated titles and sentences for triggers and flags | `features/referee/model/describe.ts` |
   | Whether line breaks are kept | `features/referee/sections/sections.module.css` |
   | Service lines and town tabs | `features/town/services.ts`, `features/town/hooks.ts` |
   | The Journal's opening | `features/journal/Chronicle.tsx` |
   | Who sees the adventure list | `features/lobby/LobbyPage.tsx`, `AdventurePicker.tsx` |

   The feed's wording for every event is in `packages/shared/src/text/events.ts`. The player fixtures under `apps/web/src/app/testing/fixtures/` show which fields a player's browser receives: search them for a field name.
5. **For another app, ask three things of each field:** does the app show it to players, does it show it to the referee before the event or only after, and does it reshape it (join lines, cut it short, put it in a sentence)? Record the answers in `notes/` beside the version, and tell the lead if an answer differs from this page, because every writer on the team is working to it.
