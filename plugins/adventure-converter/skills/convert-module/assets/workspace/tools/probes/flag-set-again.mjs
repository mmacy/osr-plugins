// Writing a flag emits its event every time, even when the value doesn't change.
import { firings, flagSet, level, trigger } from './_harness.mjs';

export default {
  name: 'flag-set-again',
  section: 'Triggers and flags',
  issue: null,
  claim: 'A flag_set pattern matches the write, not the state. Writing the value a flag already has fires a repeatable trigger again.',
  async run(bench) {
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [trigger('probe_bell', flagSet('probe.bell', 'rung'))],
    });
    const first = firings(await game.flag('probe.bell', 'rung'), 'probe_bell');
    const second = firings(await game.flag('probe.bell', 'rung'), 'probe_bell');
    return {
      holds: first === 1 && second === 1,
      saw: `setting the same value twice fired the trigger ${first} time and then ${second} time`,
    };
  },
};
