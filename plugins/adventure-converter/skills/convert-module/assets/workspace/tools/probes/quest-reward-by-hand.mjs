// A quest's rewards are paid when the game completes it, not when the referee does.
import { coins, flagSet, level, narrative, purse } from './_harness.mjs';

const errand = {
  id: 'probe_errand',
  name: 'An errand',
  activation: null,
  objectives: [
    {
      id: 'done',
      name: 'Do the errand',
      when: { pattern: flagSet('probe.errand', 'done'), conditions: [] },
      hidden: false,
      reveal_when: null,
      narrative: narrative({ progress: 'Done.' }),
    },
  ],
  rewards: [{ command_type: 'grant_coins', source: null, character_id: '@first', coins: coins({ gp: 25 }) }],
  completion: 'all',
  concludes_adventure: false,
  narrative: narrative({ offer: 'Run an errand.', completion: 'Paid.' }),
};

export default {
  name: 'quest-reward-by-hand',
  section: "The referee's commands",
  issue: 'osrlib-python#546',
  claim: 'A quest pays its rewards when an objective\'s event completes it. A quest the referee completes with complete_quest pays nothing.',
  async run(bench) {
    const spec = { levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })], quests: [errand] };
    const byHand = await bench.game(spec);
    await byHand.enter();
    const handBefore = purse(byHand).gp;
    await byHand.must({ command_type: 'complete_quest', quest_id: 'probe_errand' });
    const handPaid = purse(byHand).gp - handBefore;
    const byEvent = await bench.game(spec);
    await byEvent.enter();
    const eventBefore = purse(byEvent).gp;
    await byEvent.flag('probe.errand', 'done');
    const eventPaid = purse(byEvent).gp - eventBefore;
    return {
      holds: handPaid === 0 && eventPaid === 25,
      saw: `a 25 gp reward paid ${eventPaid} gp when the objective's event completed the quest and ${handPaid} gp when the referee completed it`,
    };
  },
};
