// A flag that was never written equals nothing, so a condition on it never holds.
import { firings, flagEquals, flagSet, level, trigger } from './_harness.mjs';

export default {
  name: 'flag-unset',
  section: 'Triggers and flags',
  issue: 'osrlib-python#485',
  claim:
    'A flag that was never written matches no value in a flag_equals condition, including false and the empty string. (From osrlib 2.18.0 a condition can be negated, and flag_at_least tests a count: see the probes negate-condition and increment-flag.)',
  async run(bench) {
    const waits = (id, value) => trigger(id, flagSet('probe.kick', 'go'), { conditions: [flagEquals('probe.never', value)] });
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [waits('probe_false', false), waits('probe_empty', ''), waits('probe_zero', 0), trigger('probe_plain', flagSet('probe.kick', 'go'))],
    });
    const kick = await game.flag('probe.kick', 'go');
    const fired = ['probe_false', 'probe_empty', 'probe_zero', 'probe_plain'].map((id) => firings(kick, id));
    return {
      holds: fired.join(',') === '0,0,0,1',
      saw: `triggers waiting for an unset flag to equal false, the empty string, and 0 fired ${fired.slice(0, 3).join(', ')} times, and one with no condition fired ${fired[3]} time`,
    };
  },
};
