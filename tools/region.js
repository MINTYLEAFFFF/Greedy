// Dump a region of a binary as hex+ascii. usage: node region.js <file> <startHex> <endHex>
const fs = require('fs');
const f = process.argv[2];
const s = parseInt(process.argv[3], 16), e = parseInt(process.argv[4], 16);
const b = fs.readFileSync(f);
for (let i = s; i < e; i += 16) {
  const chunk = b.subarray(i, Math.min(i + 16, e));
  const hex = [...chunk].map(x => x.toString(16).padStart(2, '0')).join(' ');
  const asc = [...chunk].map(x => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join('');
  console.log(i.toString(16).padStart(8, '0'), hex.padEnd(48), asc);
}