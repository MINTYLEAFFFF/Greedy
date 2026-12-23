import json, urllib.request, urllib.error, sys, os

BASE = "http://127.0.0.1:8765/mcp"
TOKEN = "418bdcc856154059931d8a1702e64ad5cd5f96b1e5da40db93c45d0931d11442"
OUT = os.path.join(os.path.dirname(__file__), "volt_mcp_contract.json")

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
        with urllib.request.urlopen(req, timeout=30) as r:
            return dict(r.headers), r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return dict(e.headers), e.read().decode("utf-8", "replace")

def parse_body(txt):
    # Streamable HTTP may return SSE (data: lines) or plain JSON
    if txt.lstrip().startswith("{"):
        return json.loads(txt)
    for line in txt.splitlines():
        if line.startswith("data:"):
            return json.loads(line[5:].strip())
    return {"_raw": txt[:2000]}

# 1) initialize
init = {"jsonrpc":"2.0","id":1,"method":"initialize","params":{
    "protocolVersion":"2025-06-18",
    "capabilities":{},
    "clientInfo":{"name":"unfilterd","version":"0.1.0"},
}}
h, txt = post(init)
sid = h.get("Mcp-Session-Id") or h.get("mcp-session-id")
init_result = parse_body(txt)
print("INIT ok, session:", sid)

# 2) initialized notification
if sid:
    post({"jsonrpc":"2.0","method":"notifications/initialized"}, sid)

# 3) tools/list
h2, t2 = post({"jsonrpc":"2.0","id":2,"method":"tools/list"}, sid)
tools_result = parse_body(t2)
tools = tools_result.get("result", {}).get("tools", [])
print("TOOLS:", len(tools))

contract = {
    "endpoint": BASE,
    "session": sid,
    "serverInfo": init_result.get("result", {}).get("serverInfo"),
    "instructions": init_result.get("result", {}).get("instructions"),
    "tools": tools,
}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(contract, f, indent=2, ensure_ascii=False)
print("saved ->", OUT)
for t in tools:
    print(" -", t.get("name"), "|", (t.get("description") or "")[:100].replace("\n"," "))