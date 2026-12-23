import json

d = json.load(open(r"H:\Unfilterd\tools\run_contract.json", encoding="utf-8"))
s = d["run_script"]["inputSchema"]
defs = s.get("$defs", {})
print("defs keys:", list(defs.keys()))
print("=== Targets ===")
print(json.dumps(defs.get("Targets"), indent=1))
print("=== FileReference ===")
print(json.dumps(defs.get("FileReference"), indent=1))
print("=== top-level props ===")
print(json.dumps({k: v for k, v in s.items() if k != "$defs"}, indent=1))

# also check which other tools reference Targets/DocumentSource
for name, tool in d.items():
    if name == "run_script":
        continue
    txt = json.dumps(tool)
    if "Targets" in txt or "DocumentSource" in txt:
        print(f"tool {name} references Targets/DocumentSource")