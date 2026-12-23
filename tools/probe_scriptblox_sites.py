import subprocess
urls = [
    "https://scriptblox.com/",
    "https://scriptblox.com/api/script",
    "https://scriptblox.com/api/script?game=Universal",
    "https://api.scriptblox.com/api/script?game=Universal",
    "https://scriptblox.com/api/scripts?game=Universal",
    "https://scriptblox.com/api/v1/script?game=Universal",
    "https://scriptblox.com/executors",
]
for url in urls:
    p = subprocess.run(["curl.exe", "-sS", "-k", "-o", "NUL", "-w", "%{http_code} %{size_download} %{url_effective}",
                        "--max-time", "15", url], capture_output=True, text=True)
    print(url, "->", p.stdout.strip(), p.stderr.strip()[:60])
