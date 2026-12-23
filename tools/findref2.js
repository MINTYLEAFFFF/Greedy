// findref2.js — extract all /_app/ asset path strings; full brotli scan of unscanned ranges; compact file report.
const fs = require('fs');
const zlib = require('zlib');
const p = 'C:/Users/OG-Ai/AppData/Local/Madium/Bin/Madium.exe';
const b = fs.readFileSync(p);
const out = [];
const seenSet = new Set();

// 1. all /_app/ path strings (plaintext asset manifest references)
{
  const needle = Buffer.from('/_app/');
  let idx = -1;
  while ((idx = b.indexOf(needle, idx + 1)) !== -1) {
    let end = idx;
    while (end < b.length && b[end] >= 0x20 && b[end] <= 0x7e) end++;
    const s = b.slice(idx, end).toString('utf8');
    if (s.length > 4) out.push('PATH 0x' + idx.toString(16) + ' ' + s);
  }
}

// 2. brotli scan: [0,0x800000) and [0xa00000,end) — 0x800000-0xa00000 already scanned (41 streams)
let found = 0;
for (let off = 0; off < b.length - 64; off++) {
  if (off >= 0x800000 && off < 0xa00000) { off = 0x9fffff; continue; }
  try {
    const outBuf = zlib.brotliDecompressSync(b.slice(off));
    if (outBuf.length < 300) continue;
    const s = outBuf.toString('utf8', 0, Math.min(160, outBuf.length));
    const printable = (s.match(/[\x20-\x7e\n\r\t]/g) || []).length / s.length;
    if (printable > 0.85) {
      const key = outBuf.length + ':' + s.slice(0, 40);
      if (seenSet.has(key)) continue;
      seenSet.add(key);
      const fn = process.env.TEMP + '\\br3_' + off.toString(16) + '.bin';
      fs.writeFileSync(fn, outBuf);
      out.push('STREAM 0x' + off.toString(16) + ' len=' + outBuf.length + ' | ' + s.replace(/[\r\n\t]+/g, ' ').slice(0, 100));
      found++;
      off += 512;
    }
  } catch (e) {}
}
out.push('total new streams=' + found);
fs.writeFileSync(process.env.TEMP + '\\findref2_report.txt', out.join('\n'));
console.log('done. streams=' + found);
console.log(out.filter(l => l.startsWith('PATH')).slice(0, 80).join('\n'));