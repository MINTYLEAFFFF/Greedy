import base64, ctypes, ctypes.wintypes as wt, re

SRC = r"C:\Users\OG-Ai\AppData\Local\Packages\ROBLOXCORPORATION.ROBLOX_55nm5eh3cm0pr\LocalState\LocalStorage\RobloxCookies.dat"
raw = open(SRC, 'rb').read()
m = re.search(r'"CookiesData"\s*:\s*"([^"]+)"', raw.decode('utf-8', errors='replace'))
blob = base64.b64decode(m.group(1))
class D(ctypes.Structure):
    _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]
inp = D(len(blob), ctypes.create_string_buffer(blob, len(blob)))
out = D()
ctypes.windll.crypt32.CryptUnprotectData(ctypes.byref(inp), None, None, None, None, 0, ctypes.byref(out))
p = ctypes.string_at(out.pbData, out.cbData).decode('utf-8', 'replace')

# find record boundaries: host\t(TRUE|FALSE)\t/path\t(TRUE|FALSE)\texpiry\tname\t
pat = re.compile(r'(?:#HttpOnly_)?([^\t;\n]+)\t(TRUE|FALSE)\t([^\t\n]+)\t(TRUE|FALSE)\t(-?\d+)\t([^\t\n]+)\t')
matches = list(pat.finditer(p))
print('matches', len(matches))
for i, mt in enumerate(matches):
    host, inc, path, secure, expiry, name = mt.groups()
    val_start = mt.end()
    val_end = matches[i+1].start() if i+1 < len(matches) else len(p)
    value = p[val_start:val_end]
    # trim trailing delimiter that belongs to next record boundary
    value = value.rstrip(';').rstrip()
    print('---')
    print('host=', host, 'name=', name, 'expiry=', expiry, 'secure=', secure)
    print('value_len=', len(value), 'head=', repr(value[:90]))
