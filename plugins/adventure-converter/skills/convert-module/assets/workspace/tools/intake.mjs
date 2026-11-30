#!/usr/bin/env node
// Turn the module's PDF, or an image of a one-page module, into text and page images under ref/.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pngSize } from './png.mjs';
import { at, cli, fail, shown, workspace } from './workspace.mjs';

const USAGE = `
Usage: node tools/intake.mjs [<pdf>] [--pages <a>-<b>] [--dpi <n>]

Writes, under ref/:
  module-text.txt        the text of every page, with the layout kept (columns stay side by side)
  module-text-flow.txt   the same text in reading order, which reads better where columns interleave
  pages/page-NN.png      one image for each page, at --dpi (default 220)
  emphasis.txt           each run of bold or italic text with its page, when pdftohtml is installed
  formatting-cues.txt    lines of the text that say meaning depends on formatting or on a map
  source.json            the PDF's path, the page count, each page image's resolution and size, and
                         printed_page_offset: the PDF's page number minus the number printed on
                         that page, or null when the text doesn't show it

Every text output is normalised to Unicode form NFKC, so a ligature is plain letters in all of them.
In both text files, each page starts with a line of exactly this form, where 7 is the PDF's page
number, counted from 1:
  ===== PDF page 7 =====

  <pdf>           The module. Leave it out to use the path recorded when the workspace was made, or
                  by an earlier intake.
  --pages <a>-<b> Only render the images of pages a to b (or one page, --pages 7). The text files
                  and emphasis.txt are left as they are if they exist. Use it with --dpi to render a
                  map's page again at a higher resolution: it replaces that page's image.
  --dpi <n>       The resolution of the page images. Default 220.

Run again with no --pages, it writes everything again and replaces every page image.
It needs pdftotext, pdftoppm, and pdfinfo, which come together in poppler.

A module that is one image (.png, .jpg, .jpeg, .webp, .gif, .tif, .tiff) in place of a PDF is taken
as one page: the image becomes ref/pages/page-1.png (converted with sips, magick, or dwebp when it
isn't a PNG), and ref/module-text.txt holds the page marker and nothing else, because an image has
no text layer. Transcribe the page into it by hand, under the marker. emphasis.txt and
formatting-cues.txt say that nothing could be found, so note emphasis from the image yourself.
--pages and --dpi don't apply. crop.mjs cuts from the image, and enlarges a crop with --dpi.
`;

const INSTALL = 'Install poppler: `brew install poppler` on macOS, `sudo apt-get install poppler-utils` on Debian or Ubuntu, `sudo dnf install poppler-utils` on Fedora.';

const { options, args } = cli(USAGE, { pages: 'value', dpi: 'value' });
const sourceFile = at('ref', 'source.json');
const previous = existsSync(sourceFile) ? JSON.parse(readFileSync(sourceFile, 'utf8')) : {};
const pdf = args[0] ? resolve(args[0]) : (previous.pdf ?? previous.image ?? workspace().pdf);
if (!pdf) fail('give the path to the module\'s PDF: node tools/intake.mjs <pdf>. No earlier intake and no --pdf at init-workspace recorded one.');
if (!existsSync(pdf)) fail(`the module file ${pdf} doesn't exist. Check the path.`);
// A module that is an image: one page, no text layer.
if (/\.(png|jpe?g|webp|gif|tiff?)$/i.test(pdf)) {
  intakeImage(pdf);
  process.exit(0);
}

