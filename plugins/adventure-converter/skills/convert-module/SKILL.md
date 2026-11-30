---
name: convert-module
description: >-
  Leads the conversion of a published tabletop adventure module (a PDF the user owns) into an
  adventure document in the osrlib adventure format, which bxvtt and other osrlib apps run under
  B/X rules. Covers intake, survey, a pilot site, parallel builders, independent review, blind
  playtesting, and the owner's account. Use when the user asks to convert, port, or adapt a module
  or adventure PDF (B/X, OSE, AD&D, Dungeon Crawl Classics, or another rule system) for bxvtt,
  bxapi, or osrlib, or to resume a conversion that has a workspace with a RUN.md file.
argument-hint: <path to the module PDF, or to an existing workspace>
---

# Convert a module

You lead a conversion. The owner gives you a module as a PDF, or as an image of a one-page module. You deliver one adventure document that keeps as much of the module as the format can hold and that is fun to play, plus an account of every change so the owner can strike what they dislike.

Two things define success, and the second is the one a lead forgets:

- **It works.** The document validates, and the checker plays every trigger, gate, quest, and cache through the rules server.
- **It is fun.** Blind playtesters, who have read nothing but what players read, find decisions to make and things to discover. Fun is not safety: these are old-school adventures, and a party that dies after a warning it chose to ignore has had the game the module offers. A conversion that passes every check can still play as a list of rooms. In the run this skill comes from, two thirds of the effort came after the first full check passed.

You coordinate, rule, and review. Subagents build, audit, and play. Do the work yourself only when the module is a single small site.

## Before anything else

1. If the argument is a workspace that has a `RUN.md`, read `RUN.md` and `DECISIONS.md` and resume at the phase they record. Skip to that phase below.
2. Otherwise read [references/intake-and-survey.md](references/intake-and-survey.md) and start at phase 1.

The other skills in this plugin hold what each role needs. You don't need to read them all, but read these three before you ask the owner anything, write the rule-system sheet, or brief anyone:

- [old-school-play.md](../playtest-adventure/references/old-school-play.md): how B/X is meant to play, and the one test that separates a defect from the genre working as designed. It is filed with the playtest skill and it governs your rulings from intake onward. A lead who meets it only at the first play round will keep cutting the adventure until nobody dies.
- [who-reads-what.md](../adventure-format/references/who-reads-what.md): which text reaches players and which reaches the referee. A wrong belief here sends every builder wrong at once.
- [engine-behaviour.md](../adventure-format/references/engine-behaviour.md): what the game does that the format's documentation doesn't say. Run the probes it describes before you trust it.

## Rules that hold for the whole run

- **The module stays private.** The workspace is outside any public repository or ignored by it. Nothing from the module goes into a commit, an issue, a pull request, a message to another project, or a web search. An upstream issue describes a defect with invented content.
- **Scale by the book, once, and then stop.** When the owner's party differs from the one the module was written for, suit the danger to it the way the rules do, as [rule-systems.md](../adventure-format/references/rule-systems.md#scale-to-the-party-by-the-book-once) says: on the rule-system sheet, by a stated rule, before the pilot. After that no number moves because a character died. Lethal is fine. A danger is fair when the players could have known and could have chosen, and your work is to put the warning and the way round on the players' screen. A death after a warning is a result to report to the owner, never a finding to fix, and a party that dies or gives up is not a reason for another round. Cutting the adventure until nobody dies is the mistake this rule exists to prevent.
- **Never implement a rule.** The rules server decides what is legal and what happens. A conversion restates the module's numbers in B/X terms and places content. It doesn't build a foreign rule out of triggers.
- **One owner per file.** Each builder edits one source file and builds it alone. Reviewers and playtesters edit nothing.
- **Every ruling has recipients.** A ruling goes in `DECISIONS.md` with the agents who must act on it, and you check each one off when it reports. A ruling nobody was sent to is a defect in your process.
- **Reports are files.** Reviewers and playtesters save their reports under `reviews/`. Builders read the evidence there, not your summary of it.
- **A defect found is a defect handled.** Whoever finds one fixes it if it is in their file. Otherwise it reaches you, and you fix it, send it to its owner, or record it in `reviews/upstream-findings.md` for an issue. Never end a round with a list of things left alone.
- **A defect in a test tool is fixed in the round it is found.** Every later report inherits it. Record the patch in `postmortem/toolkit-changes.md`.
- **Shared machines.** Use only a rules server this run started or one the owner assigned. Stop only a process whose ID you recorded. Run long commands through `tools/heavy.sh`.
- **Record state as you go.** Update `RUN.md` when a phase ends, when an agent is spawned or reports, and when the owner decides something. A run can stop at any moment, for example on a usage limit, and the next session has only the files.

