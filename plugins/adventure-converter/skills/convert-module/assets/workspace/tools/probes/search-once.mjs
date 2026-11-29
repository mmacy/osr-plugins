// A search is one roll for each character, for each kind, on each cell, for the whole game.
import { level } from './_harness.mjs';

export default {
  name: 'search-once',
  section: 'Light and sight',
  issue: null,
  claim: 'Each character gets one search of each kind on each cell. A second try by the same character on the same cell is refused.',
  async run(bench) {
    const game = await bench.game({ levels: [level({ mask: '####\n#ab#\n####', opens: [[1, 1, 'east']], entrance: [1, 1] })] });
    await game.enter();
    const dwarf = game.view.party[1].id;
    const search = { command_type: 'search', kind: 'secret_doors', character_id: dwarf };
    const first = await game.send(search);
    const second = await game.send(search);
    const refused = !second.accepted && second.rejections[0]?.code === 'exploration.search.already_tried';
    await game.move('east');
    const elsewhere = await game.send(search);
    return {
      holds: first.accepted && refused && elsewhere.accepted,
      saw: `a dwarf's first search was ${first.accepted ? 'accepted' : 'refused'}, a second on the same cell was ${refused ? 'refused as already tried' : 'accepted'}, and one on the next cell was ${elsewhere.accepted ? 'accepted' : 'refused'}`,
    };
  },
};
