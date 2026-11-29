// A bundled monster validates even when its two armour classes, or its THAC0 and bonus, disagree.
import { level } from './_harness.mjs';

export default {
  name: 'monster-pairs',
  section: 'Encounters',
  issue: 'osrlib-python#505',
  claim:
    'A bundled monster validates when its ac and ac_ascending disagree, and when its thac0 and attack_bonus disagree.',
  async run(bench) {
    const goblin = await bench.server.must('GET', '/v1/rules/monsters/goblin');
    if (goblin.ac + goblin.ac_ascending !== 19 || goblin.attack_bonus !== 19 - goblin.thac0) {
      throw new Error('the built-in goblin no longer has consistent numbers to start from');
    }
    const lurker = { ...goblin, id: 'probe_lurker', name: 'Probe lurker', page: '', ac_ascending: goblin.ac_ascending + 4, attack_bonus: goblin.attack_bonus + 3 };
    const reply = await bench.server.must(
      'POST',
      '/v1/adventures/validate',
      bench.server.document({ levels: [level({ mask: '###\n#a#\n###', entrance: [1, 1] })], monsters: [lurker] }),
    );
    return {
      holds: reply.valid === true,
      saw: `a copy of the goblin with ac ${lurker.ac} and ac_ascending ${lurker.ac_ascending}, thac0 ${lurker.thac0} and attack_bonus ${lurker.attack_bonus}, was ${reply.valid ? 'accepted' : 'refused'} by validation`,
    };
  },
};
