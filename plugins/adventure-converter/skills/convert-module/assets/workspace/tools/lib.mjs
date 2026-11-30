// The level builder, the document helpers, and the text drawing of a level.
//
// Derived from adventures/tools/lib.mjs in mmacy/bxvtt (https://github.com/mmacy/bxvtt), which is
// MIT licensed. Changes from the original: the engine version is no longer a constant (the build
// takes it from the server), a mask with rows of unequal width is refused, a level must state its
// wandering checks, `renderLevel` prints an area's number in every cell of the area, and
// `describeLevel`, `wallRun`, `stairsPair`, and `passagePair` are new.
//
// A level is written as a mask: one character for each 10-foot cell, with `#` or a space for solid
// rock. Cells with the same character join with open edges. Cells with different characters have a
// wall between them unless the level opens the edge or puts a door on it. A character registered
// with `LevelBuilder.area` is a keyed area. Every other carved character is corridor.

export const SCHEMA_VERSION = 4;
// The build replaces this with the engine version the server reports.
export const ENGINE_VERSION_UNSET = 'unset';

export const DIRECTIONS = ['north', 'east', 'south', 'west'];
const VECTORS = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] };
const OPPOSITE = { north: 'south', east: 'west', south: 'north', west: 'east' };

export function step([x, y], direction) {
  const [dx, dy] = VECTORS[direction];
  return [x + dx, y + dy];
}

export function opposite(direction) {
  return OPPOSITE[direction];
}

// The key the format uses for an edge: the cell and its north or west side.
export function edgeKey([x, y], direction) {
  if (direction === 'south') return `${x},${y + 1}:north`;
  if (direction === 'east') return `${x + 1},${y}:west`;
  return `${x},${y}:${direction}`;
}

const key = ([x, y]) => `${x},${y}`;

export function coins(values = {}) {
  return { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0, ...values };
}

export function narrative(beats = {}) {
  return {
    refusal: '',
    success: '',
    fired: '',
    offer: '',
    progress: '',
    completion: '',
    journal: '',
    guidance: '',
    speaker: '',
    ...beats,
  };
}

export function door(spec = {}) {
  return { kind: 'normal', stuck: false, locked: false, starts_open: false, requires: null, ...spec };
}

// A gate on a door or a transition: gate(hasItem('brass_key'), { refusal: '...', success: '...' }).
export function gate(condition, beats = {}) {
  return { condition, narrative: narrative(beats) };
}

export const hasItem = (item_id, consumes = false) => ({ condition_type: 'has_item', item_id, consumes });
export const flagEquals = (k, value) => ({ condition_type: 'flag_equals', key: k, value });

export function trapEffect(spec = {}) {
  return {
    damage_dice: null,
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
    ...spec,
  };
}

// A trap: trap({ kind: 'treasure', trigger: 'open', damage_dice: '1d4', save: save('death') }).
// `kind` is 'room' or 'treasure', `trigger` is 'enter' or 'open', `affects` is 'triggerer' or 'party'.
// `chance_in_six` (1 to 6, default 2) and `resets` (a room trap that arms itself again) are fields of
// the trap, not of its effect, and the format gained them after osrlib 2.13.0.
export function trap({ kind, trigger, affects = 'triggerer', chance_in_six, resets, ...effect }) {
  return {
    kind,
    trigger,
    effect: trapEffect(effect),
    affects,
    ...(chance_in_six === undefined ? {} : { chance_in_six }),
    ...(resets === undefined ? {} : { resets }),
  };
}

export const save = (category, on_save = 'negates', modifier = 0) => ({ category, modifier, on_save });

// A keyed encounter: monsters([['goblin', 4], ['orc', '1d4']], { stance: 'hostile' }).
// `hoard` is false unless you set it, so the game rolls no lair treasure.
export function monsters(lines, options = {}) {
  return {
    monsters: lines.map(([template_id, count]) =>
      typeof count === 'number'
        ? { template_id, count_dice: null, count_fixed: count }
        : { template_id, count_dice: count, count_fixed: null },
    ),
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
    kind: spec.kind,
    description: spec.description ?? '',
    referee_notes: spec.referee_notes ?? '',
    cell: spec.cell ?? null,
    item_ids: spec.item_ids ?? [],
    magic_item_ids: spec.magic_item_ids ?? [],
    coins: coins(spec.coins),
    valuables: spec.valuables ?? [],
    trap: spec.trap ?? null,
    // Fields the format gained after osrlib 2.13.0. Each is written only when the spec gives it, so
    // a document that doesn't use them is unchanged.
    ...(spec.hidden === undefined ? {} : { hidden: spec.hidden }),
    ...(spec.guarded === undefined ? {} : { guarded: spec.guarded }),
    ...(spec.magic_items === undefined ? {} : { magic_items: spec.magic_items }),
  };
}

