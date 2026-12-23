# Inspect the decrypted UWP cookie blob: is it SQLite? Where is .ROBLOSECURITY's value?
import base64, re, os, ctypes, ctypes.wintypes as wt

SRC = r"C:\Users\OG-Ai\AppData\Local\Packages\ROBLOXCORPORATION.ROBLOX_55nm5eh3cm0pr\LocalState\LocalStorage\RobloxCookies.dat"

raw = open(SRC, 'rb').read()
text = raw.decode('utf-8', errors='replace')
m = re.search(r'"CookiesData"\s*:\s*"([^"]+)"', text)
blob = base64.b64decode(m.group(1))

class DATA_BLOB(ctypes.Structure):
    _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

in_blob = DATA_BLOB(len(blob), ctypes.create_string_buffer(blob, len(blob)))
out_blob = DATA_BLOB()
crypt32 = ctypes.windll.crypt32
ok = crypt32.CryptUnprotectData(ctypes.byref(in_blob), None, None, None, None, 0, ctypes.byref(out_blob))
if not ok:
    raise SystemExit("CryptUnprotectData failed")
data = ctypes.string_at(out_blob.pbData, out_blob.cbData)

print("decrypted len:", len(data))
print("first 32 bytes:", data[:32])
print("is SQLite:", data[:16] == b"SQLite format 3")

if data[:16] == b"SQLite format 3":
    import sqlite3, tempfile
    tmp = os.path.join(os.environ.get('TEMP', '.'), 'robloxCookies_plain.db')
    open(tmp, 'wb').write(data)
    con = sqlite3.connect(tmp)
    cur = con.cursor()
    tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'")]
    print("tables:", tables)
    for t in tables:
        cols = [c[1] for c in cur.execute(f"PRAGMA table_info({t})")]
        print(f"\n== {t} == cols: {cols}")
        for row in cur.execute(f"SELECT * FROM {t} LIMIT 20"):
            print(row)
else:
    # dump printable tokens with offsets around .ROBLOSECURITY
    for m2 in re.finditer(rb"[\x20-\x7E]{4,}", data):
        print(m2.start(), repr(m2.group()))