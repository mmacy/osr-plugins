// Draws map.svg for the practice module. Run: node make-map.mjs > map.svg
// Grid cells are 20 px. Door edges are given as [x, y, side] for the cell (x, y).
const C = 20;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function level({ ox, oy, cols, rows, rects, doors, walls = [], gaps = [], numbers, stairs, extra = '' }) {
  const floor = new Set();
  for (const [x, y, w, h] of rects) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) floor.add(`${x + i},${y + j}`);
  const has = (x, y) => floor.has(`${x},${y}`);
  const key = (x, y, s) => `${x},${y},${s}`;
  const gapSet = new Set(gaps.map(([x, y, s]) => key(x, y, s)));
  const wallSet = new Set(walls.map(([x, y, s]) => key(x, y, s)));
  const doorMap = new Map(doors.map(([x, y, s, t]) => [key(x, y, s), t]));
  const dirs = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
  const edge = (x, y, s) => {
    const px = x * C, py = y * C;
    if (s === 'N') return [px, py, px + C, py];
    if (s === 'S') return [px, py + C, px + C, py + C];
    if (s === 'W') return [px, py, px, py + C];
    return [px + C, py, px + C, py + C];
  };
  let out = `<g transform="translate(${ox},${oy})">`;
  out += `<rect x="0" y="0" width="${cols * C}" height="${rows * C}" fill="url(#rock)" stroke="#222" stroke-width="1"/>`;
  for (const k of floor) {
    const [x, y] = k.split(',').map(Number);
    out += `<rect x="${x * C}" y="${y * C}" width="${C}" height="${C}" fill="#fff" stroke="#c4c4c4" stroke-width="0.6"/>`;
  }
  for (const k of floor) {
    const [x, y] = k.split(',').map(Number);
    for (const s of 'NSWE') {
      const [dx, dy] = dirs[s];
      const nb = has(x + dx, y + dy);
      const kk = key(x, y, s);
      if (gapSet.has(kk)) continue;
      if (!nb || doorMap.has(kk) || wallSet.has(kk)) {
        const [a, b, c, d] = edge(x, y, s);
        out += `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#111" stroke-width="3" stroke-linecap="square"/>`;
      }
    }
  }
  for (const [x, y, s, t] of doors) {
    const [a, b, c, d] = edge(x, y, s);
    const mx = (a + c) / 2, my = (b + d) / 2;
    const horiz = s === 'N' || s === 'S';
    const w = horiz ? 12 : 6, h = horiz ? 6 : 12;
    if (t === 'secret') {
      out += `<text x="${mx}" y="${my + 5}" text-anchor="middle" font-family="Georgia,serif" font-weight="bold" font-style="italic" font-size="15" fill="#111" stroke="#fff" stroke-width="3" paint-order="stroke">S</text>`;
    } else {
      const fill = t === 'locked' ? '#555' : '#fff';
      out += `<rect x="${mx - w / 2}" y="${my - h / 2}" width="${w}" height="${h}" fill="${fill}" stroke="#111" stroke-width="1.4"/>`;
      if (t === 'locked') {
        const ox2 = horiz ? 10 : 11, oy2 = horiz ? -9 : 4;
        out += `<text x="${mx + ox2}" y="${my + oy2 + 4}" font-family="Helvetica,Arial,sans-serif" font-weight="bold" font-size="10" fill="#111" stroke="#fff" stroke-width="2.5" paint-order="stroke">L</text>`;
      }
    }
  }
  for (const st of stairs) {
    const { x, y, w, h, dir, label } = st; // steps run along the long axis
    const px = x * C, py = y * C;
    out += `<rect x="${px}" y="${py}" width="${w * C}" height="${h * C}" fill="#f2f2f2" stroke="#111" stroke-width="1"/>`;
    if (dir === 'v') for (let i = 1; i < w * 2; i++) out += `<line x1="${px + i * C / 2}" y1="${py}" x2="${px + i * C / 2}" y2="${py + h * C}" stroke="#111" stroke-width="1"/>`;
    else for (let i = 1; i < h * 2; i++) out += `<line x1="${px}" y1="${py + i * C / 2}" x2="${px + w * C}" y2="${py + i * C / 2}" stroke="#111" stroke-width="1"/>`;
    out += `<text x="${px + w * C / 2}" y="${py + h * C + 12}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="10" font-weight="bold" fill="#111">${esc(label)}</text>`;
  }
  for (const [n, cx, cy] of numbers) {
    out += `<circle cx="${cx * C}" cy="${cy * C}" r="11" fill="#fff" stroke="#111" stroke-width="1.6"/>`;
    out += `<text x="${cx * C}" y="${cy * C + 5}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="bold" font-size="${String(n).length > 1 ? 12 : 14}" fill="#111">${n}</text>`;
  }
  out += extra + '</g>';
  return out;
}

