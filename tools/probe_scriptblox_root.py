import subprocess
for url in ["https://scriptblox.com/", "https://scriptblox.com/executors"]:
    p = subprocess.run(["curl.exe", "-sS", "-k", "--max-time", "15", url], capture_output=True, text=True)
    print("==", url, "==")
    print(p.stdout[:1400])
