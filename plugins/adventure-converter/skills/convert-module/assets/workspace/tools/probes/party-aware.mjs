// party_aware: the party is never surprised. stance_fixed: a parley changes nothing.
import { encounter, has, level } from './_harness.mjs';

export default {
  name: 'party-aware',
  section: 'Encounters',
  issue: 'osrlib-python#484',
  claim:
    'A keyed encounter with party_aware true never surprises the party, and one with stance_fixed true keeps its stance after a parley, which rolls no reaction.',
  async run(bench) {
    let surprised = 0;
    for (let seed = 1; seed <= 12; seed += 1) {
      const game = await bench.game(
        { levels: [level({ mask: '####\n#aR#\n####', areas: { R: { id: 'yard', encounter: encounter([['giant_rat', 2]], { stance: 'hostile', party_aware: true }) } }, opens: [[1, 1, 'east']], entrance: [1, 1] })] },
        { seed },
      );
      await game.enter();
      const met = await game.move('east');
      if (met.events.some((e) => e.event_type === 'surprise_rolled' && e.party_surprised)) surprised += 1;
      if (met.view?.encounter?.party_surprised) surprised += 1;
    }
    const game = await bench.game({
      levels: [level({ mask: '####\n#aR#\n####', areas: { R: { id: 'gate', encounter: encounter([['giant_rat', 1]], { stance: 'indifferent', stance_fixed: true }) } }, opens: [[1, 1, 'east']], entrance: [1, 1] })],
    });
    await game.enter();
    await game.move('east');
    const talker = game.view.party[0].id;
    const parley = await game.send({ command_type: 'parley', character_id: talker });
    const reaction = parley.events.some((e) => e.event_type === 'reaction_rolled');
    const stance = game.view.encounter?.groups?.[0]?.stance ?? game.view.encounter?.stance;
    return {
      holds: surprised === 0 && parley.accepted && !reaction && stance === 'indifferent',
      saw: `the party was surprised in ${surprised} of 12 games; a parley was ${parley.accepted ? 'accepted' : `refused (${JSON.stringify(parley.rejections).slice(0, 120)})`}, rolled ${reaction ? 'a' : 'no'} reaction, and left the stance ${stance}`,
    };
  },
};
