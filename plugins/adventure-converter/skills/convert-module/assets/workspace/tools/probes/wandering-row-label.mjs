// When a wandering row mixes monster families, the players see the row's name as the group's label.
import { level } from './_harness.mjs';

const ROW_NAME = 'A mixed patrol';

export default {
  name: 'wandering-row-label',
  section: 'Encounters',
  issue: null,
  claim:
    'A wandering row that lists monsters of two families makes one group, and the players see the row\'s name as that group\'s label.',
  async run(bench) {
    const rows = Array.from({ length: 20 }, (_, index) => ({
      roll: index + 1,
      name: ROW_NAME,
      entry: { kind: 'monster', monster_ids: ['kobold', 'giant_rat'], variant_dice: null },
      count_dice: null,
      count_fixed: 8,
    }));
    const table = { id: 'probe_patrols', label: 'Probe patrols', min_level: 1, max_level: 1, rows, overrides_applied: [] };
    for (let seed = 1; seed <= 4; seed += 1) {
      const game = await bench.game(
        {
          levels: [
            level({
              mask: '####\n#ab#\n####',
              opens: [[1, 1, 'east']],
              entrance: [1, 1],
              wandering: { chance_in_six: 6, interval_turns: 1, table },
            }),
          ],
        },
        { seed },
      );
      await game.enter();
      for (let turn = 0; turn < 3 && game.mode === 'exploring'; turn += 1) {
        await game.must({ command_type: 'rest', kind: 'turn' });
      }
      if (game.mode === 'exploring') throw new Error('a 6 in 6 wandering check brought nothing in three turns');
      const families = new Set(Object.values((await game.referee()).monsters).map((monster) => monster.template_id ?? monster.template?.id));
      if (families.size < 2) continue; // All eight came from one family: the row's name is not used.
      const labels = (await game.playerView()).encounter.groups.map((group) => group.label);
      return {
        holds: labels.length === 1 && labels[0] === ROW_NAME,
        saw: `eight wanderers from two families met the party as "${labels.join('", "')}" (the row is named "${ROW_NAME}")`,
      };
    }
    throw new Error('seeds 1 to 4 never mixed the two families');
  },
};
