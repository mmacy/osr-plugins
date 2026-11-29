// Fixtures for the self-test: a tiny invented adventure, and canned player views for the scene tests.
// Everything here is invented for the test.

/** A tiny adventure: a town, and a cellar with a corridor, a closed door, and a store room with a chest and a guard. */
export function tinyAdventure(meta) {
  const none = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };
  return {
    kind: 'adventure',
    schema_version: meta.schema_version,
    engine_version: meta.engine_version,
    payload: {
      name: 'The Old Cellar',
      description: 'A short test adventure: one cellar under a mill, a closed door, and a chest.',
      hooks: ['The miller wants the rats out of his cellar.'],
      party: { min_level: 1, max_level: 1, min_size: 2, max_size: 6 },
      town: {
        name: 'Dunmere',
        description: 'A quiet village with a mill and a well.',
        services: ['The mill: flour and rumours', 'The shrine: healing'],
        travel_turns: { cellar: 2 },
        healing_prices: { cure_light_wounds: 30, raise_dead: 1000 },
      },
      dungeons: [
        {
          id: 'cellar',
          name: 'The Old Cellar',
          levels: [
            {
              number: 1,
              width: 5,
              height: 3,
              edges: {
                '1,1:west': { kind: 'open', door: null },
                '2,1:west': { kind: 'door', door: { kind: 'normal', stuck: false, locked: false, starts_open: false, requires: null } },
                '3,1:west': { kind: 'open', door: null },
                '4,1:west': { kind: 'open', door: null },
                '2,1:north': { kind: 'open', door: null },
              },
              areas: [
                {
                  id: 'store',
                  name: 'Store room',
                  description: 'Sacks of old grain lean against the walls. A rat the size of a dog guards a crate.',
                  cells: [[2, 1], [3, 1], [4, 1]],
                  encounter: { monsters: [{ template_id: 'giant_rat', count_dice: null, count_fixed: 1 }], alignment: null, aware: false, stance: 'indifferent', hoard: false },
                  features: [
                    { id: 'chest', kind: 'treasure_cache', description: 'A small iron chest stands in the far corner.', referee_notes: 'Invented: 30 gold pieces.', cell: [4, 1], item_ids: [], magic_item_ids: [], coins: { ...none, gp: 30 }, valuables: [], trap: null },
                    { id: 'sacks', kind: 'custom', description: 'The grain sacks have been slit open and picked over.', referee_notes: '', cell: null, item_ids: [], magic_item_ids: [], coins: none, valuables: [], trap: null },
                  ],
                  trap: null,
                  treasure: null,
                },
                {
                  id: 'nook',
                  name: 'Nook',
                  description: 'A one-cell nook off the store room holds a stone altar.',
                  cells: [[2, 0]],
                  encounter: null,
                  features: [
                    { id: 'altar', kind: 'custom', description: 'A stone altar stands in the nook.', referee_notes: 'Invented prompt: when the party searches the altar, the seam in its side opens.', cell: [2, 0], item_ids: [], magic_item_ids: [], coins: none, valuables: [], trap: null },
                  ],
                  trap: null,
                  treasure: null,
                },
              ],
              features: [],
              transitions: [],
              wandering: { chance_in_six: 0, interval_turns: 2 },
              entrance: [0, 1],
              guidance: 'Invented test cellar. Nothing here is a secret.',
            },
          ],
        },
      ],
      monsters: [],
      items: [],
      spells: [],
      triggers: [
        {
          id: 'cellar_smell',
          when: { pattern_type: 'dungeon_entered', dungeon_id: 'cellar' },
          conditions: [],
          repeatable: false,
          consequences: [],
          narrative: { refusal: '', success: '', fired: 'The party has gone down. Describe the smell of damp grain. The rest of this line is the referee only, so stop here if you only want the smell: the guard sleeps lightly.', offer: '', progress: '', completion: '', journal: 'The cellar smells of damp grain.', guidance: '', speaker: '' },
        },
        {
          id: 'cellar_begin',
          when: { pattern_type: 'flag_set', key: 'cellar.begin', value: 'go' },
          conditions: [],
          repeatable: false,
          consequences: [],
          narrative: { refusal: '', success: '', fired: 'Invented secret: the rat in the store room is a decoy.', offer: '', progress: '', completion: '', journal: '', guidance: '', speaker: '' },
        },
      ],
      quests: [],
    },
  };
}

// ---------------------------------------------------------------- canned player views

const SIDES = ['north', 'east', 'south', 'west'];

/**
 * Build a player view for the scene tests.
 *
 *   cells        list of [x, y]: every cell the view knows
 *   open         list of "x,y:direction": sides that are open. Every other side of a known cell is a wall.
 *   doors        list of ["x,y:direction", open]: sides with a door
 *   passages     list of "x,y:direction": sides a passage leaves through (the view reports the edge as open)
 *   areas        list of { id, name, description, cells }
 *   features     list of { id, kind, description, cell, area_id, ... }
 *   position     [x, y]
 */
