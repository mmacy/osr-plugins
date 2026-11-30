// A treasure cache is listed for the players and can be emptied with one command, with no search.
import { featuresInView, level } from './_harness.mjs';

export default {
  name: 'cache-on-sight',
  section: 'Treasure',
  issue: 'osrlib-python#486',
  claim:
    'A treasure cache in the area the party stands in is in the players\' view and can be emptied with take_treasure, without a search.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ####
            #eA#
            ####`,
          areas: {
            A: {
              id: 'cellar',
              features: [{ id: 'loose_stone', kind: 'treasure_cache', description: 'A loose stone.', coins: { gp: 5 } }],
            },
          },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    await game.move('east');
    const cache = featuresInView(game).find((entry) => entry.kind === 'treasure_cache');
    if (!cache) return { holds: false, saw: 'the players\' view did not list the cache on entering its area' };
    const taken = await game.send({ command_type: 'take_treasure', feature_id: cache.id });
    return {
      holds: taken.accepted,
      saw: `the view listed the cache on entry, and take_treasure was ${taken.accepted ? 'accepted with no search' : 'refused'}`,
    };
  },
};
