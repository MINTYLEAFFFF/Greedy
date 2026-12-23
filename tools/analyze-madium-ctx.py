import os, re

root = r'H:\Unfilterd\UNI-extracted'
# Classify every capital-M "Madium" occurrence: inside a JS string literal vs code vs CSS.
css_hits = []
js_outside_string = 0
js_in_string = 0
total = 0
samples_outside = []

for dirpath, _, files in os.walk(root):
    for f in files:
        p = os.path.join(dirpath, f)
        try:
            d = open(p, 'rb').read()
        except Exception:
            continue
        rel = os.path.relpath(p, root)
        if rel.endswith('.css'):
            for m in re.finditer(rb'Madium', d):
                css_hits.append((rel, d[max(0, m.start()-50):m.start()+40]))
            continue
        if not rel.endswith('.js'):
            continue
        # crude string-literal detector: find "Madium" and check if it sits between quotes
        for m in re.finditer(rb'Madium', d):
            total += 1
            # look at the surrounding 120 bytes; a string literal context has a quote nearby
            pre = d[max(0, m.start()-120):m.start()]
            post = d[m.start()+6:m.start()+120]
            # Heuristic: count unescaped quotes in pre — if odd, we're inside a string
            quotes = pre.count(b'"') + pre.count(b"'") + pre.count(b'`')
            in_string = (quotes % 2 == 1)
            if in_string:
                js_in_string += 1
            else:
                js_outside_string += 1
                if len(samples_outside) < 25:
                    samples_outside.append((rel, d[max(0, m.start()-60):m.start()+50]))

print('total capital-M Madium in JS:', total)
print('  inside string literal:', js_in_string)
print('  OUTSIDE string (needs review):', js_outside_string)
print()
print('=== CSS hits ===')
for rel, ctx in css_hits:
    print(rel, '::', ctx)
print()
print('=== JS outside-string samples ===')
for rel, ctx in samples_outside:
    print(rel, '::', ctx)
