// What `revive` does in a regeneration ability, and what ends the fight.
import { riserFight } from './_regeneration.mjs';

export default {
  name: 'regeneration-revive',
  section: 'Encounters',
  issue: null,
  claim:
    'A monster whose regeneration has revive gets back up with 1 hit point at the end of the round that is the roll less 1 after the round it died in, so it fights again that many rounds after it fell and a roll of 1 costs it no turn. If every monster is down at once the fight ends, and the regenerating monster stays dead.',
  async run(bench) {
    // The roll is 3 or 4, so the monster is down for the rest of the round it died in and two or three more.
    const fight = await riserFight(bench, { revive: '1d2+2' }, { hp: 3 });
    let fell = null;
    let rose = null;
    let hp = null;
    for (let round = 1; round <= 12 && rose === null; round += 1) {
      const result = fight.up() ? await fight.attack() : await fight.wait();
      if (result.died && fell === null) fell = round;
      if (result.revived) {
        rose = round;
        hp = result.hp;
      }
    }
    if (fell === null) throw new Error('nobody killed a monster with 3 hit points in 12 rounds');
    const gap = rose === null ? null : rose - fell;

    const alone = await riserFight(bench, { revive: '1d2' }, { hp: 3, alone: true });
    let ended = null;
    for (let round = 1; round <= 12 && alone.game.mode === 'battle'; round += 1) {
      const result = await alone.attack();
      ended = result.outcome.events.find((event) => event.code === 'encounter.ended')?.outcome ?? ended;
    }
    return {
      holds: (gap === 2 || gap === 3) && hp === 1 && ended === 'victory' && alone.game.mode === 'exploring',
      saw: `a monster with revive 1d2+2 died in round ${fell} and ${rose === null ? 'did not get up in 12 rounds' : `got up at the end of round ${rose} with ${hp} hit points`}. A lone monster with revive 1d2 died and the fight ${ended === null ? 'went on' : `ended as "${ended}"`}`,
    };
  },
};
