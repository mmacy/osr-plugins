// An example site: the old chandlery, a candle maker's shop with a cellar. It is invented for the
// toolkit, it uses most of the helpers in shared.mjs, and the toolkit's tests build and check it.
// Copy its shape, not its content. It stays in the workspace for the whole run as the model. When
// the first real site builds, take 'example' out of SITES in index.mjs and change nothing else:
// this file goes on building alone with `node tools/build.mjs --site example`, and its line in
// SCENARIOS (shared.mjs) is left out of the adventure because its site is no longer in SITES.
//
// The site is small, and it is shaped so that a party has choices to make:
//   two ways down to the cellar, and the players are told of both when they arrive
//   creatures the players learn of before they are committed: stirges seen from the yard, and rats
//     that keep to a nest the party can leave alone
//   a find that a clue points to, behind the rats' nest, so that looking for it is a risk
//   a door whose refusal says what opens it, so that one discovery changes where the party goes
//   a trapped box with a sign of its danger beside it
//
// What else it shows:
//   two levels joined by two stairs, a plain door, a locked door, and a door that needs a key
//   a keyed encounter, a creature a trigger brings in, and a creature restated from another system
//   a hidden cache behind a secret door, with a referee flag that makes the find certain
//   a schedule rolled when the adventure is built, moved on by a counter
//   a prompt for the referee, tagged with the command it needs
//   a scenario quest that a patron can offer in town and that pays a default fee
//   the flags, the hidden caches, and the instructions exported as data for the build
import {
  LevelBuilder,
  NO_WANDERING,
  STOP_HERE,
  areaEntered,
  attack,
  clause,
  counter,
  countedValues,
  creatureByTrigger,
  dungeonEntered,
  exportFlags,
  fee,
  flag,
  gate,
  gearItem,
  gems,
  guide,
  hasItem,
  hiddenSpace,
  hold,
  itemAcquired,
  jewellery,
  monsterCopy,
  monsters,
  narrative,
  notes,
  objective,
  onFlag,
  prompt,
  save,
  scenarioOffered,
  scenarioOnArrival,
  scheduleFromSeed,
  spawn,
  stairsPair,
  stated,
  takeItem,
  townEntered,
  trap,
  trigger,
  wandering,
  wanderingTable,
} from '../shared.mjs';

// The site's prefix. Monsters, items, triggers, quests, and flags are global to the adventure, so
// each of their ids starts with it. Areas and features are scoped to their level and need none.
const P = 'example';
// The dungeon's id. Players can see ids, so it gives nothing away.
const D = 'chandlery';
const QUEST = "The chandlers' seal";

// ---------------------------------------------------------------------------------------------
// Flags. Each is declared once here, used through the declaration below, and exported at the end.
// ---------------------------------------------------------------------------------------------

const CRATES = flag('chandlery.crates', {
  stacked: { setBy: 'game', meaning: 'The crates in area 2 still hide the hollow behind them.', when: 'the party first arrives' },
  moved: {
    setBy: 'referee',
    meaning: 'The hollow behind the crates opens on the map, and the party can step into it.',
    when: 'the party says it shifts the crates in the corner of area 2',
    once: true,
  },
});
const APPRENTICE = flag('chandlery.apprentice', {
  resting: { setBy: 'game', meaning: 'The dead apprentice rises each time the party enters area 3.', when: 'the party first arrives' },
  laid: {
    setBy: 'either',
    meaning: 'The apprentice is gone from area 3 for good.',
    when: 'the party lays the apprentice to rest some other way than by defeating it',
  },
});
const BELL = flag('chandlery.bell', {
  rung: { setBy: 'referee', meaning: 'Two giant rats come to the sound, 30 feet from the party.', when: 'a character rings the shop bell in area 1' },
});
// The party's visits, counted on each return to town. `rest` is the spare value the counter passes
// through when it starts again.
const VISITS = ['first', 'second', 'third'];
const VISIT = flag('chandlery.visit', {
  ...countedValues(VISITS, (name) => `The party is on its ${name} visit of the schedule.`, { when: 'the party returns to town' }),
  rest: { setBy: 'game', meaning: 'The schedule of visits is starting again.' },
});
const EAVES = flag('chandlery.eaves', {
  roost: {
    setBy: 'either',
    meaning: 'Stirges roost under the eaves over the shop door and come at the party when it next goes into area 1.',
    when: 'you want the stirges there on this visit, whatever the schedule says',
  },
  empty: { setBy: 'either', meaning: 'No stirges roost under the eaves on this visit.', when: 'you want the eaves empty on this visit' },
  met: { setBy: 'game', meaning: 'The stirges have met the party on this visit and do not come again.' },
});

