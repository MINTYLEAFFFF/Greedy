// Locate "index.html" hits and inspect context bytes; also probe WebView2 cache.
const fs = require('fs');
const p = 'C:/Users/OG-Ai/AppData/Local/Madium/Bin/Madium.exe';
const b = fs.readFileSync(p);
const needle = Buffer.from('index.html');
let idx = -1;
while ((idx = b.indexOf(needle, idx + 1)) !== -1) {
  const ctx = b.slice(Math.max(0, idx - 120), idx + 120).toString('utf8').replace(/[^\x20-\x7e\n\r\t]/g, '.');
  console.log('0x' + idx.toString(16), '|', ctx);
}