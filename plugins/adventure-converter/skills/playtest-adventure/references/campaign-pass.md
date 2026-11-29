# The campaign pass

Contents:

- What the pass is for
- What your brief must state
- Before the first trip
- The return-to-town routine
- Choosing where the party goes next
- Choosing the hour of arrival
- When to leave a part
- Long walks
- Tracking what the referee invents
- When the party runs out of ways forward
- Checking whether the parts connect
- When to stop
- What the pass reports
- Measures particular to a campaign

## What the pass is for

In a campaign pass you play one party, blind, through the whole adventure as one continuing game: many trips, many returns to town, weeks of game time. A site pass measures one visit to one part. A campaign pass measures what happens between visits: how fast the party gains experience and coin, whether the players always have somewhere to go, whether one part gives a reason to visit another, and how much work each return to town gives the referee.

Use this method when your brief calls the work a campaign pass. Don't use it to cover every room of a part. Your party explores only what it can survive and what the players have a reason to do, so some rooms stay unseen. That is a result, and the site passes cover the rooms.

Everything in [SKILL.md](../SKILL.md) applies here except its section "The site pass", which this file replaces. Read [measurement.md](measurement.md), [old-school-play.md](old-school-play.md), and [referee-policy.md](referee-policy.md) before your first game, as the skill says. This file adds only what a long game changes.

## What your brief must state

Your brief is in `playtest/briefs/`. Check it for each item before you start. Ask the lead for any that is missing, because each one changes what you do on the first day.

| Item | Why you need it |
| --- | --- |
| A budget in returns to town (for example, 10) | Returns, not game days, are the campaign's clock. Each return gives the party news and costs the referee work. |
| A command budget and a context budget for the whole run | A campaign is about a thousand commands. Without a budget you spend it on the first large part. |
| Which parts you must visit, and that the rest are the players' choice | So that you don't skip a part the lead needs measured. |
| The party file, the character seeds, and the game seed | Fixed seeds make two passes comparable. |
| The policy sheet, usually `playtest/policy.md` | Its row 2 sets the hours of night, and its rows 13, 15, and 16 govern returns, the dead, and retainers. |
| Whether you may make a tougher party when the party runs out of ways forward, the rule that triggers it, and the highest level allowed | The skill forbids a tougher party unless the lead's message allows it. See "When the party runs out of ways forward". |
| Whether the dead may be replaced between trips | Row 15 of the policy sheet is written for a site pass. Over weeks, deaths, raising, and replacement are part of what you measure. |

The brief doesn't need a travel table. The town scene prints the travel time to each place and the hour the party would arrive if it left now.

## Before the first trip

1. Make the party as "Make the party" in the skill says, in one slot that you keep for the whole pass. Name it `<agent>-campaign-<seed>`:

   ```sh
   node tools/play.mjs p7-campaign-a new --party playtest/parties/standard-level-1.json 4 --brief
   ```

   `--brief` on `new` makes brief output the slot's default. A full scene is 40 to 70 lines, and you have about a thousand commands to read. Use `look` when you want everything.
2. Never start a new slot to recover from a setback. To test one decision twice, use `node tools/play.mjs <slot> fork <new-slot>` and report only the original. A total party kill ends the slot, and the skill says what to do then.
3. Run `node tools/play.mjs <slot> ledger` once in town. It prints its header and "(no returns to town yet)". If it fails, tell the lead now.
4. Start three files in `scratch/<agent>/` beside your notes: `leads.md`, `rulings.md`, and `connections.md`. The sections below say what goes in each.
5. Write the hook line for the whole campaign in your notes: what the players think they are here to do, and what they fear. Write a new hook line before each trip, because level 4 test (d) in [measurement.md](measurement.md) is judged for each part.

## The return-to-town routine

Do these steps in this order on every return. The order matters because the referee's steps change what the players read.