function intakeImage(file) {
  if (options.pages || options.dpi) fail('--pages and --dpi apply to a PDF. An image is one page at its own size.');
  mkdirSync(at('ref', 'pages'), { recursive: true });
  const target = at('ref', 'pages', 'page-1.png');
  if (/\.png$/i.test(file)) {
    writeFileSync(target, readFileSync(file));
  } else {
    // The first converter that is installed: sips (macOS), ImageMagick, or dwebp (WebP only).
    const tries = [
      ['sips', ['-s', 'format', 'png', file, '--out', target]],
      ['magick', [file, target]],
      ...(/\.webp$/i.test(file) ? [['dwebp', [file, '-o', target]]] : []),
    ];
    let done = false;
    for (const [command, commandArgs] of tries) {
      const result = spawnSync(command, commandArgs, { encoding: 'utf8' });
      if (result.error?.code === 'ENOENT') continue;
      if (result.status !== 0) fail(`${command} could not convert ${file} to PNG: ${String(result.stderr).trim().split('\n').slice(-2).join(' ')}`);
      done = true;
      break;
    }
    if (!done) fail(`no converter for ${file} is installed. Install ImageMagick (\`brew install imagemagick\`, \`sudo apt-get install imagemagick\`), or convert the image to PNG yourself and run intake on the PNG.`);
  }
  let size;
  try {
    size = pngSize(readFileSync(target));
  } catch {
    fail(`${shown(target)} is not a PNG the toolkit can read. Convert ${file} to an 8-bit PNG yourself and run intake on that.`);
  }
  const marker = '===== PDF page 1 =====';
  const textFile = at('ref', 'module-text.txt');
  const blank = `${marker}\n(The source is an image with no text layer. Transcribe the page here by hand, line by line, before anything else is done.)\n`;
  for (const name of ['module-text.txt', 'module-text-flow.txt']) {
    if (!existsSync(at('ref', name))) writeFileSync(at('ref', name), blank);
  }
  const none = (what) => `The source is an image, so the tool could find no ${what}. Read the image and note each one yourself.\n\n(none found: not searched)\n`;
  writeFileSync(at('ref', 'emphasis.txt'), none('bold or italic text'));
  writeFileSync(at('ref', 'formatting-cues.txt'), none('line that says meaning depends on formatting or on a map'));
  // An image has no resolution of its own. 72 is recorded so that crop.mjs --dpi 144 means twice the size.
  writeFileSync(
    sourceFile,
    JSON.stringify(
      {
        pdf: null,
        image: file,
        pages: 1,
        page_size_points: null,
        text: { layout: 'ref/module-text.txt', flow: 'ref/module-text-flow.txt', page_marker: '===== PDF page <n> =====', transcribed_by_hand: true },
        printed_page_offset: 0,
        printed_page_offset_note: 'The source is one image, page 1.',
        page_images: { 1: { file: 'ref/pages/page-1.png', dpi: 72, width: size.width, height: size.height } },
      },
      null,
      2,
    ) + '\n',
  );
  console.log(`Intake of the image ${file} (one page, ${size.width} by ${size.height} pixels):`);
  console.log(`  ${shown(target)}: the page, recorded at a nominal 72 dpi`);
  console.log(`  ${shown(textFile)}: ${existsSync(textFile) && readFileSync(textFile, 'utf8') !== blank ? 'kept as it was (it already holds text)' : 'the page marker only. Transcribe the page into it by hand'}`);
  console.log('  ref/emphasis.txt and ref/formatting-cues.txt: nothing searched, so note emphasis and cues from the image yourself.');
  console.log(`  ${shown(sourceFile)}: the record, with pdf null and image set.`);
  console.log('A small image enlarges with `node tools/crop.mjs 1 <x> <y> <w> <h> <name> --dpi <n>` (144 is twice the size), so grid.mjs can read the map.');
}

const dpi = Number(options.dpi ?? 220);
if (!Number.isFinite(dpi) || dpi < 36 || dpi > 2400) fail(`--dpi must be a number from 36 to 2400, and "${options.dpi}" is not.`);

function run(command, commandArgs, { binary = false } = {}) {
  const result = spawnSync(command, commandArgs, { encoding: binary ? 'buffer' : 'utf8', maxBuffer: 1 << 30 });
  if (result.error?.code === 'ENOENT') return { missing: true };
  if (result.status !== 0) fail(`${command} failed: ${String(result.stderr).trim().split('\n').slice(-3).join(' ')}`);
  return { out: result.stdout };
}
const missing = ['pdftotext', 'pdftoppm', 'pdfinfo'].filter((tool) => run(tool, ['-v']).missing);
if (missing.length) fail(`${missing.join(' and ')} ${missing.length === 1 ? 'is' : 'are'} not installed. ${INSTALL}`);

const info = run('pdfinfo', [pdf]).out;
const pageCount = Number(/^Pages:\s+(\d+)/m.exec(info)?.[1]);
if (!pageCount) fail(`pdfinfo could not read a page count from ${pdf}. Is the file a PDF, and is it free of a password?`);
const pageSize = /^Page size:\s+([\d.]+) x ([\d.]+) pts/m.exec(info);

