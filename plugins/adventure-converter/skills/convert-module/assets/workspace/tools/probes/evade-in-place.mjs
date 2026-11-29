// Evading ends the encounter and leaves the party where it stood. A spawned group is then gone.
import { encounter, level } from './_harness.mjs';

export default {
  name: 'evade-in-place',
  section: 'Encounters',
  issue: 'osrlib-python#478',
  claim:
    'A party that evades stays on the cell where it met the monsters. A group that a spawn brought in is gone afterwards, and a keyed group is back on the next step.',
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
    const evaded = await game.must({ command_type: 'evade', drop: 'none' });
    const after = game.position().join(',');
    const next = await game.move('east');
    const groups = next.view.encounter?.groups.map((group) => group.label) ?? [];
    return {
      holds: evaded.mode === 'exploring' && before === after && groups.length === 1 && groups[0] === 'giant rat',
      saw: `the party evaded at ${before} and stood at ${after} afterwards, and the next step met ${groups.join(' and ') || 'nothing'}`,
    };
  },
};
