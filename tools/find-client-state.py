import os, re

root = r'H:\Unfilterd\UNI-extracted'
# Find the client/instance status logic: "connecting" states, attached, executor_attached
pats = {
    'executor_attached': re.compile(rb'executor_attached'),
    'attached_field': re.compile(rb'\battached\b'),
    'connecting_state': re.compile(rb'connecting'),
    'client_status': re.compile(rb'client_status|clients_status|instance.*attach'),
}
for dirpath, _, files in os.walk(root):
    for f in files:
        if not f.endswith('.js'):
            continue
        p = os.path.join(dirpath, f)
        try:
            d = open(p, 'rb').read()
        except Exception:
            continue
        rel = os.path.relpath(p, root)
        for name, pat in pats.items():
            for m in pat.finditer(d):
                ctx = d[max(0, m.start() - 80):m.start() + 100]
                # skip translation tables (lots of quotes/colons)
                print(f'[{name}] {rel} :: {ctx[:180]}')
                break  # one per pattern per file
print('---done---')
