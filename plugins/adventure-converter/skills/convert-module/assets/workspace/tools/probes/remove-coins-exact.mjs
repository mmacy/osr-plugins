// remove_coins takes exactly the coins named and makes no change.
import { coins, level, purse } from './_harness.mjs';

export default {
  name: 'remove-coins-exact',
  section: "The referee's commands",
  issue: 'osrlib-python#493',
  claim: 'remove_coins takes the exact denominations named and makes no change, so a fee in silver fails for a character who carries only gold.',
  async run(bench) {
    const game = await bench.game({ levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })] });
    await game.enter();
    const before = purse(game);
    if (before.gp < 1 || before.sp > 0) throw new Error(`the probe's fighter should carry gold and no silver, and carries ${JSON.stringify(before)}`);
    const payer = game.view.party[0].id;
    const silver = await game.send({ command_type: 'remove_coins', character_id: payer, coins: coins({ sp: 10 }) });
    const refused = !silver.accepted && silver.rejections[0]?.code === 'items.coins.insufficient';
    const gold = await game.send({ command_type: 'remove_coins', character_id: payer, coins: coins({ gp: 1 }) });
    return {
      holds: refused && gold.accepted,
      saw: `from a purse of ${before.gp} gp and no silver, taking 10 sp was ${refused ? 'refused' : 'accepted'} and taking 1 gp was ${gold.accepted ? 'accepted' : 'refused'}`,
    };
  },
};
