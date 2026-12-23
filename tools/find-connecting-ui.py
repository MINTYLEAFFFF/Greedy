import os, re

root = r'H:\Unfilterd\UNI-extracted'
# standalone "Connecting" UI strings (not the client-count translations)
pat = re.compile(rb'"[^"]{0,30}Connecting[^"]{0,30}"|Connecting\.\.\.|Connect to Roblox|connecting to')
seen = set()
for dirpath, _, files in os.walk(root):
    for f in files:
        p = os.path.join(dirpath, f)
        try:
            d = open(p, 'rb').read()
        except Exception:
            continue
        rel = os.path.relpath(p, root)
        for m in pat.finditer(d):
            s = m.group()[:80]
            if s in seen:
                continue
            seen.add(s)
            print(rel, '::', d[max(0, m.start() - 60):m.start() + 80])
            if len(seen) > 20:
                raise SystemExit
