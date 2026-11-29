// A spawned group rolls its reaction, unless it joins an encounter that is already open.
import { encounter, has, level } from './_harness.mjs';

export default {
  name: 'spawn-stance',
  section: 'Encounters',
  issue: 'osrlib-python#484',
  claim:
    'spawn_monsters takes no stance. A group spawned while no encounter is open rolls its reaction. A group spawned into an open encounter joins it, rolls nothing, and shares its stance.',
  async run(bench) {
    const game = await bench.game({
      levels: [
        level({
          mask: `
            ####
            #eA#
            ####`,
          areas: { A: { id: 'post', encounter: encounter([['giant_rat', 2]], { stance: 'friendly' }) } },
          opens: [[1, 1, 'east']],
          entrance: [1, 1],
        }),
      ],
    });
    await game.enter();
    await game.move('east');
    const spawnTwo = { command_type: 'spawn_monsters', template_id: 'kobold', count_fixed: 2, distance_feet: 20 };
    const joined = await game.must(spawnTwo);
    const joinedQuietly =
      has(joined, 'encounter.group.joined') &&
      !has(joined, 'encounter.reaction.rolled') &&
      joined.view.encounter.stance === 'friendly' &&
      joined.view.encounter.groups.length === 2;
    await game.must({ command_type: 'end_encounter', outcome: 'parley', resolve_area: true });
    const fresh = await game.must(spawnTwo);
    const rolled = has(fresh, 'encounter.started') && has(fresh, 'encounter.reaction.rolled');
    const withStance = await game.server.request(
      'POST',
      `/v1/sessions/${game.id}/commands?include=view&visibility=referee`,
      { ...spawnTwo, stance: 'attacks' },
    );
    const stanceField = withStance.status === 200 && withStance.body.accepted && withStance.body.view.encounter?.stance === 'attacks';
    return {
      holds: joinedQuietly && rolled && !stanceField,
      saw: `a group joining an open friendly encounter ${joinedQuietly ? 'took its stance with no roll' : 'did not simply join'}, and a group spawned alone ${rolled ? 'rolled its reaction' : 'rolled nothing'}${stanceField ? ', and a stance field on the command now works' : ''}`,
    };
  },
};