// `phrase` is what the player view calls the piece in the middle of a sentence. Leave it out when
// the default reads right: the game lowers the first letter of `name` and puts `a` or `an` in
// front. Set it for a proper name, for a name that takes `the`, and for a plural.
export const valuable = (kind, name, value_gp, weight_coins = 0, phrase = undefined) => ({
  kind,
  name,
  value_gp,
  weight_coins,
  ...(phrase === undefined ? {} : { phrase }),
});

export function transition(spec) {
  return { side: null, requires: null, ...spec };
}

// Both legs of a staircase, because a transition is one-way. Each end is
// { dungeon, level, at: [x, y], facing }, where `facing` is the way the party faces when it
// arrives at that end. Returns [the leg down, the leg up]. Add the first to the upper level and
// the second to the lower level.
export function stairsPair(upper, lower, { requires = null } = {}) {
  const leg = (kind, from, to) =>
    transition({
      kind,
      position: from.at,
      to_dungeon_id: to.dungeon,
      to_level_number: to.level,
      to_position: to.at,
      to_facing: to.facing,
      requires,
    });
  return [leg('stairs_down', upper, lower), leg('stairs_up', lower, upper)];
}

// Both legs of a walk-through passage between two cells that aren't neighbours on one grid. Each
// end is { dungeon, level, at: [x, y], side }, where `side` is the side of the cell the party
// leaves by. Returns [the leg from a to b, the leg from b to a]. Add each to its own level.
export function passagePair(a, b, { requires = null } = {}) {
  const leg = (from, to) =>
    transition({
      kind: 'passage',
      position: from.at,
      side: from.side,
      to_dungeon_id: to.dungeon,
      to_level_number: to.level,
      to_position: to.at,
      to_facing: opposite(to.side),
      requires,
    });
  return [leg(a, b), leg(b, a)];
}

// A wandering table: `rows` lists [first roll, last roll, name, monster ids or 'npc:basic', count].
// The game rolls a d20 on every table, so the rows must cover the rolls 1 to 20 in order, with no
// gap and no empty row. For a module's table on another die, pass the die and give the rows in the
// module's own numbers: wanderingTable(id, label, 1, rows, { die: 6 }). The helper spreads them
// over the 20 rolls as evenly as it can, so on a d6 each row gets 3 or 4 rolls of the 20 and the
// odds shift a little. A row can't be conditional, and "no encounter" can't be a row: lower the
// level's chance in six to carry it, or give the roll to a neighbouring row and say so in the
// level's guidance.
export function wanderingTable(id, label, level, rows, { die = 20 } = {}) {
  const out = [];
  if (!Number.isInteger(die) || die < 2 || die > 20) {
    throw new Error(`wandering table ${id}: die must be a whole number from 2 to 20. For a d100 table, group the percentages into 20 steps of 5 and write the rows as rolls 1 to 20.`);
  }
  // Roll r of the module's die covers the d20 rolls from spread(r - 1) + 1 to spread(r).
  const spread = (roll) => Math.round((roll * 20) / die);
  const covered = rows.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i));
  if (die !== 20 && (covered.length !== die || covered.some((roll, index) => roll !== index + 1))) {
    throw new Error(`wandering table ${id}: with die ${die}, the rows must cover the rolls 1 to ${die} in order with no gap, and they cover ${covered.join(', ') || 'nothing'}.`);
  }
  for (const [first, last, name, what, count] of rows) {
    const [from, to] = die === 20 ? [first, last] : [spread(first - 1) + 1, spread(last)];
    for (let roll = from; roll <= to; roll += 1) {
      const entry =
        typeof what === 'string' && what.startsWith('npc:')
          ? { kind: 'npc_party', party_kind: what.slice(4) }
          : { kind: 'monster', monster_ids: Array.isArray(what) ? what : [what], variant_dice: null };
      out.push({
        roll,
        name,
        entry,
        count_dice: typeof count === 'number' ? null : count,
        count_fixed: typeof count === 'number' ? count : null,
      });
    }
  }
  if (out.length !== 20 || out.some((row, index) => row.roll !== index + 1)) {
    throw new Error(
      `wandering table ${id}: the game rolls a d20 on every table, so the rows must cover the rolls 1 to 20 in order with no gap, and these cover ${out.length} rolls (${out.map((row) => row.roll).join(', ') || 'none'}). For the module's d6 or d8 table, keep its own numbers and pass { die: 6 } or { die: 8 } as the last argument.`,
    );
  }
  return { id, label, min_level: level, max_level: level, rows: out, overrides_applied: [] };
}

