// The game checks monsters' morale in a fight, and reports the roll to the referee only.
import { encounter, fight, level } from './_harness.mjs';

export default {
  name: 'morale-checked',
  section: 'Encounters',
  issue: null,
  claim:
    'The game rolls morale for a group of monsters once one of them has died in a battle. The roll is a referee event, so a player sees a group flee and never sees a group hold.',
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
              areas: { A: { id: 'den', encounter: encounter([['giant_rat', 4]], { stance: 'attacks' }) } },
              opens: [[1, 1, 'east']],
              entrance: [1, 1],
            }),
          ],
        },
        { seed },
      );
      await game.enter();
      await game.move('east');
      const rounds = await fight(game);
      const events = rounds.flatMap((round) => round.events);
      const deaths = events.filter((event) => event.code === 'combat.death.died').length;
      const morale = events.filter((event) => event.code.startsWith('combat.morale.'));
      if (deaths === 0) continue;
      const hidden = morale.every((event) => event.visibility === 'referee');
      return {
        holds: morale.length > 0 && hidden,
        saw: `in a fight of ${rounds.length} rounds with ${deaths} deaths the game reported ${morale.length} morale checks (${[...new Set(morale.map((event) => event.code))].join(', ') || 'none'}), ${hidden ? 'all of them to the referee only' : 'some of them to the players'}`,
      };
    }
    throw new Error('seeds 2 to 8 never gave a fight in which a monster died');
  },
};
