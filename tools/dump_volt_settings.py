import sqlite3, json

c = sqlite3.connect(r'C:\Users\OG-Ai\AppData\Local\Volt\state.db')
v = c.execute("select value from state_documents where name='client-settings'").fetchone()[0]
d = json.loads(v)
print(json.dumps(d, indent=1))