// The document's envelope. The build fills in the engine version from the server.
export function envelope(payload, engineVersion = ENGINE_VERSION_UNSET) {
  return { kind: 'adventure', schema_version: SCHEMA_VERSION, engine_version: engineVersion, payload };
}

export class LevelBuilder {
  constructor({ dungeonId, number, mask }) {
    this.dungeonId = dungeonId;
    this.number = number;
    const lines = mask
      .replace(/^\n/, '')
      .replace(/\n\s*$/, '')
      .split('\n');
    this.height = lines.length;
    this.width = Math.max(...lines.map((line) => line.length));
    lines.forEach((line, y) => {
      if (line.length !== this.width) {
        throw new Error(
          `${dungeonId} level ${number}: mask row ${y} is ${line.length} characters wide and the widest row is ${this.width}. Pad the row with # so that every row has the same width.`,
        );
      }
    });
    this.symbols = new Map();
    lines.forEach((line, y) => {
      [...line].forEach((symbol, x) => {
        if (symbol !== '#' && symbol !== ' ') this.symbols.set(key([x, y]), symbol);
      });
    });
    this.areaSymbols = new Map();
    this.areas = [];
    this.explicit = new Map();
    this.features = [];
    this.transitions = [];
  }

  get where() {
    return `${this.dungeonId} level ${this.number}`;
  }

  carved(cell) {
    return this.symbols.has(key(cell));
  }

  symbolAt(cell) {
    return this.symbols.get(key(cell));
  }

