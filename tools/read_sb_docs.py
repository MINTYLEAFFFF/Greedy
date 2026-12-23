import subprocess, re, html
for name in ['fetch','search','trending','individual']:
    url = 'https://docs.scriptblox.com/docs/scripts/'+name
    p=subprocess.run(["curl.exe","-sS","-k","-L","--max-time","20",url],capture_output=True)
    s=p.stdout.decode('utf-8','replace')
    # strip tags for readable text
    t=re.sub(r'<script[^>]*>.*?</script>','',s,flags=re.S)
    t=re.sub(r'<style[^>]*>.*?</style>','',t,flags=re.S)
    t=re.sub(r'<[^>]+>',' ',t)
    t=html.unescape(t)
    t=re.sub(r'\s+',' ',t)
    open(r'H:\Unfilterd\tools\sb_docs_%s.txt'%name,'w',encoding='utf-8').write(t)
    print('==',name,'len',len(t),'==')
    print(t[:1600])
