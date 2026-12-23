"""Probe TCP ports: connect, read banner (if any), send a candidate request,
read response. Usage: python probe_tcp.py <port> [request-hex]"""
import socket, sys, time

port = int(sys.argv[1])
req = bytes.fromhex(sys.argv[2]) if len(sys.argv) > 2 else None

s = socket.create_connection(("127.0.0.1", port), timeout=3)
s.settimeout(2)
print(f"connected to 127.0.0.1:{port}")

# banner?
try:
    data = s.recv(4096)
    print(f"banner ({len(data)}): {data[:256]!r}")
except socket.timeout:
    print("no banner (timeout)")

if req:
    s.sendall(req)
    print(f"sent {len(req)} bytes")
    try:
        data = s.recv(65536)
        print(f"response ({len(data)}): {data[:1024]!r}")
    except socket.timeout:
        print("no response (timeout)")
s.close()