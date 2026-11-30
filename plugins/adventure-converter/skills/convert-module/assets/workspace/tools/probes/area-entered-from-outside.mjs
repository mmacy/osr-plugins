// An area_entered trigger fires on crossing into the area, not on each step inside it.
import { areaEntered, firings, level, trigger } from './_harness.mjs';

export default {
  name: 'area-entered-from-outside',
  section: 'Triggers and flags',
  issue: null,
  claim: 'An area_entered trigger fires when the party crosses into the area from outside, and not on a step inside it.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            #####
            #eAA#
            #####`,
          areas: { A: { id: 'room' } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
      triggers: [trigger('probe_in', areaEntered('room'))],
    });
    await game.enter();
    const seen = [];
    for (const direction of ['east', 'east', 'west', 'west', 'east']) {
      seen.push(firings(await game.move(direction), 'probe_in'));
    }
    return {
      holds: seen.join(',') === '1,0,0,0,1',
      saw: `firings on in, deeper, back, out, in again: ${seen.join(', ')}`,
    };
  },
};
