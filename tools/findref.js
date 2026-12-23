// Search for asset filename references and scan full exe for brotli streams outside the 0x800000-0xa00000 range already scanned.
const fs = require('fs');
const zlib = require('zlib');
const p = 'C:/Users/OG-Ai/AppData/Local/Madium/Bin/Madium.exe';
const b = fs.readFileSync(p);

// 1. locate BZSHjbaw and other hashed chunk names
for (const name of ['BZSHjbaw', 'entry', 'app.js', 'index.js', 'chunks/']) {
  const needle = Buffer.from(name);
  let idx = -1, hits = 0;
  while ((idx = b.indexOf(needle, idx + 1)) !== -1 && hits < 6) {
    const ctx = b.slice(Math.max(0, idx - 60), idx + 80).toString('utf8').replace(/[^\x20-\x7e\n\r\t]/g, '.');
    console.log('[' + name + '] 0x' + idx.toString(16) + ' | ' + ctx);
    hits++;
  }
  if (!hits) console.log('[' + name + '] no hits');
}

// 2. brotli scan of 0xa00000..end and 0x0..0x800000, text-filtered
const ranges = [[0, 0x800000], [0xa00000, b.length]];
let found = 0;
for (const [start, end] of ranges) {
  for (let off = start; off < end; off++) {
    if (off % 4096 === 0 && off % 65536 === 0) {}
    // quick reject: brotli streams rarely start with 0x00 or 0xff ff ff; just try
    try {
      const out = zlib.brotliDecompressSync(b.slice(off));
      if (out.length < 500) continue;
      const s = out.toString('utf8', 0, Math.min(200, out.length));
      const printable = (s.match(/[\x20-\x7e\n\r\t]/g) || []).length / s.length;
      if (printable > 0.85) {
        fs.writeFileSync(process.env.TEMP + '\\br2_' + off.toString(16) + '.bin', out);
        console.log('STREAM 0x' + off.toString(16) + ' len=' + out.length + ' | ' + s.slice(0, 90).replace(/\n/g, ' '));
        found++;
        off += 256; // skip ahead a bit
        if (found > 200) { console.log('...stopping at 200'); process.exit(0); }
      }
    } catch (e) {}
  }
  console.log('-- range 0x' + start.toString(16) + '-0x' + end.toString(16) + ' done, found=' + found);
}