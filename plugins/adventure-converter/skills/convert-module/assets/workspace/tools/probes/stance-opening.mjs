// What each fixed stance does in the command that opens a keyed encounter.
import { encounter, level } from './_harness.mjs';

const den = (stance) => ({
  levels: [
    level({
      mask: `
        ####
        #eA#
        ####`,
      areas: { A: { id: 'den', encounter: encounter([['kobold', 3]], { stance }) } },
      opens: [[1, 1, 'east']],
      entrance: [1, 1],
    }),
  ],
});

async function open(bench, stance, seed) {
  const game = await bench.game(den(stance), { seed });
  await game.enter();
  const outcome = await game.move('east');
  const started = outcome.events.find((event) => event.code === 'encounter.started');
  return { game, mode: outcome.mode, alone: started.party_surprised && !started.monsters_surprised };
}

export default {
  name: 'stance-opening',
  section: 'Encounters',
  issue: 'osrlib-python#484',
  claim:
    'A stance of attacks joins battle in the command that opens the encounter. A stance of hostile leaves the party a round to act, unless the party alone is surprised, and then battle joins at once. A friendly stance never starts a fight.',
  async run(bench) {
    const attacks = await open(bench, 'attacks', 1);
    const friendly = await open(bench, 'friendly', 1);
    const waited = await friendly.game.send({ command_type: 'wait' });
    const hostile = [];
    for (let seed = 1; seed <= 10; seed += 1) {
      hostile.push(await open(bench, 'hostile', seed));
      if (hostile.some((sample) => sample.alone) && hostile.some((sample) => !sample.alone)) break;
    }
    if (!hostile.some((sample) => sample.alone) || !hostile.some((sample) => !sample.alone)) {
      throw new Error('seeds 1 to 10 did not show both a party surprised alone and a party that was not');
    }
    const consistent = hostile.every((sample) => (sample.alone ? sample.mode === 'battle' : sample.mode === 'encounter'));
    return {
      holds: attacks.mode === 'battle' && friendly.mode === 'encounter' && waited.mode === 'encounter' && consistent,
      saw: `attacks opened in ${attacks.mode}, friendly in ${friendly.mode} and ${waited.mode} after a wait, hostile in ${hostile
        .map((sample) => `${sample.mode}${sample.alone ? ' (party surprised alone)' : ''}`)
        .join(', ')}`,
    };
  },
};
