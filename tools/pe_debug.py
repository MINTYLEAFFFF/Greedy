import struct, sys
PATH = r"C:\Users\OG-Ai\AppData\Local\Wave\dotnet-wave-ui.dll"
data = open(PATH, "rb").read()
pe_off = struct.unpack_from("<I", data, 0x3C)[0]
print("pe_off", hex(pe_off), data[pe_off:pe_off+4])
coff = pe_off + 4
machine, num_sections = struct.unpack_from("<HH", data, coff)
opt_size = struct.unpack_from("<H", data, coff + 16)[0]
opt = coff + 20
magic = struct.unpack_from("<H", data, opt)[0]
dd_off = opt + (0x70 if magic == 0x10B else 0x80)
print("machine", hex(machine), "sections", num_sections, "opt_size", opt_size, "magic", hex(magic))
cli_rva, cli_size = struct.unpack_from("<II", data, dd_off + 14*8)
print("cli_rva", hex(cli_rva), "size", cli_size)
sec_off = opt + opt_size
sections = []
for i in range(num_sections):
    b = sec_off + i*40
    name = data[b:b+8].rstrip(b"\0").decode()
    vsize, va, raw_size, raw_ptr = struct.unpack_from("<IIII", data, b + 8)
    sections.append((name, va, vsize, raw_ptr, raw_size))
    print("sec", name, hex(va), hex(vsize), hex(raw_ptr), hex(raw_size))
def rva_to_off(rva):
    for name, va, vsize, raw_ptr, raw_size in sections:
        if va <= rva < va + max(vsize, raw_size):
            return raw_ptr + (rva - va)
    return None
print("cli_off", rva_to_off(cli_rva))
