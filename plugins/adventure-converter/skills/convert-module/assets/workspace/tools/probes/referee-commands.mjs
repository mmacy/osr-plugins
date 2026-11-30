// The referee's commands at osrlib 2.18.0: the ones authors lean on, the ones added since 2.13.0, and
// what still has no command.
export default {
  name: 'referee-commands',
  section: "The referee's commands",
  issue: 'osrlib-python#482',
  claim:
    'The commands referee text relies on (set_flag, spawn_monsters, set_door_state, place_party, end_encounter, grant and remove coins and items, award_xp, advance_time) exist, and so do damage_member, heal_member, set_member_condition, clear_member_condition, set_trap_state, set_hidden_state, increment_flag, resolve_area, and set_carrying_treasure. No command sets a monster\'s hit points or changes a stance.',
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
    const added218 = ['damage_member', 'heal_member', 'set_member_condition', 'clear_member_condition', 'set_trap_state', 'set_hidden_state', 'increment_flag', 'resolve_area', 'set_carrying_treasure'];
    const absent = added218.filter((name) => !names.includes(name));
    const fresh = names.filter((name) => /monster_hp|monster_hit|damage_monster|stance|reaction/.test(name));
    const known = new Set([...needed, ...added218, 'spawn_npc_party', 'identify_item', 'roll_dice', 'mark_trigger_fired', 'add_journal_entry', 'record_note', 'activate_quest', 'reveal_objective', 'complete_objective', 'complete_quest', 'add_member', 'remove_member']);
    const added = names.filter((name) => !known.has(name));
    return {
      holds: missing.length === 0 && absent.length === 0 && fresh.length === 0,
      saw: `${names.length} referee commands: ${missing.length ? `missing ${missing.join(', ')}` : 'none of the usual ones is missing'}, ${absent.length ? `, missing since 2.18.0: ${absent.join(', ')}` : ', every command added by 2.18.0 is there'}, ${fresh.length ? `some may set a monster's hit points or a stance (${fresh.join(', ')})` : 'none sets a monster\'s hit points or a stance'}${added.length ? `, and these are new since 2.18.0: ${added.join(', ')}` : ''}`,
    };
  },
};
