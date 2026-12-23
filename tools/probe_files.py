import json, urllib.request
BASE="http://127.0.0.1:8765/mcp"
TOK="418bdcc856154059931d8a1702e64ad5cd5f96b1e5da40db93c45d0931d11442"
def post(body, sid=None):
    h={"Authorization":"Bearer "+TOK,"Content-Type":"application/json","Accept":"application/json, text/event-stream"}
    if sid: h["Mcp-Session-Id"]=sid
    req=urllib.request.Request(BASE, data=json.dumps(body).encode(), headers=h, method="POST")
    r=urllib.request.urlopen(req, timeout=30)
    return r.headers.get("Mcp-Session-Id"), r.read().decode()
def parse(raw):
    for line in raw.splitlines():
        if line.startswith("data:"): return json.loads(line[5:].strip())
    try: return json.loads(raw)
    except: return {"raw":raw}
sid,_=post({"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"probe","version":"0"}}})
post({"jsonrpc":"2.0","method":"notifications/initialized","params":{}}, sid)
def call(name,args):
    _,raw=post({"jsonrpc":"2.0","id":9,"method":"tools/call","params":{"name":name,"arguments":args}}, sid)
    m=parse(raw)
    res=m.get("result",{})
    sc=res.get("structuredContent")
    if sc is not None: return sc
    for c in res.get("content",[]):
        if c.get("type")=="text":
            try: return json.loads(c["text"])
            except: return c["text"]
    return res
for tool in ["get_files_status","get_roblox_status"]:
    print("=== ",tool," ===")
    print(json.dumps(call(tool,{}), indent=2)[:1500])
    print()
