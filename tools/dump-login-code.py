import re

d = open(r'H:\Unfilterd\UNI-extracted\_app\immutable\chunks\CUlVeTS2.js', 'rb').read()
txt = d.decode('utf-8', 'replace')

# find the Rit store + check() + login submit
i = txt.find('Rit={status:Cp')
if i < 0:
    i = txt.find('valid:()=>')
print('--- Rit store region ---')
print(txt[i - 200:i + 2600])
