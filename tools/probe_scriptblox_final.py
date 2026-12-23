import base64, hashlib, hmac, subprocess, time, json, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
def esc(s):
    out=[]
    for ch in s:
        if ch.isalnum() or ch in "-_.!~*'()": out.append(ch)
        else: out.extend('%%%02X'%b for b in ch.encode('utf-8'))
    return ''.join(out)
def cookie(epoch):
    m=esc(UA); mac=hmac.new(b"ScR1ptBlx",(m+str(epoch)).encode(),hashlib.sha256).digest()
    return "__scriptblox_validation=?token%d-%s; __scriptblox_ua_=%s"%(epoch,esc(base64.b64encode(mac).decode()),m)
t=int(time.time())
urls=[
 "https://scriptblox.com/api/script/fetch",
 "https://scriptblox.com/api/script/fetch?mode=free&max=10&sortBy=views&order=desc",
 "https://scriptblox.com/api/script/search?q=admin&mode=free&max=10",
 "https://scriptblox.com/api/script/trending",
]
for url in urls:
    p=subprocess.run(["curl.exe","-sS","-k","--max-time","20","-A",UA,"-H","Cookie: "+cookie(t),
                      "-H","Accept: application/json","-w","\nHTTP_STATUS:%{http_code}",url],capture_output=True)
    body=p.stdout.decode('utf-8','replace')
    status=body.rsplit('HTTP_STATUS:',1)[-1].strip() if 'HTTP_STATUS:' in body else '?'
    payload=body.rsplit('\nHTTP_STATUS:',1)[0]
    print('==',url,'->',status,'len',len(payload))
    if status=='200':
        try:
            d=json.loads(payload)
            print('TOP KEYS',list(d)[:10])
            scripts=(d.get('result') or {}).get('scripts') or []
            print('scripts',len(scripts))
            if scripts:
                print('KEYS',list(scripts[0])[:20])
                print('SAMPLE',json.dumps(scripts[0])[:600])
        except Exception as e: print('parse err',e,payload[:200])
    else:
        print('head',payload[:150].replace('\n',' '))
