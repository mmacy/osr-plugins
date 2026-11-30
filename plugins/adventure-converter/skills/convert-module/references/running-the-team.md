# Running the team

Read this before you spawn the first agent, and again before each round. It covers team size and cost, what a message to an agent contains, how rulings reach the people who must act on them, and how to keep a run recoverable.

Contents:

- Team size and cost
- Who gets which model
- Spawning and resuming
- What a message contains
- Keeping playtesters blind
- The decisions file and the dispatch record
- One round per wave
- Scratch space, locks, and servers
- Limits and recovery

## Team size and cost

Scale the team to the module. These figures are from one full run on a 16-page module with four mapped sites, five unmapped sites, and a campaign layer. Treat them as an order of magnitude.

| Role | How many | Tokens each, over the whole run |
| --- | --- | --- |
| Site builder | One per mapped site, and one for every four or five small unmapped sites | 700,000 to 800,000 over four rounds |
| Campaign builder | One | About 800,000 |
| Fidelity auditor | One for the sites, one for the campaign material | 250,000 to 380,000 |
| Map reviewer | One | About 250,000 |
| Content designer | One | About 350,000 |
| Playtester | Two per part per round, plus one campaign pass per round | 300,000 to 480,000 |
| Issue filer | One, at the end | About 270,000 |

For a module that is one small dungeon, the team is you as builder, one auditor who also reviews the map, and two playtesters. Don't staff roles the module doesn't need.

State the expected total to the owner before you start. A run of the size above used 19 subagents.

## Who gets which model

Use what the owner allowed at intake. Within that:

- Builders, auditors, the content designer, and playtesters do judgement-heavy work. A builder decides what a paragraph of the module means for play, and a playtester has to keep two roles apart for hundreds of commands. Give them the strongest model you may use.
- The issue filer does careful, well-specified work, and a mid-tier model does it well.
- A model that hits a usage limit stops mid-task with no report. Know the fallback before you start.

## Spawning and resuming

- Spawn the agents of one phase together, in one message, so they run in parallel.
- Keep each agent for the whole run and resume it for later rounds. A builder that has built its site knows why every line is there. Send it the next round as a message. Don't replace it with a fresh agent that has to rediscover the site.
- The exception is playtesters. Every play round uses new ones, because a playtester who has seen the adventure can't tell you what a player can discover.
- Keep the agents until the owner has the result. Their post mortem notes are how this plugin improves.

## What a message contains

A first message to a builder or reviewer:

1. The role and the goal in two sentences, and that the result has to be fun to play as well as correct.
2. What to read first: `BRIEF.md`, `DECISIONS.md`, the pages of the module that are theirs (as text and as images), `ref/RULE-SYSTEM.md`.
3. The one file they may edit, or for a reviewer the one report file they write.
4. The commands for their part, with the server URL.
5. What done means and what the report contains.
6. That a defect they find is theirs to fix or report with a proposed fix.

A message for a later round:

1. What happened since they last worked, in a sentence. Include what went well, with the playtester's own words. An agent that knows what worked keeps it.
2. The two or three items that matter most, numbered, each with the evidence's file and the outcome you want. Not the method: the builder knows the site better than you.
3. Where the rest is: the report file and the section of `DECISIONS.md`.
4. What to run and what to send back.

Say what isn't theirs, so they don't chase a defect of the engine or the play tool.

Never paste a reviewer's or playtester's report into a message. Point to the file. Never tell a reviewer what you think of the work it is about to judge.

A reviewer may run `build.mjs`, `dump-text.mjs`, `flags.mjs`, and `probe.mjs` freely, because they change nothing that matters. A reviewer runs `check.mjs` or `play.mjs` only when you say so.

## Keeping playtesters blind

A playtester's value is that it knows only what a player at the table knows. Protect that:

- Its message names the play tool's README (`tools/play/README.md`), its brief in `playtest/briefs/`, the party file in `playtest/parties/`, the policy sheet `playtest/policy.md`, and its skill. It forbids opening anything else in the workspace: no `src/`, `ref/`, `notes/`, `reviews/`, `DECISIONS.md`, `BRIEF.md`, or the built document.
- Give it the adventure by path, as `--adventure <file>`, and a slot name. Don't describe the adventure.
- Give it the hook a player would have: where the party is and what it has heard. Nothing else.
- Don't tell it what changed since the last round, what earlier playtesters found, or what you hope it finds.
- Assign the party and the seed. See [rounds.md](rounds.md).
- If the whole party can die and the playtester will play again, say in the brief what the new characters' players know: what the first game's screen showed, and nothing from the referee's side.
- It has two hats: it plays the party, and it acts as the referee when the game needs one. The skill tells it how to keep them apart.
- After its report is saved, you may tell it everything and ask for post mortem notes.

## The decisions file and the dispatch record

`DECISIONS.md` is the one place rulings live. Start it at the pilot, not after the first review.

- Number each ruling. State the rule, the reason in a sentence, and the evidence's file.
- Under each ruling, list the agents who must act on it, as a checklist. Check an agent off when its report shows the change.
- Group rulings by round. Put rulings for one part under that part's heading as well, so a builder can read its own section.
- When a ruling corrects the brief or an earlier ruling, change the brief and mark the old ruling as replaced. Two live rulings that disagree will each be followed by someone.
- When an agent corrects you, with evidence, change the ruling and tell everyone it reached.

Before you close a round, read the checklist. An unchecked name is either a message you never sent or a change that wasn't made.

## One round per wave

After a review or a play round, read every report yourself, rule on each finding, and send each builder one message. Don't forward findings one at a time as they arrive: a builder who rebuilds five times for five messages spends five times the checks.

Sort each finding into one of:

- **Fix**: the conversion's defect. It goes to the part's builder.
- **Ruling**: several parts share it. It goes in `DECISIONS.md` and to each of them.
- **Limit**: the engine or the format can't do it. It goes in the part's account and in `reviews/upstream-findings.md`.
- **The module's**: the module is like that. It goes in the account so the owner can decide.
- **Not a defect**: say why, in `DECISIONS.md`, so the next reviewer's report of the same thing is quick to rule on.
- **The tool's**: the checker or the play tool misled the reporter. Fix the tool now.

Ask each builder to play its own part as a player, with `node tools/play.mjs`, before and after a change. Builders who did this produced the best rounds of the first run.

## Scratch space, locks, and servers

- Each agent uses `scratch/<its name>/` for its own scripts and notes. Agents that shared one scratch directory overwrote each other's files, and a playtester saw another's notes.
- Each playtester's games live in its own slot under `.build/play/<slot>/`. An agent ends only its own slots, with `play.mjs <slot> end`. Every game on the server carries the adventure's name, so an agent that cleans up by name deletes other agents' games. This happened once.
- Long commands, above all the checker on the full document, run through `tools/heavy.sh`, which takes a machine-wide lock. The checker stops itself after `CHECK_MINUTES`. A validate call or a play session is light and needs no lock.
- Don't build the full document while a builder is mid-edit. Build parts alone during a round, and build the whole at the end of it.

## Limits and recovery

A usage limit or a crash can stop any agent at any step.

- Have agents write files as they go and report at the end. A report that exists only in an agent's last message is lost with it.
- After any interruption, check that every source file still parses (`node tools/build.mjs`) before you resume anyone.
- Keep `RUN.md` current: the phase, each agent's name, role, files, and state, and what you are waiting for. With `RUN.md`, `DECISIONS.md`, and the files under `reviews/` and `notes/`, a new session can continue the run.
- Keep a copy of the last document that passed the full checker in `.build/`, so a bad round can be compared against it.
