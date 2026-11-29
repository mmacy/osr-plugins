// A trigger writes its journal entry after everything its consequences cause.
import { codes, flagSet, level, setFlag, spawn, trigger } from './_harness.mjs';

export default {
  name: 'journal-order',
  section: 'Triggers and flags',
  issue: null,
  claim:
    'A trigger\'s journal entry is written after its consequences and the events they cause, so after a spawn the players read the game\'s meeting line first and the journal line second.',
  async run(bench) {
    const game = await bench.game({
      levels: [level({ mask: '####\n#ab#\n####', opens: [[1, 1, 'east']], entrance: [1, 1] })],
      triggers: [
        trigger('probe_arrival', flagSet('probe.go', 'now'), {
          consequences: [setFlag('probe.mark', 'set'), spawn('kobold', 1)],
          journal: 'Something steps out of the dark.',
        }),
      ],
    });
    await game.enter();
    const order = codes(await game.flag('probe.go', 'now'));
    const met = order.indexOf('encounter.started');
    const journal = order.indexOf('session.journal.entry_added');
    const fired = order.indexOf('session.trigger.fired');
    return {
      holds: fired >= 0 && met > fired && journal > met,
      saw: `the events came in the order: trigger fired (${fired}), encounter started (${met}), journal entry (${journal})`,
    };
  },
};