1. Send `travel_to_town`. Read the feed as a player: experience, any level gained, the news, any offer.
2. Put on the hat. Open the occasion with `node tools/play.mjs <slot> ref note 'ruling 13: return <n>'`, then read `ref log`. Carry out every step the referee is given for a return, with the stated dice, by row 13 of your policy sheet. Roll with `ref roll`, and take or give coins with `ref do`.
3. Take the hat off. Read `journal` for anything the referee's steps added.
4. Sell, heal, raise, and buy as the players would. Players sell treasure in town unless their screen has given them a reason to keep a piece. If a later part turns out to want something you sold, that is a finding. Don't replay the sale.
5. Finish any level-up. The game didn't prompt for one at osrlib 2.13.0 and bxapi 0.4.0: an arcane caster adds a spell with `learn_spell`, then the party rests a night, then each caster sends `prepare_spells`. Check with `sheet`.
6. Run `node tools/play.mjs <slot> ledger` and check the new row against the feed.
7. Update `leads.md` (next section), choose the next destination, and choose the hour.
8. Check the marching order in the party lines. A swap made in a battle persists.

The ledger has one row for each return:

```text
Return | Day | Parts | XP each | Coins in (gp) | Coins spent (gp) | Deaths | Quests | Commands | Referee actions
```

The tool fills every column, including the fees the referee took, the commands since the last return, and the referee actions since the last return. Keep by hand only what the tool can't know: the news each return gave (in `leads.md`), and the treasure the party knowingly left behind, which the report's table of returns asks for.

## Choosing where the party goes next

The players may act only on what their screen has told them. Keep the list of those things, called the lead inventory, in `leads.md`, and choose from it.

1. After each return, list every lead the players hold. There are four kinds:
   - An open quest.
   - A rumour that names a place.
   - An obstacle that stated what it needs: a lock, a guardian the party's weapons don't hurt, a creature that wants a kind of thing.
   - A name or object seen at one part that might matter at another.
2. For each lead, write whether the party can act on it now. A rumour of a place the town scene lists is actionable. An obstacle is actionable only if something on the character sheets has changed since the party last met it: a level, a spell, an item.
3. Choose the next destination in this order of preference. The party wants treasure home and characters alive (principle 6 of [old-school-play.md](old-school-play.md)), so pay and treasure come before curiosity.
   1. Unfinished business where something on the sheets has changed.
   2. A lead that names pay or treasure. Take the one that sounds least dangerous first.
   3. The oldest unused lead.
4. Write the choice as a row in your decision log, of kind `route`, with the lead's text as the evidence. Do this before you travel.
5. If your brief names parts you must visit and the players have no lead to one of them, visit it last. Record that the party went there with no reason.
6. If no lead is actionable, record the return number. This is the moment the party ran out of leads. Go to "When the party runs out of ways forward".

Never choose a destination from something you read under the referee's hat. If the referee's text told you that an item at one part opens a door at another, and no player text says so, the players don't know it. `ref log` cuts a line at its "stop reading here" marker for this reason, so don't pass `--all` during play.

Example entries:

```text
Return 4 leads
- Quest: clear the Mill for the miller, 100 gp. Actionable.
- Rumour: a bell heard at the Barrow. Actionable.
- Obstacle: the Chapel's inner door, locked, the thief failed. Not actionable: nothing has changed.
- Name: "Corwen" carved at the Barrow and on a ledger at the Mill. No action follows from it yet.
Next: the Mill. Reason: paid quest, clear terms. Decision D31.
```

## Choosing the hour of arrival

The players choose when to travel, and the referee never picks the hour (row 2 of the policy sheet). An arrival at the wrong hour can waste a whole return, and a return is the scarcest thing in your budget.

1. Follow convention P1 of the policy sheet: rest so that the party leaves as near 06:00 as the rest lengths allow.
2. Before you send `enter_dungeon`, run `look` in town. The scene prints, for each place, the travel time and the hour the party would arrive if it left now.
3. If that hour is in the night by row 2 of your policy sheet, the players have a decision. Write a row of kind `risk`, with the printed arrival line as the evidence. Players with no reason to arrive at night rest again and leave later.
4. When the players do have a reason to arrive at night (a rumour of something seen only after dark), arrive at night.
5. Write in your notes whether each arrival hour was chosen or forced by the distance.

The lengths that decide the hour, observed at osrlib 2.13.0 and bxapi 0.4.0: a `rest` of kind `night` takes 48 turns from the moment you send it and doesn't end at dawn, a `rest` of kind `day` takes 144 turns, and `prepare_spells` takes 6 turns for each caster. The clock in the scene header shows the result after each one.

Example: the party is back at 09:10 with three casters. A night's rest ends at 17:10, and preparing spells ends at 20:10. The town scene now prints that the Barrow is 36 turns away and that the party would arrive at 02:10. A second night's rest ends at 04:10, and the scene prints an arrival at 10:10. The party takes the second rest.

