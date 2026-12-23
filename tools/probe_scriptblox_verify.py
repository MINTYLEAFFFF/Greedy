import base64, hashlib, hmac, subprocess, time, urllib.parse, json
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
def esc(s):
    out=[]
    for ch in s:
        if ch.isalnum() or ch in "-_.!~*'()": out.append(ch)
        else: out.extend('%%%02X'%b for b in ch.encode('utf-8'))
    return ''.join(out)
def cookie(epoch):
    m=esc(UA); mac=hmac.new(b"ScR1ptBlx",(m+str(epoch)).encode(),hashlib.sha256).digest()
    return "__scriptblox_validation=?token%d-%s; __scriptblox_ua_=%s"%(epoch, esc(base64.b64encode(mac).decode()), m)
t=int(time.time())
for url in ["https://scriptblox.com/", "https://scriptblox.com/executors", "https://scriptblox.com/api/script?game=Universal&mode=free&max=10"]:
    for label, extra in [("nocookie", []), ("cookie", ["-H","Cookie: "+cookie(t)])]:
        p=subprocess.run(["curl.exe","-sS","-k","--max-time","20","-A",UA]+extra+
                         ["-o","NUL","-w","%{http_code} %{size_download}",url],capture_output=True,text=True)
        print(label, p.stdout.strip(), url)
