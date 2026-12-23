// Scan a binary for embedded brotli streams (no magic number, must try offsets).
// usage: node brotli.js <file> [startOffsetHex] [endOffsetHex]
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const file = process.argv[2];
const buf = fs.readFileSync(file);
const start = process.argv[3] ? parseInt(process.argv[3], 16) : 0;
const end = process.argv[4] ? Math.min(parseInt(process.argv[4], 16), buf.length) : buf.length;

const outDir = process.env.TEMP || '.';
let hits = 0;
const t0 = Date.now();

for (let i = start; i < end - 2; i++) {
  let out;
  try {
    out = zlib.brotliDecompressSync(buf.subarray(i));
  } catch (e) { continue; }
  if (out.length < 256) continue;
  hits++;
  const head = out.subarray(0, 80).toString('utf8').replace(/[^\x20-\x7e]/g, '.');
  console.log(`HIT 0x${i.toString(16)}  out=${out.length}  ${head}`);
  const f = path.join(outDir, `brotli_${i.toString(16)}.bin`);
  fs.writeFileSync(f, out);
  if (hits > 40) { console.log('...capping at 40 hits'); break; }
}
console.log(`done: ${hits} hits in ${((Date.now() - t0) / 1000).toFixed(1)}s (scanned 0x${start.toString(16)}-0x${end.toString(16)})`);