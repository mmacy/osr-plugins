// A flying monster closes at its fastest rate, its flying rate. Stated at osrlib 2.18.0. At 2.13.0 it
// closed at its ground rate (osrlib-python#474).
import { encounter, holdRound, level } from './_harness.mjs';

export default {
  name: 'flier-ground-rate',
  section: 'Encounters',
  issue: 'osrlib-python#474',
  claim: 'A flying monster closes on the party at its flying rate, not its ground rate. A stirge covers up to 60 feet a round, not 10.',
  async run(bench) {
    const stirge = await bench.server.must('GET', '/v1/rules/monsters/stirge');
    const ground = stirge.movement.find((mode) => mode.descriptor === null).encounter_rate_feet;
    const fastest = Math.max(...stirge.movement.map((mode) => mode.encounter_rate_feet));
    if (fastest <= ground) throw new Error('the stirge no longer has a faster mode than its ground rate');
    for (let seed = 1; seed <= 10; seed += 1) {
      const game = await bench.game(
        {
          levels: [
            level({
              mask: `
                ############
                #eAAAAAAAAA#
                ############`,
              areas: { A: { id: 'hall', encounter: encounter([['stirge', 1]], { stance: 'attacks' }) } },
              opens: [[1, 1, 'east']],
              entrance: [1, 1],
            }),
          ],
        },
        { seed },
      );
      await game.enter();
      const opened = await game.move('east');
      const start = opened.view.encounter.groups[0].distance_feet;
      if (start < ground + 15) continue;
      // A monster stops when it reaches the party, so a closing of more than the ground rate is the flying rate at work.
      const round = await holdRound(game);
      const end = round.view.encounter.groups[0].distance_feet;
      return {
        holds: start - end > ground && start - end <= fastest,
        saw: `a stirge ${start} feet away was ${end} feet away a round later (ground rate ${ground}, flying rate ${fastest})`,
      };
    }
    throw new Error('seeds 1 to 10 never put the stirge far enough away to tell the two rates apart');
  },
};
