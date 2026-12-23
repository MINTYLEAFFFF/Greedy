import os, re, sys

root = r'H:\Unfilterd\UNI-extracted'
patterns = {
    'LICENSE_VALID': re.compile(rb'LICENSE_VALID'),
    'account_auth': re.compile(rb'account/auth'),
    'Connecting': re.compile(rb'Connecting|connecting'),
    'signature': re.compile(rb'signature'),
    'issuedAt': re.compile(rb'issuedAt'),
    'forged': re.compile(rb'forged'),
    'wrong_user': re.compile(rb'[Ww]rong username'),
}
counts = {k: 0 for k in patterns}
samples = {k: [] for k in patterns}
for dirpath, _, files in os.walk(root):
    for f in files:
        p = os.path.join(dirpath, f)
        try:
            d = open(p, 'rb').read()
        except Exception:
            continue
        rel = os.path.relpath(p, root)
        for k, pat in patterns.items():
            for m in pat.finditer(d):
                counts[k] += 1
                if len(samples[k]) < 6:
                    samples[k].append((rel, d[max(0, m.start() - 70):m.start() + 90]))
for k in patterns:
    print(f'== {k}: {counts[k]}')
    for rel, s in samples[k]:
        print('  ', rel, '::', s[:170])