let first = 1;
let last = pageCount;
if (options.pages) {
  const match = /^(\d+)(?:-(\d+))?$/.exec(options.pages);
  if (!match) fail(`--pages takes a range such as 3-5 or one page such as 7, and "${options.pages}" is neither.`);
  first = Number(match[1]);
  last = Number(match[2] ?? match[1]);
  if (first < 1 || last > pageCount || first > last) fail(`--pages ${options.pages} is outside the PDF, which has pages 1 to ${pageCount}.`);
}
const partial = Boolean(options.pages);

mkdirSync(at('ref', 'pages'), { recursive: true });
const marker = (n) => `===== PDF page ${n} =====`;
const textFile = at('ref', 'module-text.txt');
const flowFile = at('ref', 'module-text-flow.txt');
const wrote = [];
let pagesText = null;
let flowPages = [];

// The text. A partial run leaves existing text alone.
if (!partial || !existsSync(textFile)) {
  const split = (text) => {
    const pages = text.split('\f');
    if (pages.at(-1).trim() === '') pages.pop();
    return pages;
  };
  // Every output is normalised the same way (NFKC), so that a ligature such as the single
  // character for "fi" is two letters in all of them and a search for a phrase finds it everywhere.
  pagesText = split(run('pdftotext', ['-layout', pdf, '-']).out.normalize('NFKC'));
  const join = (pages) => pages.map((page, n) => `${marker(n + 1)}\n${page.replace(/\s+$/, '')}\n`).join('\n');
  writeFileSync(textFile, join(pagesText));
  flowPages = split(run('pdftotext', [pdf, '-']).out.normalize('NFKC'));
  writeFileSync(flowFile, join(flowPages));
  wrote.push(`${shown(textFile)} and ${shown(flowFile)}: ${pagesText.length} pages of text`);
  const words = pagesText.join(' ').split(/\s+/).filter(Boolean).length;
  if (words < pageCount * 20) {
    wrote.push(`  WARNING: only ${words} words came out of ${pageCount} pages. The PDF is probably scanned images with no text layer. Read the page images, or run OCR on the PDF first (for example \`ocrmypdf\`) and run intake again.`);
  }

  // Lines that say the meaning depends on something the text file can't show.
  const cue = /\b(in bold|bold(face| type)?|italic(s|ised|ized)?|underlined?|shaded|boxed|highlighted|in (red|blue|green|colou?r)|colou?red|asterisk|marked (with|in|by)|see (the )?map|on the map|shown on|illustrat(ed|ion)|the diagram|the table (below|above|opposite))\b/i;
  const cues = [];
  pagesText.forEach((page, n) => {
    for (const lineText of page.split('\n')) if (cue.test(lineText)) cues.push(`page ${n + 1}: ${lineText.trim()}`);
  });
  writeFileSync(
    at('ref', 'formatting-cues.txt'),
    `Lines of the module that say meaning depends on formatting, a map, or a picture. The text files\nlose bold, italics, colour, and position, so read the page image for each of these pages.\n\n${cues.join('\n') || '(none found)'}\n`,
  );
  wrote.push(`${shown(at('ref', 'formatting-cues.txt'))}: ${cues.length} line${cues.length === 1 ? '' : 's'} to check against the page images`);

  // Bold and italic runs, which pdftotext drops.
  const html = run('pdftohtml', ['-xml', '-i', '-stdout', pdf]);
  if (html.missing) {
    wrote.push('  note: pdftohtml is not installed, so ref/emphasis.txt was not written. It comes with poppler.');
  } else {
    const lines = [];
    let page = 0;
    for (const lineText of html.out.split('\n')) {
      const pageMatch = /<page number="(\d+)"/.exec(lineText);
      if (pageMatch) page = Number(pageMatch[1]);
      for (const match of lineText.matchAll(/<(b|i)>(.*?)<\/\1>/g)) {
        const plain = match[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).normalize('NFKC').trim();
        if (plain) lines.push(`page ${page} ${match[1] === 'b' ? 'bold' : 'italic'}: ${plain}`);
      }
    }
    writeFileSync(
      at('ref', 'emphasis.txt'),
      `Each run of bold or italic text in the module, by PDF page. A heading is bold too, so most lines\nhere are headings. Look for the ones inside tables and lists, where emphasis can carry meaning.\n\n${lines.join('\n') || '(none found)'}\n`,
    );
    wrote.push(`${shown(at('ref', 'emphasis.txt'))}: ${lines.length} bold or italic runs`);
  }
}

