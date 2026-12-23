import os, re

root = r'H:\Unfilterd\UNI-extracted'
# 1) all Tauri invoke command names in the frontend
cmds = set()
for dirpath, _, files in os.walk(root):
    for f in files:
        p = os.path.join(dirpath, f)
        try:
            d = open(p, 'rb').read()
        except Exception:
            continue
        for m in re.finditer(rb'(?:invoke|call)\(\s*["\']([\w:._-]+)["\']', d):
            cmds.add(m.group(1).decode())
        for m in re.finditer(rb'["\']((?:check|login|auth|session|license|account)[\w:._-]*)["\']', d):
            s = m.group(1).decode()
            if len(s) < 50:
                cmds.add(s)
auth = sorted(c for c in cmds if re.search(r'login|auth|session|license|account|check', c, re.I))
print('AUTH-RELATED NAMES:')
for c in auth:
    print(' ', c)
