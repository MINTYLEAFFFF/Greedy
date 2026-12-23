import subprocess, re
p=subprocess.run(["curl.exe","-sS","-k","-L","--max-time","20","https://docs.scriptblox.com/docs/introduction"],capture_output=True)
s=p.stdout.decode('utf-8','replace')
open(r'H:\Unfilterd\tools\sb_docs.html','w',encoding='utf-8').write(s)
links=sorted(set(re.findall(r'href="([^"]+)"',s)))
for l in links:
    if 'docs' in l or 'api' in l.lower(): print(l)
