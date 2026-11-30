# Review and play rounds

Read this before the first review round and before each play round. It covers how to plan a round, how to read what comes back, and how to decide whether a change worked.

Before the first play round, read [old-school-play.md](../../playtest-adventure/references/old-school-play.md) again, whole. Its table for sorting findings is the first thing you apply to every finding in every playtest report.

Contents:

- The shape of a round
- The review round
- Planning a play round
- Reading playtest reports
- Deciding what to change
- Whether a change worked
- When to stop

## The shape of a round

Every round is the same loop:

1. Agents who didn't build the thing judge it and save reports to `reviews/`.
2. You read every report in full and rule on each finding in `DECISIONS.md`.
3. Each builder gets one message with what to change.
4. Builders change, build, check, play their own part, and update their accounts.
5. You build the whole document and run the full checker.

The pilot runs this loop on one site before the build. After the build there is one review round and then play rounds.

## The review round

Spawn the reviewers together once every part passes the checker alone:

- A fidelity auditor for the keyed sites and one for the campaign material. Each checks every statement the module makes against what the adventure carries, and also audits what the conversion added.
- A map reviewer, who compares each level with the module's map image.
- A content designer, who reads every string as its reader will: `node tools/dump-text.mjs <file> players`, then `referee`.

They work from [review-conversion](../../review-conversion/SKILL.md) and [adventure-text](../../adventure-text/SKILL.md). They may read everything in the workspace. They edit nothing.

After the builders apply the round, ask each reviewer for a short second pass on the changes. A fix can break what was right.

A review round finds what is wrong against the module and against the style. It doesn't find what is dull. Only play does.

## Planning a play round

A play round has site passes and one campaign pass.

**Site passes.** Two playtesters for each part, each playing that part alone in a game of its own.

**The campaign pass.** One playtester plays one party through the whole adventure over weeks of game time, choosing where to go from what the players are told. It shows what no site pass can: the pace of experience and treasure, whether the parts connect, and when a party runs out of leads. Don't ask it to cover any one site.

The playtesters work from [playtest-adventure](../../playtest-adventure/SKILL.md). Read its [measurement.md](../../playtest-adventure/references/measurement.md) yourself before the first round: it defines every count, the anchored levels, the hinge-roll table, and what you may conclude from two rounds. The playtesters report no score. You compare counts and levels.

Decide these before you spawn anyone, and record them in `RUN.md`:

- **The party file.** One standard party in `playtest/parties/`, used by every site pass in every round: the classes and levels the adventure is for, with spell casters, purchases, and character seeds. `standard-level-1.json` ships with the workspace: six first-level characters, two of them with sleep. Its seeds were chosen at osrlib 2.13.0 so that every character meets its class's minimums and can afford its purchases, so check it once before the first round with `node tools/play.mjs lead-party-check new --party playtest/parties/standard-level-1.json 1 --dry-run`, change the `seed` of a character that is refused, and then leave the file alone for the whole conversion. Copy it and change the copy when the adventure is for other levels or another party size. The number of sleep spells and the front rank's armour class decide most first-level fights, so two rounds with different parties can't be compared. `tools/play/README.md` gives the file's format and an example.
- **The game seeds.** Seed A for one playtester of each part and seed B for the other, the same pair in every round. Keep a seed C for a third playtester when the two levels differ by two or more.
- **The policy sheet.** `playtest/policy.md`: how a playtester rules, as the referee, on what the game leaves open. Start from the defaults in the playtest skill's `referee-policy.md` and add what this adventure needs. Both playtesters of a part have to rule the same way.
- **The budget.** Player commands at the part, and context, for a site pass. Town commands are reported beside it and don't count. Returns to town for a campaign pass. The town scene prints the travel time to each part, so the brief doesn't need a travel table. The campaign pass reference lists what its brief must state.
- **The hook.** What a player would have been told. Nothing more.
- **The control.** One part that no builder changes in this round. If every part has to change, use the workspace's example adventure and have every playtester play it first. Don't tell the playtesters which part is the control.
- **The events you are watching for.** Before the round, write a short list for each part of what a successful change would cause: the main discovery reached from the players' own screen, the largest treasure taken, resistance met on the way out. Keep it in `reviews/`, where playtesters don't look, and mark it from their logs afterwards.

Write one brief for each playtester in `playtest/briefs/`, from `TEMPLATE.md` there. Give each playtester a short name, have it set `PLAY_AGENT` to that name, and start its slots' names with it: the play tool then shows it only its own slots. Name your own slots and the builders' plainly (`lead-1`, not a name that says what is in a room), because a slot's name can reach a playtester. Before each round, run the play tool's self-test (`node tools/play.mjs --self-test`). A tool defect shows up in every report as a defect of the game.

Give every playtester its brief, the party file, the policy sheet, and the playtest skill. Nothing else.

