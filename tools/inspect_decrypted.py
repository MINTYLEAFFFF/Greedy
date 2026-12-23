import base64, ctypes, ctypes.wintypes as wt, re

SRC = r"C:\Users\OG-Ai\AppData\Local\Packages\ROBLOXCORPORATION.ROBLOX_55nm5eh3cm0pr\LocalState\LocalStorage\RobloxCookies.dat"
raw = open(SRC, 'rb').read()
m = re.search(r'"CookiesData"\s*:\s*"([^"]+)"', raw.decode('utf-8', errors='replace'))
blob = base64.b64decode(m.group(1))

class D(ctypes.Structure):
    _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

inp = D(len(blob), ctypes.create_string_buffer(blob, len(blob)))
out = D()
if not ctypes.windll.crypt32.CryptUnprotectData(ctypes.byref(inp), None, None, None, None, 0, ctypes.byref(out)):
    raise SystemExit("decrypt failed")
p = ctypes.string_at(out.pbData, out.cbData).decode('utf-8', 'replace')
lines = [l.rstrip('\r') for l in p.split('\n') if l.strip()]
print('lines', len(lines))
for i, l in enumerate(lines[:8]):
    print('L', i, 'tabs=', l.count('\t'), 'len=', len(l))
    print('  head:', repr(l[:160]))
    if l.count('\t') >= 6:
        f = l.split('\t')
        print('  fields0-5:', [f[0], f[1], f[2], f[3], f[4], f[5]])
        if len(f) >= 7:
            print('  value_len:', len(f[6]), 'value_head:', repr(f[6][:60]))
