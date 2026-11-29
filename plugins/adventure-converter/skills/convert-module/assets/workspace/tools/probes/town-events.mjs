// What reaches a town_entered trigger, and what a spawn does when the party is in town.
import { firings, has, level, setFlag, spawn, townEntered, trigger } from './_harness.mjs';

export default {
  name: 'town-events',
  section: 'Time and travel',
  issue: null,
  claim:
    'A new game starts in town with no town_entered event. Placing the party in town fires town_entered. A spawn_monsters consequence is dropped while the party is in town, with a note, and the trigger\'s other consequences and its journal entry still happen.',
  async run(bench) {
    const game = await bench.game({
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [
        trigger('probe_home', townEntered(), {
          consequences: [spawn('kobold', 1), setFlag('probe.after', 'ran')],
          journal: 'The party is home.',
        }),
      ],
    });
    const atStart = (await game.fired()).includes('probe_home');
    const home = await game.toTown();
    const fired = firings(home, 'probe_home');
    const dropped = home.events.some((event) => event.code === 'session.note.recorded' && /spawn_monsters/.test(event.text ?? ''));
    const after = (await game.flags())['probe.after'];
    return {
      holds: !atStart && fired === 1 && dropped && after === 'ran' && has(home, 'session.journal.entry_added') && home.mode === 'town',
      saw: `the trigger had ${atStart ? 'already fired' : 'not fired'} at the start, fired ${fired} time on a placement in town, the spawn was ${dropped ? 'dropped with a note' : 'not dropped'}, and the consequence after it ${after === 'ran' ? 'ran' : 'did not run'}`,
    };
  },
};
