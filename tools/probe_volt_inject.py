"""Verify the exact run_script payload Unfilterd sends matches Volt's MCP contract."""
import json, urllib.request, urllib.error, subprocess

BASE = "http://127.0.0.1:8765/mcp"
def token():
    p = subprocess.run([r"C:\Users\OG-Ai\AppData\Local\Volt\volt.exe", "mcp", "token", "--json"],
                       capture_output=True, text=True)
    return json.loads(p.stdout)["data"]["token"]
TOK = token()

def post(payload, session=None):
    h = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream",
         "Authorization": "Bearer " + TOK}
    if session: h["Mcp-Session-Id"] = session
    req = urllib.request.Request(BASE, data=json.dumps(payload).encode(), headers=h, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return dict(r.headers), r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e: return dict(e.headers), e.read().decode("utf-8", "replace")

def parse(t):
    if t.lstrip().startswith("{"): return json.loads(t)
    for line in t.splitlines():
        if line.startswith("data:"): return json.loads(line[5:].strip())
    return {"_raw": t[:500]}

h, t = post({"jsonrpc":"2.0","id":1,"method":"initialize","params":{
    "protocolVersion":"2025-06-18","capabilities":{},
    "clientInfo":{"name":"unfilterd","version":"0.1.0"}}})
sid = h.get("Mcp-Session-Id") or h.get("mcp-session-id")
print("session:", bool(sid))
post({"jsonrpc":"2.0","method":"notifications/initialized"}, sid)

# Exact payload from main.rs
script = 'print("unfilterd-inject-probe")'
args = {"source": {"kind":"inline","content":script},
        "targets": {"all":True,"accountIds":[],"instanceIds":[]}}
_, t = post({"jsonrpc":"2.0","id":2,"method":"tools/call",
             "params":{"name":"run_script","arguments":args}}, sid)
print(json.dumps(parse(t), indent=2)[:3000])

_, t = post({"jsonrpc":"2.0","id":3,"method":"tools/call",
             "params":{"name":"list_instances","arguments":{}}}, sid)
print("instances:", json.dumps(parse(t))[:1200])
