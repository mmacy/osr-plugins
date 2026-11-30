// A cache marked hidden stays out of the players' view until a search or a consequence finds it.
import { flagSet, level, lightTorch, setFlag, trigger } from './_harness.mjs';

// The players' view names a feature by an opaque id, so count the caches it lists.
const seen = (view) => (view.explored ?? []).flatMap((l) => l.features ?? []).some((f) => f.kind === 'treasure_cache');

export default {
  name: 'hidden-cache-search',
  section: 'Treasure',
  issue: null,
  claim:
    'A treasure cache with hidden true is not in the players\' view, even with the party standing on its cell. A passed search for secret doors on its cell finds it, and a set_hidden_state consequence shows it too.',
  async run(bench) {
    const spec = {
      levels: [
        level({
          mask: '####\n#aR#\n####',
          areas: { R: { id: 'room', features: [{ id: 'loose_stone', kind: 'treasure_cache', cell: [2, 1], coins: { gp: 5 }, hidden: true }] } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
      triggers: [
        trigger('probe_show', flagSet('probe.show', 'yes'), {
          consequences: [{ command_type: 'set_hidden_state', source: null, dungeon_id: 'probe', level_number: 1, feature_id: 'loose_stone', x: null, y: null, side: null, found: true }],
        }),
      ],
    };
    let searched = null;
    for (let seed = 1; seed <= 30 && searched === null; seed += 1) {
      const game = await bench.game(spec, { seed });
      await game.enter();
      await lightTorch(game);
      await game.move('east');
      const before = seen(await game.playerView());
      let passed = false;
      for (const member of game.view.party) {
        const outcome = await game.send({ command_type: 'search', kind: 'secret_doors', character_id: member.id });
        if (outcome.events.some((e) => e.code === 'exploration.detection.rolled' && e.passed)) passed = true;
        if (passed) break;
      }
      if (!passed) continue;
      searched = { before, after: seen(await game.playerView()) };
    }
    if (searched === null) throw new Error('seeds 1 to 30 never gave a passed search for secret doors');
    const second = await bench.game(spec);
    await second.enter();
    await lightTorch(second);
    await second.move('east');
    const hiddenStill = seen(await second.playerView());
    await second.must(setFlag('probe.show', 'yes'));
    const shown = seen(await second.playerView());
    return {
      holds: !searched.before && searched.after && !hiddenStill && shown,
      saw: `standing on its cell the players ${searched.before ? 'saw' : 'did not see'} the cache; after a passed search they ${searched.after ? 'saw' : 'did not see'} it; in a second game a set_hidden_state consequence ${shown ? 'showed' : 'did not show'} it`,
    };
  },
};
