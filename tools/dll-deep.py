import re, os, glob

base = r'C:\Users\OG-Ai\AppData\Local\Roblox\Versions\version-c1f9d027352b4852'
vend = os.path.join(base, 'RobloxPlayerBeta.dll')
mad = os.path.join(base, 'Madium.dll')

# 1) search for hyperion_emulator.dll and any *emulator*.dll on disk
print('=== search hyperion/emulator dlls ===')
search_roots = [
    r'C:\Users\OG-Ai\AppData\Local\Roblox',
    r'C:\Users\OG-Ai\AppData\Local\Madium',
    base,
    r'H:\Unfilterd\UNI',
]
found = []
for r in search_roots:
    for dp, _, fns in os.walk(r):
        for fn in fns:
            if 'hyperion' in fn.lower() or 'emulator' in fn.lower():
                found.append(os.path.join(dp, fn))
print('  found:', found if found else 'NONE')

# 2) vendor DLL: pipe name + all *.dll name strings + context around LoadLibrary/pipe
dv = open(vend, 'rb').read()
print()
print('=== vendor DLL: pipe / dll-name / load strings ===')
dlls = set()
for m in re.finditer(rb'[\w\-]{3,40}\.dll', dv):
    dlls.add(m.group().decode('latin1'))
print('  .dll names referenced:', sorted(dlls))
for m in re.finditer(rb'[\x20-\x7e]{0,30}pipe[\x20-\x7e]{0,40}', dv):
    s = m.group().decode('latin1')
    if 'pipe' in s.lower():
        print('  pipe-ctx:', repr(s))
# backslash-dot-dot-pipe patterns
for m in re.finditer(rb'\x00?\.\\?\x00?pipe\x00?[^\x00]{0,40}', dv):
    print('  \\\\.\\pipe candidate:', m.group())

# 3) Madium.dll: pipe name strings
dm = open(mad, 'rb').read()
print()
print('=== Madium.dll: pipe / pipe-name strings ===')
pseen = set()
for m in re.finditer(rb'[\x20-\x7e]{4,60}', dm):
    s = m.group().decode('latin1')
    low = s.lower()
    if ('pipe' in low or 'madium' in low or 'attach' in low or 'executor_' in low) and s not in pseen:
        pseen.add(s)
        if len(pseen) <= 40:
            print('  ', repr(s))
print('  (total:', len(pseen), ')')
