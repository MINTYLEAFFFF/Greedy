import os
base = r'C:\Users\OG-Ai\AppData\Local\Roblox\Versions\version-c1f9d027352b4852'
files = ['RobloxPlayerBeta.dll', 'Madium.dll', 'RobloxPlayerBeta_old.dll',
         'RobloxPlayerBeta.exe', 'RobloxCrashHandler.exe']
for f in files:
    p = os.path.join(base, f)
    try:
        fh = open(p, 'r+b')
        fh.close()
        print(f'{f:28s} UNLOCKED (not loaded/mapped by any process)')
    except PermissionError as e:
        print(f'{f:28s} LOCKED (loaded) winerror={getattr(e, "winerror", None)}')
    except OSError as e:
        print(f'{f:28s} OSError winerror={getattr(e, "winerror", None)} {str(e)[:80]}')
