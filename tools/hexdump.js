const fs = require('fs');
const buf = fs.readFileSync('C:/Users/OG-Ai/AppData/Local/Madium/Bin/Madium.exe');
console.log('SIZE', buf.length);

function findAll(needle) {
  const hits = [];
  let i = 0;
  while ((i = buf.indexOf(needle, i)) !== -1) { hits.push(i); i++; }
  return hits;
}

const targets = ['index.html', '/assets/', '.js\x00', '.css\x00', 'main.js', 'assets/'];
for (const t of targets) {
  const hits = findAll(t);
  console.log(`TARGET ${JSON.stringify(t)} -> ${hits.length} hits: ${hits.slice(0, 20).map(h => '0x' + h.toString(16)).join(' ')}`);
}

// dump context around first few "index.html" hits
const idxHits = findAll('index.html');
for (const h of idxHits.slice(0, 6)) {
  const start = Math.max(0, h - 96);
  const end = Math.min(buf.length, h + 160);
  console.log(`\n=== context @0x${h.toString(16)} ===`);
  const chunk = buf.slice(start, end);
  for (let o = 0; o < chunk.length; o += 32) {
    const row = chunk.slice(o, o + 32);
    const hex = [...row].map(b => b.toString(16).padStart(2, '0')).join(' ');
    const asc = [...row].map(b => (b >= 32 && b < 127) ? String.fromCharCode(b) : '.').join('');
    console.log((start + o).toString(16).padStart(8, '0') + '  ' + hex.padEnd(96) + ' ' + asc);
  }
}

// entropy scan: find long high-entropy runs (compressed blobs)
console.log('\n=== high-entropy regions (>4KB, entropy>7.8) ===');
const WIN = 1024;
let regions = [];
let cur = null;
for (let off = 0; off + WIN <= buf.length; off += WIN) {
  const chunk = buf.slice(off, off + WIN);
  const freq = new Array(256).fill(0);
  for (const b of chunk) freq[b]++;
  let ent = 0;
  for (const f of freq) if (f) { const p = f / WIN; ent -= p * Math.log2(p); }
  if (ent > 7.8) {
    if (cur && cur.end === off) cur.end = off + WIN;
    else { cur = { start: off, end: off + WIN }; regions.push(cur); }
  } else cur = null;
}
for (const r of regions) console.log(`0x${r.start.toString(16)} - 0x${r.end.toString(16)}  (${((r.end - r.start) / 1024).toFixed(0)} KB)`);