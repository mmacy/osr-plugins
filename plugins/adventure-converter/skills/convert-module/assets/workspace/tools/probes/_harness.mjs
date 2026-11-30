// The shared harness for the engine behaviour probes. A probe builds a tiny adventure in memory,
// plays a few commands against a bxapi server, and says whether one behaviour still holds.
//
// Nothing here imports from outside tools/probes/, so a probe keeps working when the rest of the
// toolkit is patched. Files whose names start with an underscore are not probes.

const DIRECTIONS = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };

// The key the format uses for an edge: a cell and its north or west side.
export function edgeKey([x, y], direction) {
  if (direction === 'south') return `${x},${y + 1}:north`;
  if (direction === 'east') return `${x + 1},${y}:west`;
  return `${x},${y}:${direction}`;
}

const blankCoins = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };
const blankNarrative = {
  refusal: '',
  success: '',
  fired: '',
  offer: '',
  progress: '',
  completion: '',
  journal: '',
  guidance: '',
  speaker: '',
};

export const narrative = (beats = {}) => ({ ...blankNarrative, ...beats });
export const coins = (values = {}) => ({ ...blankCoins, ...values });
export const flagEquals = (key, value) => ({ condition_type: 'flag_equals', key, value });
export const setFlag = (key, value) => ({ command_type: 'set_flag', source: null, key, value });
export const spawn = (template_id, count, distance_feet = 30) => ({
  command_type: 'spawn_monsters',
  source: null,
  template_id,
  count_dice: null,
  count_fixed: count,
  distance_feet,
});

// A trigger with the fields every trigger needs. `journal` is the easiest thing for a probe to count.
export function trigger(id, when, { conditions = [], consequences = [], repeatable = true, journal = '' } = {}) {
  return { id, when, conditions, repeatable, consequences, narrative: narrative({ fired: id, journal }) };
}

export const areaEntered = (area_id, level_number = 1) => ({
  pattern_type: 'area_entered',
  dungeon_id: 'probe',
  level_number,
  area_id,
});
export const levelEntered = (level_number) => ({ pattern_type: 'level_entered', dungeon_id: 'probe', level_number });
export const dungeonEntered = () => ({ pattern_type: 'dungeon_entered', dungeon_id: 'probe' });
export const townEntered = () => ({ pattern_type: 'town_entered' });
export const flagSet = (key, value = null) => ({ pattern_type: 'flag_set', key, value });
export const monsterDefeated = (template_id) => ({ pattern_type: 'monster_defeated', template_id });

// A keyed encounter of built-in monsters: encounter([['giant_rat', 2]], { stance: 'friendly' }).
export function encounter(lines, options = {}) {
  return {
    monsters: lines.map(([template_id, count]) => ({ template_id, count_dice: null, count_fixed: count })),
    alignment: null,
    aware: false,
    stance: null,
    hoard: false,
    ...options,
  };
}

export function feature(spec) {
  return {
    id: spec.id,
    kind: spec.kind ?? 'custom',
    description: spec.description ?? '',
    referee_notes: '',
    cell: spec.cell ?? null,
    item_ids: [],
    magic_item_ids: [],
    coins: coins(spec.coins),
    valuables: [],
    trap: null,
    // Fields the format gained after osrlib 2.13.0, written only when a probe gives them.
    ...(spec.hidden === undefined ? {} : { hidden: spec.hidden }),
    ...(spec.guarded === undefined ? {} : { guarded: spec.guarded }),
  };
}

export function roomTrap(damage_dice, trigger_on = 'enter') {
  return {
    kind: 'room',
    trigger: trigger_on,
    affects: 'triggerer',
    effect: {
      damage_dice,
      volley_dice: null,
      save: null,
      kills: false,
      condition: null,
      condition_duration_dice: null,
      condition_duration_amount: null,
      condition_duration_unit: null,
      fall_feet: null,
      transition: null,
      manual: null,
    },
  };
}

