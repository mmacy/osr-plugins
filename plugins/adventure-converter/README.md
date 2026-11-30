# Adventure Converter

Turns a published adventure module, as a PDF you own, into an adventure document in the [osrlib](https://github.com/mmacy/osrlib-python) adventure format, which [bxvtt](https://github.com/mmacy/bxvtt) and other osrlib apps run under B/X rules. Your coding agent leads a team of subagents that build each part of the module, audit it against the source, and play it blind until it is fun, then gives you an account of everything it kept, changed, and added.

The module can be written for B/X, Old-School Essentials, or a relative, or for another rule system such as AD&D or Dungeon Crawl Classics. The result always plays under B/X, and the plugin records how each number was restated.

## Prerequisites

- [Claude Code](https://code.claude.com/docs), or another harness that supports [agent skills](https://agentskills.io/home) and subagents.
- Node.js 20 or later.
- `pdftotext` and `pdftoppm` from Poppler (`brew install poppler`, or `apt install poppler-utils`).
- A [bxapi](https://github.com/mmacy/bxapi) server. The plugin's `start-bxapi.sh` starts one for the run, which needs [`uv`](https://docs.astral.sh/uv/) and `git`.
- Optional: a checkout of [bxvtt](https://github.com/mmacy/bxvtt), so that playtesters read the same feed text a bxvtt player reads.

A full conversion uses many subagents and a large number of tokens. The agent tells you the expected size of the team before it starts.

## Install

```console
/plugin marketplace add mmacy/osr-plugins
/plugin install adventure-converter@osr-plugins
```

## Use

Ask in your own words, or use the command:

```console
Convert ~/modules/the-old-mill.pdf into a bxvtt adventure.
/adventure-converter:convert-module ~/modules/the-old-mill.pdf
```

The agent first asks where the work should live and a few questions that change what it builds. Everything it extracts from the module stays in that workspace, which has to be outside any public repository. To continue a conversion in a new session, give it the workspace:

```console
/adventure-converter:convert-module ~/conversions/the-old-mill
```

## What you get

In the workspace:

- `<slug>.json`: the adventure, validated and checked against the rules server.
- `notes/`: one account for each part of the module. Each lists every statement the module makes and how the adventure carries it, every change made for play, and everything the conversion added, so you can strike what you don't want.
- `reviews/`: the audits and the blind playtest reports.
- `src/` and `tools/`: the sources and the tools, so you can change the adventure and rebuild it.

## How it works

The method comes from one full conversion by a lead agent and 19 subagents, and from their notes on what they would do differently.

1. **Intake and survey.** The lead extracts the module as text and page images, starts a rules server, identifies the rule system, and lists every part of the module.
2. **Pilot.** One site goes through the whole method before anyone else starts, so that a wrong assumption costs one builder a round and not six.
3. **Build.** One builder for each part, in parallel, each with a file and a build of its own.
4. **Review.** Agents who built nothing audit the conversion against the module, compare the maps with the page images, and read every string as its reader will.
5. **Play.** Blind playtesters, who have read nothing but what players read, play each part and one campaign across all of them. They report counts from the command log, a level from an anchored table, and the rolls that decided the session. They don't give scores. Builders fix what the reports show, and fresh playtesters play again.
6. **Wrap up.** The accounts, the final check, and a report of what was verified and what wasn't.

## Skills

| Skill | Invocation | For |
| --- | --- | --- |
| [convert-module](skills/convert-module/SKILL.md) | `/adventure-converter:convert-module` | The lead: phases, questions for the owner, running the team, rounds, wrap-up. Start here. |
| [adventure-format](skills/adventure-format/SKILL.md) | `/adventure-converter:adventure-format` | Reference: who reads what, how the engine behaves, authoring patterns, maps, and rule systems. |
| [build-adventure](skills/build-adventure/SKILL.md) | `/adventure-converter:build-adventure` | A builder: one site or the campaign layer, from the module's pages to a part that passes and plays. |
| [review-conversion](skills/review-conversion/SKILL.md) | `/adventure-converter:review-conversion` | A reviewer: the fidelity audit and the map review. |
| [adventure-text](skills/adventure-text/SKILL.md) | `/adventure-converter:adventure-text` | Content design: text for players and for the referee. |
| [playtest-adventure](skills/playtest-adventure/SKILL.md) | `/adventure-converter:playtest-adventure` | A blind playtester: the site pass, the campaign pass, and measurement. |

The role skills are useful alone. For example, `playtest-adventure` plays any osrlib adventure from a terminal and reports on it.

## Agents

`site-builder`, `campaign-builder`, `fidelity-auditor`, `map-reviewer`, `content-designer`, `playtester`, and `issue-filer`. The lead spawns them as `adventure-converter:<name>`. Each loads the skill for its role.

## The tools

`convert-module` creates each workspace with a copy of the toolkit in `tools/`: PDF intake and map cropping, the level builder and helpers, the build with its lint, the checker that plays every trigger and quest, the flag manifest, the text dump, the engine probes, and the terminal play tool. `tools/README.md` in a workspace documents each command. The tools need Node.js and a bxapi server, and nothing from npm.

## Copyright

A module is its publisher's property. This plugin is for converting modules you own for play at your own table. It keeps everything from the module in your workspace, and its skills forbid copying module content into a repository, an issue, or a message. Don't publish a converted adventure without the rights holder's permission.

The plugin contains no content from any published module. `lib.mjs` and `check.mjs` in the toolkit derive from [bxvtt](https://github.com/mmacy/bxvtt)'s adventure tools (MIT).
