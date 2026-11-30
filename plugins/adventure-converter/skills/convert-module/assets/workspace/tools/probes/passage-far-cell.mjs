// What the engine requires of a passage: a wall on its side, and a sealed cell beyond that wall.
import { level } from './_harness.mjs';

const passage = { kind: 'passage', position: [1, 1], side: 'east', to_level_number: 2, to_position: [1, 1], to_facing: 'east' };

export default {
  name: 'passage-far-cell',
  section: 'Doors and traps',
  issue: null,
  claim:
    'A passage stands on a wall. The cell across that wall, its far cell, must be on the grid, in no area, and walled on every side. Validation refuses anything else, and a move across the wall takes the party to the passage\'s destination. A second passage on the landing cell brings it back.',
  async run(bench) {
    const upper = (mask, extra = {}) => level({ number: 1, mask, entrance: [1, 1], transitions: [passage], ...extra });
    // The way back is a second passage on the landing cell, on the side the party came in by.
    const back = { kind: 'passage', position: [1, 1], side: 'west', to_level_number: 1, to_position: [1, 1], to_facing: 'west' };
    const lower = level({ number: 2, mask: '###\n#a#\n###', transitions: [back] });
    const valid = async (levelOne) => {
      const reply = await bench.server.must('POST', '/v1/adventures/validate', bench.server.document({ levels: [levelOne, lower] }));
      return reply.valid === true;
    };
    const sealed = await valid(upper('####\n#ab#\n####'));
    const sideOpen = await valid(upper('####\n#aa#\n####'));
    const inArea = await valid(upper('####\n#aA#\n####', { areas: { A: { id: 'far_room' } } }));
    const farOpen = await valid(upper('#####\n#abb#\n#####'));
    const offGrid = await valid(upper('##\n#a\n##'));
    const game = await bench.game({ levels: [upper('####\n#ab#\n####'), lower] });
    await game.enter();
    const crossed = (await game.move('east')).view.location.level_number === 2;
    const returned = (await game.move('west')).view.location.level_number === 1;
    return {
      holds: sealed && !sideOpen && !inArea && !farOpen && !offGrid && crossed && returned,
      saw: `validation ${sealed ? 'accepted' : 'refused'} a sealed far cell, and ${[sideOpen, inArea, farOpen, offGrid].filter(Boolean).length} of 4 broken layouts passed (open side, far cell in an area, far cell with an open edge, far cell off the grid). The move across the wall ${crossed ? 'reached' : 'did not reach'} the destination, and the move back ${returned ? 'returned' : 'did not return'}`,
    };
  },
};
