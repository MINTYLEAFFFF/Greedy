import sqlite3, sys

db = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\OG-Ai\AppData\Local\Volt\state.db"
con = sqlite3.connect(db)
cur = con.cursor()
cur.execute("SELECT name, sql FROM sqlite_master WHERE type IN ('table','view')")
for name, sql in cur.fetchall():
    print("=" * 20, name)
    print(sql)
    try:
        cur.execute(f"SELECT COUNT(*) FROM '{name}'")
        print("rows:", cur.fetchone()[0])
        cur.execute(f"SELECT * FROM '{name}' LIMIT 10")
        print([d[0] for d in cur.description])
        for row in cur.fetchall():
            print(row)
    except Exception as e:
        print("err:", e)
con.close()
