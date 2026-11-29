// Map geometry over a player view's explored level, and the game clock.
//
// Everything here reads only what the player view contains. A cell is known when the view lists it. An edge is
// known when the view lists it. A passage is a way through a wall that the view reports as open and that may be
// barred, so this module never treats it as open.

export const DIRECTIONS = [
  ['north', 0, -1],
  ['east', 1, 0],
  ['south', 0, 1],
  ['west', -1, 0],
];

const SHORT = { n: 'north', e: 'east', s: 'south', w: 'west', north: 'north', east: 'east', south: 'south', west: 'west' };

/** Turn "n", "North" and so on into a direction name, or return null. */
export function parseDirection(word) {
  return SHORT[String(word).toLowerCase()] ?? null;
}

export function delta(direction) {
  const found = DIRECTIONS.find(([name]) => name === direction);
  return found ? [found[1], found[2]] : [0, 0];
}

/** The key the view uses for the edge on one side of a cell. */
export function edgeKey(x, y, direction) {
  if (direction === 'south') return `${x},${y + 1}:north`;
  if (direction === 'east') return `${x + 1},${y}:west`;
  return `${x},${y}:${direction}`;
}

export const cellKey = (x, y) => `${x},${y}`;

/** The explored entry for the level the party stands on, or undefined. */
export function currentLevel(view) {
  const location = view.location;
  if (!location || location.kind !== 'dungeon') return undefined;
  return (view.explored ?? []).find((e) => e.dungeon_id === location.dungeon_id && e.level_number === location.level_number);
}

/** The area that covers a cell, from the view's entered areas. */
export function areaAtCell(level, x, y) {
  return (level?.areas ?? []).find((a) => a.cells.some(([ax, ay]) => ax === x && ay === y));
}

/** The set of "x,y" keys for cells a passage leaves through, as "x,y:direction". */
export function passageSides(level) {
  const sides = new Set();
  for (const t of level?.transitions ?? []) {
    if (t.kind === 'passage' && t.side) sides.add(`${t.position[0]},${t.position[1]}:${t.side}`);
  }
  return sides;
}

/**
 * What stands on one side of a cell: 'open', 'door-open', 'door-closed', 'wall', 'passage', or 'unknown'.
 * A passage is never reported as 'open', because the view can't say whether the party can pass it.
 */
export function edgeState(level, x, y, direction, passages = passageSides(level)) {
  if (passages.has(`${x},${y}:${direction}`)) return 'passage';
  const edge = level?.edges?.[edgeKey(x, y, direction)];
  if (!edge) return 'unknown';
  if (edge.kind === 'open') return 'open';
  if (edge.kind === 'door') return edge.door_open ? 'door-open' : 'door-closed';
  return 'wall';
}

const passable = (state) => state === 'open' || state === 'door-open';

/**
 * Cells within `maxSteps` steps of the start along known open edges and open doors, never through a wall, a closed
 * door, or a passage. Returns a Map from "x,y" to the number of steps.
 */
export function nearbyCells(level, start, maxSteps) {
  const known = new Set((level?.cells ?? []).map(([x, y]) => cellKey(x, y)));
  const passages = passageSides(level);
  const steps = new Map([[cellKey(start[0], start[1]), 0]]);
  const queue = [[start[0], start[1]]];
  for (let head = 0; head < queue.length; head += 1) {
    const [x, y] = queue[head];
    const here = steps.get(cellKey(x, y));
    if (here >= maxSteps) continue;
    for (const [direction, dx, dy] of DIRECTIONS) {
      if (!passable(edgeState(level, x, y, direction, passages))) continue;
      const key = cellKey(x + dx, y + dy);
      if (steps.has(key) || !known.has(key)) continue;
      steps.set(key, here + 1);
      queue.push([x + dx, y + dy]);
    }
  }
  return steps;
}

/**
 * The shortest known path from one cell to another over known cells, as a list of directions. When no path of open
 * edges and open doors exists, `path` is null and `blockedBy` says whether a closed door or a passage lies on a
 * path that would otherwise exist.
 */
export function shortestPath(level, from, to, { throughDoors = false } = {}) {
  const known = new Set((level?.cells ?? []).map(([x, y]) => cellKey(x, y)));
  const passages = passageSides(level);
  const target = cellKey(to[0], to[1]);
  if (!known.has(target)) return { path: null, reason: 'unknown-cell' };
  const search = (allowDoors) => {
    const prev = new Map([[cellKey(from[0], from[1]), null]]);
    const queue = [[from[0], from[1]]];
    for (let head = 0; head < queue.length; head += 1) {
      const [x, y] = queue[head];
      if (cellKey(x, y) === target) break;
      for (const [direction, dx, dy] of DIRECTIONS) {
        const state = edgeState(level, x, y, direction, passages);
        if (!(passable(state) || (allowDoors && state === 'door-closed'))) continue;
        const key = cellKey(x + dx, y + dy);
        if (prev.has(key) || !known.has(key)) continue;
        prev.set(key, [cellKey(x, y), direction]);
        queue.push([x + dx, y + dy]);
      }
    }
    if (!prev.has(target)) return null;
    const path = [];
    for (let key = target; prev.get(key); key = prev.get(key)[0]) path.unshift(prev.get(key)[1]);
    return path;
  };
  const path = search(throughDoors);
  if (path) return { path };
  return { path: null, reason: search(true) ? 'closed-door' : 'no-path' };
}

