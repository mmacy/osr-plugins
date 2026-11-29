#!/usr/bin/env node
// Draw a numbered grid over a crop of a map, so that squares are counted and not estimated.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { blankImage, blend, copyRegion, decodePng, drawNumber, encodePng, numberWidth } from './png.mjs';
import { at, cli, fail, shown } from './workspace.mjs';

const USAGE = `
Usage: node tools/grid.mjs <crop> --pitch <px> --offset <x>,<y> [--factor 1|2] [--bands <file>]
       node tools/grid.mjs <crop> --same-as <other crop>
       node tools/grid.mjs <crop> --detect

Writes ref/crops/<crop>-grid.png: the crop with the map's grid drawn over it in thin, half
transparent lines, and each column and row numbered in a margin on all four sides.

  <crop>              A crop made by crop.mjs, by name: west-wing for ref/crops/west-wing.png.
  --pitch <px>        The side of one map square, in pixels of this crop. Decimals are welcome.
  --offset <x>,<y>    Where one crossing of two grid lines is, in pixels of this crop, from the crop's
                      top-left corner. The square below and right of it is column 0, row 0.
  --factor 2          The map is drawn at 5 feet to the square and two squares make one cell. Every
                      second line is drawn heavier, and cells are numbered as well as squares.
  --bands <file>      For a halved map whose cells don't all take two squares: a JSON file such as
                      { "columns": [2, 2, 1, 2], "rows": [2, 2], "first_column": 0, "first_row": 0 }.
                      Each number is how many squares that cell column or row covers, starting at
                      the square named first.
  --same-as <crop>    Use the grid of another crop of the same page, so that a square has the same
                      number in both. That crop must already have had its grid drawn.
  --detect            Propose a pitch and an offset from the lines in the image, print them, and
                      stop. Nothing is drawn. Check the proposal by drawing it.

It prints the mapping line for the trace sheet, and saves the grid in the crop's record
(ref/crops/<crop>.json) for --same-as. It refuses a crop with fewer than 60 pixels to the square,
because walls and door marks can't be read there, and says how to render the crop again.
`;

const { options, args } = cli(USAGE, { pitch: 'value', offset: 'value', factor: 'value', bands: 'value', 'same-as': 'value', detect: 'flag' });
if (args.length !== 1) fail('give one crop, by name, such as west-wing. Run with --help for the options.');
const nameOf = (arg) => basename(arg).replace(/(-grid)?\.(png|json)$/, '');
const name = nameOf(args[0]);
const recordFile = at('ref', 'crops', `${name}.json`);
const imageFile = at('ref', 'crops', `${name}.png`);
if (!existsSync(recordFile) || !existsSync(imageFile)) {
  fail(`ref/crops/${name}.png or its record ref/crops/${name}.json is missing. Make the crop with \`node tools/crop.mjs <page> <x> <y> <w> <h> ${name}\`, which writes both.`);
}
const record = JSON.parse(readFileSync(recordFile, 'utf8'));
const crop = decodePng(readFileSync(imageFile));
const perPoint = record.dpi / 72;

// ---------------------------------------------------------------------------------------------
// Detection: find the period of the thin lines along one axis, then where they sit.

