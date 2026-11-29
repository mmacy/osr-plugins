// monster_defeated triggers fire when the encounter ends, once for each creature.
import { encounter, fight, firings, has, level, monsterDefeated, trigger } from './_harness.mjs';

export default {
  name: 'defeat-at-end',
  section: 'Triggers and flags',
  issue: 'osrlib-python#485',
  claim:
    'A monster_defeated trigger fires once for each creature of that template, and all of them fire when the encounter ends, not when each creature falls.',
  async run(bench) {
    for (let seed = 2; seed <= 8; seed += 1) {
      const game = await bench.game(
        {
          levels: [
            level({
              mask: `
                ####
                #eA#
                ####`,
              areas: { A: { id: 'den', encounter: encounter([['giant_rat', 3]], { stance: 'attacks' }) } },
              opens: [[1, 1, 'east']],
              entrance: [1, 1],
            }),
          ],
          triggers: [trigger('probe_down', monsterDefeated('giant_rat'))],
        },
        { seed },
      );
      await game.enter();
      await game.move('east');
      const rounds = await fight(game);
      const early = rounds.slice(0, -1);
      if (!early.some((round) => has(round, 'combat.death.died'))) continue;
      const earlyFirings = early.reduce((sum, round) => sum + firings(round, 'probe_down'), 0);
      const lastFirings = firings(rounds.at(-1), 'probe_down');
      return {
        holds: earlyFirings === 0 && lastFirings === 3,
        saw: `three giant rats died over ${rounds.length} rounds: the trigger fired ${earlyFirings} times before the last round and ${lastFirings} times in it`,
      };
    }
    throw new Error('seeds 2 to 8 never spread the deaths over more than one round');
  },
};
