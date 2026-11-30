// A quest with no activation is active from the first command, and no event announces it.
import { level, narrative } from './_harness.mjs';

export default {
  name: 'quest-no-activation',
  section: 'Triggers and flags',
  issue: null,
  claim:
    'A quest whose activation is null is active from the start of a new game, before any command: the players\' view lists it (the view lists active quests only) with its offer and speaker. No quest_activated event is ever sent for it.',
  async run(bench) {
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      quests: [
        {
          id: 'probe_errand',
          name: 'Probe errand',
          activation: null,
          objectives: [{ id: 'go', name: 'Go there', when: { pattern: { pattern_type: 'dungeon_entered', dungeon_id: 'probe' }, conditions: [] }, hidden: false, reveal_when: null, narrative: narrative() }],
          rewards: [],
          completion: 'all',
          narrative: narrative({ offer: 'Please go there.', speaker: 'the probe' }),
        },
      ],
    });
    const start = await game.playerView();
    const quest = (start.quests ?? []).find((q) => q.id === 'probe_errand' || q.name === 'Probe errand');
    const entered = await game.enter();
    const announced = entered.events.some((e) => e.event_type === 'quest_activated');
    return {
      holds: Boolean(quest) && quest.narrative === 'Please go there.' && quest.speaker === 'the probe' && !announced,
      saw: `at the start the players' view ${quest ? `listed the quest with the offer "${quest.narrative}" from "${quest.speaker}"` : 'did not list the quest'}, and ${announced ? 'a' : 'no'} quest_activated event followed`,
    };
  },
};
