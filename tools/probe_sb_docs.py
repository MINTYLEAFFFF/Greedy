import subprocess
urls = [
 "https://docs.scriptblox.com/docs/introduction",
 "https://docs.scriptblox.com/docs/api",
 "https://docs.scriptblox.com/docs/api/get-script",
 "https://docs.scriptblox.com/docs/api/scripts",
 "https://docs.scriptblox.com/docs/script-api",
 "https://docs.scriptblox.com/sitemap.xml",
]
for url in urls:
    p=subprocess.run(["curl.exe","-sS","-k","-L","--max-time","20","-o","NUL","-w","%{http_code} %{size_download} %{url_effective}",url],capture_output=True,text=True)
    print(url,'->',p.stdout.strip())
