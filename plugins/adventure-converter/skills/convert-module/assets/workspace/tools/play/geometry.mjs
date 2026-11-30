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

/**
 * The route `go <x>,<y>` takes: over cells the party has walked. A cell the party has seen and never walked is crossed
 * only as the last leg that ends at the destination (the cells after the last walked cell on the route), because the
 * party saw such a cell and chose nothing about it. When no route of walked cells reaches the destination or a
 * start for that last leg, the route is the known path with the fewest unwalked cells, cut before its first unwalked
 * cell, and `stop` names that cell.
 *
 * Returns `{ path, legCells }` for a route that reaches the destination (`legCells` is how many unwalked cells the
 * last leg crosses), `{ path, stop: { cell, index } }` for a route cut short (`path` may be empty), or
 * `{ path: null, reason }` as `shortestPath` does. `walked` is a set of "x,y" keys; the start cell counts as walked.
 */
export function routeOverWalked(level, from, to, { walked = new Set(), throughDoors = false } = {}) {
  const known = new Set((level?.cells ?? []).map(([x, y]) => cellKey(x, y)));
  const passages = passageSides(level);
  const target = cellKey(to[0], to[1]);
  if (!known.has(target)) return { path: null, reason: 'unknown-cell' };
  const startKey = cellKey(from[0], from[1]);
  const isWalked = (key) => key === startKey || walked.has(key);
  const UNWALKED = 1000;
  // Dijkstra over (cell, inLeg). Once on an unwalked cell the route stays on unwalked cells until the destination,
  // when `suffixOnly`; the fallback lets a route cross unwalked cells anywhere, at a high cost for each.
  // `throughDoors` is true (every shut door may be crossed), false, or a function (x, y, direction) that says whether the shut door
  // on that side of that cell may be.
  const doorOk = (flag) => (typeof flag === 'function' ? flag : () => Boolean(flag));
  const search = (allowDoors, suffixOnly) => {
    const allowed = doorOk(allowDoors);
    const best = new Map();
    const prev = new Map();
    const startState = `${startKey}|0`;
    best.set(startState, 0);
    const open = [[0, from[0], from[1], 0]];
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [cost, x, y, leg] = open.shift();
      const here = `${cellKey(x, y)}|${leg}`;
      if (cost > (best.get(here) ?? Infinity)) continue;
      if (cellKey(x, y) === target) {
        const path = [];
        for (let state = here; prev.get(state); state = prev.get(state)[0]) path.unshift(prev.get(state)[1]);
        return path;
      }
      for (const [direction, dx, dy] of DIRECTIONS) {
        const state = edgeState(level, x, y, direction, passages);
        if (!(passable(state) || (state === 'door-closed' && allowed(x, y, direction)))) continue;
        const key = cellKey(x + dx, y + dy);
        if (!known.has(key)) continue;
        const unwalked = !isWalked(key);
        if (suffixOnly && leg && !unwalked) continue;
        const next = `${key}|${suffixOnly && unwalked ? 1 : 0}`;
        const total = cost + (unwalked ? UNWALKED : 1);
        if (total < (best.get(next) ?? Infinity)) {
          best.set(next, total);
          prev.set(next, [here, direction]);
          open.push([total, x + dx, y + dy, suffixOnly && unwalked ? 1 : 0]);
        }
      }
    }
    return null;
  };
  const cellsAlong = (path) => {
    let [x, y] = from;
    return path.map((direction) => {
      const [dx, dy] = delta(direction);
      x += dx;
      y += dy;
      return [x, y];
    });
  };
  const route = search(throughDoors, true);
  if (route) {
    const legCells = cellsAlong(route).filter(([x, y]) => !isWalked(cellKey(x, y))).length;
    return { path: route, legCells };
  }
  // No route of walked cells ends at the destination. Take the known path with the fewest unwalked cells and stop before its first one.
  const loose = search(throughDoors, false);
  if (loose) {
    const cells = cellsAlong(loose);
    const index = cells.findIndex(([x, y]) => !isWalked(cellKey(x, y)));
    return { path: loose.slice(0, index), stop: { cell: cells[index], index } };
  }
  return { path: null, reason: search(true, false) ? 'closed-door' : 'no-path' };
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
  // An area the numbering doesn't list yet gets the next number after the listed ones, so two areas never share one.
  const listed = numbering ? Math.max(0, ...numbering.values()) : 0;
  const unlisted = new Map();
  const numberOf = (area, index) => {
    if (!numbering) return index + 1;
    if (numbering.has(area.id)) return numbering.get(area.id);
    if (!unlisted.has(area.id)) unlisted.set(area.id, listed + unlisted.size + 1);
    return unlisted.get(area.id);
  };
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