// One level from a text mask. `#` is rock. Cells with the same character join. A character listed in
// `areas` is a keyed area with that id, and any other character is corridor. `doors` and `opens` are
// lists of [x, y, direction] or [x, y, direction, doorSpec].
export function level({
  number = 1,
  mask,
  areas = {},
  doors = [],
  opens = [],
  transitions = [],
  features = [],
  entrance = null,
  wandering = { chance_in_six: 0, interval_turns: 2, table: null },
}) {
  const rows = mask.trim().split('\n').map((row) => row.trim());
  const at = (x, y) => (rows[y]?.[x] && rows[y][x] !== '#' ? rows[y][x] : null);
  const edges = {};
  rows.forEach((row, y) => {
    [...row].forEach((symbol, x) => {
      if (symbol === '#') return;
      if (at(x + 1, y) === symbol) edges[edgeKey([x, y], 'east')] = { kind: 'open', door: null };
      if (at(x, y + 1) === symbol) edges[edgeKey([x, y], 'south')] = { kind: 'open', door: null };
    });
  });
  for (const [x, y, direction] of opens) edges[edgeKey([x, y], direction)] = { kind: 'open', door: null };
  for (const [x, y, direction, spec = {}] of doors) {
    edges[edgeKey([x, y], direction)] = {
      kind: 'door',
      door: { kind: 'normal', stuck: false, locked: false, starts_open: false, requires: null, ...spec },
    };
  }
  const cellsOf = (symbol) => {
    const cells = [];
    rows.forEach((row, y) => [...row].forEach((s, x) => s === symbol && cells.push([x, y])));
    return cells;
  };
  return {
    number,
    width: Math.max(...rows.map((row) => row.length)),
    height: rows.length,
    edges,
    areas: Object.entries(areas).map(([symbol, spec]) => ({
      id: spec.id,
      name: spec.name ?? spec.id,
      description: spec.description ?? '',
      cells: cellsOf(symbol),
      encounter: spec.encounter ?? null,
      features: (spec.features ?? []).map(feature),
      trap: spec.trap ?? null,
      treasure: null,
    })),
    features: features.map(feature),
    transitions: transitions.map((t) => ({ side: null, requires: null, to_dungeon_id: 'probe', ...t })),
    wandering,
    entrance,
    guidance: '',
  };
}

export const gate = (condition, beats = {}) => ({ condition, narrative: narrative(beats) });

export const step = ([x, y], direction) => [x + DIRECTIONS[direction][0], y + DIRECTIONS[direction][1]];

// The connection to the server, one for a whole run.
export class Server {
  constructor(url) {
    this.url = url;
    this.meta = null;
    this.party = null;
  }

  async request(method, path, body) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const response = await fetch(new URL(path, this.url), {
        method,
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = { raw: text };
      }
      if (response.status === 409 && json?.code === 'session_busy') continue;
      return { status: response.status, body: json };
    }
    throw new Error(`${method} ${path}: the session stayed busy`);
  }

  async must(method, path, body) {
    const { status, body: json } = await this.request(method, path, body);
    if (status >= 300) throw new Error(`${method} ${path} returned ${status}: ${JSON.stringify(json).slice(0, 300)}`);
    return json;
  }

  async connect() {
    this.meta = await this.must('GET', '/v1/meta');
    if (this.meta.role !== 'referee') throw new Error('the probes need a referee key or an anonymous server');
    return this.meta;
  }

  // Four characters that nothing in a probe can kill, made once and used for every game.
  async partyDocument() {
    if (this.party) return this.party;
    const kits = [
      ['fighter', ['sword', 'chainmail', 'shield', 'torch', 'tinder_box']],
      ['dwarf', ['war_hammer', 'chainmail', 'shield']],
      ['cleric', ['mace', 'chainmail', 'shield']],
      ['thief', ['sword', 'leather']],
    ];
    const characters = [];
    for (const [class_id, purchases] of kits) {
      const generated = await this.must('POST', '/v1/generate/character', {
        name: `Probe ${class_id}`,
        class_id,
        alignment: 'lawful',
        purchases: purchases.map((item_id) => ({ item_id })),
        equip_item_ids: purchases.slice(0, 3),
        seed: 7,
      });
      const character = generated.character;
      character.level = 8;
      character.max_hp = 150;
      character.current_hp = 150;
      characters.push(character);
    }
    this.party = {
      kind: 'party',
      schema_version: this.meta.schema_version,
      engine_version: this.meta.engine_version,
      payload: { characters },
    };
    return this.party;
  }

  // Wrap levels, triggers, and quests in an adventure document with one dungeon called `probe`.
  document({ levels, triggers = [], quests = [], monsters = [], items = [], travel_turns = 1 }) {
    return {
      kind: 'adventure',
      schema_version: this.meta.schema_version,
      engine_version: this.meta.engine_version,
      payload: {
        name: 'Engine probe',
        description: 'A throwaway adventure made by tools/probe.mjs.',
        hooks: [],
        party: null,
        town: {
          name: 'Probe town',
          description: '',
          services: [],
          healing_prices: {},
          travel_turns: { probe: travel_turns },
        },
        dungeons: [{ id: 'probe', name: 'Probe dungeon', levels }],
        monsters,
        items,
        spells: [],
        triggers,
        quests,
      },
    };
  }

  // A bench is what one probe works at: it starts games and deletes them when the probe is done.
  bench() {
    return new Bench(this);
  }
}

