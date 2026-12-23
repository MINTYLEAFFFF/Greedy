import json
c=json.load(open("tools/run_contract.json",encoding="utf-8"))
print(json.dumps(c["install_files"],indent=1)[:3000])
print("=====")
print(json.dumps(c["get_files_status"],indent=1)[:2000])
