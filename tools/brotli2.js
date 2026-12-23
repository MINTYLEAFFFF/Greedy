// Full-file brotli offset scan with text filter (skips x86-code false positives).
// Caps input window per attempt so garbage offsets fail fast instead of
// decompressing the rest of the file. usage: node brotli2.js <file> [startHex] [endHex]
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const file = process.argv[2];
const buf = fs.readFileSync(file);
const start = process.argv[3] ? parseInt(process.argv[3], 16) : 0;
const end = process.argv[4] ? Math.min(parseInt(process.argv[4], 16), buf.length) : buf.length;

const WINDOW = 2 * 1024 * 1024; // max input bytes per attempt
const outDir = process.env.TEMP || '.';
let hits = 0;
const t0 = Date.now();

for (let i = start; i < end - 4; i++) {
  let out;
  try { out = zlib.brotliDecompressSync(buf.subarray(i, Math.min(i + WINDOW, end))); } catch (e) { continue; }
  if (out.length < 256) continue;
  // text filter: first 512 bytes must be mostly printable (HTML/JS/CSS pass, x86 garbage fails)
  const n = Math.min(512, out.length);
  let printable = 0;
  for (let j = 0; j < n; j++) { const c = out[j]; if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127)) printable++; }
  if (printable / n < 0.85) continue;
  hits++;
  const head = out.subarray(0, 80).toString('utf8').replace(/[^\x20-\x7e]/g, '.');
  console.log(`HIT 0x${i.toString(16)} out=${out.length} ${head}`);
  fs.writeFileSync(path.join(outDir, `brotli2_${i.toString(16)}.bin`), out);
  if (hits % 25 === 0) console.log(`...progress 0x${i.toString(16)} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  if (hits > 500) { console.log('...capping at 500 hits'); break; }
}
console.log(`done: ${hits} text hits in ${((Date.now() - t0) / 1000).toFixed(1)}s`);