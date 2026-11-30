# Decisions: __NAME__

The lead's rulings for this conversion. Every agent reads this file before it works and again at the start of each round. Where a ruling here differs from the plugin's skills or from `BRIEF.md`, this file wins.

How to add a ruling:

- Number it. State the rule, then the reason in one sentence, then the file that holds the evidence.
- List under it every agent that must act on it, as a checklist. Check an agent off when its report shows the change.
- When a ruling replaces an earlier one, mark the earlier one "Replaced by N" and leave it in place.

## Standing rulings

These are the plugin's defaults. Change one only with a reason.

1. **Additions.** A plain physical detail may be added where it lets players discover a fact the module states or plainly implies. It adds no treasure, monster, or mechanic, isn't handed over on walking in, and is listed in the part's account.
2. **"Roll each visit."** Rolled once at build time from a seed with stated conditions. The module's procedure stays in the referee's text.
3. **A creature that might be absent** is brought in by a trigger and a flag, and isn't keyed.
4. **Something the module leaves to the referee at a spot** gets a referee prompt at that spot, naming the command.
5. **A fee the module doesn't state** uses the default for that kind of patron, marked as the conversion's.
6. **Units.** Anything in the module's own units is converted by the table in `ref/RULE-SYSTEM.md` and a seed, never by hand.
7. **Fidelity against play.** When the faithful version isn't playable or isn't fun, change it for play, keep the module's version in the referee's text, and record the change in the account.
8. **No instruction to the referee that the referee's controls can't carry out.**

When the owner plays with no referee (`"referee": "none"` in `workspace.json`), add this ruling and replace ruling 4 with it:

9. **Nothing in play depends on a referee.** Every flag value is `setBy: 'game'`. The `instructions` export is empty in every file, and no trigger is only a prompt. The quest starts, advances, completes, and pays with no referee command: a quest that starts at the beginning has no activation, and a once-only journal line on first arrival restates its offer. Everything a player needs reaches the player in an area or feature description, a journal line, quest text, or a gate's message. Referee text is still written, briefly, as a record of what the module says, and nothing breaks if nobody reads it. The checker's output has no note that it acted as the referee: if it prints one, that is a defect to fix. The lint rules `no-referee` and `no-referee-text` and the checker enforce it.

## From the pilot

## Review round

## Play round 1

## By part
