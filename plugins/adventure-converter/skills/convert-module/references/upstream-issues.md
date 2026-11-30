# Upstream issues

Read this when a run has collected defects in the engine, the rules server, the app, or the adventure tooling, and the owner has agreed that they should be filed. The lead reads it to brief an issue filer. The issue filer follows it.

## Collecting findings during the run

Every agent reports defects it can't fix in its own file. The lead records each in `reviews/upstream-findings.md` as it arrives:

- A number, so the finding can be tracked to an issue.
- The project it belongs to, as far as anyone can tell.
- What happens and what was expected, in generic terms.
- How it was seen: the command, the output, the count.
- Who reported it.

Sort the findings into defects (the software does something wrong) and limits (an author can't express something). Both are worth filing. A limit is a feature request.

## Rules for filing

- **No module content.** The trackers are public and the module is someone's product. An issue never names the module or anything in it, and never quotes it. Reproduce the defect with an invented adventure of a few cells: "a multi-cell area with a keyed encounter", "a level set to no wandering monsters".
- **Verify before filing.** A finding is a claim until someone checks it against the source or reproduces it against the server. In the first run, 3 of 52 findings didn't survive: two were not confirmed in the code, and one was how the rules are meant to work.
- **Check the rules text.** When a finding says the game gets a rule wrong, read the rules reference the engine ships before you agree. Several findings were corrected this way: the behaviour was right and a narrower defect was the real one.
- **Check the play tool first** when the finding is about what a screen showed. Three findings in the first run were the tool's own rendering.
- **Search for duplicates** in open and closed issues. Comment on an existing issue when the finding adds a case.
- **File where the fix belongs.** A defect seen through the app might live in the engine. Read enough of the code to say which function is at fault.
- **Merge findings with one cause** into one issue, and split a finding that has two causes.
- **One issue, one defect**, with a title that states the behaviour as a sentence.

## What an issue contains

1. What happens, in one or two sentences.
2. What should happen, with the rule or the document that says so.
3. A minimal way to reproduce it, with an invented adventure and the commands. Give a seed when a die matters.
4. Where in the code the cause is, with the file and function, when you found it.
5. The effect on play or on authors, in a sentence. This is how a maintainer orders the work.
6. The versions it was seen at and read at.

## Method for the issue filer

1. Read `reviews/upstream-findings.md` and the versions in `RUN.md`.
2. Get the source of each project at the version the run used, and at its current head. Read only. Never change another project's checkout, and never run its package manager in a checkout someone else uses: clone your own.
3. For each finding: find the code, decide whether it is a defect, a limit, or correct behaviour, reproduce it against the run's rules server when the code leaves doubt, and check whether the current head still has it.
4. Search the tracker for duplicates.
5. File, or comment, or record why not.
6. Save `reviews/upstream-issues-filed.md`: a table of finding, outcome, and issue link, plus the findings not filed and the reason for each.
7. Report the table and anything that changes what the run believed. A finding that turns out to be correct behaviour might mean a workaround in the adventure is unnecessary.

After filing, the lead updates [engine-behaviour.md](../../adventure-format/references/engine-behaviour.md) entries in the run's notes with the issue numbers, and records in `postmortem/` any behaviour the reference didn't have.