## When to leave a part

Leave by the list in "When the players would leave" in the skill, and run by convention P10. A campaign adds two rules:

- Leave when an obstacle has stated a need the party lacks and every other way the party can pass is explored. Add the obstacle to `leads.md`.
- Don't return to an obstacle until something on the sheets has changed. A second trip to the same shut door measures nothing new.

## Long walks

A campaign crosses the same corridors many times.

1. Cross cells the party has seen with `node tools/play.mjs <slot> go <x>,<y>`. It stops at anything new and says why. A `go` is one command in the log however many cells it covers.
2. In cells the party hasn't seen, send one move at a time and read each result. Don't put several `do` commands in one shell line or loop, because the second move is sent before you have read what the first one showed.
3. When `go` stops, read what stopped it and decide as the players before you move again.
4. Don't write a filter over the output. Brief mode already prints only what changed.

## Tracking what the referee invents

Over weeks, the referee makes rulings the game doesn't store: a charm on a character, a curse, a boon from a shrine, a promise made by a creature, a debt, a wound kept on paper by row 9 of the policy sheet. In a site pass these end with the session. In a campaign they matter again three returns later.

1. Record each ruling the moment you make it, as "How to record and report a ruling" in [referee-policy.md](referee-policy.md) says, and copy the note to `rulings.md`.
2. Give each entry the game day, who it affects, what it does, and how it ends: a duration, a save, or an event. Take the ending from the rules where they give one. The rules are the Old-School Essentials SRD in the `bx-referee` plugin (for a charm, `srd/Charm_Person.md`). Where the rules give none, add a row marked `new` to your policy sheet and use it every time.
3. Read `node tools/play.mjs <slot> ref notes` on every return to town, and before the referee speaks for a creature that a ruling concerns.
4. When a ruling can end by a roll, make the roll with `ref roll` on the return when it falls due, and write a note that closes it.
5. In the report, list the rulings still open at the end and say which of them the game could have stored.

Example:

```text
Day 17. Two characters fail a save against a harpy's song: charmed.
Ends: a new save at the interval the SRD gives for each character's Intelligence. Next rolls: day 18 (Ilse), day 24 (Brenna).
```

## When the party runs out of ways forward

The pass can reach a point where the party as made can't progress: no actionable lead, and trips that give almost no experience. Record that point first. It is the main thing this pass exists to find.

Slow advancement after one large haul is the genre in B/X (principle 6 of [old-school-play.md](old-school-play.md)). So this point is not a slow party. It is a party with nowhere to go that its screen supports.

What you do next depends on your brief:

- **The brief doesn't allow a tougher party.** Stop the pass here and report.
- **The brief allows one and gives a rule.** Follow its rule.
- **The brief allows one and gives no rule.** Use this one and say so: award when three expeditions in a row have each given less than 5% of the experience the lowest character needs for the next level, and no lead is actionable.

To make the tougher party:

1. Before the award, write down the return number, the experience for each expedition so far, and the share of all experience that came from the single largest haul.
2. Open the occasion with `ref note 'start: award, level <n>, by the brief'`. The award is the lead's instruction, not a ruling, so it stays out of the referee load.
3. Send `award_xp` through `ref do` to each character, for one level only. At bxapi 0.4.0 one award grants at most one level, and a thief gets one new try at each lock for each level, so two levels at once waste a try and hide which level mattered.
4. Finish the level-up as in the return routine. The players choose new spells from what their screen has shown them, including an obstacle they are stuck at. Name each choice in the report.
5. Go back to each obstacle and try it once.
6. If nothing opens and no lead is actionable, repeat from step 2, up to the highest level the brief allows.
7. Record the lowest level at which each obstacle opened, and how.

From the first award on, everything is a second part of the pass. Note the ledger row where it starts. Report the counts, levels, hinge rolls, and findings of the two parts apart, and state the award beside every result the tougher party produced. The first part answers whether the adventure works for the party it is written for. The second answers what the rest of it is like.

## Checking whether the parts connect

Keep `connections.md` as you play, from player text only: the scene, the feed, and the journal.

1. Each time a proper noun or a distinctive object appears, add a line with the part, the command number, and where you read it.
2. On each return, mark each entry that has now appeared at two or more parts, or at a part and in the town's news.
3. For each obstacle that stated a need, note whether any player text names where that need can be met.
4. Class each connection by what it gave the players:
   - **An action:** the players knew to take something somewhere. Cite the decision row it produced.
   - **A guess:** the players could suspect a link and had no way to confirm it.
   - **Colour:** the same name twice, with nothing to do about it.
