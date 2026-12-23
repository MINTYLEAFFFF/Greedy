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
idx = p.find('.ROBLOSECURITY')
print('idx', idx)
start = max(0, idx - 120)
print(repr(p[start:idx+220]))
# show all cookie-name positions
for name in ['.ROBLOSECURITY', 'RBXEventTrackerV2', 'rbx-ip2', 'RBXAppDeviceIdentifier', 'GuestData']:
    i = p.find(name)
    print(name, 'at', i)
