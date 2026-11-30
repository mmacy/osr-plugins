// What `blocked_by` does in a regeneration ability.
import { riserFight } from './_regeneration.mjs';

const OIL = 'oil_flask';
const throwOil = (group) => ({ action: 'use_item', item_id: OIL, target_group_id: group.id });

async function withOil(bench, hp, revive) {
  const fight = await riserFight(bench, { revive, blocked_by: ['fire'] }, { hp });
  const thrower = fight.game.view.party.at(-1).id;
  await fight.game.must({ command_type: 'grant_item', character_id: thrower, item_id: OIL, quantity: 6 });
  // The thrower throws oil each round until the riser falls. The rest of the party holds.
  const burn = async () => {
    for (let tries = 0; tries < 5; tries += 1) {
      const outcome = await fight.one(thrower, throwOil);
      if (!outcome.accepted) throw new Error(`the oil was refused: ${outcome.rejections[0]?.code}`);
      const result = fight.read(outcome);
      if (result.died || result.permanent) return result;
    }
    throw new Error('five flasks of oil never felled the riser');
  };
  const rises = async (rounds) => {
    for (let round = 0; round < rounds; round += 1) if ((await fight.wait()).revived) return true;
    return false;
  };
  return { fight, thrower, burn, rises };
}

export default {
  name: 'regeneration-fire',
  section: 'Encounters',
  issue: 'osrlib-python#508',
  claim:
    'A monster with revive stays dead only when damage of an element in blocked_by has alone reached its full hit points. A monster killed by fire after other damage gets up again. A monster that is down can\'t be attacked, so the party can\'t burn it where it lies.',
  async run(bench) {
    // Three hit points, and fire does all the damage: it stays dead.
    const small = await withOil(bench, 3, '1d2');
    const burnt = await small.burn();
    const smallRose = await small.rises(4);

    // Thirty hit points: swords fell it, it can't be burned while it is down, and fire then kills it for a while only.
    const big = await withOil(bench, 30, '1d2+1');
    let felled = false;
    for (let round = 0; round < 12 && !felled; round += 1) felled = (await big.fight.attack()).died;
    if (!felled) throw new Error('nobody killed a monster with 30 hit points in 12 rounds');
    const onTheBody = await big.fight.one(big.thrower, throwOil);
    const refusal = onTheBody.accepted ? 'accepted' : onTheBody.rejections[0]?.code;
    const firstRise = onTheBody.accepted ? big.fight.read(onTheBody).revived : await big.rises(4);
    if (!firstRise && !(await big.rises(4))) throw new Error('the 30 hit point riser never got up after the swords');
    const burntAgain = await big.burn();
    const bigRose = await big.rises(4);

    return {
      holds:
        burnt.permanent &&
        !smallRose &&
        refusal === 'battle.declaration.no_target' &&
        burntAgain.died &&
        !burntAgain.permanent &&
        bigRose,
      saw: `fire killed a monster of 3 hit points ${burnt.permanent ? 'for good' : 'for a while'}, and it ${smallRose ? 'got up' : 'stayed down'}. Oil thrown at a monster that was down was ${refusal === 'accepted' ? 'accepted' : `refused (${refusal})`}. Fire killed a monster of 30 hit points that had got up with 1 ${burntAgain.permanent ? 'for good' : 'for a while'}, and it ${bigRose ? 'got up again' : 'stayed down'}`,
    };
  },
};
