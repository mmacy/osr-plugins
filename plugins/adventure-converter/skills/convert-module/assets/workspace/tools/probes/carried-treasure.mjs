// hoard: false stops the lair hoard only. Each monster still gets the treasure it carries.
import { encounter, level } from './_harness.mjs';

export default {
  name: 'carried-treasure',
  section: 'Treasure',
  issue: 'osrlib-python#488',
  claim: 'The engine rolls carried treasure (types P to V) for keyed monsters even when the encounter sets hoard to false. (From osrlib 2.18.0 carried_treasure: false on the encounter stops it.)',
  async run(bench) {
    const kobold = await bench.server.must('GET', '/v1/rules/monsters/kobold');
    if (!kobold.treasure.letters.includes('P')) throw new Error('the kobold no longer carries treasure type P');
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ####
            #eA#
            ####`,
          areas: { A: { id: 'den', encounter: encounter([['kobold', 3]], { stance: 'friendly', hoard: false }) } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    await game.move('east');
    const groups = (await game.referee()).encounter.groups;
    const carried = groups.flatMap((group) => Object.values(group.member_treasure ?? {}));
    const copper = carried.reduce((sum, bundle) => sum + (bundle.coins?.cp ?? 0), 0);
    return {
      holds: carried.length > 0 && copper > 0,
      saw: `${carried.length} of 3 kobolds in an encounter with hoard false carry treasure (${copper} cp between them)`,
    };
  },
};
