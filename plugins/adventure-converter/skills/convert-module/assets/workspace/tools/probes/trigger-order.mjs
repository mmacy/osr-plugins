// Triggers are tried in document order, and each one reads the flags as they are at its turn.
import { firings, flagEquals, flagSet, level, setFlag, trigger } from './_harness.mjs';

export default {
  name: 'trigger-order',
  section: 'Triggers and flags',
  issue: null,
  claim:
    'When one event matches several triggers they fire in document order, and each trigger\'s conditions are tested after the earlier ones have run. A trigger that writes a flag sets off a later trigger that waits for that value, inside the same event.',
  async run(bench) {
    const stepTrigger = (id, from, to) =>
      trigger(id, flagSet('probe.kick', 'go'), {
        conditions: [flagEquals('probe.step', from)],
        consequences: [setFlag('probe.step', to)],
      });
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      // Listed so that the second can see what the first wrote, and the third can't.
      triggers: [stepTrigger('probe_two_to_three', 'two', 'three'), stepTrigger('probe_one_to_two', 'one', 'two'), stepTrigger('probe_late', 'two', 'late')],
    });
    await game.flag('probe.step', 'one');
    const kick = await game.flag('probe.kick', 'go');
    const fired = ['probe_two_to_three', 'probe_one_to_two', 'probe_late'].map((id) => firings(kick, id));
    const value = (await game.flags())['probe.step'];
    return {
      holds: fired.join(',') === '0,1,1' && value === 'late',
      saw: `one event fired the earlier-listed step ${fired[0]} times, the matching step ${fired[1]} times, and a later-listed step that waited for the new value ${fired[2]} times (flag ended at ${value})`,
    };
  },
};
