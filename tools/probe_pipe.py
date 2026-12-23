"""Probe a Windows named pipe: connect, read any banner, write a candidate
request, read the response. Usage: python probe_pipe.py <pipe> <hex-bytes>"""
import sys, time, win32pipe, win32file  # noqa
PIPE = sys.argv[1]
payload = bytes.fromhex(sys.argv[2]) if len(sys.argv) > 2 else b""

h = win32file.CreateFile(PIPE, win32file.GENERIC_READ | win32file.GENERIC_WRITE,
                         0, None, win32file.OPEN_EXISTING, 0, None)
win32pipe.SetNamedPipeHandleState(h, win32pipe.PIPE_NOWAIT, None, None)
print("connected")

if payload:
    win32file.WriteFile(h, payload)
    print(f"wrote {len(payload)} bytes")

time.sleep(1.0)
try:
    err, data = win32file.ReadFile(h, 65536)
    print(f"read {len(data)} bytes: {data[:512]!r}")
except Exception as e:
    print("read failed:", e)

try:
    win32file.CloseHandle(h)
except Exception:
    pass