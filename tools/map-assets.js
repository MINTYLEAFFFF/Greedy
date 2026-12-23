// Map every asset entry in the Tauri blob: [path][brotli stream] sequential layout.
// Prints entry table + verifies sequential adjacency (stream end == next path start).
const fs = require('fs');
const zlib = require('zlib');

const EXE = process.env.EXE || 'H:/Unfilterd/UNI/Bin/UNI.exe';
const buf = fs.readFileSync(EXE);
const txt = buf.toString('latin1');
const pathRe = /\/(?:[\w .\-\/]{2,160}?\.(?:html|js|css|json|svg|png|webp|woff2?|mp4|wasm|ico|txt|map|luau|lua))(?=[^\/\w]|$)/g;

const occ = [];
let m;
while ((m = pathRe.exec(txt)) !== null) occ.push({ str: m[0], start: m.index, end: m.index + m[0].length });

// For each occurrence, try brotli-decompress the following bytes.
// Node's brotli stops at stream end; we find the consumed length by testing
// decompression of prefixes: decompress whole blob slice; then find where the
// NEXT successful occurrence begins — that's our upper bound on stream length.
const entries = [];
const seen = new Set();
for (let i = 0; i < occ.length; i++) {
  const o = occ[i];
  if (seen.has(o.str)) continue;
  const blob = buf.slice(o.end, Math.min(buf.length, o.end + 4 * 1024 * 1024));
  let out = null;
  try { out = zlib.brotliDecompressSync(blob, { maxOutput: 64 * 1024 * 1024 }); } catch (e) { out = null; }
  if (!out || out.length === 0) continue;
  seen.add(o.str);
  // next occurrence (any) after this one
  let nextStart = -1;
  for (let j = i + 1; j < occ.length; j++) {
    if (occ[j].start > o.end) { nextStart = occ[j].start; break; }
  }
  entries.push({
    path: o.str, start: o.start, end: o.end,
    outLen: out.length,
    nextStart,
    gap: nextStart - o.end,
    firstByte: blob[0],
  });
}
console.log('entries:', entries.length);
let badFirst = 0;
for (const e of entries) {
  const fb = String.fromCharCode(e.firstByte);
  const isPathChar = /[\w .\-\/]/.test(fb);
  if (isPathChar) badFirst++;
}
console.log('streams starting with a path char:', badFirst);
// adjacency check: gap should equal consumed stream length (unknown exactly),
// but gap >= outLen means padding; print distribution of gap - 0
const gaps = entries.map(e => e.gap).sort((a, b) => a - b);
console.log('gap min/med/max:', gaps[0], gaps[gaps.length >> 1], gaps[gaps.length - 1]);
fs.writeFileSync('H:/Unfilterd/tools/entry-map.json', JSON.stringify(entries, null, 1));
console.log('wrote H:/Unfilterd/tools/entry-map.json');
// show first/last few
for (const e of entries.slice(0, 5)) console.log(e.start, e.path, 'outLen', e.outLen, 'gap', e.gap, 'fb', e.firstByte.toString(16));
console.log('...');
for (const e of entries.slice(-5)) console.log(e.start, e.path, 'outLen', e.outLen, 'gap', e.gap, 'fb', e.firstByte.toString(16));
