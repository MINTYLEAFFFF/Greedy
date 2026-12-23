import base64, hashlib, hmac, subprocess, time, urllib.parse
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
def esc(s):
    out=[]
    for ch in s:
        if ch.isalnum() or ch in "-_.!~*'()": out.append(ch)
        else: out.extend('%%%02X'%b for b in ch.encode('utf-8'))
    return ''.join(out)
mac=hmac.new(b"ScR1ptBlx",(esc(UA)+str(int(time.time()))).encode(),hashlib.sha256).digest()
cookie="__scriptblox_validation=?token%d-%s; __scriptblox_ua_=%s"%(int(time.time()),esc(base64.b64encode(mac).decode()),esc(UA))
for name,url in [("home","https://scriptblox.com/"),("exec","https://scriptblox.com/executors")]:
    p=subprocess.run(["curl.exe","-sS","-k","--max-time","30","-A",UA,"-H","Cookie: "+cookie,url],capture_output=True)
    open(r"H:\Unfilterd\tools\sb_%s.html"%name,"wb").write(p.stdout)
    print(name,len(p.stdout))
