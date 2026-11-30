// A keyed encounter that the party leaves open-ended comes back when the party walks in again from
// outside its area, and not on a step inside it. Stated at osrlib 2.18.0. At 2.13.0 it came back on
// every step inside the area (osrlib-python#476).
import { encounter, has, level } from './_harness.mjs';

export default {
  name: 'keyed-reopens',
  section: 'Encounters',
  issue: 'osrlib-python#476',
  claim:
    'A keyed encounter that ended without a defeat does not open again on a step inside its area. It opens again when the party walks into the area from outside, and resolve_area stops it for good.',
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
    const reopenedInside = inside.mode === 'encounter' && has(inside, 'encounter.started');
    if (reopenedInside) return { holds: false, saw: 'a step inside the area reopened the encounter' };
    await game.move('west');
    await game.move('west');
    const again = await game.move('east');
    const reopenedFromOutside = again.mode === 'encounter' && has(again, 'encounter.started');
    if (!reopenedFromOutside) return { holds: false, saw: `a step inside the area did not reopen the encounter, and walking in again from outside left the party ${again.mode}` };
    await game.must({ command_type: 'end_encounter', outcome: 'parley', resolve_area: true });
    await game.move('west');
    const after = await game.move('east');
    return {
      holds: after.mode === 'exploring',
      saw: `a step inside the area did not reopen the encounter, walking in again from outside reopened it, and after resolve_area walking in again left the party ${after.mode}`,
    };
  },
};
