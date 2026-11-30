// A door the party opened swings shut behind it. A door the referee opened stays open.
import { has, level } from './_harness.mjs';

const refereeOpens = (x) => ({
  command_type: 'set_door_state',
  dungeon_id: 'probe',
  level_number: 1,
  x,
  y: 1,
  direction: 'east',
  open: true,
  wedged: null,
  discovered: null,
  unlocked: null,
});

export default {
  name: 'door-swings-shut',
  section: 'Doors and traps',
  issue: null,
  claim:
    'A door the party opened swings shut once the party no longer stands beside it, and it does so again after the referee reopens it. A door that only set_door_state ever opened stays open.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            #######
            #abcde#
            #######`,
          doors: [
            [1, 1, 'east'],
            [3, 1, 'east'],
          ],
          opens: [
            [2, 1, 'east'],
            [4, 1, 'east'],
          ],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    await game.must(refereeOpens(1));
    await game.move('east');
    await game.move('east');
    await game.must({ command_type: 'open_door', direction: 'east' });
    await game.move('east');
    const walkedOn = await game.move('east');
    const shut = has(walkedOn, 'exploration.door.swung_shut');
    await game.move('west');
    const blocked = await game.move('west');
    await game.must({ command_type: 'open_door', direction: 'west' });
    await game.move('west');
    await game.move('west');
    const refereeDoor = await game.move('west');
    // The referee now reopens the door that the party opened earlier. It still counts as the party's.
    await game.move('east');
    await game.move('east');
    await game.must(refereeOpens(3));
    await game.move('east');
    const again = has(await game.move('east'), 'exploration.door.swung_shut');
    return {
      holds: shut && !blocked.accepted && refereeDoor.accepted && again,
      saw: `the door the party opened ${shut ? 'swung shut' : 'stayed open'} when the party walked on, the door only the referee opened was ${refereeDoor.accepted ? 'still open' : 'shut'} when the party came back to it, and the party's door ${again ? 'swung shut again' : 'stayed open'} after the referee reopened it`,
    };
  },
};
