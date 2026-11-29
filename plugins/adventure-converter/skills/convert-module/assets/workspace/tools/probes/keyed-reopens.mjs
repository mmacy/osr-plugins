// A keyed encounter that the party leaves open-ended comes back on the next step inside its area.
import { encounter, has, level } from './_harness.mjs';

export default {
  name: 'keyed-reopens',
  section: 'Encounters',
  issue: 'osrlib-python#476',
  claim:
    'A keyed encounter that ended without a defeat opens again on the next step inside its area, and stops only when the area is resolved.',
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
    await game.must({ command_type: 'end_encounter', outcome: 'parley', resolve_area: false });
    const inside = await game.move('east');
    const reopened = inside.mode === 'encounter' && has(inside, 'encounter.started');
    const crossedIn = has(inside, 'exploration.location.entered');
    // Without a reopened encounter there is nothing to end, so report the change and stop here.
    if (!reopened) return { holds: false, saw: `a step inside the area did not reopen the encounter, and left the party ${inside.mode}` };
    await game.must({ command_type: 'end_encounter', outcome: 'parley', resolve_area: true });
    const after = await game.move('west');
    return {
      holds: reopened && !crossedIn && after.mode === 'exploring',
      saw: `a step inside the area ${reopened ? 'reopened' : 'did not reopen'} the encounter, and after resolve_area the next step left the party ${after.mode}`,
    };
  },
};
