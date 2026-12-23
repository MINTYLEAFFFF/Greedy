import json, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
p = r'C:\Users\OG-Ai\AppData\Local\Unfilterd\hub_cache.json'
d = json.load(open(p, encoding='utf-8'))
print('count', len(d))
for s in d[:5]:
    print('-', s['title'][:60], '|', s['game'], '| verified', s['verified'], '| key', s['key'], '| src', len(s['source']))