// A grid line is thin: darker than the pixels a little to each side of it. Thick walls and filled
// areas are not, so they don't drown the grid out, and diagonal hatching adds the same amount to
// every column. The profile is the share of each column (or row) that is such a pixel.
let luminance = null;
function thinLines(axis) {
  if (!luminance) {
    luminance = new Float32Array(crop.width * crop.height);
    for (let i = 0; i < luminance.length; i += 1) luminance[i] = crop.data[i * 3] * 0.3 + crop.data[i * 3 + 1] * 0.59 + crop.data[i * 3 + 2] * 0.11;
  }
  const reach = Math.max(2, Math.round(record.dpi / 150));
  const length = axis === 'x' ? crop.width : crop.height;
  const other = axis === 'x' ? crop.height : crop.width;
  const profile = new Float64Array(length);
  for (let i = reach; i < length - reach; i += 1) {
    let count = 0;
    for (let j = 0; j < other; j += 1) {
      const at = axis === 'x' ? j * crop.width + i : i * crop.width + j;
      const step = axis === 'x' ? reach : reach * crop.width;
      if (luminance[at] + 8 < luminance[at - step] && luminance[at] + 8 < luminance[at + step]) count += 1;
    }
    profile[i] = count / other;
  }
  const mean = profile.reduce((a, b) => a + b, 0) / length;
  return profile.map((v) => v - mean);
}
// How well a comb of lines `pitch` apart fits the profile: the best mean of the profile on the
// comb's teeth, and the phase that gives it.
function comb(profile, pitch) {
  let best = { score: -Infinity, offset: 0 };
  for (let phase = 0; phase < pitch; phase += 1) {
    let sum = 0;
    let count = 0;
    for (let at = phase; at < profile.length; at += pitch) {
      const i = Math.round(at);
      sum += Math.max(profile[i - 1] ?? 0, profile[i] ?? 0, profile[i + 1] ?? 0);
      count += 1;
    }
    if (count && sum / count > best.score) best = { score: sum / count, offset: phase };
  }
  return best;
}
function detectAxis(axis) {
  const p = thinLines(axis);
  const n = p.length;
  const maxLag = Math.min(400, Math.floor(n / 2.5));
  if (maxLag < 24) return null;
  const corr = new Float64Array(maxLag + 1);
  let best = 0;
  for (let lag = 20; lag <= maxLag; lag += 1) {
    let sum = 0;
    for (let i = 0; i + lag < n; i += 1) sum += p[i] * p[i + lag];
    corr[lag] = sum / (n - lag);
    if (corr[lag] > best) best = corr[lag];
  }
  if (best <= 0) return null;
  // The smallest lag that is a peak nearly as strong as the strongest. A larger one is a multiple.
  let lag = 0;
  for (let l = 21; l < maxLag; l += 1) {
    if (corr[l] >= best * 0.6 && corr[l] >= corr[l - 1] && corr[l] >= corr[l + 1]) {
      lag = l;
      break;
    }
  }
  if (!lag) return null;
  // Refine the pitch by laying a comb over the profile.
  const refine = (around) => {
    let result = { score: -Infinity };
    for (let pitch = around - 1; pitch <= around + 1; pitch += 0.05) {
      const fit = comb(p, pitch);
      if (fit.score > result.score) result = { score: fit.score, pitch: Math.round(pitch * 100) / 100, offset: fit.offset };
    }
    return result;
  };
  let result = refine(lag);
  // Walls that stand every second or third square make a multiple of the pitch look like the
  // pitch. Try the proposal divided by 5 down to 2, and keep the smallest that still has a line on
  // most of its teeth.
  for (let divisor = 5; divisor >= 2; divisor -= 1) {
    if (result.pitch / divisor < 20) continue;
    const finer = refine(result.pitch / divisor);
    if (finer.score >= result.score * 0.6) {
      result = finer;
      break;
    }
  }
  return result;
}

