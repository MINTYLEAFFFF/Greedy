"""Dump full inputSchema for the execution-relevant Volt MCP tools."""
import json, sys

c = json.load(open(r"H:\Unfilterd\tools\volt_mcp_contract.json", encoding="utf-8"))
keep = [
    "run_script", "read_console", "list_console_sessions", "read_events",
    "list_instances", "get_instance", "launch_roblox", "get_roblox_status",
    "get_files_status", "install_files", "get_game_info", "get_status",
    "get_access", "list_accounts", "get_account", "get_operation",
]
out = {}
for t in c["tools"]:
    if t["name"] in keep:
        out[t["name"]] = {"description": t.get("description", ""), "inputSchema": t.get("inputSchema", {})}
json.dump(out, open(r"H:\Unfilterd\tools\run_contract.json", "w", encoding="utf-8"), indent=1)

# Print a compact summary of required fields + top-level properties
for name, t in out.items():
    sch = t["inputSchema"]
    props = list((sch.get("properties") or {}).keys())
    req = sch.get("required") or []
    print(f"{name}: required={req} props={props}")
    for p, v in (sch.get("properties") or {}).items():
        vt = v.get("type", v.get("$ref", v.get("anyOf", "?")))
        print(f"  - {p}: {json.dumps(vt)[:120]}")