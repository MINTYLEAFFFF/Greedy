# Probe ScriptBlox's public script API with the exact anti-bot cookie from its own JS.
# JS: m=encodeURIComponent(navigator.userAgent); t=Date.now()/1e3|0
#     token = ?token + t + "-" + encodeURIComponent(base64(HMAC-SHA256(m+t, "ScR1ptBlx")))
import base64, hashlib, hmac, subprocess, sys, time, urllib.parse, json

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
KEY = b"ScR1ptBlx"

def esc(s):
    # JS encodeURIComponent: leaves A-Z a-z 0-9 - _ . ! ~ * ' ( )
    out = []
    for ch in s:
        if ch.isalnum() or ch in "-_.!~*'()":
            out.append(ch)
        else:
            out.extend('%%%02X' % b for b in ch.encode('utf-8'))
    return ''.join(out)

def cookie_for(epoch):
    m = esc(UA)
    mac = hmac.new(KEY, (m + str(epoch)).encode(), hashlib.sha256).digest()
    b64 = esc(base64.b64encode(mac).decode())  # encodeURIComponent on the base64 string
    return "__scriptblox_validation=?token%d-%s; __scriptblox_ua_=%s" % (epoch, b64, m)

def fetch(epoch, url):
    cmd = ["curl.exe", "-sS", "-k", "--max-time", "20",
           "-A", UA, "-H", "Cookie: " + cookie_for(epoch),
           "-H", "Accept: application/json", "-w", "\nHTTP_STATUS:%{http_code}", url]
    p = subprocess.run(cmd, capture_output=True, text=True)
    body = p.stdout
    status = body.rsplit("HTTP_STATUS:", 1)[-1].strip() if "HTTP_STATUS:" in body else "?"
    payload = body.rsplit("\nHTTP_STATUS:", 1)[0]
    return status, payload, p.stderr

now = int(time.time())
candidates = [now, now - 5, now - 60]
urls = [
    "https://scriptblox.com/api/script?game=Universal&mode=free&sort=views&max=10",
    "https://scriptblox.com/api/script/fetch?game=Universal&mode=free&max=10",
]
for epoch in candidates:
    for url in urls:
        status, payload, err = fetch(epoch, url)
        print("epoch=%d url=%s -> %s len=%d err=%s" % (epoch, url.split('/api/')[1], status, len(payload), err.strip()[:60]))
        if status == "200":
            try:
                data = json.loads(payload)
                print("TOP KEYS:", list(data)[:20])
                scripts = data.get("scripts") or data.get("data") or []
                if scripts:
                    print("FIRST KEYS:", list(scripts[0])[:30])
                    print("SAMPLE:", json.dumps(scripts[0])[:500])
            except Exception as e:
                print("JSON parse failed:", e, "head:", payload[:200])
            sys.exit(0)
print("no 200 response")
