# The campaign layer

Read this when your assignment is `src/<slug>/campaign.mjs`: the part of a module that is not a keyed site. It covers the home base, rumours, patrons, town events, rival parties, travel and the hour, the start of play, the return to town, and the referee's guide.

Contents:

- [What the format gives you](#what-the-format-gives-you)
- [The order to work in](#the-order-to-work-in)
- [Choose a carrier for each statement](#choose-a-carrier-for-each-statement)
- [How to write a referee flag](#how-to-write-a-referee-flag)
- [The home base and its services](#the-home-base-and-its-services)
- [The start of play](#the-start-of-play)
- [The return to town](#the-return-to-town)
- [Rumours](#rumours)
- [Patrons and scenario quests](#patrons-and-scenario-quests)
- [Town events](#town-events)
- [Rival parties and named non-player characters](#rival-parties-and-named-non-player-characters)
- [Travel times and the hour of arrival](#travel-times-and-the-hour-of-arrival)
- [The referee's guide](#the-referees-guide)
- [The flag lists, from flags.json](#the-flag-lists-from-flagsjson)
- [Checks before you report](#checks-before-you-report)

Facts about the engine and the apps were observed at osrlib 2.13.0, bxapi 0.4.0, and bxvtt 0.7.0 on 2026-11-28. [Engine behaviour](../../adventure-format/references/engine-behaviour.md) has an entry for each, and a probe for most. Read [who reads what](../../adventure-format/references/who-reads-what.md) before you write a string, and [patterns](../../adventure-format/references/patterns.md) for the patterns this file builds on. Every helper named here is in `src/<slug>/shared.mjs`, and `tools/README.md` lists them all.

## What the format gives you

A module's campaign pages are mostly procedures: what a stay costs, what the party hears, who offers work, what happens in town. The format has almost no place for them.

| The module has | The format has |
| --- | --- |
| A home base with prices, stock, and people | One town: `name`, `description`, `services` (free text lines), `healing_prices`. Its shops always sell everything at list price. |
| Rumour tables, event tables, hirelings, rival parties | No field. |
| "Roll after each adventure" | No dice in a trigger, and no clock event. |
| Text addressed to the referee about the whole setting | No field outside a dungeon. Level `guidance` is shown only while the party is on that level. |

What you do have: triggers, flags, quests, hooks, and bundled monsters and items. A trigger's `fired` text is referee text that bxvtt shows on its Story tab at all times, and its `journal` text is player text. So the campaign layer is written almost entirely as triggers.

A new workspace has a `campaign.mjs` that builds. Replace its content and keep its form: a default export of `{ name, description, hooks, party, town, triggers, quests }`, and the named exports `flags`, `hidden`, `instructions`, and `allow`. `town` has no `travel_turns`, because each site states its own.

`node tools/build.mjs --site campaign` builds your file with a one-room stand-in dungeon, to `.build/campaign.json`, so you can validate and play it before any site exists. It gathers every site's flags first. A site that doesn't load is skipped with a warning.

## The order to work in

You are the only builder with nothing to wait for at the start and something to wait for at the end.

1. **Day one, before the site builders are briefed:** confirm [who reads what](../../adventure-format/references/who-reads-what.md) for the versions in use, and run `node tools/probe.mjs`. You write more referee text than anyone and you rely on trigger order more than anyone, so you find a changed fact first. Tell the lead at once if one has changed, because every brief depends on it.
2. **Agree the shared names with the lead before you write a trigger.** A flag that one file sets and another answers is declared once, in `FLAGS` in `shared.mjs`, with `owner` set. `FLAGS.scenario` is there already. `SCENARIOS` has one entry for each dungeon that has a scenario quest, `{ value, name }`, and you read it with `scenarioValue(dungeonId)` and `scenarioName(dungeonId)`. An item or a monster that two files use is bundled once, and both import the constant.
3. **Build in this order:** name, description, town, and hooks. Then the start of play. Then the return to town with rumours and patrons. Then events, rival parties, and the guide. Pass `tools/heavy.sh node tools/check.mjs .build/campaign.json --no-maps` before you report.
4. **Play the start and three returns to town** with `node tools/play.mjs`, on your own build, as soon as the return works. Do it before the reviews. The largest redesign of a campaign layer comes from play, not from an audit.
5. **After the sites build:** build the whole adventure with `node tools/build.mjs` and check the statements you make about sites against the built document, not against a report. See [Checks before you report](#checks-before-you-report).

What you need from the site builders, and when:

| You need | When | Why |
| --- | --- | --- |
| Each site's dungeon `id`, and its entry in `SCENARIOS` with the name the players see | Before your first build with sites | Rumours, patrons, and the start text name sites as the players see them. |
| Each site's `flags` export | Never by hand. The build reads it. | The flag lists are generated. |
| Each site's scenario quest, activated with `scenarioOffered(D)` | Before the first campaign play pass | Your patrons start those quests. |
| Word of any site trigger that writes one of your flags | When it is added | A flag set from a real event retitles your triggers in bxvtt. See [who reads what](../../adventure-format/references/who-reads-what.md). |

## Choose a carrier for each statement

Take the module's campaign pages one statement at a time. For each, ask these in order and stop at the first yes.

1. **Can the game detect the moment and do the thing itself?** Write a trigger with consequences. Example: a rumour on every return to town.
2. **Does it need a die or a judgement?** Write a referee flag. One trigger answers each value. Its `journal` is what the players would learn, and its `fired` text is what the referee does next, with the module's numbers.
3. **Is it reference text the referee consults?** Make it a value of one guide flag, on a trigger with no consequences. See [The referee's guide](#the-referees-guide).
4. **Is it static and safe for players?** Put it in `description`, the town's `description`, or a service line.
5. **None of these?** Record it in your account as left out, with the reason.

Don't use a quest to hold referee text. A quest's offer is player text, and the checker requires every quest to activate and complete.

Write down which carrier you chose for each statement as you go. Your account in `notes/` is a table of exactly that.

## How to write a referee flag

Declare the flag once with `flag`, and use the declaration in every trigger. A value the flag doesn't declare stops the build.

```js
const STAY = flag('campaign.stay', {
  town: { setBy: 'referee', meaning: 'The party stays in town, and your log shows what the stay costs.', when: 'the party says it lodges in town' },
  village: { setBy: 'referee', meaning: 'The party stays at the village, and your log shows what the stay costs.', when: 'the party says it lodges at the village' },
});

onFlag('campaign_stay_village', STAY, 'village', {
  journal: 'The party stays at the village.',
  fired: `When you set the flag ${STAY} to village, the party stays at the village. Costs: 1d6 sp for each stay, which you take with Give or take coins.`,
});
```

- **Name the key in words, with the prefix `campaign`.** The referee's feed calls `campaign.stay` "the campaign stay flag".
- **No underscore in a value.** bxvtt prints it as a space, and the referee then types a value that matches nothing. Use a hyphen. The lint rule `flag-underscore` fails the build.
- **For a numbered table, put a letter before the number:** `r7`, `e5`. The form for setting a flag offers a number type, and the number 7 doesn't match the text `7`.
- **`onFlag` repeats by default.** Pass `repeatable: false` when the trigger writes a journal entry that must not repeat or gives something that must not be given twice, and set `once: true` on the value.
- **Open `fired` with the condition.** The referee reads it before it fires. The lint rule `text-fired-opening` warns unless it opens with "When", "While", "Each time", or "Set the flag".
- **Name the control for every instruction:** "which you take with Give or take coins". If the referee's panel has no control that can do it, say that the game can't, and say what the referee can do instead. Control names belong to one app: these are bxvtt 0.7.0's.
- **To give something once however the flag comes to be set,** let the event's trigger only set the flag, and let a once-only trigger on that flag do the giving. The [rival parties](#rival-parties-and-named-non-player-characters) example does this for an item a named character carries.
- **To order two journal entries from one event,** use two triggers on the same pattern, listed in the order the entries should read. A trigger's own entry is written after the entries its consequences cause.

Limits to keep in mind, each with an entry in [engine behaviour](../../adventure-format/references/engine-behaviour.md). A consequence can't roll a die, give a gem or other valuable, wound or heal a character, or teach a spell. A condition can test that a flag equals a value or that an item is carried, and it can't test that something is not so (osrlib-python#485). A chain of triggers stops acting at five levels deep.

## The home base and its services

1. **Pick one place to be the town.** If the module has several friendly places, the town is the one with the temple and the full market. The others become values of a stay flag.
2. **Write the town `description` from what any visitor knows.** Name the other friendly places in its last sentence, so the players know they can stay elsewhere.
3. **Write one service line for each part of the town screen the party needs:** healing, gear, buyers of gems and jewellery, and rest. Run every line through the keyword rules in [who reads what](../../adventure-format/references/who-reads-what.md). Always include a line that matches the treasure buyers, or the party can't sell gems and jewellery in bxvtt. bxvtt 0.9.0 matches each whole line, temple words first, so a store whose line says "church" or "cure" becomes a temple and the outfitter disappears: name the keeper, not the institution, and read the lint rule `town-service-section`. If the module names no such buyer, write a plain line and list it as an addition.
4. **Set `healing_prices` only where the module states a price.** Left empty, the game charges its standard prices.
5. **For each friendly place, write two triggers on the stay flag's value.** The first is once-only and puts the module's description of the place in the journal. The second repeats: it writes a one-line note and tells the referee the cost of the stay and what the place lacks. List the once-only one first.
6. **State plainly what the game doesn't change.** The shops and the temple are the same wherever the party says it is staying. A cost of living is a die the referee rolls and coins the referee takes. Say so in the stay text.

## The start of play

A new game starts in town with no event, so no trigger can fire and nothing prompts the referee (probe `town-events`). Give the referee one action that starts everything.

1. Make the first hook an instruction to the referee. bxvtt shows hooks to the referee while the party is in town. The line tells a player nothing, which matters because the format treats hooks as public. It has to name a flag, so accept the two lint findings for it in `allow`, as the starting `campaign.mjs` does.
2. On that value, a once-only trigger moves the clock to morning with `advanceTime` and writes the module's opening words. The clock starts at midnight (probe `clock`), so a party that sets out at once would otherwise travel by night and arrive at an hour the module's site text doesn't expect.
3. A second once-only trigger on the same value, listed after the first, gives the party its first lead and starts its first quest. Choose the site the module points new characters to. If the module names none, ask the lead. Leave that rumour out of the automatic order below.
4. The `fired` text of the first trigger is the referee's introduction: what the game has just done, what is and isn't in this adventure, where the rest of the guide is, and how to set a flag.

```js
const startTriggers = [
  onFlag('campaign_guide_start', GUIDE, 'start', {
    repeatable: false,
    consequences: [advanceTime(36)],
    journal: 'The road ends at the market cross, and the work begins here.',
    fired: `When you set the flag ${GUIDE} to start, the game moves the clock on six hours, from the midnight at which every game starts to morning. It then puts the module's opening words in the players' journal. It does this once.`,
  }),
  onFlag('campaign_first_lead', GUIDE, 'start', {
    repeatable: false,
    consequences: [RUMOUR.set('r1'), FLAGS.scenario.set(scenarioValue('chandlery'))],
    fired: `When you set the flag ${GUIDE} to start, the game also gives the party its first lead and starts its first quest. That choice is this conversion's.`,
  }),
];

export default {
  hooks: [`Referee: to begin, open the Story tab, turn on Show IDs, and set the flag ${GUIDE} to start.`],
  // ...
};

export const allow = [
  { rule: 'machinery', id: 'hook 1', reason: `The first hook is the referee's only pointer to the guide before a trigger fires.` },
  { rule: 'text-machinery', id: 'hook 1', reason: 'The same hook has to say "flag".' },
];
```

## The return to town

The return to town is the campaign's clock. Each expedition ends with one, and it is the only regular event the game can detect. Decide first how much of the module's procedure the game runs by itself.

| The module says | Default |
| --- | --- |
| Roll for rumours after each adventure | The game gives one rumour on every return, in an order fixed at build time. |
| A chance that someone offers work | The game offers work on returns fixed at build time, rolled once at the module's chance. |
| Where the party stays, and what it costs | The referee: one flag, one die, one coin action. |
| A chance of a town event | The referee: one roll, and a flag when it comes up. |
| Hirelings, sellers, and other dealings | The referee, from the guide. |

The reason for the first two defaults: a table whose referee does nothing still has to hear rumours and be offered work, or the players have nowhere to go. Keep the module's own procedure in the guide for a referee who wants to run it as written, and say in the guide which parts are the conversion's. The lead asks the owner how much the game should run. Read the answer in `RUN.md` before you build.

### Counting returns

A trigger can't add, so the count is a flag and each number has its own trigger. `counter` builds the steps in the right order.

```js
const RETURN_NAMES = ['1', '2', '3'];
const RETURNS = flag(
  'campaign.returns',
  countedValues(RETURN_NAMES, () => 'The number of times the party has returned to town, which decides what the next return brings.', {
    setBy: 'either',
    when: 'you want to move along the schedule',
    group: `1 to ${RETURN_NAMES.length}`,
  }),
);
const ARRIVAL = flag('campaign.arrival', {
  home: { setBy: 'game', meaning: 'The party has just returned to town.' },
  settled: { setBy: 'game', meaning: 'The return has been counted.' },
});

// What the step to return `to` does. SCHEDULE[n] is { rumour, site }, and site is a dungeon id or null.
const stepOf = (to, n) => {
  const { rumour, site } = SCHEDULE[n];
  return {
    consequences: [RUMOUR.set(`r${rumour}`), ...(site ? [FLAGS.scenario.set(scenarioValue(site))] : [])],
    fired: `When the party returns to town and the flag ${RETURNS} then reads ${to}, the game gives the party rumour ${rumour}.${site ? ' A patron also offers work. If the party has already taken up that work, the game does nothing, so ignore the offer.' : ' No patron approaches this time.'}`,
  };
};

// Fires on every return. The first write is what the steps answer. The second leaves the flag
// ready for the next return.
const home = trigger('campaign_home', townEntered(), {
  repeatable: true,
  consequences: [ARRIVAL.set('home'), ARRIVAL.set('settled')],
  fired: `When the party returns to town, the game gives the party one rumour. Two things are left to you. Where the party stays: set the flag ${STAY} to town or village. Whether an event happens: roll the module's chance with Roll dice.`,
});
const count = counter({ id: 'campaign_return', flag: RETURNS, values: RETURN_NAMES, on: ARRIVAL.whenSet('home'), wrap: false, each: stepOf });
const firstReturn = trigger('campaign_return_first', ARRIVAL.whenSet('home'), {
  repeatable: false,
  consequences: [RETURNS.set('1'), ...stepOf('1', 0).consequences],
  fired: stepOf('1', 0).fired,
});

// The first return is listed after the steps, because it answers the same write as they do.
const returnTriggers = [home, ...count.triggers, firstReturn];
```

Four rules make this work.

1. **The steps are listed last step first, and the first return comes after them all.** The engine checks triggers in document order, and a later trigger's conditions see what an earlier one wrote (probe `trigger-order`). `counter` lists its steps last to first, and sets no first value: that is a once-only trigger of your own. A site whose first value is set on a different event, such as first arrival, can list that trigger anywhere. Here the first return answers the same write as the steps, so it goes after them, or it would write `1` and the step from 1 to 2 would fire in the same pass.
2. **The first return has no condition and fires once.** A flag that was never written equals nothing, so no condition can test for "not yet counted".
3. **The steps answer a flag, not the return itself.** If a `town_entered` trigger set the rumour flag directly, bxvtt would title every rumour trigger "The party returns to ...". A setter that answers a flag doesn't do that.
4. **Write the arrival flag twice.** The checker won't write a flag that already holds the value it wants, so a flag that stayed at `home` could be checked once only.

Count on `townEntered()` and not on arriving at a site. A hand placement by the referee fires the dungeon-entered event (osrlib-python#479, probe `place-party-events`). A placement into town fires `town_entered` too, so say in the guide that the count can be set by hand.

### Rolling the schedule

1. Roll with `roller('<a fixed string>')`, never with `Math.random`, so every build gives the same schedule.
2. Order rumours in tiers before you shuffle: leads to sites in this adventure first, other rumours about those sites next, and rumours that point outside the adventure or nowhere last. Shuffle inside each tier with the roller's `.shuffle`.
3. For patrons, call `.chance(<the module's percentage>)` for each return until every scenario has been offered once. Choose the order of sites, as the module has the referee choose: put first the sites that no rumour points to, because a patron is the only lead to them.
4. Print the whole schedule in the guide. Say that the count flag can be set by hand to move along it.
5. In each step's `fired` text, name the rumour and where it points, and for a patron say: the schedule can't know what the party has done, and an offer for work the party has already taken up or finished does nothing, so ignore it.

`scheduleFromSeed` is for a schedule that must meet conditions, such as "a patron on one of the first two returns". State each condition in the guide.

The cost: each step is one trigger, and the checker reaches step N by returning to town N times. Use `--only campaign_return` to check the steps alone after a change to them.

What the text on each return should hold: what the game just did, and the two or three things only the referee can decide. Keep it under 150 words. A long procedure in the feed on every return is not read.

## Rumours

1. **One trigger for each rumour,** on a rumour flag with values `r1`, `r2`, and so on, declared with one `group` so the guide lists them on one line. The `journal` is the module's words, with a label in front such as "Rumour: " so that it reads as hearsay. Change nothing else, so that a player can't tell a false rumour from a true one by its wording.
2. **The `fired` text has a fixed order:** the number and the site it points to, by the site's dungeon name. Then whether the module marks it as true, false, or pointing to a site. Then a sentence with the words "stop here", which tells a referee who also plays where to stop reading. Then what the module's key says about it.
3. **Give a verdict the module gives, and no other.** Use fixed forms: "The module marks it false.", "The module's key agrees with it: ...", "The module's key contradicts it: ..." with the fact, or "The module says nothing more about it." Don't call a rumour false because the key contradicts it. Mark anything you inferred as "this conversion's reading".
4. **Site guidance uses the same words about a rumour as the rumour's own text.** Send the site builders your wording, or the referee reads two verdicts.
5. **Report the module's own oddities** in the guide: a mark the legend doesn't define, marks no rumour uses. `ref/emphasis.txt` lists each run of bold or italic text with its page, and `ref/formatting-cues.txt` lists lines such as "marked in bold". Read the page image for each before you decide what a mark means.
6. **A rumour that points to content outside this adventure** says so in its `fired` text, and goes last in the automatic order.

```js
const STOP = "The rest of this text gives away what the module's key says, so stop here if you only want to know where the rumour points.";

onFlag('campaign_rumour_01', RUMOUR, 'r1', {
  journal: 'Rumour: A light burns in the old chandlery on nights when no one is there.',
  fired: `When the flag ${RUMOUR} is set to r1, the players read rumour 1 (the Chandlery). The module marks it as true. ${STOP} The module's key agrees with it: a lamp is lit in area 3.`,
});
```

## Patrons and scenario quests

A module's hook for a site is a quest, and the site builder writes it. [Patterns](../../adventure-format/references/patterns.md) has the method under "Quests from scenario text, and fees". Your part is getting the quest to the players before they travel.

1. Every scenario quest is activated by `FLAGS.scenario`, set to `scenarioValue(dungeonId)`. Three things set it: your start trigger, your return schedule, and the site's own `scenarioOnArrival(D)` trigger, for a party that turns up unasked.
2. You write no offer text. The site's quest has it, in the patron's voice, with the speaker named in the first sentence.
3. In the guide, list each value with `scenarioName(dungeonId)` beside it, so the referee can have a patron offer any scenario at any time. State the default fees from `FEES` and that they are the conversion's.
4. Say in the guide that a quest the referee completes by hand pays nothing by itself (probe `quest-reward-by-hand`), and which control gives the reward.

## Town events

1. One trigger for each event, on an event flag with values `e1`, `e2`, and so on. The referee rolls and sets the flag.
2. The `journal` announces what anyone in town would know. Leave out the event's title when the title gives away its cause.
3. The `fired` text gives the mechanical effect with the module's numbers. The game applies almost none of these, so each text says what the referee does by hand and with which control, or says that the game can't do it.
4. If an event's effect depends on a rule of the source system that B/X lacks, state the source rule in a clause, and record the carry in `ref/RULE-SYSTEM.md` as [rule systems](../../adventure-format/references/rule-systems.md) describes.

Leave the event roll to the referee unless the owner asks otherwise. An event changes prices or takes coin, and a referee should be present for that.

## Rival parties and named non-player characters

The engine can generate a random party of adventurers. It can't make the particular people a module names. Bundle them.

```js
const TOKEN = gearItem('campaign_sealed_letter', 'Sealed letter');

const captain = monsterCopy('veteran_2', {
  id: 'campaign_marrow',
  hp: 9,
  saveAs: ['fighter', 2],
  name: 'Marrow',
  display_name: 'Marrow',
  display_name_plural: 'Marrow',
  ac: 4,
  attacks: [attack('sword', '1d8')],
  abilities: [],
  defenses: 'keep',
  categories: 'keep',
  alignment: { options: ['neutral'], usual: 'neutral' },
  morale: 9,
  movement: 'keep',
  intro: 'The captain of the Ferrymen, a band of adventurers.',
  changes: { intelligent: true },
});

const MEET = flag('campaign.meet', {
  ferrymen: { setBy: 'referee', meaning: 'The Ferrymen appear 60 feet from the party.', when: 'the party meets them at a site' },
});
const LETTER = flag('campaign.letter', {
  party: { setBy: 'either', meaning: 'The first living member gets the sealed letter.', when: 'the party gets the letter by bargaining or theft', once: true },
});

const rivalTriggers = [
  onFlag('campaign_meet_ferrymen', MEET, 'ferrymen', {
    // `scout` is a second copy, made the same way as `captain`.
    consequences: [spawn(captain, 1, 60), spawn(scout, 1, 60)],
    fired: `When you set the flag ${MEET} to ferrymen, the game spawns the Ferrymen 60 feet from the party. Set it only while the party is at a site. ...`,
  }),
  trigger('campaign_marrow_defeated', monsterDefeated(captain), {
    consequences: [LETTER.set('party')],
    fired: `When Marrow is slain or routed, the game sets the flag ${LETTER} to party. The game counts a rout as a defeat.`,
  }),
  onFlag('campaign_letter_party', LETTER, 'party', {
    repeatable: false,
    consequences: [grantItem(TOKEN)],
    journal: 'The party has the sealed letter that Marrow carried.',
    fired: `When the flag ${LETTER} is set to party, the game puts the item Sealed letter in the first living member's pack. It does this once.`,
  }),
];
```

1. **One bundled monster for each person,** copied from the built-in monster nearest the class. Set `name`, `display_name`, and `display_name_plural` to the same capitalised name, so players see the name and the app treats it as one creature.
2. **Carry what the module states:** `hp` for hit points, `ac` for armour class, `attacks` for the weapon. `saveAs: [class, level]` gives the attack row and the saves of that class and level from the server's tables. Take the rest from the built-in monster, and say in referee text which numbers are borrowed. This assumes the source gives B/X-like numbers. If it doesn't, convert with [rule systems](../../adventure-format/references/rule-systems.md) first. What a class has at a level is in the SRD in the `bx-referee` plugin.
3. **A copy carries no treasure** unless you pass `carried: true`. The module lists what each person carries, so leave it off. Pass `changes: { intelligent: true }`, because the game otherwise judges a monster with no treasure to be unintelligent.
4. **Say what the copy keeps.** Pass `abilities: []`, or a list made with `ability(...)` for the person's spells, because the built-in monster's notes about leaders and lairs are wrong for a named person. Pass the module's `morale`, and its `movement` when the person moves at another rate. Pass `'keep'` for each of `defenses`, `categories`, `alignment`, `morale`, and `movement` that is right as it stands. The lint rule `monster-inherits` warns about anything kept without a word.
5. **Check `family_id`.** It reaches the player's browser. A thief copied from a bandit should not be labelled a bandit.
6. **Bring a party in with a flag:** one trigger on a meet flag, with one `spawn` for each member. The first spawn opens the encounter and the rest join it.
7. **Put everything else in that trigger's `fired` text:** each person's class, level, hit points, scores, alignment, manner, gear, spells, and belongings, and what the players' characters would know about the party.
8. **Give belongings by a second flag, once.** Roll unvalued coins and gems at build time with `hold` and `gems`, and print the amounts. The game has no command that gives a gem, so give its worth in coins with `grantCoins` and say so.

What the game does with them, which the referee text must say:

- A spawn is refused in town. The trigger still fires and would still write a journal entry, so a meeting trigger has none. The lint rule `journal-and-spawn` fails a trigger that has both.
- A spawned group rolls its reaction, and a spawn can't be given a stance (osrlib-python#484, probe `spawn-stance`). Tell the referee how to end a fight the roll started, by naming the End encounter option that leaves the area unresolved.
- Each named person is a group of one, so a spell that affects a group reaches one of them, and there is no morale check when the leader falls (osrlib-python#501).
- A monster has one attack, no missile attack, and casts nothing. Spells, bows, and second weapons are the referee's to describe.

**Give each party a reason to appear.** A party that arrives only when the referee thinks of it reads as a list of statistics. Look for a site whose story they belong to, and ask that site's builder for a trigger that brings them there once. That trigger writes a flag of the site's own, and a second trigger answers that write by setting your meet flag. Written that way, bxvtt keeps your meeting trigger's title, and the players' journal line can sit on the first trigger, before the meeting opens. Leave the other parties to the referee, and say so.

## Travel times and the hour of arrival

`travel_turns` belongs to the sites, in turns of ten minutes, 144 to a day. The campaign layer owns two things.

1. **The hour at the start.** See [The start of play](#the-start-of-play).
2. **A check of the whole table.** Build the whole adventure, start a game, set your start flag, and run `look` in town. The play tool lists each place with its travel time and the hour the party would arrive if it left now. If a site whose text expects daylight is reached after dark, tell the lead: either the travel time or the site's text has to change. The game has no night, so the referee decides the hour's effect, and the guide says so.

## The referee's guide

The guide is a set of triggers on one guide flag, each with no consequences and referee text in `fired`. The referee reads any of them on the Story tab without firing it. Setting the value copies the text into the referee's feed and Log.

Give it these values, and fewer if the module has less:

| Value | Holds |
| --- | --- |
| `start` | The introduction. See [The start of play](#the-start-of-play). |
| `between` | The module's whole procedure between adventures, as written, then what the game does by itself and the schedule. |
| One for each friendly place | The module's full terms for staying there. |
| One for each kind of reference | Hirelings, wandering monsters outside the sites, content the module describes but this adventure leaves out. |
| One for each part's flags | The flag lists. Generated. |

Rules for the text:

- One paragraph each, as labelled sentences. bxvtt drops line breaks.
- Split a text that passes about 400 words into several values, and have the first one name the others.
- Choose values that read as titles, because the value is all that distinguishes the rows: `hirelings`, not `g3`.
- Say which statements are the conversion's and which are the module's.
- Say where each referee action is done: the tab and the control's name.

## The flag lists, from flags.json

Don't write a list of another file's flags by hand. Flags change in every round, and a hand-written list is wrong within the hour.

**What every module exports.** Each site, `shared.mjs`, and your file declare flags with `flag(key, values, { owner })` and export them with `export const flags = exportFlags(FLAG_ONE, FLAG_TWO)`. Each value states:

| Field | Meaning | Example |
| --- | --- | --- |
| `setBy` | `game`, `referee`, or `either`. Required. | `'either'` |
| `meaning` | One sentence on what the value does. Required. | `'The gate of area 6 opens and stays open.'` |
| `when` | One clause on when it is set. For a referee value this is the instruction. | `'the party turns the wheel in area 4'` |
| `acts` | Whether the referee acts on it. True unless `setBy` is `game`. The guide lists only these. | |
| `once` | True when it works once. | `true` |
| `group` | A label for a run of values the guide lists as one line. | `'r1 to r24'` |

`owner`, the third argument, names the file that owns a flag other files also write or answer. A value that works by matching nothing, such as one that means "absent", is still declared, and its file accepts the `flag-unused` finding in `allow`.

A list is only as good as these sentences. If a generated line doesn't tell the referee when to set a value and what happens, ask the site's builder to rewrite `when` and `meaning`. Don't patch the line in your file.

**How your file uses the manifest.**

```js
const manifest = readFlags();
const PARTS = [...manifest.modules.map((part) => part.name).filter((name) => name !== 'campaign'), 'campaign'];

const GUIDE = flag('campaign.guide', {
  start: { setBy: 'referee', meaning: '...', when: 'play begins', once: true },
  ...Object.fromEntries(
    PARTS.map((name) => [`flags-${name}`, { setBy: 'referee', meaning: `Your log shows the flags of the part named ${name}.`, when: 'you want that list in front of you' }]),
  ),
});

// Every flag this file declares. The same list is this file's `flags` export.
const OWN = exportFlags(GUIDE, STAY, RUMOUR, RETURNS, ARRIVAL, MEET, LETTER);

const HELP = 'Type each value exactly, as text. A flag the game keeps for itself needs nothing from you.';
function flagList(name) {
  // This file's own list comes from its own declarations, and every other part's from the manifest.
  const { lines, kept } = flagGuide(name, name === 'campaign' ? OWN : manifest);
  const body = lines.length ? lines.join(' ') : 'This part has no flag for you to set.';
  const closing = kept.length ? ` The game keeps these for itself: ${kept.join(', ')}.` : '';
  return onFlag(`campaign_guide_flags_${name.replace(/-/g, '_')}`, GUIDE, `flags-${name}`, {
    fired: `When you set the flag ${GUIDE} to flags-${name}, this list of the flags of the part named ${name} is copied to your log. ${HELP} ${body}${closing}`,
  });
}

const guideTriggers = PARTS.map(flagList);
export const flags = OWN;
```

1. The build writes `.build/flags.json` from `shared.mjs` and every site before it loads your file. `readFlags()` reads it, and throws with the command to run if it is missing.
2. `flagGuide(part, source)` returns `lines`, one for each value the referee acts on, in the form `mill.sluice = open (you or the game set it): ...`, and `kept`, the flags the game keeps for itself. A flag that has both kinds of value is in `kept` with its game-only values in brackets. `source` is the manifest, or a list of declarations.
3. **Make your own list from your own declarations:** `flagGuide('campaign', exportFlags(GUIDE, STAY))`, as `flagList` does. The manifest's entries for your file come from the build before this one, so they are stale whenever you have just changed a flag.
4. You write only the frame: the opening sentence, the help line, and the closing sentence.

**What the build checks for you.** `flag-unknown` fails a trigger, quest, or gate that uses a key or value no module exports. `flag-unused` fails an exported value that nothing sets or tests. `node tools/flags.mjs` prints both, and `.build/flags.md` is a table of every flag with what sets it and what answers it.

**After every site change,** run `node tools/build.mjs`. That is the whole sync. If you find yourself rereading a site file to describe its flags, the site's export is missing something: ask its builder to add it.

## Checks before you report

1. `node tools/build.mjs --site campaign` builds, validates, and lints with no error, and `tools/heavy.sh node tools/check.mjs .build/campaign.json --no-maps` passes. Match the hash the build prints against the one the checker prints.
2. **Play the start and three returns.** Start a game with `node tools/play.mjs <slot> new --party playtest/parties/standard-level-1.json 4 --adventure .build/campaign.json`, set your start flag with `ref flag`, then send `enter_dungeon` and `travel_to_town` with `do`. Read `journal`: the opening comes before the first lead, and each return adds one rumour. Read `ref log` after one return and confirm that one count and one rumour fired. `ledger` prints one row for each return.
3. **Bring each rival party in at a site** and read the players' side: names and nothing else. End the meeting the way your text tells the referee to, take one step, and confirm nothing reopens.
4. **Run each service line** through the town screen's keyword rules.
5. **Read your player text:** `node tools/dump-text.mjs .build/campaign.json players`. No statistic, no verdict on a rumour, no flag key.
6. **In the whole adventure, check every statement your text makes about a site** against the built `<slug>.json`: site names, area numbers, which levels roll wandering monsters and how often, what each scenario pays, and the names a referee searches for. `node tools/dump-text.mjs <slug>.json referee --site <name>` prints a site's facts. These statements go stale when a site changes, and only you read the whole document.
7. **List every addition** in your account, as [patterns](../../adventure-format/references/patterns.md) describes under "Additions and how to list them": schedules, the start of play, fees you describe, borrowed statistics, rolled amounts, and each sentence of referee text that states something the module doesn't.
