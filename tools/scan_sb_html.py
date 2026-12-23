import re
for n in ['home', 'exec']:
    s = open(r'H:\Unfilterd\tools\sb_%s.html' % n, encoding='utf-8', errors='replace').read()
    print('==', n, 'len', len(s), '==')
    for pat in [r'/api/[A-Za-z0-9_/?=&.%-]+', r'https?://[^"\'\s]+api[^"\'\s]*', r'fetch\([^)]{0,200}', r'axios[^;]{0,150}']:
        hits = sorted(set(re.findall(pat, s, re.I)))
        print('pat', pat, 'hits', len(hits))
        for h in hits[:15]:
            print('  ', h[:180])