// The page images.
const width = Math.max(2, String(pageCount).length);
const images = { ...(partial ? previous.page_images : {}) };
for (let n = first; n <= last; n += 1) {
  const name = `page-${String(n).padStart(width, '0')}`;
  run('pdftoppm', ['-r', String(dpi), '-png', '-f', String(n), '-l', String(n), '-singlefile', pdf, at('ref', 'pages', name)]);
  const size = pngSize(readFileSync(at('ref', 'pages', `${name}.png`)));
  images[n] = { file: `ref/pages/${name}.png`, dpi, width: size.width, height: size.height };
}
wrote.push(`${shown(at('ref', 'pages'))}: page${first === last ? ` ${first}` : `s ${first} to ${last}`} at ${dpi} dpi`);

// The offset between the PDF's page numbers and the numbers printed on the pages, when the text
// shows one: offset = PDF page number - printed number.
let offset = previous.printed_page_offset ?? null;
let offsetNote = previous.printed_page_offset_note ?? 'Not determined. Fill it in by hand: the PDF page number minus the number printed on that page.';
if (pagesText) {
  // A page number stands alone on a line at the head or foot of the page, or at one end of a
  // running title on the same line, set off by a gap. The reading-order text often has it alone
  // where the layout text has it beside the title, so both are searched. Each page gives one vote.
  const votes = new Map();
  const numberOf = (candidate) => {
    const alone = /^(?:page\s+)?[-\u2013 ]*(\d{1,4})[- ]*$/i.exec(candidate);
    if (alone) return Number(alone[1]);
    const trailing = /\S\s{2,}(\d{1,4})$/.exec(candidate);
    if (trailing) return Number(trailing[1]);
    const leading = /^(\d{1,4})\s{2,}\S/.exec(candidate);
    return leading ? Number(leading[1]) : null;
  };
  pagesText.forEach((page, n) => {
    const edges = (text) => {
      const lines = (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
      return [...lines.slice(-3).reverse(), ...lines.slice(0, 2)];
    };
    const deltas = new Set();
    for (const candidate of [...edges(page), ...edges(flowPages[n])]) {
      const printed = numberOf(candidate);
      if (printed !== null) deltas.add(n + 1 - printed);
    }
    for (const delta of deltas) votes.set(delta, (votes.get(delta) ?? 0) + 1);
  });
  const [best] = [...votes].sort((a, b) => b[1] - a[1]);
  if (best && best[1] >= Math.max(2, Math.ceil(pageCount * 0.3))) {
    offset = best[0];
    offsetNote = `Found on ${best[1]} of ${pageCount} pages: a page's printed number is its PDF page number ${offset < 0 ? 'plus' : 'minus'} ${Math.abs(offset)}. Check one page image before you rely on it.`;
  } else {
    offset = null;
    offsetNote = 'The text shows no steady page number at the head or foot of the pages. Look at a page image and fill this in by hand: the PDF page number minus the number printed on that page.';
  }
}

writeFileSync(
  sourceFile,
  JSON.stringify(
    {
      pdf,
      pages: pageCount,
      page_size_points: pageSize ? { width: Number(pageSize[1]), height: Number(pageSize[2]) } : (previous.page_size_points ?? null),
      text: { layout: 'ref/module-text.txt', flow: 'ref/module-text-flow.txt', page_marker: '===== PDF page <n> =====' },
      printed_page_offset: offset,
      printed_page_offset_note: offsetNote,
      page_images: images,
    },
    null,
    2,
  ) + '\n',
);

console.log(`Intake of ${pdf} (${pageCount} pages):`);
for (const lineText of wrote) console.log(`  ${lineText}`);
console.log(`  ${shown(sourceFile)}: the record. ${offsetNote}`);
console.log(
  'The text files interleave or reorder columns and lose bold, italics, and tables. Read the page image for every map, every table, and every page that formatting-cues.txt lists. Cut a map out with `node tools/crop.mjs`.',
);
