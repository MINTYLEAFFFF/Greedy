// Scan Madium.exe for compression stream magics and try to decompress.
const fs = require('fs');
const zlib = require('zlib');
const buf = fs.readFileSync(process.env.LOCALAPPDATA + '\\Madium\\Bin\\Madium.exe');
console.log('size', buf.length);

function scan(magic, label, decompress) {
  const hits = [];
  for (let i = 0; i < buf.length - magic.length; i++) {
    let ok = true;
    for (let j = 0; j < magic.length; j++) if (buf[i + j] !== magic[j]) { ok = false; break; }
    if (ok) hits.push(i);
  }
  console.log(label, hits.length, 'hits:', hits.slice(0, 40).map(h => '0x' + h.toString(16)).join(' '));
  return hits;
}

// zstd frame magic
const zHits = scan(Buffer.from([0x28, 0xb5, 0x2f, 0xfd]), 'zstd');
let zOk = 0;
for (const h of zHits) {
  try {
    const out = zlib.zstdDecompressSync(buf.subarray(h, h + 4 * 1024 * 1024));
    if (out.length > 1000) { zOk++; if (zOk <= 5) console.log('  zstd OK @0x' + h.toString(16), '->', out.length, 'bytes:', out.subarray(0, 80).toString('utf8').replace(/[^\x20-\x7e]/g, '.')); }
  } catch (e) { /* not a real stream start */ }
}
console.log('zstd decompressable:', zOk);

// gzip
const gHits = scan(Buffer.from([0x1f, 0x8b]), 'gzip');
let gOk = 0;
for (const h of gHits) {
  try {
    const out = zlib.gunzipSync(buf.subarray(h, h + 8 * 1024 * 1024));
    if (out.length > 1000) { gOk++; if (gOk <= 5) console.log('  gzip OK @0x' + h.toString(16), '->', out.length, 'bytes:', out.subarray(0, 80).toString('utf8').replace(/[^\x20-\x7e]/g, '.')); }
  } catch (e) { }
}
console.log('gzip decompressable:', gOk);