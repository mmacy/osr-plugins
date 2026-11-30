// Read and write PNG images with nothing but node:zlib, so the map tools need no image library.
// It reads what pdftoppm writes and a little more: 8-bit grey, RGB, palette, and their alpha forms,
// and grey or palette images of 1, 2, or 4 bits. It does not read interlaced or 16-bit images.
// An image in memory is { width, height, data }, where data holds 3 bytes (red, green, blue) for
// each pixel, row by row.
import { deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// The width and height of a PNG file's image, read from its header.
export function pngSize(buffer) {
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

export function decodePng(buffer) {
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file');
  let offset = 8;
  let header = null;
  let palette = null;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('latin1', offset + 4, offset + 8);
    const body = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      header = {
        width: body.readUInt32BE(0),
        height: body.readUInt32BE(4),
        depth: body[8],
        colour: body[9],
        interlace: body[12],
      };
    } else if (type === 'PLTE') palette = body;
    else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    offset += 12 + length;
  }
  if (!header) throw new Error('the PNG has no header');
  const { width, height, depth, colour, interlace } = header;
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colour];
  if (interlace !== 0 || !channels || depth > 8 || (depth < 8 && colour !== 0 && colour !== 3)) {
    throw new Error(`this PNG form is not supported (bit depth ${depth}, colour type ${colour}, interlace ${interlace}). Render the image again with pdftoppm -png, which writes 8-bit RGB.`);
  }
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = Math.max(1, (channels * depth) / 8);
  const stride = Math.ceil((width * channels * depth) / 8);
  const data = new Uint8Array(width * height * 3);
  let previous = new Uint8Array(stride);
  let at = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[at];
    const row = Uint8Array.from(raw.subarray(at + 1, at + 1 + stride));
    at += 1 + stride;
    for (let i = 0; i < stride; i += 1) {
      const a = i >= bpp ? row[i - bpp] : 0;
      const b = previous[i];
      const c = i >= bpp ? previous[i - bpp] : 0;
      let add = 0;
      if (filter === 1) add = a;
      else if (filter === 2) add = b;
      else if (filter === 3) add = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      row[i] = (row[i] + add) & 0xff;
    }
    for (let x = 0; x < width; x += 1) {
      const out = (y * width + x) * 3;
      let sample;
      if (depth === 8) sample = (n) => row[x * channels + n];
      else {
        const bit = x * depth;
        const value = (row[bit >> 3] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
        sample = () => value;
      }
      if (colour === 3) {
        const index = sample(0) * 3;
        data[out] = palette[index];
        data[out + 1] = palette[index + 1];
        data[out + 2] = palette[index + 2];
      } else if (colour === 0 || colour === 4) {
        const grey = depth === 8 ? sample(0) : Math.round((sample(0) * 255) / ((1 << depth) - 1));
        data[out] = grey;
        data[out + 1] = grey;
        data[out + 2] = grey;
      } else {
        data[out] = sample(0);
        data[out + 1] = sample(1);
        data[out + 2] = sample(2);
      }
    }
    previous = row;
  }
  return { width, height, data };
}

export function encodePng({ width, height, data }) {
  const chunk = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'latin1');
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), body])), 0);
    return Buffer.concat([head, body, tail]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw.set(data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  return Buffer.concat([SIGNATURE, chunk('IHDR', header), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

// A blank image of one colour.
export function blankImage(width, height, [r, g, b] = [255, 255, 255]) {
  const data = new Uint8Array(width * height * 3);
  for (let i = 0; i < data.length; i += 3) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
  return { width, height, data };
}

// Copy a rectangle of `from` into `to` with its top-left corner at (toX, toY).
export function copyRegion(from, [x, y, w, h], to, [toX, toY]) {
  for (let row = 0; row < h; row += 1) {
    const sy = y + row;
    const dy = toY + row;
    if (sy < 0 || sy >= from.height || dy < 0 || dy >= to.height) continue;
    for (let col = 0; col < w; col += 1) {
      const sx = x + col;
      const dx = toX + col;
      if (sx < 0 || sx >= from.width || dx < 0 || dx >= to.width) continue;
      const s = (sy * from.width + sx) * 3;
      const d = (dy * to.width + dx) * 3;
      to.data[d] = from.data[s];
      to.data[d + 1] = from.data[s + 1];
      to.data[d + 2] = from.data[s + 2];
    }
  }
}

// Blend one pixel toward a colour. `alpha` 1 replaces it and 0.5 mixes half and half.
export function blend(image, x, y, [r, g, b], alpha = 1) {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return;
  const i = (y * image.width + x) * 3;
  image.data[i] = Math.round(image.data[i] * (1 - alpha) + r * alpha);
  image.data[i + 1] = Math.round(image.data[i + 1] * (1 - alpha) + g * alpha);
  image.data[i + 2] = Math.round(image.data[i + 2] * (1 - alpha) + b * alpha);
}

// A 3 by 5 font for digits and the minus sign, one string of 15 cells for each character.
const FONT = {
  0: '111101101101111',
  1: '010110010010111',
  2: '111001111100111',
  3: '111001111001111',
  4: '101101111001001',
  5: '111100111001111',
  6: '111100111101111',
  7: '111001001001001',
  8: '111101111101111',
  9: '111101111001111',
  '-': '000000111000000',
};

// The width in pixels of a number drawn at a scale.
export const numberWidth = (text, scale = 2) => String(text).length * 4 * scale - scale;

// Draw a number with its top-left corner at (x, y).
export function drawNumber(image, text, x, y, colour, scale = 2) {
  let left = x;
  for (const ch of String(text)) {
    const glyph = FONT[ch];
    if (glyph) {
      for (let n = 0; n < 15; n += 1) {
        if (glyph[n] !== '1') continue;
        for (let dy = 0; dy < scale; dy += 1) {
          for (let dx = 0; dx < scale; dx += 1) blend(image, left + (n % 3) * scale + dx, y + Math.floor(n / 3) * scale + dy, colour, 1);
        }
      }
    }
    left += 4 * scale;
  }
}
