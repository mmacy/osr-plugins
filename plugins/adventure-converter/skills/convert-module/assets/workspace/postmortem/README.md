# Post mortem notes: what to write

When this conversion is finished, every agent that worked on it writes one file here. The notes are how the plugin's skills and tools improve, so write them for an agent that has never seen this project and is about to convert a different module.

Be concrete: name the file, the function, the command, the field, the number. A lesson that could be about any project isn't useful. Don't quote or describe the module's content: these notes feed a public plugin, so write about method, the format, the game, and the tools, with generic examples ("a creature the module says might be absent").

Name your file `<role>-<part or number>.md`. Use these headings, and skip one only if you have nothing for it.

## What I needed to know at the start

Facts you had to discover that the skills or the brief should have told you. For each: the fact, how you found it, and roughly what it cost you not to know. Say which skill file should carry it.

## What in the skills was wrong or out of date

A statement in a skill that didn't hold, with the file, the statement, what is true, and the engine and app versions you saw it at.

## Procedures I would follow again

Methods you ended up with that the skills don't describe, as steps someone else can follow, with the decision points.

## Scripts and tools

Each script you wrote in `scratch/`: what it does, and whether it should join the toolkit. For each tool in `tools/`: what it should do and doesn't, and what it does badly.

## What had to be redone

Work that was thrown away or done twice, and the instruction, check, or ordering that would have prevented it. Include your own misreadings.

## What the process should change

The order of the rounds, the briefs, what the lead decided that you should have decided or the reverse, what you were told too late.

## Defaults and questions for the owner

Judgement calls that came up and how they were settled. Which should be a default next time, and which should be put to the owner before work starts.

The lead also keeps `toolkit-changes.md` here: every patch made to a file under `tools/` during the run, with the reason, so that the patch can be sent back to the plugin.
