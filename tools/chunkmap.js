// Map every named chunk (./Xxx.js) to the stream file that likely holds its body.
// Strategy: collect import{sym...}from"./X.js" per chunk name, collect export{...}
// per stream file, then score each stream against each chunk's imported symbol set.
const fs = require('fs');
const path = require('path');
const temp = process.env.TEMP || process.env.TMP;

const files = [];
for (const pat of ['br2_', 'br3_', 'brotli2_']) {
  for (const f of fs.readdirSync(temp)) {
    if (f.startsWith(pat) && f.endsWith('.bin')) files.push(path.join(temp, f));
  }
}

const importMap = {};   // chunkName -> Set(local symbols imported from it)
const exportMap = {};   // streamFile -> Set(exported names)

function syms(str) {
  return str.split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const p = s.split(/\s+as\s+/);
    return (p[1] || p[0]).trim();
  });
}

for (const f of files) {
  let c;
  try { c = fs.readFileSync(f, 'utf8'); } catch { continue; }
  const base = path.basename(f);
  for (const m of c.matchAll(/import\s*\{([^}]*)\}\s*from"\.\/([A-Za-z0-9_\-.]+\.js)"/g)) {
    (importMap[m[2]] ??= new Set());
    syms(m[1]).forEach(s => importMap[m[2]].add(s));
  }
  for (const m of c.matchAll(/import\s+([A-Za-z0-9_$]+)\s+from"\.\/([A-Za-z0-9_\-.]+\.js)"/g)) {
    (importMap[m[2]] ??= new Set());
    importMap[m[2]].add(m[1]);
  }
  for (const m of c.matchAll(/import"\.\/([A-Za-z0-9_\-.]+\.js)"/g)) {
    (importMap[m[1]] ??= new Set());
    importMap[m[1]].add('*sideeffect*');
  }
  for (const m of c.matchAll(/export\s*\{([^}]*)\}/g)) {
    (exportMap[base] ??= new Set());
    syms(m[1]).forEach(s => exportMap[base].add(s));
  }
}

const out = [];
out.push('=== IMPORTED CHUNKS (' + Object.keys(importMap).length + ') ===');
for (const [k, v] of Object.entries(importMap).sort()) {
  const a = [...v];
  out.push(k + ' <- ' + a.slice(0, 30).join(', ') + (a.length > 30 ? ' ...(' + a.length + ')' : ''));
}
out.push('');
out.push('=== STREAM EXPORTS ===');
for (const [k, v] of Object.entries(exportMap).sort()) {
  const a = [...v];
  out.push(k + ' exports ' + a.length + ': ' + a.slice(0, 20).join(', ') + (a.length > 20 ? ' ...' : ''));
}
out.push('');
out.push('=== BODY MATCHES (chunk -> best stream by covered import symbols) ===');
for (const [chunk, set] of Object.entries(importMap).sort()) {
  const arr = [...set].filter(s => s !== '*sideeffect*');
  if (!arr.length) { out.push(chunk + ': side-effect only'); continue; }
  let best = null, bestScore = 0;
  for (const [f, es] of Object.entries(exportMap)) {
    let score = 0;
    for (const s of arr) if (es.has(s)) score++;
    if (score > bestScore) { bestScore = score; best = f; }
  }
  out.push(chunk + ' (' + arr.length + ' syms) -> ' + best + ' [' + bestScore + '/' + arr.length + ']');
}

fs.writeFileSync(path.join(temp, 'chunkmap_report.txt'), out.join('\n'));
console.log('streams scanned: ' + files.length);
console.log('report written to ' + path.join(temp, 'chunkmap_report.txt'));