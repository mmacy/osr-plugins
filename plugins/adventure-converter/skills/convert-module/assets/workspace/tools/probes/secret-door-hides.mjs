// An undiscovered secret door is a wall to the players in every way.
import { featuresInView, level, lightTorch } from './_harness.mjs';

export default {
  name: 'secret-door-hides',
  section: 'Light and sight',
  issue: null,
  claim:
    'An undiscovered secret door blocks movement and light and is drawn as a wall. The cell behind it, and a cache on that cell, are not in the players\' view until the door is found.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            #####
            #abH#
            #####`,
          doors: [[2, 1, 'east', { kind: 'secret' }]],
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
          features: [{ id: 'niche', kind: 'treasure_cache', description: 'a niche', cell: [3, 1], coins: { gp: 3 } }],
        }),
      ],
    });
    await game.enter();
    await lightTorch(game);
    await game.move('east');
    const explored = game.view.explored[0];
    const edge = explored.edges['3,1:west']?.kind;
    const cellKnown = explored.cells.some(([x, y]) => x === 3 && y === 1);
    const cacheSeen = featuresInView(game).length > 0;
    const walk = await game.move('east');
    await game.must({
      command_type: 'set_door_state',
      dungeon_id: 'probe',
      level_number: 1,
      x: 2,
      y: 1,
      direction: 'east',
      open: true,
      wedged: null,
      discovered: true,
      unlocked: null,
    });
    const found = (await game.playerView()).explored[0].features.length > 0;
    return {
      holds: edge === 'wall' && !cellKnown && !cacheSeen && !walk.accepted && found,
      saw: `beside the hidden door, lit, the players' view drew a ${edge}, ${cellKnown ? 'knew' : 'did not know'} the cell behind it, and ${cacheSeen ? 'listed' : 'did not list'} the cache there. With the door revealed and open the cache was ${found ? 'listed' : 'still not listed'}`,
    };
  },
};