export class Bench {
  constructor(server) {
    this.server = server;
    this.sessions = [];
    this.adventures = [];
  }

  // Start a game of a tiny adventure. `spec` is what Server.document takes. The game starts in town.
  async game(spec, { seed = 1 } = {}) {
    const uploaded = await this.server.must('POST', '/v1/adventures', this.server.document(spec));
    this.adventures.push(uploaded.id);
    const session = await this.server.must('POST', '/v1/sessions', {
      adventure_id: uploaded.id,
      party_document: await this.server.partyDocument(),
      seed,
    });
    this.sessions.push(session.id);
    return new Game(this.server, session.id);
  }

  async cleanUp() {
    for (const id of this.sessions) await this.server.request('DELETE', `/v1/sessions/${id}`);
    for (const id of this.adventures) await this.server.request('DELETE', `/v1/adventures/${id}`);
    this.sessions = [];
    this.adventures = [];
  }
}

export class Game {
  constructor(server, id) {
    this.server = server;
    this.id = id;
    this.mode = 'town';
    this.view = null;
  }

  // Send one command as the referee sees it. Returns { accepted, rejections, events, view, mode }.
  async send(body) {
    const outcome = await this.server.must(
      'POST',
      `/v1/sessions/${this.id}/commands?include=view&visibility=referee`,
      body,
    );
    this.mode = outcome.mode;
    this.view = outcome.view;
    return outcome;
  }

  async must(body) {
    const outcome = await this.send(body);
    if (!outcome.accepted) {
      throw new Error(`${body.command_type} was refused: ${JSON.stringify(outcome.rejections).slice(0, 300)}`);
    }
    return outcome;
  }

  enter() {
    return this.must({ command_type: 'enter_dungeon', dungeon_id: 'probe' });
  }

  move(direction) {
    return this.send({ command_type: 'move_party', direction });
  }

  place(position, level_number = 1, facing = 'north') {
    return this.must({
      command_type: 'place_party',
      location: { kind: 'dungeon', dungeon_id: 'probe', level_number, position, facing },
    });
  }

  toTown() {
    return this.must({ command_type: 'place_party', location: { kind: 'town' } });
  }

  flag(key, value) {
    return this.must({ command_type: 'set_flag', key, value });
  }

  referee() {
    return this.server.must('GET', `/v1/sessions/${this.id}/referee-view`);
  }

  playerView() {
    return this.server.must('GET', `/v1/sessions/${this.id}/view`);
  }

  async flags() {
    return (await this.referee()).flags;
  }

  async fired() {
    return (await this.referee()).fired_triggers;
  }

  position() {
    return this.view?.location?.position ?? null;
  }
}

// The codes of the events a command produced, in order.
export const codes = (outcome) => outcome.events.map((event) => event.code);
export const has = (outcome, code) => outcome.events.some((event) => event.code === code);
export const count = (outcome, code) => outcome.events.filter((event) => event.code === code).length;
// How many times a trigger fired in one command.
export const firings = (outcome, id) =>
  outcome.events.filter((event) => event.code === 'session.trigger.fired' && event.trigger_id === id).length;

