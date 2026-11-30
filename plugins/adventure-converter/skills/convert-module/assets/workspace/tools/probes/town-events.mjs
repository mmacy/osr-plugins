// What reaches a town_entered trigger, and what a spawn does when the party is in town.
import { firings, level, setFlag, spawn, townEntered, trigger } from './_harness.mjs';

export default {
  name: 'town-events',
  section: 'Time and travel',
  issue: null,
  claim:
    'A new game starts in town with no town_entered event, and a placement in town while the party is already there fires nothing. Coming to town from a dungeon, by travel_to_town or by a placement, fires town_entered once. A spawn_monsters consequence is then dropped with a note, and the trigger\'s other consequences and its journal entry still happen.',
  async run(bench) {
    const spec = {
      levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })],
      triggers: [
        trigger('probe_home', townEntered(), { consequences: [setFlag('probe.before', 'ran'), spawn('kobold', 1), setFlag('probe.after', 'ran')], journal: 'The party is home.' }),
      ],
    };
    const game = await bench.game(spec);
    const atStart = (await game.fired()).includes('probe_home');
    // At osrlib 2.18.0 a placement in town while in town changes nothing, which an earlier form of this
    // probe read as a change in what a spawn does in town.
    const placedInTown = firings(await game.toTown(), 'probe_home');
    await game.enter();
    const walked = await game.send({ command_type: 'travel_to_town' });
    const walkedFired = firings(walked, 'probe_home');
    const flags = await game.flags();
    const notes = walked.events.filter((e) => e.code === 'session.note.recorded').map((e) => e.text);
    const second = await bench.game(spec);
    await second.enter();
    const placedFromDungeon = firings(await second.toTown(), 'probe_home');
    return {
      holds:
        !atStart && placedInTown === 0 && walked.accepted && walkedFired === 1 && walked.mode === 'town' && placedFromDungeon === 1 &&
        flags['probe.before'] === 'ran' && flags['probe.after'] === 'ran' && notes.some((text) => /spawn_monsters/.test(text ?? '')) &&
        walked.events.some((e) => e.code === 'session.journal.entry_added'),
      saw: `atStart ${atStart}, placed in town while in town ${placedInTown}, walked ${walked.accepted} fired ${walkedFired} mode ${walked.mode}, flags ${JSON.stringify(flags)}, notes ${JSON.stringify(notes)}, journal ${walked.events.some((e) => e.code === 'session.journal.entry_added')}, placed from dungeon ${placedFromDungeon}`,
    };
  },
};
