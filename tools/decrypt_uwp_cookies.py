"""Decrypt the UWP Roblox cookie blob (DPAPI) and dump any session cookies."""
import base64, json, re, sys, ctypes, ctypes.wintypes as wt

SRC = r"C:\Users\OG-Ai\AppData\Local\Packages\ROBLOXCORPORATION.ROBLOX_55nm5eh3cm0pr\LocalState\LocalStorage\RobloxCookies.dat"

raw = open(SRC, "rb").read()
text = raw.decode("utf-8", errors="replace")

# Extract the CookiesData base64 value from the JSON-ish wrapper
m = re.search(r'"CookiesData"\s*:\s*"([^"]+)"', text)
if not m:
    print("no CookiesData field; raw head:", text[:200])
    sys.exit(1)
blob = base64.b64decode(m.group(1))
print("blob bytes:", len(blob))

class DATA_BLOB(ctypes.Structure):
    _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

class DPAPI(ctypes.Structure):
    _fields_ = []

crypt32 = ctypes.windll.crypt32
in_blob = DATA_BLOB(len(blob), ctypes.create_string_buffer(blob, len(blob)))
out_blob = DATA_BLOB()
ok = crypt32.CryptUnprotectData(ctypes.byref(in_blob), None, None, None, None, 0, ctypes.byref(out_blob))
print("CryptUnprotectData:", ok)
if not ok:
    sys.exit(2)
data = ctypes.string_at(out_blob.pbData, out_blob.cbData)
print("plaintext bytes:", len(data))

# Try JSON first
try:
    j = json.loads(data.decode("utf-8"))
    print(json.dumps(j, indent=1)[:3000])
    sys.exit(0)
except Exception:
    pass

# Fall back to strings
s = data.decode("utf-8", errors="replace")
chunks = [c for c in re.split(r"[^\x20-\x7E]+", s) if len(c) >= 4]
print("strings:")
for c in chunks[:80]:
    print(" ", c[:200])