  cellsOf(symbol) {
    const cells = [];
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        if (this.symbols.get(key([x, y])) === symbol) cells.push([x, y]);
      }
    }
    if (cells.length === 0) throw new Error(`${this.where}: no cell of the mask carries the symbol ${symbol}`);
    return cells;
  }

  // Register a mask symbol as a keyed area: { id, name, description, encounter, features, trap, treasure }.
  area(symbol, spec) {
    if (this.areaSymbols.has(symbol)) throw new Error(`${this.where}: the symbol ${symbol} is registered twice`);
    if (!spec?.id) throw new Error(`${this.where}: the area for symbol ${symbol} has no id`);
    this.areaSymbols.set(symbol, spec.id);
    this.areas.push({
      id: spec.id,
      name: spec.name ?? '',
      description: spec.description ?? '',
      cells: this.cellsOf(symbol),
      encounter: spec.encounter ?? null,
      features: (spec.features ?? []).map(feature),
      trap: spec.trap ?? null,
      treasure: spec.treasure ?? null,
    });
    return this;
  }

  #setEdge(cell, direction, edge) {
    const other = step(cell, direction);
    if (!this.carved(cell) || !this.carved(other)) {
      throw new Error(
        `${this.where}: the ${direction} side of (${key(cell)}) does not join two carved cells. Check the coordinates against the mask: x counts from 0 at the left, y from 0 at the top.`,
      );
    }
    this.explicit.set(edgeKey(cell, direction), edge);
  }

  open(cell, direction) {
    this.#setEdge(cell, direction, { kind: 'open', door: null });
    return this;
  }

  wall(cell, direction) {
    this.explicit.set(edgeKey(cell, direction), { kind: 'wall', door: null });
    return this;
  }

  // Wall the `side` of `length` cells in a row, starting at `cell`. The run goes east for a north
  // or south side and south for an east or west side.
  wallRun(cell, side, length) {
    const along = side === 'north' || side === 'south' ? 'east' : 'south';
    let at = cell;
    for (let n = 0; n < length; n += 1) {
      this.wall(at, side);
      at = step(at, along);
    }
    return this;
  }

  // A door on one side of a cell: { kind: 'secret', stuck, locked, starts_open, requires }.
  door(cell, direction, spec = {}) {
    this.#setEdge(cell, direction, { kind: 'door', door: door(spec) });
    return this;
  }

  // Open every edge between cells of symbol `a` and cells of symbol `b`.
  join(a, b) {
    let joined = 0;
    for (const cell of this.cellsOf(a)) {
      for (const direction of DIRECTIONS) {
        if (this.symbolAt(step(cell, direction)) === b) {
          this.open(cell, direction);
          joined += 1;
        }
      }
    }
    if (joined === 0) throw new Error(`${this.where}: join(${a}, ${b}) found no edge between the two symbols`);
    return this;
  }

  // A feature that belongs to no area. It needs a `cell`.
  feature(spec) {
    if (!spec.cell) throw new Error(`${this.where}: the level feature ${spec.id} needs a cell`);
    this.features.push(feature(spec));
    return this;
  }

  transition(spec) {
    this.transitions.push(transition(spec));
    return this;
  }

  // `light: 'daylight'` (osrlib 2.18.0) lights every cell of the level, for a place outdoors by day.
  // Leave it out for a dark level, which is the default.
  build({ entrance = null, wandering, guidance = '', light } = {}) {
    if (!wandering) {
      throw new Error(
        `${this.where}: build() needs wandering. Pass NO_WANDERING from shared.mjs for a level with no wandering monsters, because a level with none stated makes the game's default checks on its built-in table.`,
      );
    }
    if (entrance && !this.carved(entrance)) {
      throw new Error(`${this.where}: the entrance (${key(entrance)}) is solid rock in the mask`);
    }
    const edges = {};
    for (const [cellKey, symbol] of this.symbols) {
      const cell = cellKey.split(',').map(Number);
      for (const direction of ['east', 'south']) {
        const other = step(cell, direction);
        if (this.symbolAt(other) === symbol) edges[edgeKey(cell, direction)] = { kind: 'open', door: null };
      }
    }
    for (const [edge, value] of this.explicit) {
      if (value.kind === 'wall') delete edges[edge];
      else edges[edge] = value;
    }
    const sorted = Object.fromEntries(
      Object.entries(edges).sort(([a], [b]) => {
        const [ax, ay] = a.split(':')[0].split(',').map(Number);
        const [bx, by] = b.split(':')[0].split(',').map(Number);
        return ay - by || ax - bx || a.localeCompare(b);
      }),
    );
    return {
      number: this.number,
      width: this.width,
      height: this.height,
      edges: sorted,
      areas: this.areas,
      features: this.features,
      transitions: this.transitions,
      wandering,
      entrance,
      guidance,
      ...(light === undefined ? {} : { light }),
    };
  }
}

// ---------------------------------------------------------------------------------------------
// Reading a built level.

// The edge on one side of a cell of a level spec: a wall when the map has no entry.
export function edgeOf(level, cell, direction) {
  const other = step(cell, direction);
  const inBounds = ([x, y]) => x >= 0 && y >= 0 && x < level.width && y < level.height;
  if (!inBounds(cell) || !inBounds(other)) return { kind: 'wall', door: null };
  return level.edges[edgeKey(cell, direction)] ?? { kind: 'wall', door: null };
}

// Every cell the party can stand on, as "x,y" strings: in an area, on an edge that isn't a wall,
// under a transition, or at the entrance.
export function carvedCells(level) {
  const cells = new Set();
  for (const area of level.areas) for (const cell of area.cells) cells.add(key(cell));
  for (const edge of Object.keys(level.edges)) {
    const [cellPart, side] = edge.split(':');
    const cell = cellPart.split(',').map(Number);
    cells.add(key(cell));
    cells.add(key(step(cell, side)));
  }
  for (const t of level.transitions) cells.add(key(t.position));
  if (level.entrance) cells.add(key(level.entrance));
  return cells;
}

// The words for a door: "secret door, locked", "door, gated".
export function doorWords(spec) {
  return [
    spec.kind === 'secret' ? 'secret door' : 'door',
    spec.stuck && 'stuck',
    spec.locked && 'locked',
    spec.starts_open && 'starts open',
    spec.requires && 'gated',
  ]
    .filter(Boolean)
    .join(', ');
}

const areaLabel = (index) => String(index + 1).padStart(2, '0').slice(-2);