// Fight one round of an open battle: each member attacks the first group still standing, closing
// first when out of reach. Members the game refuses hold. Returns the outcome of the round.
export async function fightRound(game) {
  const encounter = game.view.encounter;
  const target = encounter.groups.find((group) => group.count > 0 && !group.fled) ?? encounter.groups[0];
  const rates = Object.fromEntries(game.view.party.map((member) => [member.id, member.encounter_rate_feet]));
  const declare = (id) => {
    if (target.front_rank.includes(id)) return { character_id: id, action: 'attack', target_group_id: target.id };
    const distance = target.member_distance_feet?.[id] ?? 999;
    if (distance <= rates[id] + 5) {
      return { character_id: id, action: 'attack', target_group_id: target.id, move: 'close' };
    }
    return { character_id: id, action: 'move', move: 'close', target_group_id: target.id };
  };
  let declarations = encounter.declarers.map(declare);
  let outcome = await game.send({ command_type: 'resolve_battle_round', declarations });
  if (!outcome.accepted) {
    const refused = new Set(outcome.rejections.map((r) => r.params?.character).filter(Boolean));
    declarations = declarations.map((d) =>
      refused.size === 0 || refused.has(d.character_id) ? { character_id: d.character_id, action: 'hold' } : d,
    );
    outcome = await game.must({ command_type: 'resolve_battle_round', declarations });
  }
  return outcome;
}

// Every member holds for one round, so the probe can watch what the monsters do.
export function holdRound(game) {
  return game.must({
    command_type: 'resolve_battle_round',
    declarations: game.view.encounter.declarers.map((id) => ({ character_id: id, action: 'hold' })),
  });
}

// Fight until the battle ends or `limit` rounds pass. Returns every round's outcome.
export async function fight(game, limit = 30) {
  if (game.mode === 'encounter') await game.must({ command_type: 'engage_battle' });
  const rounds = [];
  while (game.mode === 'battle' && rounds.length < limit) rounds.push(await fightRound(game));
  if (game.mode === 'battle') throw new Error(`the battle did not end in ${limit} rounds`);
  return rounds;
}

// Light the first member's torch. A tinder box can fail, so this tries until a light burns.
export async function lightTorch(game) {
  const bearer = game.view.party[0].id;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const outcome = await game.send({ command_type: 'light_source', character_id: bearer, item_id: 'torch' });
    if (outcome.view.effects?.some((effect) => effect.kind === 'light')) return;
  }
  throw new Error('the torch would not light in 30 tries');
}

// Every feature the players' view lists for the level the party is on.
export function featuresInView(game) {
  const location = game.view.location;
  const level = game.view.explored.find(
    (entry) => entry.dungeon_id === location.dungeon_id && entry.level_number === location.level_number,
  );
  return level?.features ?? [];
}

export const purse = (game, index = 0) => game.view.party[index].inventory.purse;

// A bundled monster for a probe: a copy of a built-in template with a new id, one family of its
// own, fixed hit points, no treasure, and morale 12, so that it never runs. `changes` replaces
// any other field, such as `abilities`.
export async function monsterCopy(bench, baseId, id, { hp, ...changes } = {}) {
  const base = await bench.server.must('GET', `/v1/rules/monsters/${baseId}`);
  return {
    ...base,
    id,
    name: id,
    display_name: id,
    display_name_plural: `${id}s`,
    family_id: id,
    page: '',
    morale: 12,
    treasure: { ...base.treasure, letters: [] },
    hit_dice: hp === undefined ? base.hit_dice : { ...base.hit_dice, fixed_hp: hp, average_hp: hp },
    ...changes,
  };
}

// A regeneration ability with the given params, for `monsterCopy`'s `abilities`.
export const regeneration = (params) => ({
  tag: 'regeneration',
  name: 'Regeneration',
  prose: 'A probe sets these numbers.',
  manual: false,
  params,
});

// One battle round against one group: `order(id, group)` returns each member's declaration.
// Members in the group's front rank attack with `strike`, and the rest close and attack.
export const strike = (id, group) =>
  group.front_rank.includes(id)
    ? { character_id: id, action: 'attack', target_group_id: group.id }
    : { character_id: id, action: 'attack', target_group_id: group.id, move: 'close' };
export const hold = (id) => ({ character_id: id, action: 'hold' });
export function orderRound(game, order) {
  const encounter = game.view.encounter;
  return game.send({
    command_type: 'resolve_battle_round',
    declarations: encounter.declarers.map((id) => order(id)),
  });
}

// The events of an outcome that concern one combatant.
export const eventsFor = (outcome, id) => outcome.events.filter((event) => event.target_id === id);
