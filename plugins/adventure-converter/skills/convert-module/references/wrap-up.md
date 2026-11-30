# Wrap up

Read this when the last play round is ruled on. It covers the final build, the owner's accounts, the post mortem, and the report.

## Final build

1. Confirm no builder is mid-edit. Then build and check the whole document:

   ```sh
   node tools/build.mjs
   tools/heavy.sh node tools/check.mjs <slug>.json --no-maps
   shasum -a 256 <slug>.json
   ```

2. Record in `RUN.md`: the time, the checker's summary line, the counts the build prints, the checksum, and the engine and API versions.
3. If any source file changes after this, do it again. The document you hand over is one that passed after its last change.

## The accounts

Each builder owns one file in `notes/`, following `notes/TEMPLATE.md`. Ask every builder to bring its account up to date as its last task, from the built document and not from memory. Read each one and check:

- Every statement the module makes about the part has a row, and each row starts with one of the outcome labels.
- "What the conversion added" lists every addition, including the ones made in the last round. The owner reads this section to decide what to strike, so an addition missing from it is one the owner can't veto.
- Every flag is listed with who sets it.
- The limits are stated as what the module wants and what the game does instead.
- "How it played" gives the measures from each round and what changed between rounds, with no claim the evidence doesn't support.

Write `README.md` at the workspace root: what the workspace is, how to load the adventure in the owner's app, how the referee starts play, and how to rebuild and check it.

## Upstream issues

If the owner agreed to it, hand `reviews/upstream-findings.md` to an issue filer. See [upstream-issues.md](upstream-issues.md). Save the list of filed issues to `reviews/upstream-issues-filed.md`.

## Post mortem

Ask every agent for notes, using `postmortem/README.md` in the workspace, which says what to write. Tell the playtesters everything first: they can now read the workspace and the earlier reports, and their comparison of their own session with earlier ones is how you learn how much a rater differs.

Write your own notes in `postmortem/lead.md`. Record every patch to the toolkit in `postmortem/toolkit-changes.md` with the reason, so the patch can be sent back to the plugin. A toolkit that had to be patched for this module will need the same patch for the next.

Tell the owner that the notes exist and that the plugin's skills should be updated from them. Don't edit the installed plugin.

## The report to the owner

Lead with the state of the deliverable, then what the owner has to decide. Keep it to what the owner needs.

1. **Where the adventure is, and what was verified**: the file, the checker's result, the versions. Say what was not verified, such as that play ran through the terminal tool and not the owner's app.
2. **What is in it**: the parts and the counts, and what couldn't be carried.
3. **How it plays**: for each part, the measures from each round as a range across playtesters, and what the evidence says changed. Say which changes nobody played blind.
4. **What the owner decides**: the additions, the changes made for play, the invented fees and schedules, the judgement calls from the rule-system sheet. Point to the section of each account.
5. **What remains that isn't the conversion's**: the engine's limits and the module's own pace or danger, with the issue links if issues were filed.
6. **What is still running**: the rules server and its process ID, and the agents kept for questions.

Don't stop the rules server or discard agents until the owner has read the report, unless the owner said otherwise at intake.