// ---------------------------------------------------------------------------------------------
// Monsters and items. A copy carries no treasure of its own unless `carried` is set.
// ---------------------------------------------------------------------------------------------

// The invented module gives the rats no hit points, so the game rolls them.
const RAT = monsterCopy('giant_rat', { id: `${P}_rat`, name: 'Giant rat of the chandlery' });
// The module lists the apprentice at 9 hit points. It is one monster, so the copy fixes them.
const APPRENTICE_ZOMBIE = monsterCopy('zombie', {
  id: `${P}_apprentice`,
  hp: 9,
  name: 'The drowned apprentice',
  intro: `A chandler's apprentice who drowned in the great vat and still tends it.`,
});
// Stirges fight on the wing, so the copy moves at its flying rate.
const STIRGE = monsterCopy('stirge', { id: `${P}_stirge`, name: 'Stirge of the eaves', flies: true });
// Wandering monsters keep the carried treasure a wandering monster ordinarily has.
const WANDERING_RAT = monsterCopy('giant_rat', { id: `${P}_wandering_rat`, name: 'Wandering giant rat', carried: true });
const WANDERING_STIRGE = monsterCopy('stirge', { id: `${P}_wandering_stirge`, name: 'Wandering stirge', carried: true, flies: true });

// A creature restated from another rule system. The invented module says: "Yard dog: AC 12,
// HD 2d10, bite +2 (1d6), loyal to the chandler." The rule-system sheet turns that into 2 hit dice
// and armour class 7. `hd` sets the attack row, the saves, and the experience value from the
// server's tables, and each field a copy inherits is stated, so the copy keeps nothing by accident.
const YARD_DOG = monsterCopy('dire_wolf', {
  id: `${P}_yard_dog`,
  name: 'Yard dog of the chandlery',
  display_name: 'yard dog',
  display_name_plural: 'yard dogs',
  family_id: 'yard_dog',
  intro: 'A heavy, half-starved guard dog that still keeps the yard.',
  hd: 2,
  ac: 7,
  attacks: [attack('bite', '1d6')],
  abilities: [],
  defenses: 'keep',
  categories: 'keep',
  alignment: 'keep',
  morale: 9,
  movement: 'keep',
});

const KEY = gearItem(`${P}_brass_key`, 'Brass key');
const SEAL = gearItem(`${P}_guild_seal`, "Chandlers' seal");

// ---------------------------------------------------------------------------------------------
// The schedule. The invented module says: "Each time the party visits, there is an even chance that
// stirges roost under the shop's eaves." Nothing in the game rolls a percentage, so the roll is made
// here, once for each of three visits. The conditions: stirges on the first visit, when the site is
// new, and at least one visit without them.
// ---------------------------------------------------------------------------------------------
const { schedule: ROOST } = scheduleFromSeed('chandlery.eaves', {
  visits: VISITS.length,
  roll: (random) => (random.chance(50) ? 'roost' : 'empty'),
  fits: (s) => s[0] === 'roost' && s.includes('empty'),
});
const ROOST_TEXT = ROOST.map((value, n) => `${VISITS[n]} visit ${value === 'roost' ? 'stirges' : 'none'}`).join(', ');

// ---------------------------------------------------------------------------------------------
// Level 1: the yard, the shop, and the dipping room
// ---------------------------------------------------------------------------------------------

// One character is one 10-foot cell. `n` is the rats' nest, one cell in the corner of the dipping
// room, so that the rats are met only by a party that goes to them. `h` is the hollow behind the
// crates: one cell outside the room's outline, so the players' map shows nothing until it is found.
// `g` is the head of the yard steps and `s` the head of the inner stair.
const ground = new LevelBuilder({
  dungeonId: D,
  number: 1,
  mask: `
#############
#YYYSSSWWnh##
#YYYSSSWWW###
#YYYSSSWWW###
#g######s####
#############
`,
});

