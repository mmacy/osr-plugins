# Run state: __NAME__

The lead keeps this file current. A new session reads it first, then `DECISIONS.md`, and resumes at the phase recorded here.

## Now

- **Phase:** 1, intake
- **Waiting for:** nothing yet
- **Last full check:** none

## The module

- **PDF:** `__PDF__`
- **Workspace created:** __DATE__
- **Slug:** `__SLUG__`
- **Rule system:** not yet identified (see `ref/RULE-SYSTEM.md`)
- **Page offset:** fill in (the PDF's page index minus the number printed on that page, from `ref/source.json` or a page image)
- **Maps:** fill in at the survey: each map's page, scale, and orientation (whether the key's direction words agree with the compass rose, and which frame the level is drawn in)

## The owner's answers

Record each answer from intake, and "default" where the owner had no preference.

| Question | Answer |
| --- | --- |
| Where the workspace lives, and that it is private | |
| Whether the result might be shared | |
| The app and version it has to run in | |
| How much referee it assumes | |
| Whether the conversion may change the module for play | |
| The party it is for | |
| Whether to file upstream issues, and where | |
| Models the team may use, and any spending limit | |
| Other projects' servers and ports on this machine | |

## The rules server

- **URL:**
- **Process ID, if this run started it:**
- **Engine and API versions:**
- **Probes:** see `ref/probes.txt`. List here any probe that printed "changed".

## The parts

Every page of the module is assigned to a row.

| Part | Kind | Pages | Source file | Builder | State |
| --- | --- | --- | --- | --- | --- |
| | mapped site, unmapped site, campaign layer, background, or not carried | | `src/__SLUG__/sites/<site>.mjs` | | |

## What can't be carried

What the format or the engine can't hold, and what the conversion does instead.

## The team

| Agent | Role | Model | Files it owns | State | Last report |
| --- | --- | --- | --- | --- | --- |

## Rounds

One entry per round: what was judged, by whom, the report files, and when the builders' changes passed the full checker.

## Play rounds

For each round: the party file, the seeds for each part, the control part, the playtesters and their slots, and the list of events you are watching for (kept in `reviews/`, where playtesters don't look).

## Changes nobody has played blind

Every change made after the last blind play of its part.

## Final build

The time, the checker's summary line, the document's counts, its checksum, and the versions.
