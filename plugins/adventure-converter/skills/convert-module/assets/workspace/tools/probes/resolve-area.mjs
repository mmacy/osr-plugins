// resolve_area clears a keyed area before the party has met it.
import { encounter, flagSet, level, setFlag, trigger } from './_harness.mjs';

export default {
  name: 'resolve-area',
  section: 'Encounters',
  issue: 'osrlib-python#483',
  claim: 'A resolve_area consequence clears a keyed area the party has not met, with no encounter open, so walking in starts no encounter.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: '####\n#aR#\n####',
          areas: { R: { id: 'den', encounter: encounter([['giant_rat', 2]], { stance: 'attacks' }) } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
      triggers: [trigger('probe_clear', flagSet('probe.clear', 'yes'), { consequences: [{ command_type: 'resolve_area', source: null, dungeon_id: 'probe', level_number: 1, area_id: 'den' }] })],
    });
    await game.enter();
    await game.must(setFlag('probe.clear', 'yes'));
    const walked = await game.move('east');
    return { holds: walked.accepted && walked.mode === 'exploring', saw: `after the consequence, walking into the area left the party ${walked.mode}` };
  },
};
