import re
for n in ['home', 'exec']:
    s = open(r'H:\Unfilterd\tools\sb_%s.html' % n, encoding='utf-8', errors='replace').read()
    print('==', n, '==')
    for kw in ['api', 'script', '__NEXT_DATA__', '_next/static', 'Infinite Yield', 'game', 'verified']:
        print(kw, s.lower().count(kw.lower()))
    # print context around first 'api'
    i = s.lower().find('api')
    print('api ctx:', repr(s[max(0,i-120):i+200]) if i>=0 else '')
    j = s.lower().find('__next_data__')
    print('next ctx:', repr(s[j:j+200]) if j>=0 else '')
