// Mine a brotli-extracted stream for structural markers.
const fs = require('fs');
const path = process.argv[2];
const b = fs.readFileSync(path);
const s = b.toString('utf8');
console.log('FILE', path, 'BYTES', b.length, 'CHARS', s.length);

function uniq(re, label, cap) {
  const out = new Set();
  let m;
  while ((m = re.exec(s)) !== null) {
    out.add(m[1] || m[0]);
    if (out.size > (cap || 400)) break;
  }
  console.log('\n=== ' + label + ' (' + out.size + ') ===');
  for (const v of out) console.log(v);
}

// asset / chunk references
uniq(/["'`]([A-Za-z0-9_./-]*assets\/[A-Za-z0-9_.-]+)["'`]/g, 'ASSET PATHS');
uniq(/["'`](\/assets\/[A-Za-z0-9_.-]+)["'`]/g, 'ABS ASSET PATHS');
// dynamic imports
uniq(/import\(\s*["'`]([^"'`]+)["'`]\s*\)/g, 'DYNAMIC IMPORTS');
// svelte component / css markers
uniq(/([A-Za-z0-9_-]+\.svelte(?:-[a-z0-9]+)?\.css)/g, 'SVELTE CSS');
uniq(/svelte-[a-z0-9]+/g, 'SVELTE SCOPED IDS', 60);
// i18n / locale keys
uniq(/["']([a-z][a-z0-9_]*(?:\.[a-z0-9_]+){1,4})["']\s*:/g, 'I18N-ish KEY:VAL', 200);
// route-ish strings
uniq(/["'](\/[a-z][a-z0-9/_-]{2,40})["']/g, 'ROUTE-ISH SLUGS', 200);
