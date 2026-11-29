// Carried weight never slows a party. Past the maximum load it stops the party altogether.
import { level } from './_harness.mjs';

export default {
  name: 'load-stops',
  section: 'Time and travel',
  issue: 'osrlib-python#506',
  claim:
    'Under the default ruleset, carried coins don\'t lower a character\'s movement rate until the character is over the maximum load. Then the rate is 0 and the whole party is refused every move.',
  async run(bench) {
    const game = await bench.game({ levels: [level({ mask: '######\n#aaaa#\n######', entrance: [1, 1] })] });
    await game.enter();
    const porter = game.view.party.reduce((best, member) => (member.movement_rate_feet > best.movement_rate_feet ? member : best));
    const rate = async () => (await game.playerView()).party.find((member) => member.id === porter.id).movement_rate_feet;
    const before = porter.movement_rate_feet;
    await game.must({ command_type: 'grant_coins', character_id: porter.id, coins: { gp: 1400 } });
    const loaded = await rate();
    const walked = (await game.send({ command_type: 'move_party', direction: 'east' })).accepted;
    await game.must({ command_type: 'grant_coins', character_id: porter.id, coins: { gp: 400 } });
    const over = await rate();
    const refused = await game.send({ command_type: 'move_party', direction: 'east' });
    const reason = refused.rejections?.[0]?.params?.reason ?? 'no reason';
    return {
      holds: before > 0 && loaded === before && walked && over === 0 && !refused.accepted && reason === 'overloaded',
      saw: `a character who moved ${before} feet a turn moved ${loaded} with 1,400 gp more and ${over} with 1,800 gp more, and the party's next move was ${refused.accepted ? 'accepted' : `refused (${reason})`}`,
    };
  },
};
