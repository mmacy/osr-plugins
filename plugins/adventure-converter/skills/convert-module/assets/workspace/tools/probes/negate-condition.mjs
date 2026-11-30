// negate on a flag_equals condition: it holds for another value and for a flag never written.
import { firings, flagSet, level, setFlag, trigger } from './_harness.mjs';

export default {
  name: 'negate-condition',
  section: 'Triggers and flags',
  issue: 'osrlib-python#485',
  claim: 'A flag_equals condition with negate true holds while the flag has another value and while it was never written, and fails while the flag has the value.',
  async run(bench) {
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [trigger('probe_not_lit', flagSet('probe.ask', 'now'), { conditions: [{ condition_type: 'flag_equals', key: 'probe.lamp', value: 'lit', negate: true }] })],
    });
    const ask = async () => firings(await game.must(setFlag('probe.ask', 'now')), 'probe_not_lit');
    const unset = await ask();
    await game.must(setFlag('probe.lamp', 'lit'));
    const lit = await ask();
    await game.must(setFlag('probe.lamp', 'out'));
    const out = await ask();
    return {
      holds: unset === 1 && lit === 0 && out === 1,
      saw: `the negated condition held ${unset} time with the flag never written, ${lit} with it at the value, and ${out} with another value`,
    };
  },
};