export function makeView({ cells, open = [], doors = [], passages = [], areas = [], features = [], position, light = true, hereHandles = [], transitions = [] }) {
  const edges = {};
  const known = new Set(cells.map(([x, y]) => `${x},${y}`));
  const key = (x, y, side) => (side === 'south' ? `${x},${y + 1}:north` : side === 'east' ? `${x + 1},${y}:west` : `${x},${y}:${side}`);
  const sideOf = (spec) => {
    const [cell, side] = spec.split(':');
    const [x, y] = cell.split(',').map(Number);
    return key(x, y, side);
  };
  const openKeys = new Set([...open, ...passages].map(sideOf));
  const doorKeys = new Map(doors.map(([spec, isOpen]) => [sideOf(spec), isOpen]));
  for (const [x, y] of cells) {
    for (const side of SIDES) {
      const k = key(x, y, side);
      if (doorKeys.has(k)) edges[k] = { kind: 'door', door_open: doorKeys.get(k), door_wedged: false, trap_state: null };
      else if (openKeys.has(k)) edges[k] = { kind: 'open', door_open: null, door_wedged: null, trap_state: null };
      else edges[k] = { kind: 'wall', door_open: null, door_wedged: null, trap_state: null };
    }
  }
  void known;
  const passageTransitions = passages.map((spec) => {
    const [cell, side] = spec.split(':');
    return { position: cell.split(',').map(Number), kind: 'passage', side };
  });
  return {
    adventure_name: 'Fixture',
    adventure_description: '',
    town_name: 'Fixtown',
    town_description: 'A fixture town.',
    town_services: [],
    party: [
      { id: 'character-0001', name: 'Wren', class_name: 'Fighter', level: 1, current_hp: 6, max_hp: 6, armour_class: 5, conditions: [], memorized_spells: [], inventory: { purse: { gp: 10 } } },
    ],
    location: { kind: 'dungeon', dungeon_id: 'fix', level_number: 1, position, facing: 'north' },
    clock_rounds: 0,
    mode: 'exploring',
    dungeons: [{ id: 'fix', name: 'The Fixture' }],
    explored: [
      {
        dungeon_id: 'fix',
        level_number: 1,
        cells,
        edges,
        areas: areas.map((a) => ({ trap_state: null, ...a })),
        features: features.map((f) => ({ trap_state: null, emptied: false, area_id: null, cell: null, ...f })),
        transitions: [...passageTransitions, ...transitions],
        entrance: null,
      },
    ],
    features_here: hereHandles,
    piles: {},
    journal: [],
    quests: [],
    effects: [],
    supplies: { light_burning_rounds: light ? 600 : 0, light_permanent: false, torches: 2, oil_flasks: 0, lanterns: 0, food_days: 3 },
    can_travel_to_town: false,
    fatigued: false,
    exhausted: false,
    encounter: null,
  };
}

/** A battle view for the order tests: two groups, four members, one dead. */
export function battleView() {
  const view = makeView({ cells: [[0, 0]], position: [0, 0] });
  const member = (id, name, cls, extra = {}) => ({ id, name, class_name: cls, level: 1, current_hp: 5, max_hp: 5, armour_class: 6, conditions: [], memorized_spells: [], inventory: { purse: {} }, encounter_rate_feet: 30, ...extra });
  view.mode = 'battle';
  view.party = [
    member('character-0001', 'Wren', 'Fighter'),
    member('character-0002', 'Pip', 'Magic-User', { memorized_spells: [{ spell_id: 'sleep' }], missile_counts: {} }),
    member('character-0003', 'Moss', 'Cleric'),
    member('character-0004', 'Dunn', 'Thief', { conditions: ['dead'], current_hp: 0 }),
  ];
  view.spell_names = { sleep: 'Sleep' };
  view.spell_modes = { sleep: [{ key: 'hd_budget', display_name: 'Put creatures to sleep', manual: false, targeting: 'hd_budget', min_targets: 1, max_targets: null, one_target_per_missile: false, target_group: 'optional' }] };
  view.encounter = {
    stance: 'indifferent',
    in_battle: true,
    battle_round: 1,
    declarers: ['character-0001', 'character-0002', 'character-0003'],
    front_rank: ['character-0001', 'character-0003'],
    immobile: [],
    reloading: [],
    can_hide: [],
    can_back_stab: [],
    advance_feet: {},
    formation_width: 2,
    groups: [
      { id: 'group-0001', label: 'goblin', label_plural: 'goblins', count: 3, distance_feet: 20, fled: false, member_distance_feet: {}, front_rank: [], members: [{ id: 'monster-0001', status: 'alive' }, { id: 'monster-0002', status: 'alive' }, { id: 'monster-0003', status: 'alive' }] },
      { id: 'group-0002', label: 'wolf', label_plural: 'wolves', count: 1, distance_feet: 30, fled: false, member_distance_feet: {}, front_rank: [], members: [{ id: 'monster-0004', status: 'alive' }] },
    ],
  };
  return view;
}