5. After you have measured, read `ref story` and list the connections that exist only on the referee's side.

Example:

| Thing | Read at | Class |
| --- | --- | --- |
| "Corwen" | The Barrow (carving, cmd 212), the Mill (ledger, cmd 388), news on return 6 | Guess: probably one family, and no decision followed |
| The ferryman wants old coins | The Ferry, cmd 455 | No source named in any player text |

## When to stop

Stop when the first of these happens:

- The budget in returns is spent.
- The command or context budget is about four-fifths spent. The last fifth is for measuring, for `ref story`, and for the report.
- The party has finished or abandoned every part the brief names, and no lead is actionable after the highest award the brief allows.
- The party is dead, and the brief gives no second party.

Then measure before you read anything you held back: run `log --counts` and `ledger`, and fill in the counts, the hinge-roll table, and the level for each part. Only then run `ref story`, and list what the party never found and whether the players had any way to find it.

## What the pass reports

Use [report-template.md](report-template.md), and save the report as `reviews/playtest-<round>-<agent>-campaign.md`. Give each part its own block of measures. Add these, which only a campaign pass can give:

1. **The table of returns.** One row for each return, from `ledger`, with the news each return gave. This is the main evidence of the pass.
2. **The pace of experience and treasure.** Experience for each expedition, the return at which each character gained each level, and the share of all experience from the largest haul. State it plainly, for example: "After return 1, no expedition gave more than 3% of a level." Give the figures and let the owner decide: the sorting table in [old-school-play.md](old-school-play.md) puts slow advancement after a large haul under the genre or the module.
3. **When leads ran out.** The return number, what the inventory held at that moment, and what would have had to be on the players' screen for the party to go on.
4. **Parts the party never had a reason to visit**, and parts visited only because the brief required it.
5. **The referee's work on each return.** The referee actions column of the ledger, and each instruction that couldn't be carried out with a command.
6. **Connections.** The table from `connections.md`, with the connections that exist only on the referee's side listed apart.
7. **The award, if you made one.** The return it came on, the levels, the spells chosen, the lowest level at which each obstacle opened, and the two parts of the pass reported apart.
8. **What the players disposed of before its use was known.**
9. **Wasted returns.** Each return the party made for a reason outside play, such as an hour of arrival you didn't check, so the lead can discount it.

## Measures particular to a campaign

[measurement.md](measurement.md) defines the decision log, the counts, the anchored levels, the hinge-roll table, and the control part. Apply them to each part, counting all of the party's trips to that part together. A campaign pass adds these counts:

| Count | Definition |
| --- | --- |
| Experience per expedition | Each ledger row's experience for each survivor, as a share of what the lowest character needs for the next level. |
| Share from the largest haul | The largest row's experience divided by the total, for the party as made. |
| Net coin per expedition | Coins in less coins spent, from the ledger. |
| Actionable leads at each return | From `leads.md`. |
| Return at which leads ran out | From `leads.md`, or "never". |
| Referee actions per return | The ledger's last column. Give the lowest, the highest, and the total. |
| Parts visited with a reason | Parts whose `route` decision row quotes a lead, against all parts visited. |
| Connections by class | Actions, guesses, and colour, from `connections.md`. |
| Open rulings at the end | From `ref notes` and `rulings.md`. |
| Wasted returns | Returns made for a reason outside play. |

Report each part's level as [measurement.md](measurement.md) defines it, with its evidence and its range. Don't report a second level for the campaign. Beside each part's level, answer three tests of the part's place in the campaign, each with a ledger row or a decision id as evidence:

| Test | Passes when |
| --- | --- |
| Paid for the trip | The ledger rows for the part show coins in greater than coins spent. |
| Gave a lead | A lead first written in `leads.md` at this part later produced a `route` decision. |
| Moved a character toward a level | A ledger row for the part gave at least 5% of what the lowest character needed for the next level. |

A part can reach level 3 and pass none of the three, and the lead needs to see both.

A site pass and a campaign pass can give different levels for the same part on the same build, because the campaign party arrives with its history: its losses, its level, what it sold, and how many times it has already been there. Say in the report that your levels come from a campaign pass, and don't set them beside a site pass's levels as if they measured the same thing.
