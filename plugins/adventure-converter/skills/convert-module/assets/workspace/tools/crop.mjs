#!/usr/bin/env node
// Cut a map or a sketch out of a page, at the page image's resolution or a higher one.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { blankImage, copyRegion, decodePng, encodePng, pngSize } from './png.mjs';
import { at, cli, fail, readJson, shown } from './workspace.mjs';

const USAGE = `
Usage: node tools/crop.mjs <page> <x> <y> <w> <h> <name> [--dpi <n>] [--frac]

Writes ref/crops/<name>.png, and ref/crops/<name>.json, which records where the crop came from.

  <page>          The PDF's page number, as in ref/pages/page-NN.png.
  <x> <y> <w> <h> The region: its left edge, its top edge, its width, and its height, in pixels of
                  the page image ref/pages/page-NN.png as intake.mjs last rendered it. (0, 0) is the
                  page's top-left corner. With --frac they are fractions of the page from 0 to 1,
                  which stay right when the page image is rendered again at another resolution.
  <name>          Letters, digits, hyphens, and underscores.
  --dpi <n>       Render the region from the PDF at this resolution. The default is the page image's
                  own. You need 90 to 130 pixels for each map square to read walls and door marks,
                  so a map with 30 pixels to the square on a 220 dpi page needs --dpi 660 or more.
  --frac          Read <x> <y> <w> <h> as fractions of the page.

The region is always given against the page image, whatever --dpi is, so you never work out pixel
positions at the crop's resolution. Keep a crop at or under about 1,300 pixels on its long side, or
it is scaled down when you look at it: cut a large map into overlapping crops.

It renders with pdftoppm from the PDF that ref/source.json records. When the source is an image
(intake recorded no PDF) or the PDF has moved, it cuts the region out of the page image, and a
--dpi above the image's enlarges the crop by repeating pixels: grid.mjs can then read a small map,
but no detail is added.
`;

const { options, args } = cli(USAGE, { dpi: 'value', frac: 'flag' });
if (args.length !== 6) fail(`crop.mjs takes six arguments: <page> <x> <y> <w> <h> <name>. It got ${args.length}. Run with --help for what each is.`);
const [pageArg, ...rest] = args;
const name = rest.pop();
const page = Number(pageArg);
const numbers = rest.map(Number);
if (!Number.isInteger(page) || page < 1) fail(`the page must be a whole number from 1, and "${pageArg}" is not.`);
if (numbers.some((n) => !Number.isFinite(n) || n < 0)) fail(`<x> <y> <w> <h> must be numbers, and "${rest.join(' ')}" has one that is not.`);
if (!/^[A-Za-z0-9_-]+$/.test(name)) fail(`the name "${name}" may have letters, digits, hyphens, and underscores only.`);

const source = readJson(at('ref', 'source.json'), 'Run `node tools/intake.mjs <pdf>` first: it renders the pages and records their resolution.');
const image = source.page_images?.[page];
if (!image) fail(`ref/source.json has no image for page ${page}. The PDF has ${source.pages} pages. Run \`node tools/intake.mjs --pages ${page}\` if that page was never rendered.`);
const pageFile = at(image.file);

let [x, y, w, h] = numbers;
if (options.frac) {
  if (numbers.some((n) => n > 1)) fail('with --frac, <x> <y> <w> <h> are fractions from 0 to 1.');
  [x, y, w, h] = [x * image.width, y * image.height, w * image.width, h * image.height];
}
if (w <= 0 || h <= 0) fail('the width and the height must be more than 0.');
if (x + w > image.width + 1 || y + h > image.height + 1) {
  fail(`the region reaches (${Math.round(x + w)}, ${Math.round(y + h)}), and the page image is ${image.width} by ${image.height} pixels at ${image.dpi} dpi. Give the region in pixels of ${image.file}, or use --frac.`);
}
const dpi = Number(options.dpi ?? image.dpi);
if (!Number.isFinite(dpi) || dpi < 36 || dpi > 2400) fail(`--dpi must be a number from 36 to 2400, and "${options.dpi}" is not.`);
const scale = dpi / image.dpi;
const region = { x: Math.round(x * scale), y: Math.round(y * scale), w: Math.round(w * scale), h: Math.round(h * scale) };