// Upper level: 34 x 24 squares.
const upper = level({
  ox: 10, oy: 44, cols: 34, rows: 24,
  rects: [
    [2, 17, 6, 4],   // 1 wick-gate 30 x 20
    [2, 9, 10, 6],   // 2 rendering hall 50 x 30
    [10, 17, 5, 4],  // 3 watch-room 25 x 20
    [2, 2, 8, 5],    // 4 chapel 40 x 25
    [14, 9, 6, 5],   // 5 vat room 30 x 25
    [12, 2, 5, 4],   // 6 counting-room 25 x 20
    [22, 2, 6, 4],   // 7 den 30 x 20
    [22, 9, 6, 5],   // 8 drying loft 30 x 25
    [30, 9, 3, 5],   // 9 cellar stair 15 x 25
    [12, 9, 2, 2],   // unnumbered closet 10 x 10
    [4, 15, 1, 2], [8, 18, 2, 1], [5, 7, 1, 2], [10, 3, 2, 1],
    [12, 11, 2, 1], [20, 11, 2, 1], [24, 6, 1, 3], [28, 11, 2, 1],
  ],
  doors: [
    [4, 16, 'S', 'door'], [7, 18, 'E', 'door'], [5, 8, 'S', 'door'],
    [9, 3, 'E', 'secret'], [11, 11, 'E', 'door'], [13, 11, 'N', 'door'],
    [19, 11, 'E', 'door'], [24, 8, 'S', 'door'], [27, 11, 'E', 'locked'],
  ],
  walls: [[12, 11, 'N'], [12, 9, 'W'], [12, 10, 'W'], [13, 9, 'E'], [13, 10, 'E']],
  gaps: [[2, 18, 'W']],
  stairs: [{ x: 30, y: 12, w: 3, h: 2, dir: 'h', label: 'DOWN' }],
  numbers: [
    [1, 4.5, 19], [2, 7, 12], [3, 12.5, 19], [4, 6, 4.5], [5, 17, 11.5],
    [6, 14.5, 4], [7, 25, 4], [8, 25, 11.5], [9, 31.5, 10.5],
  ],
  extra: `<g font-family="Helvetica,Arial,sans-serif" font-size="11" font-weight="bold" fill="#111"><text x="${2 * C - 6}" y="${19 * C + 16}" text-anchor="end" transform="rotate(-90 ${2 * C - 6} ${19 * C + 16})">ENTRANCE</text><path d="M ${2 * C - 24} ${18.5 * C} l 16 0 m -6 -5 l 6 5 l -6 5" fill="none" stroke="#111" stroke-width="2"/></g>`,
});

// Lower level: 18 x 13 squares.
const lower = level({
  ox: 10, oy: 590, cols: 18, rows: 13,
  rects: [
    [1, 2, 8, 5],   // 10 cistern 40 x 25
    [11, 2, 6, 6],  // 11 great wick 30 x 30
    [12, 9, 4, 3],  // 12 vault 20 x 15
    [9, 4, 2, 1], [13, 8, 1, 1],
  ],
  doors: [[8, 4, 'E', 'door'], [13, 7, 'S', 'door']],
  stairs: [{ x: 1, y: 3, w: 2, h: 2, dir: 'v', label: 'UP' }],
  numbers: [[10, 5.5, 3.5], [11, 14, 4.5], [12, 14, 10.5]],
});