ground
  .area('Y', {
    id: 'yard',
    name: 'Chandlery yard',
    description:
      'A cobbled yard lies behind a sagging gate. Split tallow barrels are stacked against the wall. The shop door stands in the east wall under deep eaves, and a cellar hatch lies thrown back in the south corner.',
  })
  .area('g', {
    id: 'yard_steps',
    name: 'Yard steps',
    description: 'Under the lifted hatch, worn stone steps go down into the dark. The air that comes up is cold and smells of old fat.',
  })
  .area('S', {
    id: 'shop_front',
    name: 'Shop front (1)',
    description:
      'Shelves of grey candles line the shop, and a long counter runs down the middle. A brass bell hangs on a bracket by the door.',
    features: [
      {
        id: 'counter_drawer',
        kind: 'treasure_cache',
        description: 'A drawer under the counter hangs half open.',
        referee_notes: notes(
          'The module puts 14 silver pieces and the brass key to the cellar door in the drawer. It is in plain sight: the players see it and can empty it with one command.',
          `The bell: when a character rings it, set the flag ${BELL} to rung. ${STOP_HERE} Two rats come from the dipping room. The module says the rats answer the bell because the chandler fed them at closing time.`,
          // A schedule's lines go in the notes at the place it governs, not in the level's guidance.
          `The stirges: the module rolls an even chance on each visit that stirges roost under the eaves over this room's door. This conversion rolled it once for three visits: ${ROOST_TEXT}. The count moves on each time the party returns to town and then starts again.`,
        ),
        coins: stated({ sp: 14 }),
        item_ids: [KEY],
      },
    ],
  })
  .area('W', {
    id: 'dipping_room',
    name: 'Dipping room (2)',
    description:
      'Racks of half-dipped candles hang over cold troughs of tallow. Crates are stacked to the ceiling along the east wall, and a heavy door stands in the south wall.',
    features: [
      {
        id: 'tallow_crates',
        kind: 'custom',
        // The game shows a feature on a cell once light reaches the cell, which is often from the
        // doorway. Light stops at walls and shut doors.
        cell: [9, 2],
        description: 'Dust furs the crates against the east wall, except in the north-east corner, where the floor in front of one stack is scuffed clean.',
        referee_notes: notes(
          `The chandler hid the takings in a hollow in the wall behind the stack in the north-east corner, where the rats now nest. The players see no treasure in this room until the party finds the hollow. The scuffed floor is this conversion's clue.`,
          'The notes on the heap of sacking in that corner say how the hollow is found.',
        ),
      },
    ],
  })
  .area('n', {
    id: 'rats_nest',
    name: 'Corner by the crates',
    description: 'The crates in this corner stand a hand away from the wall.',
    // The module says the rats defend their nest and leave the rest of the room alone. A keyed
    // encounter that doesn't attack opens again on every step the party takes inside its area, so
    // the nest is a one-cell area. The stance is hostile: unless the party is surprised, it has a
    // round to fight, to back away, or to do something else. A creature that attacks on sight in a
    // room the party must cross would take every choice away.
    encounter: monsters([[RAT, '2d4']], { stance: 'hostile' }),
    features: [
      {
        id: 'sacking_heap',
        kind: 'custom',
        cell: [9, 1],
        description: 'A heap of chewed sacking and candle ends is banked against the crates in the north-east corner, and the floor around it is black with droppings.',
        // The party is standing here when it looks for the hollow, so the way to find it is in
        // this note and not only in the note on the crates, which belongs to the room.
        referee_notes: notes(
          'The rats nest here and defend the nest. They leave a party alone that keeps to the rest of the room.',
          'The module gives the rats no hit points, so the game rolls them.',
          `The hollow with the chandler's takings is in the wall behind the crates, on the east side of this corner. When the party says it shifts the crates here, set the flag ${CRATES} to moved. The hollow then opens on the map, and the party can step into it. A search for secret doors from this corner can also find it. The game rolls for that search, and the flag makes the find certain.`,
        ),
      },
    ],
  })
  .area('s', {
    id: 'cellar_stair',
    name: 'Cellar stair',
    description: 'Stone steps go down into the dark behind the heavy door.',
  })
  .join('n', 'W')
  .open([1, 3], 'south')
  .door([3, 2], 'east')
  .door([6, 2], 'east')
  // A thief can pick this lock. A party with no thief goes down by the yard steps.
  .door([8, 3], 'south', { locked: true });

