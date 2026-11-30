// A count: increment_flag adds to a whole number, flag_set matches one count, and flag_at_least a range.
import { firings, flagSet, level, setFlag, trigger } from './_harness.mjs';

export default {
  name: 'increment-flag',
  section: 'Triggers and flags',
  issue: null,
  claim:
    'An increment_flag consequence adds its "by" to a flag, starting from a flag never written as 0. A flag_set pattern whose value is a whole number fires when the count reaches it, one with no value fires on every increment, and a flag_at_least condition holds at and above its value.',
  async run(bench) {
    const add = { command_type: 'increment_flag', source: null, key: 'probe.count', by: 1 };
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [
        trigger('probe_add', flagSet('probe.tick', 'go'), { consequences: [add] }),
        trigger('probe_two', flagSet('probe.count', 2)),
        trigger('probe_any', flagSet('probe.count')),
        trigger('probe_least', flagSet('probe.count'), { conditions: [{ condition_type: 'flag_at_least', key: 'probe.count', value: 2, negate: false }] }),
      ],
    });
    const counts = [];
    const two = [];
    const any = [];
    const least = [];
    for (let n = 0; n < 3; n += 1) {
      const outcome = await game.must(setFlag('probe.tick', 'go'));
      counts.push((await game.flags())['probe.count']);
      two.push(firings(outcome, 'probe_two'));
      any.push(firings(outcome, 'probe_any'));
      least.push(firings(outcome, 'probe_least'));
    }
    return {
      holds: counts.join() === '1,2,3' && two.join() === '0,1,0' && any.join() === '1,1,1' && least.join() === '0,1,1',
      saw: `three increments gave the counts ${counts.join(', ')}; the trigger on the count 2 fired ${two.join(', ')}, the one on any write ${any.join(', ')}, and the one with flag_at_least 2 ${least.join(', ')}`,
    };
  },
};
