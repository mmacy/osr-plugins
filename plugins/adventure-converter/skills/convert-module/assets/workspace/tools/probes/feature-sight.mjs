// When the players' view shows a feature: with a cell, from outside by light. Without one, on entry.
import { featuresInView, level, lightTorch } from './_harness.mjs';

export default {
  name: 'feature-sight',
  section: 'Light and sight',
  issue: null,
  claim:
    'A feature with a cell is in the players\' view once light reaches that cell, from outside its area. Torchlight spreads through open edges, round corners, to cells within 3 of the party. It doesn\'t cross a wall or a shut door. A feature with no cell is in the view only after the party has entered its area. An unlit party sees neither from outside.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ##########
            #N#D######
            #abcRRkkk#
            ##Smmmmmm#
            ##########`,
          areas: {
            R: {
              id: 'room',
              features: [
                { id: 'anywhere', description: 'no cell' },
                { id: 'on_a_cell', description: 'on a cell', cell: [4, 2] },
              ],
            },
            // West and then north of where the party lights its torch, so no straight line reaches it.
            N: { id: 'nook', features: [{ id: 'in_the_nook', description: 'round a corner', cell: [1, 1] }] },
            // The cell south of the torch, through a wall. The open way round passes a cell 6 from the torch.
            S: { id: 'side_room', features: [{ id: 'through_the_wall', description: 'behind a wall', cell: [2, 3] }] },
            // One cell from the party's path, behind a door that stays shut.
            D: { id: 'closet', features: [{ id: 'in_the_closet', description: 'behind a shut door', cell: [3, 1] }] },
          },
          doors: [[3, 2, 'north']],
          opens: [
            [1, 2, 'north'],
            [1, 2, 'east'],
            [2, 2, 'east'],
            [3, 2, 'east'],
            [5, 2, 'east'],
            [8, 2, 'south'],
            [2, 3, 'east'],
          ],
          entrance: [1, 2],
        }),
      ],
    });
    const seen = () => featuresInView(game).map((entry) => entry.description).sort().join(' + ') || 'nothing';
    await game.enter();
    await game.move('east');
    const dark = seen();
    await lightTorch(game);
    const lit = seen();
    await game.move('east');
    await game.move('east');
    const inside = seen();
    return {
      holds: dark === 'nothing' && lit === 'on a cell + round a corner' && inside === 'no cell + on a cell + round a corner',
      saw: `two cells from the room the view listed ${dark} unlit and "${lit}" by torchlight, and inside the room "${inside}"`,
    };
  },
};
