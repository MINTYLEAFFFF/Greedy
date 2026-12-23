import base64, hashlib, hmac, subprocess, time, urllib.parse
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
KEY = b"ScR1ptBlx"
def esc(s): return urllib.parse.quote(s, safe="-_.~")
def cookie(epoch):
    mac = hmac.new(KEY, (esc(UA)+str(epoch)).encode(), hashlib.sha256).digest()
    return "__scriptblox_validation=?token%d-%s; __scriptblox_ua_=%s" % (epoch, base64.b64encode(mac).decode(), esc(UA))
now = int(time.time())
cmd = ["curl.exe", "-sS", "-k", "--max-time", "20", "-A", UA,
       "-H", "Cookie: " + cookie(now*1000), "-H", "Accept: application/json",
       "https://scriptblox.com/api/script?game=Universal&mode=free&sort=views&max=10"]
p = subprocess.run(cmd, capture_output=True, text=True)
print(p.stdout[:2000])
