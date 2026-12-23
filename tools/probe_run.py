"""Real tools/call probe against Volt MCP: list instances -> run_script -> read_console."""
import json, urllib.request, urllib.error, os, time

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
        with urllib.request.urlopen(req, timeout=60) as r:
            return dict(r.headers), r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return dict(e.headers), e.read().decode("utf-8", "replace")

def parse_body(txt):
    if txt.lstrip().startswith("{"):
        return json.loads(txt)
    for line in txt.splitlines():
        if line.startswith("data:"):
            return json.loads(line[5:].strip())
    return {"_raw": txt[:4000]}

def call(nid, name, args, session, timeout_note=""):
    payload = {"jsonrpc": "2.0", "id": nid, "method": "tools/call",
               "params": {"name": name, "arguments": args}}
    h, txt = post(payload, session)
    res = parse_body(txt)
    print(f"\n=== tools/call {name} {json.dumps(args)[:200]} {timeout_note}")
    print(json.dumps(res, indent=2)[:6000])
    return res

# 1) initialize
init = {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
    "protocolVersion": "2025-06-18",
    "capabilities": {},
    "clientInfo": {"name": "unfilterd", "version": "0.1.0"},
}}
h, txt = post(init)
sid = h.get("Mcp-Session-Id") or h.get("mcp-session-id")
print("INIT ok, session:", sid)
if sid:
    post({"jsonrpc": "2.0", "method": "notifications/initialized"}, sid)

# 2) list_instances
r = call(2, "list_instances", {}, sid)
instances = r.get("result", {}).get("structuredContent") or r.get("result", {})
print("\nINSTANCES raw:", json.dumps(instances)[:2000])

# 3) get_roblox_status
call(3, "get_roblox_status", {}, sid)

# 4) run_script inline on the first instance if we found one, else no instanceId
instance_id = None
sc = r.get("result", {}).get("structuredContent") or {}
if isinstance(sc, dict):
    lst = sc.get("instances") or sc.get("clients") or sc.get("items") or []
    if isinstance(lst, list) and lst:
        first = lst[0]
        if isinstance(first, dict):
            instance_id = first.get("instanceId") or first.get("id")

run_args = {"script": 'print("unfilterd-live-probe", tostring(game:GetService("Players").LocalPlayer))'}
if instance_id:
    run_args["instanceId"] = instance_id
call(4, "run_script", run_args, sid, timeout_note="(may take a few seconds)")

# 5) read console back
call(5, "list_console_sessions", {}, sid)
time.sleep(1)
call(6, "read_console", {}, sid)