// Evading ends the encounter and moves the party back the way it came. A spawned group is then gone.
// Stated at osrlib 2.18.0. At 2.13.0 the party stayed on the cell where it met the monsters.
import { encounter, level } from './_harness.mjs';

export default {
  name: 'evade-in-place',
  section: 'Encounters',
  issue: 'osrlib-python#478',
  claim:
    'A party that evades is moved back to the cell it came from. A group that a spawn brought in is gone afterwards, and a keyed group is met again on the next step into its area.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            #####
            #eAA#
            #####`,
          areas: { A: { id: 'post', encounter: encounter([['giant_rat', 2]], { stance: 'friendly' }) } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    await game.move('east');
    await game.must({ command_type: 'spawn_monsters', template_id: 'kobold', count_fixed: 2, distance_feet: 20 });
    const before = game.position().join(',');
    const cameFrom = '1,1';
    const evaded = await game.must({ command_type: 'evade', drop: 'none' });
    const after = game.position().join(',');
    const next = await game.move('east');
    const groups = next.view.encounter?.groups.map((group) => group.label) ?? [];
    return {
      holds: evaded.mode === 'exploring' && before !== after && after === cameFrom && groups.length === 1 && groups[0] === 'giant rat',
      saw: `the party evaded at ${before} and stood at ${after} afterwards, and the next step met ${groups.join(' and ') || 'nothing'}`,
    };
  },
};
