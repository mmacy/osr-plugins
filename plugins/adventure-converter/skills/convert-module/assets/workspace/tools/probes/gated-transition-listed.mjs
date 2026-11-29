// A gate on a transition stops the party using it, but the players' view still lists the transition.
import { flagEquals, gate, level } from './_harness.mjs';

export default {
  name: 'gated-transition-listed',
  section: 'Light and sight',
  issue: 'osrlib-python#547',
  claim:
    'A transition on a cell the party knows is in the players\' view whether or not its gate is met, so a gate does not hide a way down.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          number: 1,
          mask: '###\n#a#\n###',
          entrance: [1, 1],
          transitions: [
            {
              kind: 'stairs_down',
              position: [1, 1],
              to_level_number: 2,
              to_position: [1, 1],
              to_facing: 'east',
              requires: gate(flagEquals('probe.way', 'found'), { refusal: 'The floor is solid.' }),
            },
          ],
        }),
        level({ number: 2, mask: '###\n#a#\n###' }),
      ],
    });
    await game.enter();
    const listed = game.view.explored[0].transitions.some((entry) => entry.kind === 'stairs_down');
    const refused = await game.send({ command_type: 'use_stairs' });
    return {
      holds: listed && !refused.accepted,
      saw: `with its gate unmet, the stairs were ${listed ? 'listed in the players\' view' : 'absent from the players\' view'} and using them was ${refused.accepted ? 'accepted' : 'refused'}`,
    };
  },
};
