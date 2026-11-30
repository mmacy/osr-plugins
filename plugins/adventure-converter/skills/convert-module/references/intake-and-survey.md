# Intake and survey

Read this when you start a new conversion. It covers phases 1 and 2: what to ask the owner, how to set up the workspace and the rules server, how to read the module, and how to plan the team.

Contents:

- Questions for the owner
- The workspace
- Extracting the module
- The rules server
- Catalogs and probes
- The survey
- The brief
- The plan you show the owner

## Questions for the owner

Ask these before any work, in one batch. Each answer changes what the team builds. Record the answers in `RUN.md` under "The owner's answers". Where the owner doesn't mind, use the default and record that you did.

| Question | Why it matters | Default |
| --- | --- | --- |
| Where should the workspace live? | Module content must not land in a public repository. | A directory outside any repository, or an ignored directory in a private one. |
| Might the result ever be shared or published? | A shared result needs the rights holder's permission, and it changes how closely text may follow the module. | No. It is for the owner's own table. |
| Which app will run it, and at which version? | What players and the referee see differs by app and version. | bxvtt at its current release. |
| How much referee does the adventure assume? | "No referee at all", "playable solo", "a light referee", and "a full referee" lead to different triggers and prompts. "No referee at all" means one person plays the party, never opens the referee's panel, and sets no flag by hand: pass `--no-referee` to `init-workspace.mjs`, which writes `"referee": "none"` to `workspace.json`, and paste the no-referee ruling from `DECISIONS.md`. The lint, the checker, and the campaign template then hold the adventure to it, and the playtesters get a policy sheet with the referee's hat off until the audit. | Playable solo, better with a referee. |
| Which levels will the owner play it at? | It sets the adventure's `party` field, the playtest party, and whether the danger is scaled. If the owner's levels differ from the module's, the rule-system sheet scales the danger once, by the SRD's rules, and you show the owner that scaling at the survey. Say plainly that old-school play is lethal at any level, and that the conversion won't be tuned afterwards so that characters survive. | The module's stated levels. |
| When the module as written isn't fun to play, may the conversion change it? | Sets the policy on changes and additions. | Yes: change for play, keep the module's version in the referee's text, and list every change. |
| Which party is it for, if the module doesn't say? | Danger and treasure are judged against a party. | The module's stated levels, with a party of six. |
| Should defects found in the engine or the apps be filed as issues, and where? | Filing is outward-facing. | Record them in `reviews/upstream-findings.md` and ask again at wrap-up. |
| Which models may subagents use, and is there a spending limit? | A full run uses many agents. | Ask. Don't assume. |
| Is another project using the rules servers on this machine? | A run needs a server and a port of its own. | Start your own on a free port. |

Don't ask what you can find out: the module's rule system, its length, and its level range are on the page.

## The workspace

```sh
node "${CLAUDE_SKILL_DIR}/scripts/init-workspace.mjs" <workspace> --slug <adventure-slug> --name "<Adventure name>" --pdf <path to the PDF>
```

The script copies the workspace template, including the toolkit in `tools/`. It warns when the workspace is inside a git repository that doesn't ignore it. Fix that before you extract the module: add the directory to the repository's `.gitignore`, or move the workspace.

The slug is a short lowercase name with hyphens. It names the source directory and the output file. The name is the adventure's title as players read it, from the module's title page: open the PDF's first page to get it. Both are recorded in `workspace.json`, where you can correct the name later.

Read `tools/README.md` in the workspace once. It documents every command the team uses.

## Extracting the module

```sh
node tools/intake.mjs
```

It reads the PDF's path that `init-workspace.mjs --pdf` recorded, or takes a path as its argument. It writes the module's text twice (`ref/module-text.txt` with the page layout kept, and `ref/module-text-flow.txt` in reading order), one image per page under `ref/pages/`, `ref/emphasis.txt` (every run of bold or italic text with its page), `ref/formatting-cues.txt` (lines where the module says meaning depends on formatting or on a map), and `ref/source.json`. You need the text and the images:

- **Text** is for searching and for the statement tables. Extracted text interleaves columns, loses bold and italics, and scrambles tables. Never treat it as the whole module.
- **Page images** are for maps, sketches, tables, and anything where the typography carries meaning. One module marked the true rows of a rumour table in bold, and only the page image showed it.

If the PDF is a scan with no text layer, `intake.mjs` says so. Read the page images yourself and write `ref/module-text.txt` by hand or with an OCR tool the owner has, then check it against the images.

If the module leans on another book, such as its rule system's treasure rules or a bestiary, ask the owner for that book too and extract the pages you need into `ref/`. A module that counts treasure in its own units can't be converted without the rule that defines them.

## The rules server

The tools need a bxapi server. Use one this run owns.

```sh
tools/start-bxapi.sh <port>
export BXAPI_URL=http://127.0.0.1:<port>
```

