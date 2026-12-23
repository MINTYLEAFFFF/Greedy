import os, glob

def locked(p):
    try:
        fh = open(p, 'r+b'); fh.close(); return False
    except (PermissionError, OSError):
        return True

# CONTROL: UNI.exe is running (PID 42020) -> should report LOCKED if test is valid
ctrl = r'H:\Unfilterd\UNI\Bin\UNI.exe'
print('CONTROL UNI.exe (running):', 'LOCKED' if locked(ctrl) else 'UNLOCKED (test may be invalid!)')
print()

# Which Roblox version dir is actually running?
print('=== RobloxPlayerBeta.exe lock status per version dir ===')
for d in sorted(glob.glob(r'C:\Users\OG-Ai\AppData\Local\Roblox\Versions\version-*')):
    exe = os.path.join(d, 'RobloxPlayerBeta.exe')
    if os.path.exists(exe):
        tag = 'RUNNING' if locked(exe) else '-'
        patched = 'PATCHED' if os.path.exists(os.path.join(d, 'Madium.dll')) else ''
        print(f'{os.path.basename(d):30s} {tag:8s} {patched}')
