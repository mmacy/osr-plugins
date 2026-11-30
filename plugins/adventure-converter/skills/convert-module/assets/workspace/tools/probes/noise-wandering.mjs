// Forcing a door makes noise, and noise adds 1 in 6 to the next wandering check, even at 0 in 6.
import { level } from './_harness.mjs';

async function firstCheck(bench, force) {
  const game = await bench.game(
    {
      levels: [
        level({
          mask: `
            ####
            #ab#
            ####`,
          doors: [[1, 1, 'east', { stuck: true }]],
          entrance: [1, 1],
          wandering: { chance_in_six: 0, interval_turns: 2, table: null },
        }),
      ],
    },
    { seed: 5 },
  );
  await game.enter();
  if (force) await game.must({ command_type: 'force_door', direction: 'east', character_id: game.view.party[3].id });
  for (let turn = 0; turn < 4 && game.mode === 'exploring'; turn += 1) {
    const rested = await game.must({ command_type: 'rest', kind: 'turn' });
    const check = rested.events.find((event) => event.code === 'exploration.wandering.checked');
    if (check) return check.chance;
  }
  throw new Error('four turns passed with no wandering check');
}

export default {
  name: 'noise-wandering',
  section: 'Doors and traps',
  issue: 'osrlib-python#494',
  claim:
    'An attempt to force a door adds 1 in 6 to the level\'s next wandering check, so a level set to 0 in 6 checks at 1 in 6 after one.',
  async run(bench) {
    const quiet = await firstCheck(bench, false);
    const noisy = await firstCheck(bench, true);
    return {
      holds: quiet === 0 && noisy === 1,
      saw: `on a level set to 0 in 6, the next check was at ${quiet} in 6 with no noise and ${noisy} in 6 after forcing a door`,
    };
  },
};