// Draw a level spec as text. Each cell is two characters wide and shows the number of its area.
// The legend lists the glyphs.
export function renderLevel(level, { title = '' } = {}) {
  const areaAt = new Map();
  level.areas.forEach((area, index) => {
    for (const cell of area.cells) if (!areaAt.has(key(cell))) areaAt.set(key(cell), index);
  });
  const carved = carvedCells(level);
  const marks = new Map();
  const glyph = { stairs_up: 'up', stairs_down: 'dn', trapdoor: 'td', chute: 'ch' };
  for (const t of level.transitions) {
    if (t.kind !== 'passage') marks.set(key(t.position), glyph[t.kind]);
  }
  for (const area of level.areas) {
    if (area.trap?.effect?.transition) marks.set(key(area.trap.effect.transition.position), 'ch');
  }
  if (level.entrance) marks.set(key(level.entrance), 'EN');
  const passages = new Set(
    level.transitions.filter((t) => t.kind === 'passage').map((t) => edgeKey(t.position, t.side)),
  );
  const doorGlyph = (edge, horizontal) => {
    const spec = edge.door;
    let ch = 'D';
    if (spec.kind === 'secret') ch = 'S';
    else if (spec.requires) ch = 'G';
    else if (spec.locked) ch = 'L';
    else if (spec.stuck) ch = 'K';
    else if (spec.starts_open) ch = 'O';
    return horizontal ? ch + ch : ch;
  };
  const isCarved = (cell) => carved.has(key(cell));
  const lines = [];
  if (title) lines.push(title);
  let header = '   ';
  for (let x = 0; x < level.width; x += 1) header += String(x % 100).padStart(3, ' ');
  lines.push(header);
  for (let y = 0; y <= level.height; y += 1) {
    // The horizontal edges on the north side of row y. A corner is drawn as rock unless a carved
    // cell touches it.
    let wallLine = '   ';
    for (let x = 0; x < level.width; x += 1) {
      const above = [x, y - 1];
      const below = [x, y];
      const either = isCarved(above) || isCarved(below);
      wallLine += either || isCarved([x - 1, y - 1]) || isCarved([x - 1, y]) ? '+' : '#';
      if (y === level.height || y === 0) {
        wallLine += either ? '--' : '##';
        continue;
      }
      const edge = level.edges[`${x},${y}:north`];
      if (passages.has(`${x},${y}:north`)) wallLine += 'PP';
      else if (!edge) wallLine += either ? '--' : '##';
      else if (edge.kind === 'open') wallLine += '  ';
      else if (edge.kind === 'door') wallLine += doorGlyph(edge, true);
      else wallLine += '--';
    }
    wallLine += isCarved([level.width - 1, y - 1]) || isCarved([level.width - 1, y]) ? '+' : '#';
    lines.push(wallLine);
    if (y === level.height) break;
    let cellLine = String(y).padStart(2, ' ') + ' ';
    for (let x = 0; x <= level.width; x += 1) {
      const left = [x - 1, y];
      const here = [x, y];
      const either = isCarved(left) || isCarved(here);
      const edge = level.edges[`${x},${y}:west`];
      if (passages.has(`${x},${y}:west`)) cellLine += 'P';
      else if (x === 0 || x === level.width || !edge) cellLine += either ? '|' : '#';
      else if (edge.kind === 'open') cellLine += ' ';
      else if (edge.kind === 'door') cellLine += doorGlyph(edge, false);
      else cellLine += '|';
      if (x === level.width) break;
      if (marks.has(key(here))) cellLine += marks.get(key(here));
      else if (areaAt.has(key(here))) cellLine += areaLabel(areaAt.get(key(here)));
      else if (isCarved(here)) cellLine += '  ';
      else cellLine += '##';
    }
    lines.push(cellLine);
  }
  lines.push(
    'Glyphs: a number is the area in that cell (see the list below), blank is a cell in no area, ## rock, EN entrance, up/dn stairs, td trapdoor, ch chute, P passage, D door, K stuck, L locked, G gated, S secret, O starts open.',
  );
  return lines.join('\n');
}

