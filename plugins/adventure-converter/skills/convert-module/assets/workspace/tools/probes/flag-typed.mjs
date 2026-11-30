// Flag values are typed: the number 7 is not the text "7".
import { firings, flagSet, level, trigger } from './_harness.mjs';

export default {
  name: 'flag-typed',
  section: 'Triggers and flags',
  issue: null,
  claim: 'A flag value is a string, a whole number, or a boolean, and a match is strict. Writing the number 7 does not fire a trigger that waits for the text "7".',
  async run(bench) {
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [trigger('probe_text_seven', flagSet('probe.count', '7'))],
    });
    const asNumber = firings(await game.flag('probe.count', 7), 'probe_text_seven');
    const asText = firings(await game.flag('probe.count', '7'), 'probe_text_seven');
    return {
      holds: asNumber === 0 && asText === 1,
      saw: `a trigger waiting for the text "7" fired ${asNumber} times for the number 7 and ${asText} time for the text`,
    };
  },
};
