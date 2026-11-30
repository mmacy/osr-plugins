// An undead creature that a cleric turns counts as defeated, and its area is resolved.
import { encounter, firings, has, level, monsterDefeated, setFlag, trigger } from './_harness.mjs';

export default {
  name: 'defeat-on-turning',
  section: 'Triggers and flags',
  issue: 'osrlib-python#485',
  claim:
    'A turned undead creature counts as defeated: the encounter ends, its monster_defeated trigger fires, and the creature doesn\'t meet the party again.',
  async run(bench) {
    for (let seed = 2; seed <= 9; seed += 1) {
      const game = await bench.game(
        {
          levels: [
            level({
              mask: `
                ####
                #eA#
                ####`,
              areas: { A: { id: 'crypt', encounter: encounter([['mummy', 1]], { stance: 'hostile' }) } },
              opens: [[1, 1, 'east']],
              entrance: [1, 1],
            }),
          ],
          triggers: [trigger('probe_laid', monsterDefeated('mummy'), { consequences: [setFlag('probe.mummy', 'gone')] })],
        },
        { seed },
      );
      await game.enter();
      await game.move('east');
      if (game.mode !== 'encounter') continue; // The party was surprised and the battle began.
      const cleric = game.view.party.find((member) => member.class_id === 'cleric');
      const turning = await game.send({ command_type: 'turn_undead', character_id: cleric.id });
      if (!has(turning, 'magic.turning.turned')) continue; // The roll failed, or the cleric destroyed it outright.
      const outcome = turning.events.find((event) => event.code === 'encounter.ended')?.outcome ?? 'still open';
      const fired = firings(turning, 'probe_laid');
      await game.move('west');
      const back = await game.move('east');
      return {
        holds: outcome === 'turned' && fired === 1 && back.mode === 'exploring',
        saw: `a cleric turned a mummy, the encounter ended as "${outcome}", the monster_defeated trigger fired ${fired} times, and the party's next entry ${back.mode === 'exploring' ? 'met nothing' : 'met it again'}`,
      };
    }
    throw new Error('seeds 2 to 9 never gave the cleric a turning that drove the mummy off');
  },
};
