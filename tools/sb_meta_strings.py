"""Read-only: parse a .NET PE's #Strings metadata stream and dump identifiers
matching keywords. Used for Wave executor API recon (evidence for bridge contract)."""
import struct, sys, re

PATH = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\OG-Ai\AppData\Local\Wave\dotnet-wave-ui.dll"
data = open(PATH, "rb").read()

# CLI header: find via PE optional header data directory 14 (CLI)
pe_off = struct.unpack_from("<I", data, 0x3C)[0]
assert data[pe_off:pe_off+4] == b"PE\0\0", "not PE"
coff = pe_off + 4
num_sections = struct.unpack_from("<H", data, coff + 2)[0]
opt_size = struct.unpack_from("<H", data, coff + 16)[0]
opt = coff + 20
magic = struct.unpack_from("<H", data, opt)[0]
dd_off = opt + (0x70 if magic == 0x20B else 0x60)  # PE32+ data dirs at 112, PE32 at 96
cli_rva, cli_size = struct.unpack_from("<II", data, dd_off + 14*8)

# sections: map rva->file offset
sections = []
sec_off = opt + opt_size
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
assert data[meta_off:meta_off+4] == b"BSJB", "no metadata root"

ver_len = struct.unpack_from("<I", data, meta_off + 12)[0]
p = meta_off + 16 + ver_len
flags, n_streams = struct.unpack_from("<HH", data, p)
p += 4
streams = {}
for _ in range(n_streams):
    off, size = struct.unpack_from("<II", data, p); p += 8
    name = b""
    while data[p] != 0:
        name += data[p:p+1]; p += 1
    p += 1
    pad = (-(p - meta_off)) % 4
    p += pad
    streams[name.decode()] = (meta_off + off, size)

soff, ssize = streams["#Strings"]
blob = data[soff:soff+ssize]
# identifiers are NUL-separated; keep printable ascii runs
idents = [s.decode("ascii", "replace") for s in blob.split(b"\0") if len(s) >= 4 and re.fullmatch(rb"[\x20-\x7e]+", s)]

kw = re.compile(r"wave|inject|execut|attach|client|pipe|websocket|script|bloxstrap|hook|luau|roblox|http|download|process|dll|hyperion|sober|favori", re.I)
hits = sorted({s for s in idents if kw.search(s)})
out = sys.stdout
out.reconfigure(encoding="utf-8", errors="replace")
print("streams:", {k: v for k, v in streams.items()})
print("idents:", len(idents), "hits:", len(hits))
for h in hits:
    print(h)
