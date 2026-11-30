// How many can fight side by side depends on the open cells round the party, not on which area they
// belong to. Stated at osrlib 2.18.0. At 2.13.0 a one-cell area inside a room gave 2.
import { encounter, holdRound, level } from './_harness.mjs';

const kobolds = (stance) => encounter([['kobold', 6]], { stance });

// A 3 by 3 room. `post` is true when the cell inside the door is a one-cell area of its own.
const room = (post, stance) =>
  level({
    mask: post ? '######\n#eRRR#\n#ePRR#\n#eRRR#\n######' : '######\n#eRRR#\n#eRRR#\n#eRRR#\n######',
    areas: post
      ? { P: { id: 'post', encounter: kobolds(stance) }, R: { id: 'room' } }
      : { R: { id: 'room', encounter: kobolds(stance) } },
    opens: post
      ? [
          [1, 2, 'east'],
          [2, 2, 'east'],
          [2, 2, 'north'],
          [2, 2, 'south'],
        ]
      : [[1, 2, 'east']],
    entrance: [1, 2],
  });

export default {
  name: 'front-rank-width',
  section: 'Encounters',
  issue: 'osrlib-python#496',
  claim:
    'A one-cell area inside a 3 by 3 room no longer narrows a fight: 6 fight side by side there, as in the room as one area, and as many monsters attack. An area 1 by 3 gives 2 and an area 2 by 3 gives 4, so the width is twice the side of the largest square of open cells round the party, whatever area each cell is in.',
  async run(bench) {
    const width = async (spec) => {
      const game = await bench.game({ levels: [level(spec)] });
      await game.enter();
      return (await game.move('east')).view.encounter.formation_width;
    };
    const strip = await width({
      mask: '######\n#eRRR#\n######',
      areas: { R: { id: 'room', encounter: kobolds('friendly') } },
      opens: [[1, 1, 'east']],
      entrance: [1, 1],
    });
    const twoByThree = await width({
      mask: '######\n#eRRR#\n#eRRR#\n######',
      areas: { R: { id: 'room', encounter: kobolds('friendly') } },
      opens: [[1, 1, 'east']],
      entrance: [1, 1],
    });
    // The same six kobolds attack a party that holds, on a one-cell area and in the open room.
    const attackers = async (post) => {
      const game = await bench.game({ levels: [room(post, 'attacks')] }, { seed: 3 });
      await game.enter();
      await game.move('east');
      const widthHere = game.view.encounter.formation_width;
      let most = 0;
      for (let round = 0; round < 4 && game.mode === 'battle'; round += 1) {
        const outcome = await holdRound(game);
        const striking = new Set(
          outcome.events
            .filter((event) => event.code.startsWith('combat.attack.') && String(event.attacker_id).startsWith('monster'))
            .map((event) => event.attacker_id),
        );
        most = Math.max(most, striking.size);
      }
      return { width: widthHere, most };
    };
    const onPost = await attackers(true);
    const inRoom = await attackers(false);
    return {
      holds:
        onPost.width === 6 && inRoom.width === 6 && strip === 2 && twoByThree === 4 && onPost.most === 6 && inRoom.most === 6,
      saw: `side by side: ${onPost.width} on a one-cell area inside a 3 by 3 room, ${inRoom.width} with the room as one area, ${strip} in an area 1 by 3, ${twoByThree} in an area 2 by 3. Of six kobolds, ${onPost.most} attacked in a round on the one-cell area and ${inRoom.most} in the open room`,
    };
  },
};