const crates = hiddenSpace(ground, {
  symbol: 'h',
  area: {
    id: 'behind_the_crates',
    name: 'Hollow behind the crates',
    description: 'A hollow as deep as a cupboard is cut into the wall behind the stack.',
    features: [
      {
        id: 'takings_sack',
        kind: 'treasure_cache',
        // Only a party that has found the hollow reads this, so it can say what the thing is.
        description: 'A canvas sack sits in the hollow, tied at the neck with candle wick.',
        referee_notes: `The module says "a sack of silver, two gems, and the chandler's silver snuffer". This conversion turned the sack into coins by the module's measure, and the game's tables valued the gems and the snuffer. Each was rolled once when the adventure was built.`,
        coins: hold(`${P}.takings`, [[1, 'sack', 'sp']]),
        valuables: [...gems(`${P}.takings`, 2), ...jewellery(`${P}.takings`, ['Silver snuffer'])],
      },
    ],
  },
  doors: [[[9, 1], 'east']],
  reveal: {
    id: `${P}_crates_moved`,
    flag: CRATES,
    value: 'moved',
    fired: `When the party says it shifts the crates in the corner of area 2 of the chandlery, set the flag ${CRATES} to moved. The hollow behind them opens on the players' map, and the party can step into it.`,
    journal: 'The stack of crates comes away from the wall, and there is a hollow behind it.',
  },
});

// ---------------------------------------------------------------------------------------------
// Level 2: the cellar
// ---------------------------------------------------------------------------------------------

const cellar = new LevelBuilder({
  dungeonId: D,
  number: 2,
  mask: `
########
#c#VVV##
#ccVVV##
#c#VVV##
########
`,
});

cellar
  .area('c', {
    id: 'cellar_passage',
    name: 'Cellar passage',
    description: 'A passage of damp brick runs between two flights of steps. A door banded with iron stands in its east wall.',
  })
  .area('V', {
    id: 'vat_cellar',
    name: 'Vat cellar (3)',
    description: 'A copper vat as wide as a cart fills the middle of the cellar. Ladles and skimmers hang in rows on the far wall.',
    features: [
      {
        id: 'great_vat',
        kind: 'custom',
        cell: [4, 2],
        description: 'The great vat is full to the brim with tallow gone hard and yellow. Something has pushed up through the crust from below and left it broken.',
        referee_notes: notes(
          `The apprentice who drowned here rises from the vat each time the party comes in, while the flag ${APPRENTICE} reads resting. The players see a zombie. Once it is defeated it is gone for good.`,
          'The module lists it at 9 hit points. The game rolls its reaction. Ignore a friendly result, because the creature is mindless: it goes on skimming the vat until someone comes within reach.',
        ),
      },
      {
        id: 'iron_bound_box',
        kind: 'treasure_cache',
        // The dead rat is the sign of the needle, and it stays true after the box is opened.
        description: 'An iron-bound box sits on a shelf. A dead rat lies beside its hasp, one forepaw swollen black.',
        referee_notes: `The box holds the seal of the chandlers' guild. A needle in the hasp pricks whoever opens it: 1d4 damage, and a save versus poison avoids it. The dead rat is this conversion's warning. A thief who inspects the box can find the needle and remove it.`,
        item_ids: [SEAL],
        trap: trap({ kind: 'treasure', trigger: 'open', damage_dice: '1d4', save: save('death') }),
      },
    ],
  })
  // The door needs the brass key from the shop. The refusal and the success are players' text, and
  // the refusal says what the party is looking for.
  .door([2, 2], 'east', {
    requires: gate(hasItem(KEY), {
      refusal: 'The iron-banded door is locked. Its lock plate is brass, stamped with a candle, and the lock is too heavy to pick.',
      success: 'The brass key turns, and the iron-banded door swings in.',
    }),
  });

// A transition is one-way, so each flight of stairs is a pair.
const [stairsDown, stairsUp] = stairsPair(
  { dungeon: D, level: 1, at: [8, 4], facing: 'north' },
  { dungeon: D, level: 2, at: [1, 1], facing: 'south' },
);
const [yardDown, yardUp] = stairsPair(
  { dungeon: D, level: 1, at: [1, 4], facing: 'north' },
  { dungeon: D, level: 2, at: [1, 3], facing: 'north' },
);
ground.transition(stairsDown).transition(yardDown);
cellar.transition(stairsUp).transition(yardUp);

// ---------------------------------------------------------------------------------------------
// Triggers
// ---------------------------------------------------------------------------------------------

// The counter moves on each time the party returns to town, and each step sets the eaves for the
// visit that follows.
const visit = counter({
  id: `${P}_visit`,
  flag: VISIT,
  values: VISITS,
  spare: 'rest',
  on: townEntered(),
  each: (to, n, from) => ({
    consequences: [EAVES.set(ROOST[n])],
    fired: `When the party returns to town while the flag ${VISIT} reads ${from}, the game moves it on to ${to} and sets the flag ${EAVES} to ${ROOST[n]} for the party's next visit to the chandlery.`,
  }),
});

