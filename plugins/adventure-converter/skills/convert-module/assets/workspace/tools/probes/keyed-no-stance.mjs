// A keyed encounter with no stance rolls its reaction, like a group the party met by chance.
import { encounter, has, level } from './_harness.mjs';

export default {
  name: 'keyed-no-stance',
  section: 'Encounters',
  issue: null,
  claim: 'A keyed encounter whose stance is null rolls its reaction when it opens. A keyed encounter with a stance rolls nothing.',
  async run(bench) {
    const open = async (stance) => {
      const game = await bench.game({
        levels: [
          level({
            mask: `
              ####
              #eA#
              ####`,
            areas: { A: { id: 'den', encounter: encounter([['kobold', 2]], { stance }) } },
            opens: [[1, 1, 'east']],
            entrance: [1, 1],
          }),
        ],
      });
      await game.enter();
      return has(await game.move('east'), 'encounter.reaction.rolled');
    };
    const unset = await open(null);
    const fixed = await open('indifferent');
    return {
      holds: unset && !fixed,
      saw: `a keyed encounter with no stance ${unset ? 'rolled' : 'did not roll'} its reaction, and one with a stance ${fixed ? 'rolled too' : 'rolled nothing'}`,
    };
  },
};
