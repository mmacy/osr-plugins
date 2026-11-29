// A referee's placement is reported as arriving in the dungeon, and never as entering an area.
import { areaEntered, dungeonEntered, firings, level, levelEntered, trigger } from './_harness.mjs';

export default {
  name: 'place-party-events',
  section: 'Triggers and flags',
  issue: 'osrlib-python#479',
  claim:
    'place_party inside a dungeon emits a dungeon-entered event, which fires dungeon_entered and level_entered triggers, and no area event, so an area_entered trigger does not fire. It runs no arrival checks.',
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
      holds: fired.join(',') === '1,1,0',
      saw: `placing the party in a room it was not in fired the dungeon trigger ${fired[0]} time, the level trigger ${fired[1]} time, and the area trigger ${fired[2]} times`,
    };
  },
};
