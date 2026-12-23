import re, math, struct, os

base = r'C:\Users\OG-Ai\AppData\Local\Roblox\Versions\version-c1f9d027352b4852'

def entropy(b):
    if not b: return 0
    from collections import Counter
    c = Counter(b); n = len(b)
    return -sum(v/n * math.log2(v/n) for v in c.values())

def section_bytes(path, name):
    d = open(path, 'rb').read()
    pe = struct.unpack_from('<I', d, 0x3c)[0]
    nsec = struct.unpack_from('<H', d, pe+6)[0]
    opt = struct.unpack_from('<H', d, pe+20)[0]
    so = pe+24+opt
    for i in range(nsec):
        o = so+i*40
        sn = d[o:o+8].rstrip(b'\x00').decode('latin1')
        if sn == name:
            vsize, va, rsize, roff = struct.unpack_from('<IIII', d, o+8)
            return d[roff:roff+rsize]
    return None

# 1) Madium.dll strings of interest
mad = os.path.join(base, 'Madium.dll')
d = open(mad, 'rb').read()
print('=== Madium.dll: pipe/attach/executor/version strings ===')
seen = set()
for m in re.finditer(rb'[\x20-\x7e]{5,}', d):
    s = m.group()
    low = s.lower()
    if any(k in low for k in [b'pipe', b'attach', b'executor', b'madium', b'version', b'license', b'session', b'handshake', b'signature']):
        if s not in seen and len(s) < 90:
            seen.add(s)
            if len(seen) <= 45:
                print('  ', s.decode('latin1'))
print('  (total unique interesting:', len(seen), ')')

# 2) vendor DLL .x00 entropy + refs
vend = os.path.join(base, 'RobloxPlayerBeta.dll')
x00 = section_bytes(vend, '.x00')
print()
print('=== vendor RobloxPlayerBeta.dll ===')
print('  .x00 size:', len(x00) if x00 else None, 'entropy:', round(entropy(x00),3) if x00 else None)
dv = open(vend, 'rb').read()
for k in [b'Madium', b'madium', b'cache.bin', b'.dll', b'pipe', b'LoadLibrary', b'executor']:
    print(f'  ref {k.decode()}:', dv.count(k))
# imports of vendor dll
print('  vendor interesting strings:')
seen2=set()
for m in re.finditer(rb'[\x20-\x7e]{6,}', dv):
    s=m.group()
    if any(k in s for k in [b'Madium',b'madium',b'cache',b'pipe',b'executor',b'.dll']) and s not in seen2 and len(s)<80:
        seen2.add(s)
        if len(seen2)<=25: print('    ', s.decode('latin1'))

# 3) old dll .byfron entropy
old = os.path.join(base, 'RobloxPlayerBeta_old.dll')
byf = section_bytes(old, '.byfron')
print()
print('=== RobloxPlayerBeta_old.dll .byfron ===')
print('  size:', len(byf) if byf else None, 'entropy:', round(entropy(byf),3) if byf else None)