mkdirSync(at('ref', 'crops'), { recursive: true });
const out = at('ref', 'crops', `${name}.png`);
if (source.pdf && existsSync(source.pdf)) {
  const result = spawnSync(
    'pdftoppm',
    ['-r', String(dpi), '-f', String(page), '-l', String(page), '-x', String(region.x), '-y', String(region.y), '-W', String(region.w), '-H', String(region.h), '-png', '-singlefile', source.pdf, at('ref', 'crops', name)],
    { encoding: 'utf8' },
  );
  if (result.error?.code === 'ENOENT') {
    fail('pdftoppm is not installed. Install poppler: `brew install poppler` on macOS, `sudo apt-get install poppler-utils` on Debian or Ubuntu, `sudo dnf install poppler-utils` on Fedora.');
  }
  if (result.status !== 0) fail(`pdftoppm failed: ${result.stderr.trim().split('\n').slice(-2).join(' ')}`);
} else {
  // No PDF to render from: the source was an image (intake records pdf null), or the PDF has moved.
  // The crop is cut from the page image, and a --dpi above the image's is reached by repeating
  // pixels (nearest neighbour), which keeps a map's thin lines sharp. It adds no detail.
  if (source.pdf && dpi !== image.dpi && !source.image) {
    fail(`the PDF ${source.pdf} is no longer there, so the region can't be rendered at ${dpi} dpi. Run \`node tools/intake.mjs <pdf>\` with the PDF's new path, or leave --dpi out to cut the crop from the ${image.dpi} dpi page image.`);
  }
  if (!existsSync(pageFile)) fail(`the page image ${image.file} is not there. Run \`node tools/intake.mjs\` again.`);
  const whole = decodePng(readFileSync(pageFile));
  const cut = blankImage(region.w, region.h);
  if (scale === 1) {
    copyRegion(whole, [region.x, region.y, region.w, region.h], cut, [0, 0]);
  } else {
    for (let row = 0; row < region.h; row += 1) {
      const sy = Math.min(whole.height - 1, Math.floor((region.y + row) / scale));
      for (let col = 0; col < region.w; col += 1) {
        const sx = Math.min(whole.width - 1, Math.floor((region.x + col) / scale));
        const s = (sy * whole.width + sx) * 3;
        const d = (row * region.w + col) * 3;
        cut.data[d] = whole.data[s];
        cut.data[d + 1] = whole.data[s + 1];
        cut.data[d + 2] = whole.data[s + 2];
      }
    }
  }
  writeFileSync(out, encodePng(cut));
  const why = source.image ? `the source is an image (${source.image}), not a PDF` : `the PDF ${source.pdf} is no longer there`;
  console.log(`note: ${why}, so the crop was cut from ${image.file}${scale === 1 ? '' : ` and enlarged ${scale.toFixed(2)} times by repeating pixels, which adds no detail`}.`);
}

const size = pngSize(readFileSync(out));
// The record that grid.mjs reads, so that a map square has the same number in every crop.
writeFileSync(
  at('ref', 'crops', `${name}.json`),
  JSON.stringify(
    {
      name,
      file: `ref/crops/${name}.png`,
      page,
      // The crop's resolution, and its region on the page in pixels at that resolution.
      dpi,
      x: region.x,
      y: region.y,
      w: size.width,
      h: size.height,
      // The same region as it was given, in pixels of the page image.
      page_image: { file: image.file, dpi: image.dpi, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) },
    },
    null,
    2,
  ) + '\n',
);
console.log(`wrote ${shown(out)}: page ${page}, ${size.width} by ${size.height} pixels at ${dpi} dpi. Its top-left corner is (${Math.round(x)}, ${Math.round(y)}) on the page image.`);
if (Math.max(size.width, size.height) > 1300) {
  console.log(`note: the crop is more than 1,300 pixels on its long side, so it is scaled down when you look at it. For detail, cut it into overlapping crops of about 13 map squares each.`);
}
console.log(`Next: \`node tools/grid.mjs ${name} --detect\` proposes the map's grid, and \`node tools/grid.mjs ${name} --pitch <px> --offset <x>,<y>\` draws it with numbered squares.`);