// List what a level holds, for comparing with a source map: each area with its size, its features,
// and its exits, then the walls inside areas, the level's own features, and the cells in no area.
export function describeLevel(level, { dungeonId = '' } = {}) {
  const owner = new Map();
  level.areas.forEach((area) => {
    for (const cell of area.cells) owner.set(key(cell), area.id);
  });
  const placeOf = (cell) => owner.get(key(cell)) ?? 'corridor';
  const exits = new Map();
  const add = (place, line) => exits.set(place, [...(exits.get(place) ?? []), line]);
  for (const [edge, value] of Object.entries(level.edges)) {
    const [cellPart, side] = edge.split(':');
    const cell = cellPart.split(',').map(Number);
    const other = step(cell, side);
    const [a, b] = [placeOf(cell), placeOf(other)];
    if (a === b && !value.door) continue;
    const kind = value.door ? doorWords(value.door) : value.kind;
    const gateOf = value.door?.requires ? ` (needs ${JSON.stringify(value.door.requires.condition)})` : '';
    add(a, `(${key(cell)}) ${side} -> ${b} (${key(other)}): ${kind}${gateOf}`);
    if (a !== b) add(b, `(${key(other)}) ${opposite(side)} -> ${a} (${key(cell)}): ${kind}${gateOf}`);
  }
  const ways = [
    ...level.transitions,
    ...level.areas
      .filter((area) => area.trap?.effect?.transition)
      .map((area) => ({ ...area.trap.effect.transition, kind: `trap ${area.trap.effect.transition.kind}` })),
  ];
  for (const t of ways) {
    const target = t.to_dungeon_id === dungeonId || !dungeonId ? '' : `${t.to_dungeon_id} `;
    add(
      placeOf(t.position),
      `(${key(t.position)})${t.side ? ` ${t.side}` : ''} ${t.kind} -> ${target}level ${t.to_level_number} (${key(t.to_position)}), arriving facing ${t.to_facing}${t.requires ? ` (needs ${JSON.stringify(t.requires.condition)})` : ''}`,
    );
  }
  const lines = [];
  lines.push(
    `Size ${level.width} by ${level.height}. Entrance: ${level.entrance ? `(${key(level.entrance)}) in ${placeOf(level.entrance)}` : 'none'}. Wandering: ${level.wandering.chance_in_six} in 6 every ${level.wandering.interval_turns} turns, ${level.wandering.table ? `table ${level.wandering.table.id}` : 'no table'}.`,
  );
  lines.push('Areas and their exits:');
  level.areas.forEach((area, index) => {
    const xs = area.cells.map(([x]) => x);
    const ys = area.cells.map(([, y]) => y);
    lines.push(
      `  ${areaLabel(index)} ${area.id} "${area.name}": ${area.cells.length} cell${area.cells.length === 1 ? '' : 's'}, x ${Math.min(...xs)} to ${Math.max(...xs)}, y ${Math.min(...ys)} to ${Math.max(...ys)}`,
    );
    for (const f of area.features) lines.push(`       feature ${f.id} (${f.kind})${f.cell ? ` on (${key(f.cell)})` : ', no cell'}`);
    for (const line of exits.get(area.id) ?? []) lines.push(`       ${line}`);
    if (!exits.has(area.id)) lines.push('       no exit');
  });
  if (exits.has('corridor')) {
    lines.push('  corridor (cells in no area):');
    for (const line of exits.get('corridor')) lines.push(`       ${line}`);
  }
  const inside = [];
  for (const [cellKey, id] of owner) {
    const [x, y] = cellKey.split(',').map(Number);
    if (owner.get(key([x + 1, y])) === id && !level.edges[`${x + 1},${y}:west`]) inside.push(`${id} (${x},${y}) east`);
    if (owner.get(key([x, y + 1])) === id && !level.edges[`${x},${y + 1}:north`]) inside.push(`${id} (${x},${y}) south`);
  }
  if (inside.length) lines.push(`Walls inside an area: ${inside.join('; ')}`);
  if (level.features.length) {
    lines.push(`Level features: ${level.features.map((f) => `${f.id} (${f.kind}) on (${key(f.cell)})`).join('; ')}`);
  }
  const loose = [...carvedCells(level)].filter((cell) => !owner.has(cell));
  if (loose.length) {
    lines.push(
      `Cells in no area: ${loose.length}. The party reads no text there. If one of them is a room or a stretch the party will stand in, give it an area: ${loose.map((cell) => `(${cell})`).join(' ')}`,
    );
  }
  return lines.join('\n');
}
