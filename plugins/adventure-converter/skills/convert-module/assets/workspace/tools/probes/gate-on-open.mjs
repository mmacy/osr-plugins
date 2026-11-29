// A gate on a door is checked when the party opens the door, not when it walks through an open one.
import { flagEquals, gate, level } from './_harness.mjs';

export default {
  name: 'gate-on-open',
  section: 'Doors and traps',
  issue: null,
  claim:
    'A gate (requires) on a door refuses open_door with the authored refusal text while its condition fails. It does not stop the party walking through the door once something else has opened it.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ####
            #ab#
            ####`,
          doors: [[1, 1, 'east', { requires: gate(flagEquals('probe.door', 'paid'), { refusal: 'The warden shakes her head.' }) }]],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    const refused = await game.send({ command_type: 'open_door', direction: 'east' });
    const rejection = refused.rejections?.[0];
    const refusedByGate =
      !refused.accepted && rejection?.code === 'exploration.door.gate_refused' && rejection.params?.refusal === 'The warden shakes her head.';
    await game.must({
      command_type: 'set_door_state',
      dungeon_id: 'probe',
      level_number: 1,
      x: 1,
      y: 1,
      direction: 'east',
      open: true,
      wedged: null,
      discovered: null,
      unlocked: null,
    });
    const through = await game.move('east');
    return {
      holds: refusedByGate && through.accepted,
      saw: `open_door was ${refusedByGate ? 'refused with the gate\'s text' : 'not refused by the gate'}, and with the door opened by the referee the party ${through.accepted ? 'walked through with the condition unmet' : 'was stopped'}`,
    };
  },
};
