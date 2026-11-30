// Arriving on a level by a passage or by stairs fires level_entered, then area_entered for the landing.
import { areaEntered, firings, level, levelEntered, trigger } from './_harness.mjs';

export default {
  name: 'level-arrival-events',
  section: 'Triggers and flags',
  issue: null,
  claim:
    'Arriving on another level by a passage or by stairs fires level_entered triggers and then area_entered triggers for the area of the landing cell.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          number: 1,
          mask: `
            #####
            #ab##
            #####`,
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
          transitions: [
            { kind: 'passage', position: [2, 1], side: 'east', to_level_number: 2, to_position: [1, 1], to_facing: 'east' },
            { kind: 'stairs_down', position: [1, 1], to_level_number: 2, to_position: [1, 1], to_facing: 'east' },
          ],
        }),
        level({
          number: 2,
          mask: `
            ####
            #LL#
            ####`,
          areas: { L: { id: 'landing' } },
        }),
      ],
      triggers: [trigger('probe_level_two', levelEntered(2)), trigger('probe_landing', areaEntered('landing', 2))],
    });
    await game.enter();
    const stairs = await game.must({ command_type: 'use_stairs' });
    const byStairs = ['probe_level_two', 'probe_landing'].map((id) => firings(stairs, id));
    await game.place([2, 1], 1, 'east');
    const passage = await game.move('east');
    const byPassage = ['probe_level_two', 'probe_landing'].map((id) => firings(passage, id));
    return {
      holds: byStairs.join(',') === '1,1' && byPassage.join(',') === '1,1',
      saw: `stairs fired the level trigger ${byStairs[0]} time and the landing's area trigger ${byStairs[1]} time, and a passage fired them ${byPassage[0]} and ${byPassage[1]} time`,
    };
  },
};
