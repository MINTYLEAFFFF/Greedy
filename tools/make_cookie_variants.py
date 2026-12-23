import os
base = r'H:\Unfilterd\tools\cookies_out'
cookie = open(os.path.join(base,'volt_cookies.txt')).read()
val = None
for line in cookie.splitlines():
    if '.ROBLOSECURITY' in line and '\t' in line:
        val = line.rsplit('\t',1)[-1].strip()
        break
assert val
open(os.path.join(base,'only_value.txt'),'w',newline='\n').write(val)
open(os.path.join(base,'name_eq.txt'),'w',newline='\n').write('.ROBLOSECURITY=' + val)
for line in cookie.splitlines():
    if '.ROBLOSECURITY' in line and '\t' in line:
        open(os.path.join(base,'only_sec.txt'),'w',newline='\n').write('# Netscape HTTP Cookie File\n'+line+'\n')
        break
print('ok', len(val))
