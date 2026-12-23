"""Call install_files on Volt MCP, then re-check get_files_status."""
import json, urllib.request, urllib.error, time

BASE = "http://127.0.0.1:8765/mcp"
TOKEN = "418bdcc856154059931d8a1702e64ad5cd5f96b1e5da40db93c45d0931d11442"

def post(payload, session=None):
    body = json.dumps(payload).encode()
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "Authorization": "Bearer " + TOKEN,
    }
    if session:
        headers["Mcp-Session-Id"] = session
    req = urllib.request.Request(BASE, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return dict(r.headers), r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return dict(e.headers), e.read().decode("utf-8", "replace")

def parse_body(txt):
    if txt.lstrip().startswith("{"):
        return json.loads(txt)
    for line in txt.splitlines():
        if line.startswith("data:"):
            try:
                return json.loads(line[5:].strip())
            except json.JSONDecodeError:
                continue
    return None

# 1. initialize
h, txt = post({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
    "protocolVersion": "2025-06-18",
    "capabilities": {},
    "clientInfo": {"name": "unfilterd-probe", "version": "0.1.0"},
}})
session = h.get("mcp-session-id") or h.get("Mcp-Session-Id")
print("session:", session)

# 2. initialized notification
post({"jsonrpc": "2.0", "method": "notifications/initialized"}, session=session)

# 3. install_files
h, txt = post({"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {
    "name": "install_files",
    "arguments": {},
}}, session=session)
res = parse_body(txt)
print("install_files:", json.dumps(res, indent=2)[:2000])

# 4. poll get_operation if we got an operationId
op_id = None
if res and "result" in res:
    content = res["result"].get("content", [])
    for c in content:
        if c.get("type") == "text":
            try:
                data = json.loads(c["text"])
                op_id = data.get("operationId") or data.get("id")
                print("operationId:", op_id)
            except Exception:
                pass

# 5. re-check files status
h, txt = post({"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {
    "name": "get_files_status",
    "arguments": {},
}}, session=session)
res = parse_body(txt)
print("get_files_status:", json.dumps(res, indent=2)[:2000])