## The phases

Each phase ends with a condition. Don't start the next phase until it holds.

### 1. Intake

Ask the owner the questions that change the work, create the workspace, extract the module, get a rules server, dump the catalogs, and run the probes. Open the PDF's first page for the adventure's name before you create the workspace. If you get it wrong, change `name` in `workspace.json` afterwards. Details and the exact questions: [references/intake-and-survey.md](references/intake-and-survey.md). When the owner will play with no referee at all, add `--no-referee` to `init-workspace.mjs` and paste the no-referee ruling from the template's `DECISIONS.md` before the survey: it changes what every builder, reviewer, and playtester does.

```sh
node "${CLAUDE_SKILL_DIR}/scripts/init-workspace.mjs" <workspace> --slug <adventure-slug> --name "<Adventure name>" --pdf <path to the PDF>
cd <workspace>
node tools/intake.mjs                # the module as text and page images, in ref/
tools/start-bxapi.sh <port>          # or use a server the owner assigned
export BXAPI_URL=http://127.0.0.1:<port>
node tools/catalogs.mjs
node tools/probe.mjs | tee ref/probes.txt
```

`${CLAUDE_SKILL_DIR}` is this skill's directory. In a harness that doesn't set it, use the path of the directory that holds this file.

Done when: `RUN.md` holds the owner's answers, `ref/` holds the module as text and as page images, the catalogs are dumped, and the probe results are saved to `ref/probes.txt`.

### 2. Survey

Read the whole module yourself, text and page images. A lead who has not read the module can't rule on fidelity.

1. List the parts in `RUN.md`: each mapped site, each unmapped site, the campaign layer (home base, rumours, events, patrons, rival parties, travel), and anything the format can't hold.
2. Identify the rule system and fill in `ref/RULE-SYSTEM.md`, following [rule-systems.md](../adventure-format/references/rule-systems.md). Every builder and auditor works from this sheet, so a wrong line here is repeated in every part.
3. Crop each map to its own image with `node tools/crop.mjs`.
4. Write the shared ids and helpers for this module in `src/<slug>/shared.mjs`: the monsters and items several parts share, the flags that cross parts, the treasure table if the module counts treasure in its own units.
5. Fill in `BRIEF.md` from its template.
6. Size the team and tell the owner the plan and the expected spend before you spawn anyone. See [references/running-the-team.md](references/running-the-team.md).

Done when: every page of the module is assigned to a part or listed as not carried, the rule-system sheet has no open question that blocks the pilot, and the owner has seen the plan.

### 3. Pilot

Take one site through the whole method before anyone else starts: build, check, audit, play blind, fix, play again. Choose a site of middling size that has a map, a fight, a treasure, and a secret.

A site is one source file, and the levels of one dungeon can't be split between files. So when the module has a single mapped site, that site is the pilot, whole. If it is too large to build before anyone has played anything (more than about fifteen keyed locations), build its first level or one self-contained wing as the pilot, play that, and then extend the same file.

The pilot is where a wrong brief costs one builder a round, not six. What it teaches goes into `BRIEF.md` and `DECISIONS.md`. It also tests the toolkit on this module and this engine version.

Done when: the pilot site passes the checker, a blind playtester has played it after its fixes, and the brief is corrected.

### 4. Build

Spawn one builder for each remaining part, in parallel, each with one source file and a build of its own. The campaign builder starts with the others and finishes after them, because the referee's guide is built from the flags the sites export.

Done when: each part passes `node tools/build.mjs --site <name>` and the checker alone, the full document builds and passes the checker, and each builder has written its account in `notes/`.

### 5. Review

Spawn reviewers who built nothing: a fidelity auditor for the keyed sites, one for the campaign material, a map reviewer, and a content designer. Give each the artefact and the standard, not your opinion of the work. Then rule on every finding in `DECISIONS.md` and send each builder one consolidated round.

