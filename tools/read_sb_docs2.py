import subprocess, re, html, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
for name in ['fetch','search','trending','individual']:
    url = 'https://docs.scriptblox.com/docs/scripts/'+name
    p=subprocess.run(["curl.exe","-sS","-k","-L","--max-time","20",url],capture_output=True)
    s=p.stdout.decode('utf-8','replace')
    t=re.sub(r'<script[^>]*>.*?</script>','',s,flags=re.S)
    t=re.sub(r'<style[^>]*>.*?</style>','',t,flags=re.S)
    t=re.sub(r'<[^>]+>',' ',t)
    t=re.sub(r'\s+',' ',html.unescape(t))
    print('==',name,'==')
    print(t[:3000])