- Pick a port nobody else is using. If the owner has other projects on the machine, ask which ports are taken.
- Record the process ID the script prints in `RUN.md`. At the end of the run, stop it with `tools/start-bxapi.sh --stop <port>`, which stops only the server that script started. Never stop a process by name.
- Use the newest released version of the engine, because the owner's app will move to it. `tools/start-bxapi.sh` defaults to bxapi v0.10.0 (osrlib 2.18.0); pass `BXAPI_TAG=<tag>` for a newer release. Record the engine and API versions that `catalogs.mjs` reports.
- A module that is one image and not a PDF: pass the image to `init-workspace.mjs --pdf` or `intake.mjs`. It becomes page 1 with no text layer, so transcribe it by hand into `ref/module-text.txt` under the page marker before anything else, and tell the auditor to read the transcription and the image side by side first.
- Tell every agent the one URL it may talk to. An agent that guesses a port can hit another project's server.

## Catalogs and probes

```sh
node tools/catalogs.mjs
node tools/probe.mjs | tee ref/probes.txt
```

The catalogs list every built-in monster, magic item, piece of equipment, and spell, with full monster templates. Builders choose from these, so a module creature that matches a built-in one uses it.

The probes test whether the engine still behaves as [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md) says. Read the result before you brief anyone:

- A probe that prints **holds** means the reference is right for this version.
- A probe that prints **changed** means the engine has moved. Read that entry, work out the new behaviour with a small experiment, record it in `DECISIONS.md`, and tell the builders. A workaround for a defect that has been fixed can now be the wrong thing to build.

## The survey

Read the whole module, text and images, before you plan. Then write these into `RUN.md`.

**The parts.** Go through the module page by page and assign every page, or every section of a page, to one of:

- A mapped site: a keyed map with numbered or lettered locations.
- An unmapped site: a place the module describes in a paragraph or a page, with no map.
- The campaign layer: the home base and its services, rumours, random events, wandering and wilderness tables, patrons and scenario hooks, rival parties, travel, the start of play.
- Background for the referee.
- Not carried, with the reason.

Nothing is left unassigned. A page nobody owns is content nobody converts.

**The rule system.** Follow [rule-systems.md](../../adventure-format/references/rule-systems.md) and fill in `ref/RULE-SYSTEM.md`. For a B/X relative this takes minutes. For a system further away, allow about half an hour for a short module, and treat it as the most important decision of the run: how creatures are restated, how treasure is rescaled, and which mechanics are dropped. Put the judgement calls to the owner before the pilot. For a module that isn't from the B/X family, ask:

- **The source's rulebook.** Whether the owner has it, and any house rulebook the module leans on. Numbers can't be restated from the module alone.
- **Experience.** B/X expects most experience to come from treasure brought home. If the source awards it another way, the module's hoards will be too small for B/X advancement. The choices are larger hoards, experience awarded by quests (the default), or a slow pace as written.
- **The target party.** Confirm it once the survey shows what the module assumes. A funnel of zero-level characters has no B/X equivalent, and the sheet's default replaces it with a larger first-level party.
- **Losses.** Whether to go on when the main enemies lose powers that B/X has no place for, or when more than about a third of the keyed locations depend on a mechanic that has to be dropped.
- **Optional rules.** Which of the engine's optional rules the owner's table uses, since an adventure can't set them and they change how dangerous the result is.

**The maps.** Make one overview crop of each map and sketch under `ref/crops/`, one for each level. Builders make their own detail crops. For each map, record in `RUN.md`:

- Its scale. A map drawn at 5 feet to a square has to be redrawn for a 10-foot grid.
- Its orientation. Find the compass rose, then check three direction statements of the key against it ("the east door", "a passage runs south"). When they agree, the builder turns the map so that north is the top of the level. When they disagree, the key's direction words win, because the text of every room depends on them: rule that the level is drawn in the key's frame, and record the rose as the module's inconsistency. [maps.md](../../adventure-format/references/maps.md) has the method.

**What crosses parts.** Look for things two builders would otherwise each invent: a creature or item that appears in several places, a fact one site sets and another reads, a villain who moves. Define the ids and the flags for these in `src/<slug>/shared.mjs` before anyone builds.

**What the format can't hold.** List it now, with what you intend instead (referee text, a flag, a build-time roll, leaving it out). Builders will find more.

## The brief

`BRIEF.md` is what every builder reads first. Fill in the template. It states:

- What the module is and that it stays private.
- What to read first, with paths.
- The rules for working on this machine: the one server URL, which files the agent may edit, no git, the lock for long commands.
- The build, validate, and check commands.
- The site contract.
- The fidelity rules and the policy on changes and additions, from the owner's answers.
- Travel times, the party the adventure is for, and anything else that crosses parts.
- The report an agent sends back.

Keep facts about the format and the engine out of the brief. They are in the skills, and a copy in the brief goes stale. The brief holds what is particular to this module and this run.

The playtesters get a different brief. It tells them only what a player at the table would know, the tool, the party, and their budget. See [running-the-team.md](running-the-team.md).

## The plan you show the owner

Before you spawn anyone, tell the owner:

- The parts, and which is the pilot.
- The team: how many builders, reviewers, and playtesters, and on which models.
- The rounds you expect: pilot, build, one review round, at least two play rounds.
- The expected spend, from the table in [running-the-team.md](running-the-team.md).
- What you already know can't be carried.
- The judgement calls from the rule-system sheet.

Then proceed unless the owner objects. Don't wait for approval of each phase.