/** Where a cell lies from another, in words: "2 north, 1 east". */
export function offsetWords(from, to) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const parts = [];
  if (dy < 0) parts.push(`${-dy} north`);
  if (dy > 0) parts.push(`${dy} south`);
  if (dx > 0) parts.push(`${dx} east`);
  if (dx < 0) parts.push(`${-dx} west`);
  return parts.join(', ') || 'here';
}

/** Draw the party's known map as text, from the player view. */
export function drawPlayerMap(level, position, { numbering = null, walked = null } = {}) {
  const cells = level.cells ?? [];
  if (cells.length === 0) return '';
  const has = new Set(cells.map(([x, y]) => cellKey(x, y)));
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const passages = passageSides(level);
  const glyph = (x, y, side, wide) => {
    const state = edgeState(level, x, y, side, passages);
    const pad = (s) => (wide ? s.repeat(2) : s);
    if (state === 'unknown') return wide ? '??' : '?';
    if (state === 'open') return wide ? '  ' : ' ';
    if (state === 'passage') return wide ? '~~' : '~';
    if (state === 'door-open') return pad('o');
    if (state === 'door-closed') return pad('D');
    return wide ? '--' : '|';
  };
  // Area numbers follow `numbering` (the order the party first saw each area) when it is given, else the list's order.
  const numberOf = (area, index) => numbering?.get(area.id) ?? index + 1;
  const areaIndex = new Map();
  (level.areas ?? []).forEach((area, index) => {
    for (const [x, y] of area.cells) if (!areaIndex.has(cellKey(x, y))) areaIndex.set(cellKey(x, y), numberOf(area, index) - 1);
  });
  const stairs = new Map();
  const mark = { stairs_up: 'up', stairs_down: 'dn', trapdoor: 'td', chute: 'ch' };
  for (const t of level.transitions ?? []) if (mark[t.kind]) stairs.set(cellKey(t.position[0], t.position[1]), mark[t.kind]);
  const featureCells = new Set((level.features ?? []).filter((f) => f.cell).map((f) => cellKey(f.cell[0], f.cell[1])));
  const lines = [];
  lines.push('    ' + Array.from({ length: x1 - x0 + 1 }, (_, i) => String(x0 + i).padStart(3)).join(''));
  for (let y = y0; y <= y1 + 1; y += 1) {
    let wall = '    ';
    let row = String(y).padStart(3) + ' ';
    for (let x = x0; x <= x1 + 1; x += 1) {
      const known = has.has(cellKey(x, y)) || has.has(cellKey(x, y - 1));
      wall += '+' + (x <= x1 ? (known ? glyph(x, y, 'north', true) : '  ') : '');
      if (y > y1) continue;
      const knownSide = has.has(cellKey(x, y)) || has.has(cellKey(x - 1, y));
      row += knownSide ? glyph(x, y, 'west', false) : ' ';
      if (x > x1) continue;
      const key = cellKey(x, y);
      if (x === position[0] && y === position[1]) row += '@@';
      else if (!has.has(key)) row += '  ';
      else if (stairs.has(key)) row += stairs.get(key);
      else if (featureCells.has(key)) row += '**';
      else if (areaIndex.has(key)) row += String(areaIndex.get(key) + 1).padStart(2, '0');
      else if (walked && !walked.has(key)) row += '::';
      else row += '..';
    }
    lines.push(wall);
    if (y <= y1) lines.push(row);
  }
  lines.push(
    'Map key: @@ the party, numbers are the areas listed below, .. a passage cell the party has walked, :: a cell the party has seen but not walked (a room or a passage), ** a feature, up/dn/td/ch stairs, trapdoor, chute, ' +
      'D closed door, o open door, ~ a passage that may be barred, ? not yet seen.',
  );
  (level.areas ?? [])
    .map((area, index) => ({ n: numberOf(area, index), name: area.name }))
    .sort((a, b) => a.n - b.n)
    .forEach((a) => lines.push(`  ${String(a.n).padStart(2, '0')} ${a.name}`));
  return lines.join('\n');
}

// The game clock. A round is 10 seconds, a turn is 60 rounds (10 minutes), a day is 144 turns, and day 1 starts at
// round 0, the same dial bxvtt shows.
export const ROUNDS_PER_TURN = 60;
export const TURNS_PER_DAY = 144;

export function clockParts(rounds) {
  const turns = Math.floor(Math.max(0, rounds) / ROUNDS_PER_TURN);
  const day = Math.floor(turns / TURNS_PER_DAY) + 1;
  const turnInDay = turns % TURNS_PER_DAY;
  const minutes = turnInDay * 10;
  return { day, turnOfDay: turnInDay + 1, hour: Math.floor(minutes / 60), minute: minutes % 60, turns };
}

const two = (n) => String(n).padStart(2, '0');

/** "Day 2, 10:40" */
export function formatClock(rounds) {
  const c = clockParts(rounds);
  return `Day ${c.day}, ${two(c.hour)}:${two(c.minute)}`;
}

/** The clock after some turns have passed. */
export function formatClockAfterTurns(rounds, turns) {
  return formatClock(rounds + turns * ROUNDS_PER_TURN);
}
