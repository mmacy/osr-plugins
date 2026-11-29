// The referee's commands: the ones authors lean on exist, and none wounds, heals, or sets a stance.
export default {
  name: 'referee-commands',
  section: "The referee's commands",
  issue: 'osrlib-python#482',
  claim:
    'No referee command wounds or heals a character, sets a monster\'s hit points, or sets an encounter\'s stance. The commands that referee text relies on (set_flag, spawn_monsters, set_door_state, place_party, end_encounter, grant and remove coins and items, award_xp, advance_time) all exist.',
  async run(bench) {
    const all = [];
    for (;;) {
      const page = await bench.server.must('GET', `/v1/rules/commands?limit=200&offset=${all.length}`);
      all.push(...page.items);
      if (all.length >= page.total || page.items.length === 0) break;
    }
    // Play commands are the players'. Everything else is the referee's.
    const names = all.filter((entry) => entry.kind !== 'play').map((entry) => entry.command_type);
    const needed = [
      'set_flag',
      'spawn_monsters',
      'set_door_state',
      'place_party',
      'end_encounter',
      'grant_coins',
      'remove_coins',
      'grant_item',
      'remove_item',
      'award_xp',
      'advance_time',
    ];
    const missing = needed.filter((name) => !names.includes(name));
    const fresh = names.filter((name) => /damage|wound|heal|hit_point|_hp|stance|reaction|resolve_area/.test(name));
    const known = new Set([...needed, 'spawn_npc_party', 'identify_item', 'roll_dice', 'mark_trigger_fired', 'add_journal_entry', 'record_note', 'activate_quest', 'reveal_objective', 'complete_objective', 'complete_quest', 'add_member', 'remove_member']);
    const added = names.filter((name) => !known.has(name));
    return {
      holds: missing.length === 0 && fresh.length === 0,
      saw: `${names.length} referee commands: ${missing.length ? `missing ${missing.join(', ')}` : 'none of the usual ones is missing'}, ${fresh.length ? `some may lift a limit (${fresh.join(', ')})` : 'none wounds, heals, or sets a stance'}${added.length ? `, and these are new since the reference was written: ${added.join(', ')}` : ''}`,
    };
  },
};
