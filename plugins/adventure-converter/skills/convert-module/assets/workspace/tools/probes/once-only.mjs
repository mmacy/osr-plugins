// A trigger with repeatable false fires once, and a match whose conditions fail doesn't use it up.
import { firings, flagEquals, flagSet, level, setFlag, trigger } from './_harness.mjs';

export default {
  name: 'once-only',
  section: 'Triggers and flags',
  issue: null,
  claim:
    'A trigger with repeatable false fires the first time its event matches while its conditions hold, and never again. A match while a condition fails does not use it up. A trigger the referee marks as fired runs no consequence and never fires.',
  async run(bench) {
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [
        trigger('probe_once', flagSet('probe.bell', 'rung'), {
          repeatable: false,
          conditions: [flagEquals('probe.ready', 'yes')],
        }),
        trigger('probe_marked', flagSet('probe.horn', 'blown'), {
          repeatable: false,
          consequences: [setFlag('probe.heard', 'yes')],
        }),
      ],
    });
    const early = firings(await game.flag('probe.bell', 'rung'), 'probe_once');
    await game.flag('probe.ready', 'yes');
    const first = firings(await game.flag('probe.bell', 'rung'), 'probe_once');
    const second = firings(await game.flag('probe.bell', 'rung'), 'probe_once');
    const marked = await game.send({ command_type: 'mark_trigger_fired', trigger_id: 'probe_marked' });
    const ranOnMark = (await game.flags())['probe.heard'] === 'yes';
    const afterMark = firings(await game.flag('probe.horn', 'blown'), 'probe_marked');
    return {
      holds: early === 0 && first === 1 && second === 0 && marked.accepted && !ranOnMark && afterMark === 0,
      saw: `it fired ${early} times while its condition failed, ${first} time once the condition held, and ${second} times after that. A trigger marked as fired by the referee ${ranOnMark ? 'ran' : 'did not run'} its consequence and fired ${afterMark} times on its event`,
    };
  },
};
