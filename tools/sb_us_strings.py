"""Read-only: dump #US (user string) heap entries from a .NET PE matching keywords.
Second arg switches mode: 'net' (urls/ports/pipes) or any keyword regex."""
import struct, sys, re

PATH = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else "net"
data = open(PATH, "rb").read()

pe_off = struct.unpack_from("<I", data, 0x3C)[0]
coff = pe_off + 4
num_sections = struct.unpack_from("<H", data, coff + 2)[0]
opt_size = struct.unpack_from("<H", data, coff + 16)[0]
opt = coff + 20
magic = struct.unpack_from("<H", data, opt)[0]
dd_off = opt + (0x70 if magic == 0x20B else 0x60)
cli_rva, _ = struct.unpack_from("<II", data, dd_off + 14*8)
sec_off = opt + opt_size
sections = []
for i in range(num_sections):
    b = sec_off + i*40
    vsize, va, raw_size, raw_ptr = struct.unpack_from("<IIII", data, b + 8)
    sections.append((va, vsize, raw_ptr, raw_size))
def rva_to_off(rva):
    for va, vsize, raw_ptr, raw_size in sections:
        if va <= rva < va + max(vsize, raw_size):
            return raw_ptr + (rva - va)
    return None
cli_off = rva_to_off(cli_rva)
meta_rva, meta_size = struct.unpack_from("<II", data, cli_off + 8)
meta_off = rva_to_off(meta_rva)
ver_len = struct.unpack_from("<I", data, meta_off + 12)[0]
p = meta_off + 16 + ver_len
n_streams = struct.unpack_from("<H", data, p + 2)[0]
p += 4
streams = {}
for _ in range(n_streams):
    off, size = struct.unpack_from("<II", data, p); p += 8
    name = b""
    while data[p] != 0: name += data[p:p+1]; p += 1
    p += 1
    p += (-(p - meta_off)) % 4
    streams[name.decode()] = (meta_off + off, size)

uoff, usize = streams["#US"]
blob = data[uoff:uoff+usize]
out = sys.stdout
out.reconfigure(encoding="utf-8", errors="replace")

if MODE == "net":
    pat = re.compile(r"ws://|wss://|http://|https://|127\.0\.0\.1|localhost|:\\\\\.\\|pipe|:\d{4,5}|port", re.I)
else:
    pat = re.compile(MODE, re.I)

# walk compressed-length-prefixed UTF-16 strings
i = 1  # skip initial 0 byte
found = []
while i < usize:
    b0 = blob[i]
    if b0 == 0: break
    if b0 & 0x80 == 0:
        ln, i = b0, i+1
    elif b0 & 0xC0 == 0x80:
        ln = ((b0 & 0x3F) << 8) | blob[i+1]; i += 2
    else:
        ln = ((b0 & 0x1F) << 24) | (blob[i+1] << 16) | (blob[i+2] << 8) | blob[i+3]; i += 4
    raw = blob[i:i+ln]
    i += ln
    if ln == 0: continue
    s = raw[:-1].decode("utf-16-le", "replace") if raw and raw[-1] == 0 else raw.decode("utf-16-le", "replace")
    if pat.search(s) and len(s) < 400:
        found.append(s)

seen, uniq = set(), []
for s in found:
    if s not in seen: seen.add(s); uniq.append(s)
print("hits:", len(uniq))
for s in uniq[:400]:
    print(repr(s))
