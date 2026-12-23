"""Probe Volt/Madium execution bridges: JSON-RPC (MCP) over TCP or named pipe.

Usage:
  python probe_rpc.py tcp <port>
  python probe_rpc.py pipe <pipe-name>

Sends MCP initialize, then notifications/initialized + tools/list, printing raw responses.
"""
import json, socket, sys, ctypes
from ctypes import wintypes

INIT = json.dumps({
    "jsonrpc": "2.0", "id": 1, "method": "initialize",
    "params": {"protocolVersion": "2024-11-05", "capabilities": {},
               "clientInfo": {"name": "unfilterd-probe", "version": "0.1.0"}},
}).encode()
NOTIF = json.dumps({"jsonrpc": "2.0", "method": "notifications/initialized"}).encode()
LIST = json.dumps({"jsonrpc": "2.0", "id": 2, "method": "tools/list"}).encode()


def raw_tcp(port, payloads):
    s = socket.create_connection(("127.0.0.1", port), timeout=4)
    out = []
    for p in payloads:
        s.sendall(p if p.endswith(b"\n") else p + b"\n")
        buf = b""
        try:
            while len(buf) < 262144:
                c = s.recv(65536)
                if not c:
                    break
                buf += c
                if buf.endswith(b"\n") or b"\r\n\r\n" in buf:
                    break
        except socket.timeout:
            out.append(b"<timeout>")
            break
        out.append(buf)
    s.close()
    return out


def http_post(port, path, body):
    s = socket.create_connection(("127.0.0.1", port), timeout=4)
    req = (f"POST {path} HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\n"
           "Content-Type: application/json\r\nAccept: application/json, text/event-stream\r\n"
           f"Content-Length: {len(body)}\r\n\r\n").encode() + body
    s.sendall(req)
    out = b""
    try:
        while len(out) < 262144:
            c = s.recv(65536)
            if not c:
                break
            out += c
    except socket.timeout:
        pass
    s.close()
    return out


def pipe(name):
    k32 = ctypes.WinDLL("kernel32", use_last_error=True)
    k32.CreateFileW.restype = wintypes.HANDLE
    k32.CreateFileW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD,
                                ctypes.c_void_p, wintypes.DWORD, wintypes.DWORD, wintypes.HANDLE]
    k32.SetNamedPipeHandleState.argtypes = [wintypes.HANDLE, ctypes.POINTER(wintypes.DWORD),
                                            ctypes.c_void_p, ctypes.c_void_p]
    k32.WriteFile.restype = wintypes.BOOL
    k32.WriteFile.argtypes = [wintypes.HANDLE, ctypes.c_void_p, wintypes.DWORD,
                              ctypes.POINTER(wintypes.DWORD), ctypes.c_void_p]
    k32.ReadFile.restype = wintypes.BOOL
    k32.ReadFile.argtypes = [wintypes.HANDLE, ctypes.c_void_p, wintypes.DWORD,
                             ctypes.POINTER(wintypes.DWORD), ctypes.c_void_p]
    k32.WaitForSingleObject.restype = wintypes.DWORD
    k32.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]

    full = name if name.startswith("\\\\.\\pipe\\") else "\\\\.\\pipe\\" + name
    # overlapped so reads can time out
    h = k32.CreateFileW(full, 0xC0000000 | 0x40000000, 0, None, 3, 0x40000000, None)
    if h in (None, -1, 0xFFFFFFFFFFFFFFFF):
        raise OSError(ctypes.get_last_error(), f"CreateFileW({full}) failed")
    mode = wintypes.DWORD(0x00000002)  # PIPE_READMODE_MESSAGE
    k32.SetNamedPipeHandleState(h, ctypes.byref(mode), None, None)

    class OVERLAPPED(ctypes.Structure):
        _fields_ = [("Offset", ctypes.c_ulonglong), ("OffsetHigh", ctypes.c_ulonglong),
                    ("hEvent", wintypes.HANDLE)]

    results = []
    for payload in (INIT, NOTIF, LIST):
        ev = k32.CreateEventW(None, True, False, None)
        ov = OVERLAPPED(0, 0, ev)
        written = wintypes.DWORD(0)
        ok = k32.WriteFile(h, payload, len(payload), ctypes.byref(written), ctypes.byref(ov))
        if not ok and ctypes.get_last_error() != 997:  # ERROR_IO_PENDING ok
            results.append(f"[write failed] err={ctypes.get_last_error()}")
            break
        buf = ctypes.create_string_buffer(65536)
        got = wintypes.DWORD(0)
        ok = k32.ReadFile(h, buf, 65536, ctypes.byref(got), ctypes.byref(ov))
        if not ok:
            err = ctypes.get_last_error()
            if err == 997:  # pending -> wait
                k32.WaitForSingleObject(ev, 3000)
                k32.GetOverlappedResult(h, ctypes.byref(ov), ctypes.byref(got), True)
            else:
                results.append(f"[read failed] err={err} (109=broken pipe)")
                break
        results.append(buf.raw[: got.value])
        k32.CloseHandle(ev)
    k32.CloseHandle(h)
    return results


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(2)
    mode, target = sys.argv[1], sys.argv[2]
    if mode == "tcp":
        port = int(target)
        print(f"== raw NDJSON to 127.0.0.1:{port} ==")
        for r in raw_tcp(port, [INIT, NOTIF, LIST]):
            print(repr(r[:2000]))
        for path in ("/", "/mcp", "/rpc"):
            print(f"== HTTP POST {path} to :{port} ==")
            print(repr(http_post(port, path, INIT)[:2000]))
    elif mode == "pipe":
        for r in pipe(target):
            print(repr(r if isinstance(r, bytes) else r.encode())[:2000])
    else:
        print(__doc__)
        sys.exit(2)


if __name__ == "__main__":
    main()
