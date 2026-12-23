import json, urllib.request, subprocess, sys

BASE = "http://127.0.0.1:8765/mcp"

def token():
    out = subprocess.run(
        [r"C:\Users\OG-Ai\AppData\Local\Volt\volt.exe", "mcp", "token", "--json"],
        capture_output=True, text=True, timeout=30)
    d = json.loads(out.stdout)
    return d["data"]["token"] if "data" in d else d["token"]

TOK = token()
SESSION = {}
RPC_ID = [0]

def rpc(method, params=None, notify=False):
    RPC_ID[0] += 1
    body = {"jsonrpc": "2.0", "method": method}
    if params is not None:
        body["params"] = params
    if not notify:
        body["id"] = RPC_ID[0]
    data = json.dumps(body).encode()
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "Authorization": "Bearer " + TOK,
    }
    if SESSION.get("id"):
        headers["Mcp-Session-Id"] = SESSION["id"]
    req = urllib.request.Request(BASE, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=30) as resp:
        sid = resp.headers.get("Mcp-Session-Id")
        if sid:
            SESSION["id"] = sid
        raw = resp.read().decode()
    if notify:
        return None
    # streamable http: could be SSE or json
    for line in raw.splitlines():
        if line.startswith("data:"):
            return json.loads(line[5:].strip())
    return json.loads(raw) if raw.strip() else None

rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "unfilterd-probe", "version": "0.1"}})
rpc("notifications/initialized", notify=True)

OP = "92b5dd5b-4f64-4731-b248-7ffe9c4ec5b0"
for i in range(60):
    r = rpc("tools/call", {"name": "get_operation", "arguments": {"operationId": OP}})
    try:
        op = r["result"]["structuredContent"]["operation"]
    except Exception:
        print("unexpected:", json.dumps(r)[:500]); break
    print(f"[{i}] phase={op['phase']} error={op['error']}")
    if op["phase"] in ("completed", "failed", "succeeded", "error"):
        print(json.dumps(op, indent=2))
        break
else:
    print("still queued after polling")

r = rpc("tools/call", {"name": "get_files_status", "arguments": {}})
print(json.dumps(r.get("result", {}).get("structuredContent", r), indent=2))