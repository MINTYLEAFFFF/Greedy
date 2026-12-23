import struct, re, hashlib, os

base = r'C:\Users\OG-Ai\AppData\Local\Roblox\Versions\version-c1f9d027352b4852'

def pe_info(path):
    d = open(path, 'rb').read()
    info = {'size': len(d), 'sha256_16': hashlib.sha256(d).hexdigest()[:16]}
    if d[:2] != b'MZ':
        info['valid'] = False
        return info
    pe = struct.unpack_from('<I', d, 0x3c)[0]
    if d[pe:pe+4] != b'PE\0\0':
        info['valid'] = False
        return info
    info['valid'] = True
    machine = struct.unpack_from('<H', d, pe+4)[0]
    nsec = struct.unpack_from('<H', d, pe+6)[0]
    opt = struct.unpack_from('<H', d, pe+20)[0]
    chars = struct.unpack_from('<H', d, pe+22)[0]
    info['machine'] = hex(machine)
    info['nsec'] = nsec
    info['chars'] = hex(chars)
    sec_off = pe + 24 + opt
    secs = []
    for i in range(nsec):
        o = sec_off + i*40
        name = d[o:o+8].rstrip(b'\x00').decode('latin1')
        vsize, va, rsize, roff = struct.unpack_from('<IIII', d, o+8)
        secs.append((name, vsize, rsize))
    info['sections'] = secs
    # markers
    for marker in [b'.boot', b'.themida', b'WinLicense', b'Themida', b'.vmp0', b'.vmp1']:
        info[marker.decode()] = (marker in d)
    # string refs
    for s in [b'Madium.dll', b'\\\\.\\pipe\\madium', b'pipe\\madium', b'madium']:
        info['ref:'+s.decode('latin1','replace')] = d.count(s)
    return info

for f in ['Madium.dll', 'RobloxPlayerBeta.dll', 'RobloxPlayerBeta_old.dll']:
    p = os.path.join(base, f)
    print('===', f, '===')
    if not os.path.exists(p):
        print('  MISSING')
        continue
    i = pe_info(p)
    for k, v in i.items():
        if k == 'sections':
            print('  sections:', ', '.join(f'{n}({vs})' for n, vs, rs in v[:16]))
        else:
            print(f'  {k}: {v}')
    print()
