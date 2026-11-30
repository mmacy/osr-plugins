// Every level is dark: a character with no light and no infravision can't search.
import { level } from './_harness.mjs';

export default {
  name: 'dark-levels',
  section: 'Light and sight',
  issue: 'osrlib-python#487',
  claim:
    'A level is dark unless it sets light to daylight (a field since osrlib 2.18.0), and this probe tests a dark one. A search is refused for a character with no light and no infravision, and accepted for a dwarf.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ####
            #ab#
            ####`,
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    const [fighter, dwarf] = game.view.party;
    const blind = await game.send({ command_type: 'search', kind: 'room_traps', character_id: fighter.id });
    const needsLight = !blind.accepted && blind.rejections[0]?.code === 'exploration.action.requires_light';
    const sighted = await game.send({ command_type: 'search', kind: 'room_traps', character_id: dwarf.id });
    return {
      holds: needsLight && sighted.accepted,
      saw: `with no light, a fighter's search was ${needsLight ? 'refused for want of light' : 'not refused'} and a dwarf's was ${sighted.accepted ? 'accepted' : 'refused'}`,
    };
  },
};
