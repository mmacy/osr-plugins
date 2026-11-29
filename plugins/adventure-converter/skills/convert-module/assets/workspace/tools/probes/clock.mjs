// The clock starts at zero, which is midnight, and a trip adds its travel time.
import { level } from './_harness.mjs';

export default {
  name: 'clock',
  section: 'Time and travel',
  issue: 'osrlib-python#548',
  claim:
    'A new game\'s clock starts at 0 rounds, which the apps show as midnight of day 1. Entering a dungeon adds its travel_turns at 60 rounds a turn. Nothing in the format marks day or night.',
  async run(bench) {
    const game = await bench.game({ levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })], travel_turns: 3 });
    const start = (await game.playerView()).clock_rounds;
    const arrived = (await game.enter()).view.clock_rounds;
    return {
      holds: start === 0 && arrived === 180,
      saw: `the clock read ${start} rounds at the start and ${arrived} after a trip of 3 turns`,
    };
  },
};
