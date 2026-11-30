---
name: review-conversion
description: >-
  Reviews a module that has been converted into an osrlib adventure document,
  as a reviewer who built none of it and edits none of it. Covers three kinds
  of review: fidelity of the keyed sites against the module, fidelity of the
  campaign material (home base, rumours, events, tables, named characters and
  rival parties, the module's own rules), and each redrawn level against its
  source map. Explains what to read and in what order, what a reviewer may
  run, how to tell a defect of the conversion from a limit of the format or a
  recorded change, how to grade each finding so the lead can rule on it, and
  the format of the report saved under reviews/. Use when asked to audit,
  review, or check a converted adventure or one of its parts against the
  source module, or to run a second pass after fixes.
---

# Review a conversion

You check a converted adventure against the module it came from. You built none of it. You find what is wrong, missing, added, or misleading, and you report it to a file. Builders fix it after the lead rules on each finding.

Three rules apply to every review:

- **Edit nothing in the adventure.** Don't change `src/`, `<slug>.json`, `notes/`, `BRIEF.md`, `DECISIONS.md`, or `tools/`. A reviewer who fixes what it finds leaves no record for the lead to rule on, and is no longer an independent check on the result.
- **Write only in two places.** Your report goes in `reviews/`. Your scripts, saved output, and working tables go in `scratch/<agent>/`, where `<agent>` is the name in your instructions.
- **Review the built document.** The standard is the module. The thing you judge is `<slug>.json`, or `.build/<site>.json` for one part. The source files and the accounts in `notes/` say what the builders intended. Only the document says what a table will play.

## What you may run

Run every command from the workspace root. `tools/README.md` in the workspace describes each one.

Run these freely. They change nothing a builder depends on.

| Command | What it gives you |
| --- | --- |
| `node tools/dump-text.mjs <file> [players\|referee] [--site <name>] [--prefix <id prefix>]` | Every string in the adventure, one to a line, grouped by who reads it. The referee's half also states the facts: each encounter, cache, door, trap, monster copy, trigger, and quest. |
| `node tools/build.mjs --site <name> --maps` | Each level as text, with the area in every cell and each area's exits. It rebuilds `.build/<name>.json` and prints the build's hash. Put the hash in your report. |
| `node tools/flags.mjs` | `.build/flags.md`: every flag value, who sets it, what sets it in the adventure, and what answers it. It also prints flags that are used and not declared, declared and not used, or named in referee text and used nowhere. |
| `node tools/probe.mjs [name ...]` | Whether an engine behaviour still holds on the run's server. |
| Your own scripts in `scratch/<agent>/` | Anything that only reads the JSON, `ref/`, and `tools/base-monsters.json`. |

Run these only with the lead's leave, because they use the server heavily or start games on it:

- `node tools/check.mjs`, which always runs through `tools/heavy.sh`.
- `node tools/play.mjs`, the play tool. A played check is the best evidence of what a player sees. If you have no leave and a finding needs one, say so in the finding and name the check.

If you rebuild a part and the hash differs from the one in your instructions, the source has changed since the lead asked for the review. Tell the lead before you go on.

## What to read, in order

Read in this order. The order keeps your first judgement of the document independent of the builders' account of it.

1. **Your instructions from the lead.** They state your scope by module page and by part, the kind of review, and the path of your report. If any of the three is missing, ask before you start.
2. **`BRIEF.md` and `DECISIONS.md`.** These are the rules the builders worked to: the fidelity rules, the rulings on additions and fees, and every ruling so far. Where `DECISIONS.md` differs from `BRIEF.md` or from a skill, it wins. `RUN.md` records the owner's answers, such as how strict the maps must be and whether the conversion may change the module for play. You hold the work to these rules, not to your own preferences.
3. **[Who reads what](../adventure-format/references/who-reads-what.md).** Read it before you read a single string of the adventure. It says which fields a player sees and when, and you can't recognise a leak without it.
4. **The module pages in your scope.** Read the text in `ref/module-text.txt`, and then every page image in `ref/pages/` for those pages. The text loses bold, italics, underlines, and column order, and a module can put meaning in any of them. `ref/emphasis.txt` and `ref/formatting-cues.txt` list where it did.
5. **`ref/RULE-SYSTEM.md`.** It names the rule system the module was written for and states how each kind of number is restated in B/X terms. Read it even when the module looks like plain B/X.
6. **The built document.** Read the players' half of the dump first, then the referee's half.
7. **The source for your scope** (`src/<slug>/sites/<site>.mjs` or `src/<slug>/campaign.mjs`), for the builders' intent, comments, and the lint findings they accepted in the `allow` export. Read it after the document, and never report from it.
8. **The account, `notes/<part>.md`, last.** It is the builders' table of every module statement and every addition. Compare it with what you found without it. If you read it first, you check the builders' list and miss what they didn't know they had changed.

## The three kinds of review

Your instructions name one. Each has its own reference, and you follow that file step by step.

| Kind | What you check | Reference | Report |
| --- | --- | --- | --- |
| Fidelity of keyed sites | Every statement the module makes about a place the party goes: locations, creatures, counts, hit points, treasure, traps, odds, procedures, and the site's scenario as a quest. Also what a player can learn, and everything the adventure adds. | [Fidelity audit](references/fidelity-audit.md) | `reviews/fidelity-<scope>.md` |
| Fidelity of the campaign material | Everything that isn't a keyed room: the home base, rumour tables, event tables, wandering and wilderness tables, named characters and rival parties, patrons and how scenarios are offered, travel, the module's own rules and treasure conventions, and background for the referee. | [Campaign audit](references/campaign-audit.md), which builds on the fidelity audit. Read both. | `reviews/campaign-<scope>.md` |
| Maps | Each built level against the map the module prints: every keyed location present, the same connections, doors and secret doors on the right walls, stairs and entrances, compass positions, proportions, and what can be seen from where. A site with no map is checked against the words that fix places and distances. | [Map review](references/map-review.md) | `reviews/map-<scope>.md` |

How the three differ in method:

- **The fidelity audit** makes a ledger of the module's statements and finds each in the adventure. It defines the six outcome labels and the finding format that the campaign audit also uses.
- **The campaign audit** can't walk a map to find its material, because the format has no field for a rumour, an event, or a procedure. It makes an inventory, proves by script that text meant for players is verbatim, and searches the whole adventure for facts that two parts both state.
- **The map review** traces the source map before it looks at the level, so the trace doesn't drift toward the drawing. It has its own finding parts (class, source square, cells, correction) and its own three grades of severity, given in that file, because a map finding is located by a square on a crop and an edge on the grid. It also ends with questions for a playtester, which go to the lead and never straight to a blind playtester.

Some facts belong to two parts, such as a rumour about a site or a flag that the campaign sets and a site reads. Your instructions should name the reviewer who owns each. If they don't, search the whole document for the fact anyway, and report a disagreement between two parts to the lead even when one of them is outside your scope.

Content design (wording, tone, and what each reader needs at each moment) is a separate review, in the `adventure-text` skill. Report a string only when it is wrong, leaks, or contradicts the module.

## References to read while you work

| Reference | Read it when |
| --- | --- |
| [Fidelity audit](references/fidelity-audit.md) | You audit a keyed site or the campaign material, or you run a second pass after fixes. |
| [Campaign audit](references/campaign-audit.md) | You audit the campaign material. |
| [Map review](references/map-review.md) | You compare levels with source maps. |
| [Who reads what](../adventure-format/references/who-reads-what.md) | Before you read the adventure, and each time you ask whether a player can see something. |
| [Engine behaviour](../adventure-format/references/engine-behaviour.md) | A referee note says what the game does, or you need to know whether the format can do what the module asks. Each entry has a version, an issue number, and a probe. |
| [Patterns](../adventure-format/references/patterns.md) | The adventure does something the module doesn't describe, such as a flag the referee sets, a schedule rolled at build time, a creature that a trigger brings in, or a hidden cache. The pattern tells you what a correct use looks like. |
| [Rule systems](../adventure-format/references/rule-systems.md) | A number in the adventure differs from the module's because it was restated, or `ref/RULE-SYSTEM.md` has no rule for a number you are checking. |
| [The site account](../build-adventure/references/site-account.md) | You are unsure which of the six labels fits a statement. It has the borderline cases. |

For a B/X rule itself, read the SRD that ships with the `bx-referee` plugin. [The format skill](../adventure-format/SKILL.md#the-rules-themselves) says where it is.

## Defect, limit, or recorded change

Every difference between the module and the adventure is one of three things. Decide which before you write the finding, because the lead handles each differently.

1. **Find the record.** Look for the module statement in the table in `notes/<part>.md`, for a ruling in `DECISIONS.md`, and for an entry in the source file's `allow` export. The account labels each statement with one of: As written, Approximated, By a flag, Referee text, Changed for play, Left out.
2. **If the record states the difference and gives a reason, it is a recorded change.** Don't report the change itself. Check three things and report any that fail:
   - The label is true. A statement labelled "As written" that has a different number is a defect.
   - The adventure tells the referee. A change that affects a ruling at the table belongs in referee text at the place the referee needs it, with the module's rule and numbers beside it.
   - The change follows `BRIEF.md` and `DECISIONS.md`. A change made for play cites the ruling or the playtest finding behind it.
3. **If there is no record, ask whether the format can do what the module says.** Check [Engine behaviour](../adventure-format/references/engine-behaviour.md).
   - The format can't do it, and the referee text gives the module's rule in full. This is a limit, handled correctly. List it under what you checked. It should also be in the account, so report the missing record as a nit.
   - The format can't do it, and the referee text describes a mechanism that doesn't exist, drops the rule, or changes a number without saying so. This is a defect.
   - The format can do it, and the adventure doesn't. This is a defect.
4. **If you can't tell what the format does, test it or say so.** Run the probe that [Engine behaviour](../adventure-format/references/engine-behaviour.md#probe-index) names. If no probe covers it, mark the finding unsure and name what would settle it. Don't guess in either direction.

In a first review round, `notes/<part>.md` might not exist yet. Use the builder's report if your instructions point to one. If there is no record at all, treat every difference as unrecorded and say in your report that you had no record to compare with.

Three cases are easy to misjudge:

- **A default from the patterns reference or a standing ruling is not a defect.** For example, a group whose members have different hit points in the module is one group with rolled hit points, with the module's values in the referee notes. Check [Patterns](../adventure-format/references/patterns.md) and the standing rulings at the top of `DECISIONS.md` before you report a difference of that kind.
- **A good addition is still an addition.** If the account doesn't list it under what the conversion added, report it. The owner decides what to keep and can only strike what is listed.
- **A disclosed difference is still worth one line.** If the engine's version of a trap has different odds from the module's and the note says so, report it once as disclosed. The lead might prefer the module's odds run by hand.

## When the owner plays with no referee

When `workspace.json` has `"referee": "none"`, check also, and report each failure as a finding:

1. `.build/flags.md` says 0 values a referee sets, and every `instructions` export is empty.
2. No referee text tells anyone to do anything, including the level guidance.
3. For every fact the player needs to play well (the task, a danger, its cure, how to beat an obstacle, which thing is the goal), name the player-side string that carries it and the moment it is read. A secret the player must learn that is only on the referee's side is a finding: this is the leak check in reverse.
4. Where the player first reads the quest, given its activation and the app: a quest with no activation shows its offer only on bxvtt's quest card.
5. Every description, read in the state after the climax, is still true.
6. Every clue added for play is listed as an addition the owner can strike, with every string it touches.

## Grade each finding

The lead reads many reports and rules on each finding in a minute or two. In a fidelity audit or a campaign audit, give every finding these parts, in this order, so the ruling needs no second question to you. A map finding uses the parts and severities in [Map review](references/map-review.md) and the same ordering rule: what changes where a party can go, or shows it a secret, comes first.

| Part | What to write |
| --- | --- |
| Kind | One of: **leak** (a player can learn what only the referee should know), **error** (contradicts the module, or breaks play), **omission** (module content is absent), **addition** (content the module doesn't have and the account doesn't list), **nit** (wording, labels, record keeping). |
| Cause | One of: **conversion** (the builder can fix it), **format limit** (the format can't do it, and the handling is wrong), **record** (the account or a ruling says one thing and the document does another), **rule sheet** (`ref/RULE-SYSTEM.md` is silent or wrong). |
| Disclosed | Yes or no: whether the adventure's referee text already states the difference. |
| Confidence | **Confirmed**, with how (a line of the dump, a probe, a played check). Or **unsure**, with what would settle it. |
| Module | The passage, quoted, with its printed page. |
| Adventure | The dungeon, level, and area or the trigger or quest ID, and the field. |
| What is wrong | One or two sentences. |
| Correct content | What the document should contain. Describe the content, and leave the code to the builder. |
| Needs | **Builder** (the fix is clear), **lead** (a choice between two acceptable fixes, or a change to `BRIEF.md` or the rule sheet), or **owner** (a question of fidelity against play that the owner's answers in `RUN.md` don't cover). |

Order the findings by harm to a table, most serious first:

1. A leak.
2. An error that breaks play or changes what the module's content does.
3. Referee text that describes a mechanism the engine doesn't have.
4. A number or rule that differs from the module without disclosure, and an omission.
5. An addition that the account doesn't list.
6. A disclosed difference and a nit.

When one cause produces many findings, write it once with every place it occurs. Four sites with the same mistake are one finding for the lead and four fixes for the builders.

Keep an opinion about what would play better out of the findings. If you have one that matters, put it in a short section at the end, labelled as opinion.

## The report

Save the report to the path in your instructions, or to `reviews/<kind>-<scope>.md`, for example `reviews/fidelity-mill.md`. Write it for two readers: the lead, who rules, and the builder, who fixes and has not read your reasoning.

This is the layout for a fidelity audit or a campaign audit. A map review has the same opening lines and the sections its reference lists.

```markdown
# Fidelity audit: <scope>

Audited: `<file>`, build <hash>, against module pages <a to b>. Engine <version from ref/catalogs/versions.json>.

<Two or three sentences: whether the conversion is faithful overall, and the one or two findings that matter most.>

## Findings, most serious first

### 1. <Kind>: <what is wrong, in a clause>

- **Kind, cause, disclosed, confidence:** ...
- **Module:** "<passage>" (p. N)
- **Adventure:** `<dungeon>/<level>/<area>` feature `<id>`, field `<field>`
- **What is wrong:** ...
- **Correct content:** ...
- **Needs:** builder

## Questions for the lead

<Choices you can't make: a rule the instructions don't cover, a fact two parts disagree about.>

## What I could not check

<Pages with no image, a rule the module cites and `ref/` lacks, anything that needs a command you had no leave to run.>

## Checked and found correct

<A list by check: areas, creatures with their counts and hit points, treasure with its totals, rules and numbers kept in referee text, flags, leaks, quests. Write the values, so the lead can see what you covered.>
```

The last section is required. A report with findings alone doesn't tell the lead whether the rest was checked or skipped. If you find nothing wrong, say so in the first sentence, and let the list of what you checked be the evidence.

Send the lead a short message when the report is saved: its path, the number of findings by kind, and the two or three that matter most. Don't paste the report into the message.

## After the fixes

A second pass is a new review of the changed document, and it also confirms that each earlier finding was handled. The steps are in [Fidelity audit](references/fidelity-audit.md#the-second-pass-after-fixes). Save it as a new file with `-pass-2` in its name, such as `reviews/fidelity-mill-pass-2.md`, and leave your first report as it was.
