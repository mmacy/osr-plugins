// A room trap that resets springs again, at the chance it states.
import { level, roomTrap } from './_harness.mjs';

const springs = (outcome) => outcome.events.filter((e) => e.code === 'exploration.trap.sprung').length;

export default {
  name: 'trap-resets',
  section: 'Doors and traps',
  issue: null,
  claim:
    'A room trap with resets true and chance_in_six 6 springs on every move into its area, again and again, and a set_trap_state disarmed stops it. The same trap without resets springs once.',
  async run(bench) {
    const make = (resets) => ({
      levels: [
        level({
          mask: '#####\n#aTT#\n#####',
          areas: { T: { id: 'spores', trap: { ...roomTrap('1d2'), chance_in_six: 6, resets } } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
    });
    const walk = async (game, steps) => {
      let total = 0;
      for (const direction of steps) total += springs(await game.move(direction));
      return total;
    };
    const game = await bench.game(make(true));
    await game.enter();
    const sprung = await walk(game, ['east', 'east', 'west', 'east']);
    await game.must({ command_type: 'set_trap_state', dungeon_id: 'probe', level_number: 1, area_id: 'spores', feature_id: null, state: 'disarmed' });
    const afterDisarm = await walk(game, ['west', 'east']);
    const once = await bench.game(make(false));
    await once.enter();
    const single = await walk(once, ['east', 'east', 'west', 'east']);
    return {
      holds: sprung === 4 && afterDisarm === 0 && single === 1,
      saw: `four moves in the resetting trap's area sprang it ${sprung} times, two more after set_trap_state disarmed sprang it ${afterDisarm} times, and the same moves sprang a trap without resets ${single} time`,
    };
  },
};
