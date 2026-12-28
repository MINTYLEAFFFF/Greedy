import { createClient } from '@libsql/client'

let turso: ReturnType<typeof createClient> | null = null

export function getDb() {
  if (!turso) {
    const url = process.env.TURSO_DATABASE_URL
    const authToken = process.env.TURSO_AUTH_TOKEN

    if (!url) {
      throw new Error('TURSO_DATABASE_URL is not set')
    }

    turso = createClient({ url, authToken })
  }

  return turso
}

export async function safeExecute(db: ReturnType<typeof getDb>, sql: string, args?: Array<string | number | null>) {
  try {
    const stmt: { sql: string; args?: Array<string | number | null> } = { sql }
    if (args && args.length > 0) {
      stmt.args = args
    }
    return await db.execute(stmt)
  } catch (err) {
    console.error('DB execute error:', err)
    return { rows: [] }
  }
}

export async function initDb() {
  const db = getDb()

  await safeExecute(db, `
    CREATE TABLE IF NOT EXISTS lookup_history (
      id TEXT PRIMARY KEY,
      input_url TEXT NOT NULL,
      final_url TEXT,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `)

  await safeExecute(db, `
    CREATE TABLE IF NOT EXISTS cache_entries (
      cache_key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      hit_count INTEGER DEFAULT 0
    )
  `)

  await safeExecute(db, `
    CREATE TABLE IF NOT EXISTS rate_limit_windows (
      identifier TEXT NOT NULL,
      window_start INTEGER NOT NULL,
      count INTEGER DEFAULT 0,
      PRIMARY KEY (identifier, window_start)
    )
  `)

  await safeExecute(db, `
    CREATE TABLE IF NOT EXISTS cache_metrics (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL
    )
  `)

  await safeExecute(db, `INSERT OR IGNORE INTO cache_metrics (key, value) VALUES ('hits', 0)`)
  await safeExecute(db, `INSERT OR IGNORE INTO cache_metrics (key, value) VALUES ('misses', 0)`)
  await safeExecute(db, `INSERT OR IGNORE INTO cache_metrics (key, value) VALUES ('stale_serves', 0)`)
}
