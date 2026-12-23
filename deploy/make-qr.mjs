#!/usr/bin/env node
/**
 * Dependency-free QR PNG generator for the deployed Shiguang URL.
 *
 *   node deploy/make-qr.mjs <https-url> [output.png]
 *   node deploy/make-qr.mjs http://127.0.0.1:8090/ deploy/local-preview-qr.png
 *
 * Uses the local ISO/IEC 18004 encoder in deploy/qr.js (byte mode, ECC M,
 * versions 1–20) and writes a crisp PNG (8 px modules + 4-module quiet zone).
 * Run it again with your real public URL after deploying to Pages/Vercel/CloudBase.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.argv[2];
const out = path.resolve(process.argv[3] || 'deploy/qr-deploy.png');
if (!url) {
  console.error('usage: node deploy/make-qr.mjs <url> [output.png]');
  process.exit(1);
}

const sandbox = { window: {}, TextEncoder, TextDecoder, console };
vm.runInNewContext(fs.readFileSync(path.join(here, 'qr.js'), 'utf8'), sandbox, { filename: 'qr.js' });
const qr = sandbox.window.SnowlightQR;
if (!qr) throw new Error('SnowlightQR failed to load from deploy/qr.js');
const q = qr.encode(url);

const scale = 8, quiet = 4;
const N = (q.size + quiet * 2) * scale;
const bg = [248, 245, 237], fg = [6, 19, 34];
const rgb = Buffer.alloc(N * N * 3);
for (let i = 0; i < N * N; i++) { rgb[i * 3] = bg[0]; rgb[i * 3 + 1] = bg[1]; rgb[i * 3 + 2] = bg[2]; }
for (let row = 0; row < q.size; row++) {
  for (let col = 0; col < q.size; col++) {
    if (!q.modules[row * q.size + col]) continue;
    const x0 = (col + quiet) * scale, y0 = (row + quiet) * scale;
    for (let y = y0; y < y0 + scale; y++) {
      for (let x = x0; x < x0 + scale; x++) {
        const i = (y * N + x) * 3;
        rgb[i] = fg[0]; rgb[i + 1] = fg[1]; rgb[i + 2] = fg[2];
      }
    }
  }
}

// Minimal PNG writer (RGB8, filter 0) — no third-party packages.
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const raw = Buffer.alloc((N * 3 + 1) * N);
for (let y = 0; y < N; y++) { raw[y * (N * 3 + 1)] = 0; rgb.copy(raw, y * (N * 3 + 1) + 1, y * N * 3, (y + 1) * N * 3); }
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log(JSON.stringify({ url, output: out, pixels: N, modules: q.size, version: q.version, bytes: png.length }));
