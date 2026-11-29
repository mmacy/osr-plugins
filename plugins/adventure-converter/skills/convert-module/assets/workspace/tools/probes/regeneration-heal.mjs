// What `per_round` and `delay_rounds` do in a regeneration ability.
import { riserFight } from './_regeneration.mjs';

// Wound the riser, then hold. Returns how much it healed at the end of the round it was last hurt in,
// and at the end of each of the next two rounds.
async function healing(bench, params) {
  const fight = await riserFight(bench, params, { hp: 200 });
  let hurt = await fight.attack();
  for (let tries = 0; hurt.damage === 0 && tries < 5; tries += 1) hurt = await fight.attack();
  if (hurt.damage === 0) throw new Error('nobody hit the riser in six rounds');
  const next = await fight.wait();
  const later = await fight.wait();
  return [hurt.healed, next.healed, later.healed];
}

export default {
  name: 'regeneration-heal',
  section: 'Encounters',
  issue: null,
  claim:
    'A monster with a regeneration ability regains per_round hit points at the end of each round while it is hurt. With delay_rounds of 2 it regains nothing at the end of a round it was hurt in and starts at the end of the next. With delay_rounds of 0 it regains at the end of the round it was hurt in.',
  async run(bench) {
    const atOnce = await healing(bench, { per_round: 2, delay_rounds: 0 });
    const delayed = await healing(bench, { per_round: 2, delay_rounds: 2 });
    return {
      holds: atOnce.join() === '2,2,2' && delayed.join() === '0,2,2',
      saw: `a monster with per_round 2 healed ${atOnce.join(', ')} hit points at the ends of the round it was hurt in and the next two with delay_rounds 0, and ${delayed.join(', ')} with delay_rounds 2`,
    };
  },
};
