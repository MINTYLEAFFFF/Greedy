# DPAPI-decrypt the UWP Roblox cookie store and emit a Netscape cookie file for Volt import.
import base64, ctypes, ctypes.wintypes as wt, os, re

DATA = r"C:\Users\OG-Ai\AppData\Local\Packages\ROBLOXCORPORATION.ROBLOX_55nm5eh3cm0pr\LocalState\LocalStorage\RobloxCookies.dat"
OUT = r"H:\Unfilterd\tools\cookies_out"
os.makedirs(OUT, exist_ok=True)

raw = open(DATA, "rb").read()
text = raw.decode("utf-8", errors="replace")
m = re.search(r'"CookiesData"\s*:\s*"([^"]+)"', text)
if not m:
    raise SystemExit("CookiesData not found in RobloxCookies.dat")
blob = base64.b64decode(m.group(1))

class DATA_BLOB(ctypes.Structure):
    _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

def dpapi(b):
    inp = DATA_BLOB(len(b), ctypes.create_string_buffer(b, len(b)))
    out = DATA_BLOB()
    if not ctypes.windll.crypt32.CryptUnprotectData(ctypes.byref(inp), None, None, None, None, 0, ctypes.byref(out)):
        raise ctypes.WinError()
    return ctypes.string_at(out.pbData, out.cbData)

plain = dpapi(blob)
ptext = plain.decode("utf-8", "replace")

# UWP store concatenates records on one line; locate each record by its field pattern.
pat = re.compile(r'(?:^|;)(#HttpOnly_)?([^\t;\n]+)\t(TRUE|FALSE)\t([^\t\n]+)\t(TRUE|FALSE)\t(-?\d+)\t([^\t\n]+)\t')
matches = list(pat.finditer(ptext))

cookies = []
for i, mt in enumerate(matches):
    httponly, host, inc, path, secure, expiry, name = mt.groups()
    val_start = mt.end()
    val_end = matches[i + 1].start() if i + 1 < len(matches) else len(ptext)
    value = ptext[val_start:val_end].rstrip(";").rstrip("\r\n")
    host_out = ("#HttpOnly_" + host) if httponly else host
    cookies.append((host_out, inc, path, secure, expiry, name, value))

rs = [c for c in cookies if c[5] == ".ROBLOSECURITY"]
assert rs, "no .ROBLOSECURITY found; parsed cookies=%d lines=%d" % (len(cookies), len(lines))
for c in rs:
    print("host=%s path=%s secure=%s expiry=%s value_len=%d" % (c[0], c[2], c[3], c[4], len(c[6])))
    print("value head:", c[6][:80])

out_path = os.path.join(OUT, "volt_cookies.txt")
with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
    fh.write("# Netscape HTTP Cookie File\n")
    for c in cookies:
        fh.write("\t".join(c) + "\n")

print("wrote", out_path, "cookies:", len(cookies))