const compass = (cx, cy) => {
  // North points to the right of the page.
  return `<g transform="translate(${cx},${cy})" font-family="Georgia,serif" fill="#111">
  <circle r="46" fill="#fff" stroke="#111" stroke-width="1.5"/>
  <circle r="38" fill="none" stroke="#777" stroke-width="0.8"/>
  <polygon points="40,0 -6,-9 -6,9" fill="#111"/>
  <polygon points="-40,0 6,-9 6,9" fill="#fff" stroke="#111" stroke-width="1.2"/>
  <polygon points="0,40 -9,-6 9,-6" fill="#fff" stroke="#111" stroke-width="1.2"/>
  <polygon points="0,-40 -9,6 9,6" fill="#fff" stroke="#111" stroke-width="1.2"/>
  <text x="56" y="6" text-anchor="middle" font-size="19" font-weight="bold">N</text>
  <text x="0" y="62" text-anchor="middle" font-size="13">E</text>
  <text x="-56" y="5" text-anchor="middle" font-size="13">S</text>
  <text x="0" y="-52" text-anchor="middle" font-size="13">W</text>
</g>`;
};

const legendY = 590;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 880" width="700" height="880">
<defs>
<pattern id="rock" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
<rect width="8" height="8" fill="#d9d9d9"/><line x1="0" y1="0" x2="0" y2="8" stroke="#8a8a8a" stroke-width="1.6"/>
</pattern>
</defs>
<rect width="700" height="880" fill="#fff"/>
<text x="10" y="22" font-family="Georgia,serif" font-size="19" font-weight="bold" fill="#111">Upper level: the guild vaults</text>
<text x="690" y="22" text-anchor="end" font-family="Georgia,serif" font-size="13" font-style="italic" fill="#111">Ceilings 10 feet</text>
<text x="10" y="570" font-family="Georgia,serif" font-size="19" font-weight="bold" fill="#111">Lower level: below the cellar stair</text>
${upper}
${lower}
${compass(465, 655)}
<g transform="translate(400,740)" font-family="Helvetica,Arial,sans-serif" fill="#111">
  <text x="0" y="0" font-size="13" font-weight="bold">Scale</text>
  <rect x="0" y="8" width="20" height="8" fill="#111"/><rect x="20" y="8" width="20" height="8" fill="#fff" stroke="#111" stroke-width="1"/><rect x="40" y="8" width="20" height="8" fill="#111"/><rect x="60" y="8" width="20" height="8" fill="#fff" stroke="#111" stroke-width="1"/>
  <text x="0" y="32" font-size="12">0</text><text x="80" y="32" font-size="12" text-anchor="middle">20 ft</text>
  <text x="0" y="50" font-size="13" font-weight="bold">1 square = 5 feet</text>
</g>
<g transform="translate(400,670)" font-family="Helvetica,Arial,sans-serif" font-size="0"></g>
<g transform="translate(560,640)" font-family="Helvetica,Arial,sans-serif" fill="#111" font-size="12">
  <text x="0" y="0" font-size="13" font-weight="bold">Key to symbols</text>
  <rect x="0" y="12" width="12" height="6" fill="#fff" stroke="#111" stroke-width="1.4"/><text x="22" y="19">Door</text>
  <rect x="0" y="32" width="12" height="6" fill="#555" stroke="#111" stroke-width="1.4"/><text x="22" y="39">Locked door (L)</text>
  <text x="3" y="63" font-size="15" font-weight="bold" font-style="italic">S</text><text x="22" y="59">Secret door</text>
  <rect x="0" y="70" width="14" height="14" fill="#f2f2f2" stroke="#111"/><line x1="0" y1="77" x2="14" y2="77" stroke="#111"/><line x1="0" y1="73.5" x2="14" y2="73.5" stroke="#111"/><line x1="0" y1="80.5" x2="14" y2="80.5" stroke="#111"/><text x="22" y="81">Stairs</text>
  <rect x="0" y="92" width="14" height="14" fill="url(#rock)" stroke="#111"/><text x="22" y="103">Solid rock</text>
</g>
<text x="690" y="870" text-anchor="end" font-family="Georgia,serif" font-size="11" font-style="italic" fill="#555">Hollow Isle, Brindle Fen. North is to the right of the page.</text>
</svg>
`;
process.stdout.write(svg);
