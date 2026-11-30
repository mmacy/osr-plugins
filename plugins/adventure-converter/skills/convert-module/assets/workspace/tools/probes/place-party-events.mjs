// A referee's placement inside a dungeon fires the landing area's area_entered trigger and no dungeon
// or level trigger. Stated at osrlib 2.18.0. At 2.13.0 it was the other way round.
import { areaEntered, dungeonEntered, firings, level, levelEntered, trigger } from './_harness.mjs';

export default {
  name: 'place-party-events',
  section: 'Triggers and flags',
  issue: 'osrlib-python#479',
  claim:
    'place_party inside a dungeon, into an area the party was not in, fires that area\'s area_entered trigger once and fires no dungeon_entered or level_entered trigger.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ####
            #eA#
            ####`,
          areas: { A: { id: 'room' } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
      triggers: [
        trigger('probe_dungeon', dungeonEntered()),
        trigger('probe_level', levelEntered(1)),
        trigger('probe_area', areaEntered('room')),
      ],
    });
    await game.enter();
    const placed = await game.place([2, 1]);
    const fired = ['probe_dungeon', 'probe_level', 'probe_area'].map((id) => firings(placed, id));
    return {
      holds: fired.join(',') === '0,0,1',
      saw: `placing the party in a room it was not in fired the dungeon trigger ${fired[0]} time, the level trigger ${fired[1]} time, and the area trigger ${fired[2]} times`,
    };
  },
};
