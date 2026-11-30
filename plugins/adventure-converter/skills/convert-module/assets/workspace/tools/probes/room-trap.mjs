// A room trap rolls 2 in 6 on every step into or inside its area, and springs once.
import { has, level, roomTrap } from './_harness.mjs';

export default {
  name: 'room-trap',
  section: 'Doors and traps',
  issue: 'osrlib-python#489',
  claim:
    'A room trap with trigger enter and no chance_in_six or resets (fields since osrlib 2.18.0) rolls a 2 in 6 chance on every move into a cell of its area, including moves inside the area, until it springs once. After that it never rolls again.',
  async run(bench) {
    for (let seed = 3; seed <= 9; seed += 1) {
      const game = await bench.game(
        {
          levels: [
            level({
              mask: `
                #####
                #eTT#
                #####`,
              areas: { T: { id: 'trapped_room', trap: roomTrap('1d4') } },
              opens: [[1, 1, 'east']],
              entrance: [1, 1],
            }),
          ],
        },
        { seed },
      );
      await game.enter();
      const steps = [];
      const path = ['east', 'east', 'west', 'east', 'west', 'east', 'west', 'east', 'west', 'east', 'west', 'east'];
      for (const direction of path) {
        const outcome = await game.move(direction);
        steps.push({
          roll: outcome.events.find((event) => event.code === 'exploration.detection.rolled' && event.kind === 'trap_spring'),
          sprung: has(outcome, 'exploration.trap.sprung'),
        });
        if (steps.filter((entry) => entry.sprung).length === 1 && steps.length >= steps.findIndex((entry) => entry.sprung) + 5) break;
      }
      const sprungAt = steps.findIndex((entry) => entry.sprung);
      if (sprungAt < 1) continue; // Sprung on the way in, or not at all: this seed can't show a roll inside the area.
      const before = steps.slice(0, sprungAt + 1);
      const after = steps.slice(sprungAt + 1);
      const everyStepRolled = before.every((entry) => entry.roll?.chance === 2);
      const quietAfter = after.every((entry) => !entry.roll && !entry.sprung);
      return {
        holds: everyStepRolled && quietAfter && after.length >= 4,
        saw: `the trap rolled at ${before.map((entry) => entry.roll?.chance ?? 'no roll').join(', ')} in 6 on steps 1 to ${sprungAt + 1}, sprang on step ${sprungAt + 1}, and ${quietAfter ? 'never rolled again' : 'rolled again'} in ${after.length} more steps`,
      };
    }
    throw new Error('seeds 3 to 9 never sprang the trap on a step inside the area');
  },
};
