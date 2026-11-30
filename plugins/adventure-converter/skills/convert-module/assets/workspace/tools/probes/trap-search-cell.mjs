// Where a search finds a room trap, and when a trap on a one-cell area rolls.
import { level, lightTorch, roomTrap } from './_harness.mjs';

const rolls = (outcome, kind) =>
  outcome.events.filter((event) => event.code === 'exploration.detection.rolled' && event.kind === kind);

// Each of the first two members searches for room traps. Returns whether a roll passed and whether a trap was found.
async function search(game) {
  let passed = false;
  let found = false;
  for (const member of game.view.party.slice(0, 2)) {
    const outcome = await game.send({ command_type: 'search', kind: 'room_traps', character_id: member.id });
    if (!outcome.accepted) continue;
    passed ||= rolls(outcome, 'room_traps').some((roll) => roll.passed);
    found ||= outcome.events.some((event) => event.code === 'exploration.trap.found');
  }
  return { passed, found };
}

export default {
  name: 'trap-search-cell',
  section: 'Doors and traps',
  issue: 'osrlib-python#544',
  claim:
    'A passed search for room traps from the cell next to a trap that springs on entry finds it, and a found trap never springs: stepping onto it and back rolls nothing. A trap that springs when a door opens can be found from outside that door, and opening the door then rolls nothing.',
  async run(bench) {
    // Stated at osrlib 2.18.0. At 2.13.0 a search found such a trap only from a cell of its own area.
    let entry = null;
    for (let seed = 1; seed <= 40 && entry === null; seed += 1) {
      const game = await bench.game(
        {
          levels: [
            level({
              mask: '######\n#abTc#\n######',
              areas: { T: { id: 'tripwire', trap: roomTrap('1d2') } },
              opens: [
                [1, 1, 'east'],
                [2, 1, 'east'],
                [3, 1, 'east'],
              ],
              entrance: [1, 1],
            }),
          ],
        },
        { seed },
      );
      await game.enter();
      await lightTorch(game);
      await game.move('east');
      const beside = await search(game);
      if (!beside.passed) continue; // Nobody's roll passed, so this seed shows nothing.
      const onto = rolls(await game.move('east'), 'trap_spring').length;
      const past = rolls(await game.move('east'), 'trap_spring').length;
      const back = rolls(await game.move('west'), 'trap_spring').length;
      entry = { beside, rolled: onto + past + back };
    }
    if (entry === null) throw new Error('seeds 1 to 40 never gave a passed search beside the trap');

    let door = null;
    for (let seed = 1; seed <= 40 && door === null; seed += 1) {
      const game = await bench.game(
        {
          levels: [
            level({
              mask: '#####\n#abT#\n#####',
              areas: { T: { id: 'closet', trap: roomTrap('1d2', 'open') } },
              opens: [[1, 1, 'east']],
              doors: [[2, 1, 'east']],
              entrance: [1, 1],
            }),
          ],
        },
        { seed },
      );
      await game.enter();
      await lightTorch(game);
      await game.move('east');
      const outside = await search(game);
      if (!outside.passed) continue;
      const opened = await game.send({ command_type: 'open_door', direction: 'east' });
      door = { found: outside.found, rolledOnOpening: rolls(opened, 'trap_spring').length };
    }
    if (door === null) throw new Error('seeds 1 to 40 never gave a passed search outside the trapped door');

    return {
      holds: entry.beside.found && entry.rolled === 0 && door.found && door.rolledOnOpening === 0,
      saw: `a passed search from the next cell ${entry.beside.found ? 'found the trap' : 'found nothing'}, and stepping onto it, past it, and back rolled ${entry.rolled} times. A passed search outside a door with a trap behind it ${door.found ? 'found the trap' : 'found nothing'}, and opening the door then rolled ${door.rolledOnOpening} times`,
    };
  },
};
