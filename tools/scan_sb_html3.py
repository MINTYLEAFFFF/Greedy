import re
s = open(r'H:\Unfilterd\tools\sb_home.html', encoding='utf-8', errors='replace').read()
for m in re.finditer(r'\bapi\b', s, re.I):
    print('---', repr(s[max(0,m.start()-160):m.start()+160]))
print('=== script srcs ===')
for src in re.findall(r'<script[^>]+src="([^"]+)"', s):
    print(src)
