// Shared by the regeneration probes: a fight against one regenerating monster, the riser, and one
// monster with so many hit points that the fight goes on while the riser is down, the wall.
import { encounter, eventsFor, hold, level, monsterCopy, orderRound, regeneration, strike } from './_harness.mjs';

export const RISER = 'probe_riser';

// Start a fight with a riser that has the given regeneration params and hit points. `alone` leaves out the wall.
export async function riserFight(bench, params, { hp, alone = false, seed = 2 }) {
  const riser = await monsterCopy(bench, 'goblin', RISER, { hp, abilities: [regeneration(params)] });
  const wall = await monsterCopy(bench, 'goblin', 'probe_wall', { hp: 2000 });
  const lines = alone ? [[RISER, 1]] : [[RISER, 1], ['probe_wall', 1]];
  const game = await bench.game(
    {
      monsters: alone ? [riser] : [riser, wall],
      levels: [
        level({
          mask: '#####\n#eAA#\n#eAA#\n#####',
          areas: { A: { id: 'den', encounter: encounter(lines, { stance: 'attacks' }) } },
          opens: [
            [1, 1, 'east'],
            [1, 2, 'east'],
          ],
          entrance: [1, 1],
        }),
      ],
    },
    { seed },
  );
  await game.enter();
  await game.move('east');
  if (game.mode !== 'battle') throw new Error('the riser\'s encounter did not open as a battle');
  const group = () => game.view.encounter.groups.find((entry) => entry.label === RISER);
  const id = group().members?.[0]?.id ?? 'monster-0001';
  // What one round did to the riser.
  const read = (outcome) => {
    const events = eventsFor(outcome, id);
    const coded = (code) => events.filter((event) => event.code === code);
    return {
      outcome,
      died: coded('combat.death.died').length > 0,
      permanent: coded('combat.death.permanent').length > 0,
      revived: coded('effects.regeneration.revived').length > 0,
      healed: coded('combat.healing.applied').reduce((sum, event) => sum + event.amount, 0),
      damage: coded('combat.damage.dealt').reduce((sum, event) => sum + event.amount, 0),
      hp: events.filter((event) => event.code === 'combat.state.hit_points').at(-1)?.current_hp,
    };
  };
  return {
    game,
    id,
    up: () => (group()?.count ?? 0) > 0,
    // Everyone attacks the riser.
    attack: async () => {
      const outcome = await orderRound(game, (member) => strike(member, group()));
      return read(outcome.accepted ? outcome : await orderRound(game, hold));
    },
    // Everyone holds.
    wait: async () => read(await orderRound(game, hold)),
    // One member does `declaration(group)` and the rest hold. The outcome may be a refusal.
    one: async (memberId, declaration) =>
      game.send({
        command_type: 'resolve_battle_round',
        declarations: game.view.encounter.declarers.map((member) =>
          member === memberId ? { character_id: member, ...declaration(group()) } : hold(member),
        ),
      }),
    read,
  };
}