const [apprenticeRises, apprenticeFalls] = creatureByTrigger({
  id: `${P}_apprentice`,
  flag: APPRENTICE,
  home: 'resting',
  gone: 'laid',
  dungeon: D,
  level: 2,
  area: 'vat_cellar',
  template: APPRENTICE_ZOMBIE,
  count: 1,
  distance: 20,
  fired: `While the flag ${APPRENTICE} reads resting, each time the party enters area 3 of the chandlery from outside, the drowned apprentice climbs out of the great vat, 20 feet away. The game rolls its reaction.`,
  goneFired: `When the drowned apprentice is defeated, the game sets the flag ${APPRENTICE} to laid, and it rises no more. Set the flag to laid yourself if the party lays it to rest some other way.`,
  // The players learn who the creature was. The line is true for one destroyed and for one turned.
  goneJournal: 'The vat is still again. A leather apron, cut for a boy, floats in the broken tallow.',
});

const triggers = [
  // A party that turns up unasked still gets the quest.
  // The fee note is on the trigger that starts the quest. A level's guidance is not on screen in
  // town, where the quest is paid.
  scenarioOnArrival(D, { quest: QUEST, fee: 'institution', payer: 'a guild' }),
  trigger(`${P}_arrival`, dungeonEntered(D), {
    consequences: [CRATES.set('stacked'), APPRENTICE.set('resting'), VISIT.set(VISITS[0]), EAVES.set(ROOST[0])],
    fired: `When the party first arrives at the chandlery, the game sets the flags the site runs on: ${CRATES} to stacked, ${APPRENTICE} to resting, ${VISIT} to ${VISITS[0]}, and ${EAVES} to ${ROOST[0]}.`,
    // The players are told of both ways in before they choose one.
    journal: 'The chandlery has been shut since the autumn. No smoke rises from its chimney, and the gate hangs open. The shop door stands ajar, and in the corner of the yard a cellar hatch has been thrown back.',
  }),
  // What the party can see of the stirges before it goes in. It is listed after the arrival, which
  // sets the flag it tests, so it also fires on the first visit.
  trigger(`${P}_stirges_seen`, dungeonEntered(D), {
    conditions: [EAVES.is('roost')],
    repeatable: true,
    fired: `While the flag ${EAVES} reads roost, each time the party arrives at the chandlery, the players read in the journal that something roosts over the shop door. The yard steps are the way round.`,
    journal: 'Shapes the size of crows hang in a row under the eaves, over the shop door.',
  }),
  ...visit.triggers,
  // This trigger has no journal line, because the journal line of a trigger that spawns prints
  // after the game's own lines about the monsters, where it reads wrongly.
  trigger(`${P}_stirges_drop`, areaEntered(D, 1, 'shop_front'), {
    conditions: [EAVES.is('roost')],
    consequences: [EAVES.set('met'), spawn(STIRGE, '1d4', 20)],
    repeatable: true,
    fired: `While the flag ${EAVES} reads roost, when the party enters area 1 of the chandlery from outside, 1d4 stirges come in from under the eaves, 20 feet away, and the game sets the flag to met so that they come once in a visit.`,
  }),
  prompt(
    `${P}_bell_prompt`,
    areaEntered(D, 1, 'shop_front'),
    // The referee's line for one place doesn't give away another: what to do comes first, and what
    // the bell rouses comes after the stop sentence.
    `Each time the party enters area 1 of the chandlery: if a character rings the brass bell by the door, set the flag ${BELL} to rung. ${STOP_HERE} Two giant rats come from the dipping room to the sound.`,
  ),
  onFlag(`${P}_bell_rung`, BELL, 'rung', {
    consequences: [spawn(RAT, 2, 30)],
    fired: `When a character rings the shop bell, set the flag ${BELL} to rung. Two giant rats appear 30 feet from the party, wherever it is in the chandlery. The game rolls their reaction.`,
  }),
  // What the party can see of the rats from the door, once.
  trigger(`${P}_rats_seen`, areaEntered(D, 1, 'dipping_room'), {
    fired: 'When the party first enters area 2 of the chandlery, the players read in the journal that rats watch from the nest in the corner. The rats stay there unless the party goes to them.',
    journal: 'Eyes shine in a heap of sacking in the far corner of the dipping room. The rats there watch the party and stay where they are.',
  }),
  crates.trigger,
  apprenticeRises,
  apprenticeFalls,
];

