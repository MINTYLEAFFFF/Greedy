import os, re

root = r'H:\Unfilterd\UNI-extracted'
# 1) CSS class names hinting at brand/logo/header/title chrome
css_terms = re.compile(r'\.(brand[\w-]*|logo[\w-]*|app-icon[\w-]*|titlebar[\w-]*|sidebar-header[\w-]*|app-title[\w-]*|header-brand[\w-]*)\b')
css_hits = {}
# 2) JS: look for logo.svg / icon references and brand-ish img/svg in chrome
js_logo = re.compile(rb'logo\.svg|/logo|brandmark|brand-mark|app-icon|AppIcon')

for dirpath, _, files in os.walk(root):
    for f in files:
        p = os.path.join(dirpath, f)
        try:
            d = open(p, 'rb').read()
        except Exception:
            continue
        rel = os.path.relpath(p, root)
        if rel.endswith('.css'):
            t = d.decode('utf-8', 'replace')
            for m in css_terms.finditer(t):
                css_hits.setdefault(m.group(1), []).append(rel)
        elif rel.endswith('.js') and '_app' in rel.replace('\\', '/'):
            for m in js_logo.finditer(d):
                ctx = d[max(0, m.start()-70):m.start()+70]
                print('JS-LOGO', rel, '::', ctx[:150])

print('=== CSS brand-ish class names ===')
for k, v in sorted(css_hits.items()):
    print(f'  .{k}  ({len(v)} files) e.g. {v[0]}')
