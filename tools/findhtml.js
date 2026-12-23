// Find index.html content inside Madium.exe (Tauri stores assets uncompressed or brotli).
const fs = require('fs');
const p = 'C:\\Users\\OG-Ai\\AppData\\Local\\Madium\\Bin\\Madium.exe';
const buf = fs.readFileSync(p);
console.log('size', buf.length);
// Search for common html markers
const marks = [
  '<!doctype html', '<!DOCTYPE html', '<div id="app">', '<div id="root">',
  'id="app"', '<script type="module"', 'crossorigin', '<title>',
  'madium', 'Madium'
];
for (const m of marks) {
  const needle = Buffer.from(m, 'utf8');
  let idx = -1, count = 0, firsts = [];
  while ((idx = buf.indexOf(needle, idx + 1)) !== -1) {
    count++;
    if (firsts.length < 6) firsts.push('0x' + idx.toString(16));
  }
  console.log(m.padEnd(28), count, firsts.join(' '));
}