// ---------------------------------------------------------------------------------------------
// The scenario quest. The invented module says: "The guild will pay well for the return of its
// seal, last seen in the chandler's cellar." It names no sum, so the quest pays the default fee.
// ---------------------------------------------------------------------------------------------

const quests = [
  {
    id: `${P}_guild_seal`,
    name: QUEST,
    activation: scenarioOffered(D),
    objectives: [
      // The objectives name places and things, not monsters, so they can be visible from the start.
      objective('cellar', 'Go down to the vat cellar', clause(areaEntered(D, 2, 'vat_cellar')), {
        progress: 'The party stands in the vat cellar of the chandlery.',
      }),
      objective('seal', "Find the chandlers' seal", clause(itemAcquired(SEAL)), {
        progress: "The party has the seal of the chandlers' guild.",
      }),
      // A quest that pays ends in town.
      objective('return', 'Bring the seal to the guild', clause(townEntered(), [hasItem(SEAL)]), {
        progress: 'The party is back in town with the seal.',
      }),
    ],
    rewards: [fee('institution'), takeItem(SEAL)],
    completion: 'all',
    concludes_adventure: false,
    narrative: narrative({
      // The offer names its speaker in the first sentence, in the speaker's voice.
      offer:
        "I am the warden of the chandlers' guild. Our seal went into old Hobb the chandler's cellar with him last autumn, and the guild can sign nothing without it. Bring it back and the guild will pay you well.",
      completion: "The warden turns the seal over twice and locks it away. The guild's clerks are already sharpening their pens.",
      speaker: "The warden of the chandlers' guild",
    }),
  },
];

// ---------------------------------------------------------------------------------------------
// The site
// ---------------------------------------------------------------------------------------------

const table = wanderingTable(`${P}_wanderers`, 'Wanderers in the chandlery', 1, [
  [1, 10, 'Giant rats from the tallow bins', WANDERING_RAT, '1d6'],
  [11, 16, 'Stirges from under the eaves', WANDERING_STIRGE, '1d4'],
  [17, 20, 'The yard dog, loose in the building', YARD_DOG, 1],
]);

export default {
  dungeons: [
    {
      id: D,
      name: 'The old chandlery',
      levels: [
        ground.build({
          entrance: [1, 2],
          wandering: wandering(1, 2, table),
          // A level's guidance holds only what the referee needs wherever the party stands, in
          // labelled parts in a fixed order. The schedule's lines are in the notes of the shop door's
          // place, and the fee note is on the trigger that starts the quest.
          guidance: guide(
            [
              'By hand',
              `Set the flag ${BELL} to rung (Story tab, with Show IDs on) when a character rings the shop bell. Set the flag ${CRATES} to moved when the party shifts the crates in the corner of area 2.`,
            ],
            ['Schedules', `Stirges roost under the eaves on some visits. The notes on the counter drawer in area 1 have the schedule. To overrule it, set the flag ${EAVES} to roost or to empty.`],
            ['Wandering monsters', '1 in 6 every 2 turns, on the module\'s table.'],
            ['Background', `${STOP_HERE} Rats nest in the north-east corner of area 2 and defend it. The chandler's takings are hidden behind their nest.`],
          ),
        }),
        cellar.build({
          wandering: NO_WANDERING,
          guidance: guide([
            'The apprentice',
            `A drowned apprentice rises from the vat in area 3 each time the party comes in, while the flag ${APPRENTICE} reads resting. The players see a zombie. The notes on the great vat say how it behaves.`,
          ]),
        }),
      ],
    },
  ],
  // In 10-minute turns. The invented module says the chandlery is an hour's walk from town.
  travel_turns: { [D]: 6 },
  triggers,
  quests,
  hooks: ["The chandlers' guild wants its seal back from a shop that has stood shut since the autumn."],
};

// What the build reads besides the document. tools/README.md describes each.
export const flags = exportFlags(CRATES, APPRENTICE, BELL, VISIT, EAVES);
// Caches the site says are hidden. The lint checks that each lies behind a secret door or a gate.
export const hidden = [...crates.hidden];
// Referee instructions, each tagged with the command the referee needs to carry it out.
export const instructions = [
  { at: `${P}_bell_prompt`, needs: BELL.set('rung') },
  { at: 'sacking_heap', needs: CRATES.set('moved') },
];
// Lint findings this site accepts, each with a reason: { rule, id, reason }.
export const allow = [];