if (options.detect) {
  const [dx, dy] = [detectAxis('x'), detectAxis('y')];
  if (!dx || !dy) {
    console.log('No regular grid was found. The map may have no printed grid, or the crop shows too few squares. Measure by eye: read the pixel position of five or six neighbouring grid lines and take their spacing.');
    process.exit(0);
  }
  const pitch = Math.round(((dx.pitch + dy.pitch) / 2) * 100) / 100;
  console.log(`Proposed grid for ${name}: columns every ${dx.pitch} px starting at x ${dx.offset}, rows every ${dy.pitch} px starting at y ${dy.offset}.`);
  if (Math.abs(dx.pitch - dy.pitch) / pitch > 0.03) {
    console.log('The two pitches differ by more than 3 percent, so one of them is probably wrong. Thick walls, hatching, and text can all look like a grid. Check both by eye before you use either.');
  }
  console.log(`To draw it: node tools/grid.mjs ${name} --pitch ${pitch} --offset ${dx.offset},${dy.offset}`);
  console.log('This is a proposal from the thin lines of the image. Draw it and check two things before you trust it: the drawn lines fall on the map\'s own grid lines across the whole crop, not only near one corner, and no line of the map\'s grid lies between two drawn lines. If one does, the true pitch is half or a third of this one.');
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------
// The grid, in points on the page (1/72 inch), so that it is the same in every crop of the page.

let grid;
if (options['same-as']) {
  const otherFile = at('ref', 'crops', `${nameOf(options['same-as'])}.json`);
  const other = existsSync(otherFile) ? JSON.parse(readFileSync(otherFile, 'utf8')) : null;
  if (!other?.grid) fail(`${shown(otherFile)} has no grid yet. Draw that crop's grid first with --pitch and --offset.`);
  if (other.page !== record.page) fail(`${nameOf(options['same-as'])} is a crop of page ${other.page}, and ${name} is a crop of page ${record.page}. A grid carries over only between crops of one page.`);
  grid = other.grid;
} else {
  const pitchPx = Number(options.pitch);
  const offset = (options.offset ?? '').split(',').map(Number);
  if (!options.pitch || !Number.isFinite(pitchPx) || pitchPx <= 0) fail('give the side of one map square in this crop\'s pixels with --pitch <px>, or use --same-as <crop>, or run with --detect for a proposal.');
  if (offset.length !== 2 || offset.some((n) => !Number.isFinite(n))) fail('give one crossing of two grid lines with --offset <x>,<y>, in this crop\'s pixels, such as --offset 31,18.');
  grid = {
    pitch_points: pitchPx / perPoint,
    origin_points: [(record.x + offset[0]) / perPoint, (record.y + offset[1]) / perPoint],
    factor: 1,
    bands: null,
  };
}
if (options.factor !== undefined) {
  if (!['1', '2'].includes(options.factor)) fail('--factor is 1 or 2.');
  grid.factor = Number(options.factor);
}
if (options.bands) {
  if (!existsSync(options.bands)) fail(`the band table ${options.bands} doesn't exist.`);
  const bands = JSON.parse(readFileSync(options.bands, 'utf8'));
  if (!Array.isArray(bands.columns) || !Array.isArray(bands.rows)) fail('the band table needs "columns" and "rows", each a list of how many squares one cell covers.');
  grid.bands = { columns: bands.columns, rows: bands.rows, first_column: bands.first_column ?? 0, first_row: bands.first_row ?? 0 };
}

const pitch = grid.pitch_points * perPoint;
const origin = [grid.origin_points[0] * perPoint - record.x, grid.origin_points[1] * perPoint - record.y];
if (pitch < 60) {
  const better = Math.ceil((record.dpi * 100) / pitch / 10) * 10;
  const r = record.page_image;
  fail(
    `this crop has ${pitch.toFixed(1)} pixels to the map square, and walls and door marks can't be read below 60. Render it again at about 100 pixels to the square: node tools/crop.mjs ${record.page} ${r.x} ${r.y} ${r.w} ${r.h} ${name} --dpi ${better}`,
  );
}

// Which lines are cell boundaries, and which cell each square belongs to: [cell index or null].
function cells(axis) {
  const first = axis === 'x' ? Math.floor(-origin[0] / pitch) : Math.floor(-origin[1] / pitch);
  const count = Math.ceil((axis === 'x' ? crop.width : crop.height) / pitch) + 2;
  const squares = Array.from({ length: count }, (_, i) => first + i);
  if (grid.bands) {
    const sizes = axis === 'x' ? grid.bands.columns : grid.bands.rows;
    const start = axis === 'x' ? grid.bands.first_column : grid.bands.first_row;
    const cellOf = new Map();
    let square = start;
    sizes.forEach((size, cell) => {
      for (let k = 0; k < size; k += 1) cellOf.set(square + k, cell);
      square += size;
    });
    return squares.map((n) => ({ n, cell: cellOf.get(n) ?? null, boundary: cellOf.get(n) !== cellOf.get(n - 1) }));
  }
  if (grid.factor === 2) return squares.map((n) => ({ n, cell: Math.floor(n / 2), boundary: n % 2 === 0 }));
  return squares.map((n) => ({ n, cell: null, boundary: false }));
}
const columns = cells('x');
const rows = cells('y');
const halved = grid.factor === 2 || Boolean(grid.bands);

// The picture: the crop in the middle, and a margin for the numbers on every side.
const SQUARE = [200, 0, 200];
const CELL = [200, 90, 0];
const marginX = halved ? 64 : 34;
const marginY = halved ? 30 : 16;
const out = blankImage(crop.width + marginX * 2, crop.height + marginY * 2);
copyRegion(crop, [0, 0, crop.width, crop.height], out, [marginX, marginY]);

for (const { n, boundary } of columns) {
  const x = Math.round(origin[0] + n * pitch);
  if (x < 0 || x >= crop.width) continue;
  for (let y = 0; y < crop.height; y += 1) {
    blend(out, marginX + x, marginY + y, boundary ? CELL : SQUARE, 0.5);
    if (boundary) blend(out, marginX + x + 1, marginY + y, CELL, 0.5);
  }
}
for (const { n, boundary } of rows) {
  const y = Math.round(origin[1] + n * pitch);
  if (y < 0 || y >= crop.height) continue;
  for (let x = 0; x < crop.width; x += 1) {
    blend(out, marginX + x, marginY + y, boundary ? CELL : SQUARE, 0.5);
    if (boundary) blend(out, marginX + x, marginY + y + 1, CELL, 0.5);
  }
}

// Numbers: squares nearest the map, cells outside them.
const seenColumns = [];
const seenRows = [];
for (const { n } of columns) {
  const centre = origin[0] + (n + 0.5) * pitch;
  if (centre < 4 || centre > crop.width - 4) continue;
  seenColumns.push(n);
  const x = Math.round(marginX + centre - numberWidth(n) / 2);
  drawNumber(out, n, x, marginY - 13, SQUARE);
  drawNumber(out, n, x, marginY + crop.height + 3, SQUARE);
}
for (const { n } of rows) {
  const centre = origin[1] + (n + 0.5) * pitch;
  if (centre < 4 || centre > crop.height - 4) continue;
  seenRows.push(n);
  const y = Math.round(marginY + centre - 5);
  drawNumber(out, n, marginX - numberWidth(n) - 4, y, SQUARE);
  drawNumber(out, n, marginX + crop.width + 4, y, SQUARE);
}
if (halved) {
  const spans = (list) => {
    const out2 = new Map();
    for (const { n, cell } of list) if (cell !== null) out2.set(cell, [Math.min(n, out2.get(cell)?.[0] ?? n), Math.max(n, out2.get(cell)?.[1] ?? n)]);
    return out2;
  };
  for (const [cell, [from, to]] of spans(columns)) {
    const centre = origin[0] + ((from + to + 1) / 2) * pitch;
    if (centre < 4 || centre > crop.width - 4) continue;
    const x = Math.round(marginX + centre - numberWidth(cell) / 2);
    drawNumber(out, cell, x, marginY - 27, CELL);
    drawNumber(out, cell, x, marginY + crop.height + 17, CELL);
  }
  for (const [cell, [from, to]] of spans(rows)) {
    const centre = origin[1] + ((from + to + 1) / 2) * pitch;
    if (centre < 4 || centre > crop.height - 4) continue;
    const y = Math.round(marginY + centre - 5);
    drawNumber(out, cell, marginX - 34 - numberWidth(cell), y, CELL);
    drawNumber(out, cell, marginX + crop.width + 34, y, CELL);
  }
}

const outFile = at('ref', 'crops', `${name}-grid.png`);
writeFileSync(outFile, encodePng(out));
record.grid = grid;
writeFileSync(recordFile, JSON.stringify(record, null, 2) + '\n');

const pageScale = record.page_image.dpi / 72;
const fixed = (n) => (Math.round(n * 100) / 100).toString();
console.log(`wrote ${shown(outFile)}: ${out.width} by ${out.height} pixels. Squares are numbered in purple${halved ? ' and cells in orange, with the heavier lines on cell boundaries' : ''}.`);
console.log(
  `Mapping line for the trace sheet: page ${record.page}, pitch ${fixed(grid.pitch_points * pageScale)} px on the ${record.page_image.dpi} dpi page image (${fixed(grid.pitch_points)} pt), origin (${fixed(grid.origin_points[0] * pageScale)}, ${fixed(grid.origin_points[1] * pageScale)}) px on the page image, ${grid.bands ? `bands ${JSON.stringify(grid.bands)}` : `factor ${grid.factor}`}. In ${name} at ${record.dpi} dpi: pitch ${fixed(pitch)} px, origin (${fixed(origin[0])}, ${fixed(origin[1])}), column = floor((x - ${fixed(origin[0])}) / ${fixed(pitch)}), row = floor((y - ${fixed(origin[1])}) / ${fixed(pitch)}). This crop shows columns ${seenColumns[0]} to ${seenColumns.at(-1)} and rows ${seenRows[0]} to ${seenRows.at(-1)}.`,
);
console.log(`For another crop of page ${record.page}: node tools/grid.mjs <crop> --same-as ${name}`);
