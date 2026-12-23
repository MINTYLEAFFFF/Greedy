// Classify every extracted brotli stream by content markers.
const fs = require('fs');
const path = require('path');
const temp = process.env.TEMP || process.env.TMP;

const files = fs.readdirSync(temp).filter(f => /^brotli2_.*\.bin$/.test(f));
const rows = [];
for (const f of files) {
  const buf = fs.readFileSync(path.join(temp, f));
  const s = buf.toString('utf8');
  const len = buf.length;
  const marks = [];
  const has = (re, label) => { if (re.test(s)) marks.push(label); };
  has(/createApp|createRouter|\bmount\(|new Router|SvelteKit|__sveltekit/, 'APP-ENTRY?');
  has(/querySelector|getElementById|document\.|window\./, 'DOM');
  has(/localStorage|sessionStorage|indexedDB/, 'STORAGE');
  has(/fetch\(|XMLHttpRequest|WebSocket|axios|invoke\(|__TAURI|tauri/, 'IPC/NET');
  has(/svelte-|\.svelte/, 'SVELTE');
  has(/Monaco|monaco|editor\.create|createModel/, 'MONACO');
  has(/lineComment|brackets|autoClosingPairs|tokenProvider/, 'LANG-SVC');
  has(/<svg|<path |viewBox/, 'SVG');
  has(/@media|@keyframes|:root|--[a-z-]+:/, 'CSS');
  has(/"translations"|i18n|locale|\.fr\b|\.de\b/, 'I18N');
  has(/export\{|export default|import\{/, 'MODULE');
  has(/Worker|onmessage|postMessage/, 'WORKER');
  has(/script|execute|luau|rbx|Roblox/i, 'EXECUTOR-TERM');
  rows.push({ f, len, marks: marks.join(',') || '???' });
}
rows.sort((a, b) => b.len - a.len);
for (const r of rows) console.log(String(r.len).padStart(8), r.f.padEnd(24), r.marks);