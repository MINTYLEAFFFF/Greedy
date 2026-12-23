from capstone import *

data = open(r'H:\Unfilterd\UNI\Bin\UNI.exe', 'rb').read()
md = Cs(CS_ARCH_X86, CS_MODE_64)

def rdata_str(va, ln):
    # .rdata: rva = va - 0x140000000; file = rva - 0x1600
    # string table is contiguous (no nulls) — read exactly ln bytes
    off = va - 0x140000000 - 0x1600
    if off < 0 or off + ln > len(data):
        return None
    return data[off:off + ln]

def scan(func_va, size, label):
    foff = func_va - 0x140000000 - 0xC00
    code = data[foff:foff + size]
    print(f'=== {label} @ {func_va:#x} ===')
    insns = list(md.disasm(code, func_va))
    for idx, i in enumerate(insns):
        # pattern: lea rcx, [rip+X] ... mov edx, N ... call 0x140084663
        if i.mnemonic == 'lea' and i.op_str.startswith('rcx, [rip'):
            # find following mov edx and call within next 4 insns
            for j in range(idx + 1, min(idx + 5, len(insns))):
                m2 = insns[j]
                if m2.mnemonic == 'mov' and m2.op_str.startswith('edx,'):
                    ln = int(m2.op_str.split(', ')[1], 0)
                    # compute lea target
                    base = i.address + i.size
                    off = int(i.op_str.split('+ ')[1].rstrip(']'), 0)
                    if off >= 0x80000000:
                        off -= 0x100000000
                    tgt = base + off
                    s = rdata_str(tgt, ln)
                    if s:
                        print(f'  {i.address:#x}: field "{s.decode("latin1")}" (len {ln})')
                    break
                if m2.mnemonic == 'call':
                    break

scan(0x14027af07, 0x900, 'message-field-parser')
scan(0x14028228b, 0x400, 'verdict-validator')
