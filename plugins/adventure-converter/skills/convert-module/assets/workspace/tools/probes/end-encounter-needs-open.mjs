// Nothing resolves a keyed area unless its encounter is open.
import { encounter, level } from './_harness.mjs';

export default {
  name: 'end-encounter-needs-open',
  section: "The referee's commands",
  issue: 'osrlib-python#483',
  claim:
    'end_encounter is refused while no encounter is open, so end_encounter cannot empty a keyed area before the party walks into it. (From osrlib 2.18.0 resolve_area can: see the probe resolve-area.)',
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
    const early = await game.send({ command_type: 'end_encounter', outcome: 'parley', resolve_area: true });
    const refused = !early.accepted && early.rejections[0]?.code === 'session.command.wrong_mode';
    const entered = await game.move('east');
    return {
      holds: refused && entered.mode === 'encounter',
      saw: `end_encounter from the next cell was ${refused ? 'refused' : 'accepted'}, and the keyed monsters ${entered.mode === 'encounter' ? 'still met the party' : 'were gone'}`,
    };
  },
};
