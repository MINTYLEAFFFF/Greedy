import base64, hashlib, hmac, subprocess, time, json, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
def esc(s):
    out=[]
    for ch in s:
        if ch.isalnum() or ch in "-_.!~*'()": out.append(ch)
        else: out.extend('%%%02X'%b for b in ch.encode('utf-8'))
    return ''.join(out)
def cookie():
    t=int(time.time()); m=esc(UA)
    mac=hmac.new(b"ScR1ptBlx",(m+str(t)).encode(),hashlib.sha256).digest()
    return "__scriptblox_validation=?token%d-%s; __scriptblox_ua_=%s"%(t,esc(base64.b64encode(mac).decode()),m)
def fetch(params):
    url='https://scriptblox.com/api/script/'+('search' if 'q' in params else 'fetch')+'?'+'&'.join('%s=%s'%(esc(k),esc(str(v))) for k,v in params.items())
    p=subprocess.run(["curl.exe","-sS","-k","--max-time","20","-A",UA,"-H","Cookie: "+cookie(),url],capture_output=True)
    try:
        d=json.loads(p.stdout.decode('utf-8','replace'))
        s=(d.get('result') or {}).get('scripts') or []
        return len(s), [x.get('title','')[:40] for x in s[:3]]
    except Exception as e: return -1, [str(e), p.stdout[:100].decode('utf-8','replace')]
for label,params in [
    ('free+views+keyless',dict(mode='free',max=5,sortBy='views',order='desc',key=0,patched=0)),
    ('paid',dict(mode='paid',max=5,sortBy='views',order='desc',key=0,patched=0)),
    ('search admin free',dict(q='admin',mode='free',max=5,sortBy='views',order='desc',key=0,patched=0)),
    ('verified only',dict(mode='free',max=5,sortBy='views',order='desc',key=0,patched=0,verified=1)),
]:
    n,titles=fetch(params)
    print(label,'->',n,titles)
