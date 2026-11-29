// A fixed stance is only the opening reaction: a parley rolls a new one.
import { encounter, has, level } from './_harness.mjs';

export default {
  name: 'parley-rerolls',
  section: 'Encounters',
  issue: 'osrlib-python#484',
  claim: 'A parley rolls the reaction again, even for a keyed encounter with a fixed stance.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ####
            #eA#
            ####`,
          areas: { A: { id: 'den', encounter: encounter([['kobold', 2]], { stance: 'friendly' }) } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    const opened = await game.move('east');
    const talk = await game.send({ command_type: 'parley', character_id: game.view.party[0].id });
    const rolled = has(talk, 'encounter.reaction.rolled');
    return {
      holds: opened.view.encounter.stance === 'friendly' && talk.accepted && rolled,
      saw: `the encounter opened ${opened.view.encounter.stance}, and a parley ${rolled ? 'rolled a new reaction' : 'rolled nothing'} (stance now ${talk.view.encounter?.stance ?? 'none'})`,
    };
  },
};