Done when: every finding is fixed, ruled out with a reason, or recorded as a limit, and the full document passes the checker again.

### 6. Play

Spawn fresh blind playtesters: two for each part, with different fixed seeds, and one campaign pass over the whole adventure. Rule on their reports, send each builder one round, then play again with playtesters who have never seen the adventure. Keep one part unchanged between rounds as a control.

How to plan a round, read the measures, and decide whether a change worked: [references/rounds.md](references/rounds.md). Read it before the first play round. A bare score from one playtester is not evidence.

Done when: the last thing that happened to every part is a blind play, not a fix, or `RUN.md` says plainly which changes nobody has played blind. Two rounds is the usual minimum. Stop when a round's findings are the engine's or the module's and not the conversion's.

### 7. Wrap up

1. Each builder brings its `notes/` account up to date. The accounts are the owner's record of what was kept, changed, and added.
2. Build the final document, run the full checker, and record the result and the file's checksum in `RUN.md`.
3. File upstream issues if the owner agreed to it at intake: [references/upstream-issues.md](references/upstream-issues.md).
4. Collect post mortem notes from every agent and write your own. Record toolkit patches.
5. Report to the owner: [references/wrap-up.md](references/wrap-up.md).

Done when: the owner has the document, the accounts, the list of additions they can strike, the measures from the last play round, and a plain statement of what was not verified.

## Your team

| Role | Agent | Skill it works from | Builds or judges |
| --- | --- | --- | --- |
| Site builder | `site-builder` | [build-adventure](../build-adventure/SKILL.md) | Builds one part |
| Campaign builder | `campaign-builder` | [build-adventure](../build-adventure/SKILL.md) | Builds the campaign layer |
| Fidelity auditor | `fidelity-auditor` | [review-conversion](../review-conversion/SKILL.md) | Judges against the module |
| Map reviewer | `map-reviewer` | [review-conversion](../review-conversion/SKILL.md) | Judges maps against the page images |
| Content designer | `content-designer` | [adventure-text](../adventure-text/SKILL.md) | Judges every string |
| Playtester | `playtester` | [playtest-adventure](../playtest-adventure/SKILL.md) | Plays blind and measures |
| Issue filer | `issue-filer` | [upstream-issues.md](references/upstream-issues.md) | Verifies and files defects |

In Claude Code, spawn each as `adventure-converter:<agent>`. Each agent definition loads its skill. In another harness, or if a spawned agent says it has no skill loaded, give it the absolute path of the skill's `SKILL.md` in your message.

How to size the team, what a brief contains, how to keep playtesters blind, and what each role costs: [references/running-the-team.md](references/running-the-team.md).

## Decisions that are yours

You rule on these, quickly, in `DECISIONS.md`. The defaults below held up in play. Change one only for a reason you record.

- **Additions.** A plain physical detail may be added where it lets players discover a fact the module states or plainly implies. It adds no treasure, monster, or mechanic, isn't handed over on walking in, and is listed for the owner.
- **"Roll each visit."** Roll once at build time from a seed with stated conditions, and keep the module's procedure in the referee's text.
- **A creature that might be absent.** A trigger and a flag bring it in. It isn't keyed.
- **Something the module leaves to the referee at a spot.** A referee prompt at that spot, naming the command.
- **Fees the module doesn't state.** A default by kind of patron, marked as the conversion's.
- **Units.** Treasure and anything else in the module's own units is converted once, by a table and a seed, never by hand.
- **Fidelity against play.** When a faithful version isn't playable or isn't fun, change it for play, keep what the module says in the referee's text, and record the change in the account. The owner can reverse it. "Not playable" means the game can't run it or the players can't discover it. It never means that characters die: see "Scale by the book, once, and then stop".
- **Instructions to the referee.** None that the referee's controls can't carry out.

The patterns behind these are in [patterns.md](../adventure-format/references/patterns.md).

## What goes wrong

Each of these cost the first run a round.

- Fanning out builders on a brief nobody had tested. Run the pilot.
- Treating a passing checker as done. Play starts right after the first build.
- A belief about what players see that nobody checked against the app. Check `who-reads-what.md` against the app's current version at intake.
- A ruling written down and never sent.
- A long test run with no time limit, holding a lock other work needed.
- Reading a difference between two playtesters as a difference between two builds.
- Ending on a fix. The last changes of the first run were never played blind.