## Reading playtest reports

Read the control's results first, as `measurement.md` describes. If the control moved, you are measuring the raters, and you recount before you read anything else.

Then read each report in full and put the two playtesters' reports for each part side by side.

- **Sort before you rule.** Take each finding through the table in `old-school-play.md`. A death tagged `choice` or `warned`, a fight the party couldn't win after a warning with a way out, a spell that ended a fight, and a party that died or gave up are the genre. They go to the owner as results, with the counts, and no builder is sent to change them. What is left is yours: a death tagged `neither`, a fight with no round to choose in, a danger or a secret with no sign on the players' screen, an action the game can't finish without a referee.
- **A lethal round is not a failed round.** The danger was scaled once on the rule-system sheet. Don't plan another round, change a number, or ask the owner to choose a fix because a party died. Report what the evidence shows, and change a number only if the owner then asks.

- **Start with the counts**, which come from the command log: the split of commands between walking, acting, and upkeep, the longest empty run, commands to the first choice, informed decisions that had a consequence, discoveries, how fights ended, deaths and their tags, and the referee's load.
- **Read the level and the evidence beside each of its tests.** A test with no evidence fails. If the evidence doesn't support the level, recount it yourself from the decision log.
- **Read the hinge rolls and the level range.** A session that turned on a run of luck is one branch of several. Use the range, not the level that happened.
- **Look for agreement.** A finding both playtesters report independently is real. A finding one reports is a lead to check.
- **Check a "looked broken" finding before you act on it.** Reproduce it with the play tool. If the tool caused it, fix the tool. If the engine caused it, record it in `reviews/upstream-findings.md`. If the conversion caused it, it goes to the builder.
- **Read story reach.** What a playtester learned afterwards from the referee's side is the list of things a player couldn't discover. Each one is a candidate for a clue.

After each report is saved, give that playtester the earlier round's findings for its parts and ask for one word on each: fixed, still present, or not met. "Nobody met it" doesn't mean it is fixed.

Don't spend blind play on regression. An agent that isn't blind can replay an earlier command log on the new build to check each old defect.

## Deciding what to change

Sort each finding as [running-the-team.md](running-the-team.md) describes. For the conversion's own findings, prefer the smallest change that gives the players a decision or a discovery:

- A fight with no choice before it: change the stance or the distance, or show the creature before the party is committed.
- A secret no player found: add a plain physical clue, under the additions policy.
- A scene that needs the referee to narrate it: have a trigger write the journal line.
- A thing the referee had to do with no prompt: add a referee prompt at that spot.
- A long walk through cells with one description: shorten the map or put one thing to find there.
- A reward too small to notice or a danger too large to survive: check the rule-system sheet before you touch a number. If the module's own number is the cause, record it for the owner.

Don't change what the playtesters praised. Tell the builder what worked, in the playtester's words, so the builder keeps it.

Some findings are not the conversion's to fix: a spell that ends most fights, slow advancement at first level, a quest fee that is small beside the treasure, an encounter no first-level party can win. These are often the game working as designed. [old-school-play.md](../../playtest-adventure/references/old-school-play.md) states the principles of B/X play and gives the test for each: lethal danger is fair when the players could have known and chosen, and it is a defect when they couldn't. Don't balance an encounter or raise a reward to answer such a finding. Make the danger visible, or the way round it findable, and record the rest for the owner with the evidence. The owner decides whether the conversion should depart from the module.

## Whether a change worked

`measurement.md` states what a lead may and may not conclude from two rounds. In short, a change worked when:

- A measure moved outside both rounds' ranges, in the direction the change aimed at. For example, the longest empty run was 40 and 55 commands before and is 12 and 18 now.
- The control didn't move by as much.
- The party file, the seeds, the policy sheet, and the tool were the same, and the adventure file's hash is recorded for both rounds.
- The higher result doesn't rest on a run of luck.

Evidence from events counts too: both playtesters reached the cellar from a clue on their own screen this round, and neither did last round.

What you can't conclude: anything from one playtester's level moving by one step, or that a part is good because a playtester's impression paragraph is warm. In the run this skill comes from, playtesters gave bare scores out of 10. Two of them scored one part 6 and 3 on the same build, and one found afterwards that it rated every part two to three points above its predecessors. People do no better without a shared framework, which is why the counts, the anchored levels, the seeds, and the control exist.

Report to the owner in the same terms: the counts and the level range across playtesters, and what the evidence shows. Never reduce a part to one number.

## When to stop

Stop play rounds when one of these holds:

- A round's findings about the conversion are all small, and the rest are the engine's or the module's.
- The owner's budget is reached. Say what the last round found and what wasn't played after its fixes.

End on a play round. If you fix after the last one, list in `RUN.md` and in your report each change that nobody has played blind.
