#!/usr/bin/env node
/* Print logo assets (W04-P03 §2.6 and §7 limits 6–7; plan §10.3–10.4).

   From the official brand PNGs (8-bit RGBA, not interlaced) this writes:
     src/css/print/logo-ink-128.png   greyscale logo for the ink-saving masthead
     src/css/print/mark.svg           footer logo (colour), sized for a page-margin box
     src/css/print/mark-ink.svg       footer logo (greyscale)

   Page-margin boxes can show an image but cannot size it, so the footer marks
   are small SVGs that embed the 64 px PNG at a fixed size. The greyscale PNGs
   are real greyscale files (luminance + alpha), not a CSS filter.

   Deterministic: tests/framework/print.test.cjs regenerates in memory and
   compares with the committed files.

   Usage: node scripts/make-print-assets.cjs [--check] */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const BRAND = path.join(root, 'src/images/brand');
const OUT = path.join(root, 'src/css/print');

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Decodes an 8-bit RGBA, non-interlaced PNG to { width, height, pixels (RGBA bytes) }. */
function decodeRgba(png) {
  if (!png.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG');
  let offset = 8;
  let width;
  let height;
  const idat = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('expected 8-bit RGBA, not interlaced');
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? pixels[y * stride + x - bpp] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[(y - 1) * stride + x - bpp] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) throw new Error('bad filter ' + filter);
      pixels[y * stride + x] = v & 0xff;
    }
  }
  return { width, height, pixels };
}

/** Greyscale + alpha PNG (colour type 4) from RGBA pixels, Rec. 709 luminance. */
function encodeGreyAlpha({ width, height, pixels }) {
  const raw = Buffer.alloc(height * (width * 2 + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width * 2 + 1)] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const grey = Math.round(0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]);
      const o = y * (width * 2 + 1) + 1 + x * 2;
      raw[o] = grey;
      raw[o + 1] = pixels[i + 3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 4; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([SIGNATURE, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// 15 CSS px ≈ 4 mm: the footer mark beside "Equalize" in the bottom-left margin box.
const mark = png => '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 64 64">'
  + `<image width="64" height="64" href="data:image/png;base64,${png.toString('base64')}"/></svg>`; // one line, no newline: identical in LF and CRLF checkouts

function build() {
  const logo64 = fs.readFileSync(path.join(BRAND, 'equalize-logo-64.png'));
  const logo128 = fs.readFileSync(path.join(BRAND, 'equalize-logo-128.png'));
  const grey64 = encodeGreyAlpha(decodeRgba(logo64));
  return {
    'logo-ink-128.png': encodeGreyAlpha(decodeRgba(logo128)),
    'mark.svg': Buffer.from(mark(logo64)),
    'mark-ink.svg': Buffer.from(mark(grey64))
  };
}

module.exports = { build, decodeRgba, encodeGreyAlpha, OUT };

if (require.main === module) {
  const files = build();
  const check = process.argv.includes('--check');
  let stale = 0;
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, bytes] of Object.entries(files)) {
    const target = path.join(OUT, name);
    const same = fs.existsSync(target) && fs.readFileSync(target).equals(bytes);
    if (check) {
      if (!same) { stale++; console.error('out of date: ' + name); }
    } else if (!same) {
      fs.writeFileSync(target, bytes);
      console.log('wrote src/css/print/' + name + ' (' + bytes.length + ' B)');
    }
  }
  if (check && stale) process.exit(1);
}
