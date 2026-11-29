# Playtest files

The lead puts here what a blind playtester is allowed to read, and nothing else:

- `parties/`: the standard party files. Every playtester of a part uses the same one in every round, because the party decides most first-level fights.
- `policy.md`: the referee's policy sheet for this adventure, when the lead wants every playtester to rule the same way. Start from the defaults in the playtest skill's `referee-policy.md`.
- `briefs/`: one brief per playtester, with what a player at the table would know, the slot, the party file, the seeds, and the budget.

Nothing about how the adventure was built belongs in this directory.

## The standard party

`parties/standard-level-1.json` is six first-level characters: a fighter, a dwarf, a cleric, a thief, a magic-user, and an elf, with two sleep spells, bought equipment, and light. Each character's `seed` fixes its ability scores, hit points, and starting gold. The seeds in the file were chosen at osrlib 2.13.0 so that every character meets its class's minimums and can afford its purchases. A later engine might roll them differently, so check before the first round:

```sh
node tools/play.mjs party-check new --party playtest/parties/standard-level-1.json 1 --dry-run
```

If a character is refused, change that character's `seed` and run the check again. Then leave the file alone for the whole conversion. Copy it and change the copy when the adventure is for other levels or another party size.
