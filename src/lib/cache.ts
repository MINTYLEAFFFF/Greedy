import { getDb, safeExecute } from './db'

const SWR_GRACE_SECONDS = 60

export interface CacheEntry<T = string> {
  value: T
  stale: boolean
  hitCount: number
}

const memoryCache = new Map<string, { value: string; expiresAt: number }>()

export async function getCache<T = string>(key: string): Promise<CacheEntry<T> | null> {
  const now = Date.now()
  const mem = memoryCache.get(key)

  if (mem && mem.expiresAt > now) {
    return { value: mem.value as unknown as T, stale: false, hitCount: 1 }
  }

  try {
    const db = getDb()
    const { rows } = await safeExecute(
      db,
      'SELECT value, expires_at, hit_count FROM cache_entries WHERE cache_key = ?',
      [key]
    )

    if (rows.length === 0) {
      await incrementMetric(db, 'misses')
      return null
    }

    const row = rows[0]
    const expiresAt = Number(row.expires_at)
    const hitCount = (Number(row.hit_count) || 0) + 1
    const isExpired = now > expiresAt
    const isStale = now > expiresAt && now < expiresAt + SWR_GRACE_SECONDS * 1000

    await safeExecute(db, 'UPDATE cache_entries SET hit_count = ? WHERE cache_key = ?', [hitCount, key])

    if (isExpired && !isStale) {
      await incrementMetric(db, 'misses')
      return null
    }

    if (isStale) {
      await incrementMetric(db, 'stale_serves')
    } else {
      await incrementMetric(db, 'hits')
    }

    memoryCache.set(key, { value: String(row.value), expiresAt })
    return { value: row.value as unknown as T, stale: isStale, hitCount }
  } catch {
    return null
  }
}

export async function setCache(key: string, value: string, ttlSeconds: number): Promise<void> {
  const now = Date.now()
  const expiresAt = now + ttlSeconds * 1000

  memoryCache.set(key, { value, expiresAt })

  try {
    const db = getDb()
    await safeExecute(
      db,
      `INSERT OR REPLACE INTO cache_entries (cache_key, value, expires_at, hit_count) VALUES (?, ?, ?, 0)`,
      [key, value, expiresAt]
    )
  } catch {
    // DB unavailable, memory-only cache still works
  }
}

export async function getMetrics(): Promise<{ hits: number; misses: number; staleServes: number }> {
  try {
    const db = getDb()
    const getMetric = async (key: string): Promise<number> => {
      const { rows } = await safeExecute(db, 'SELECT value FROM cache_metrics WHERE key = ?', [key])
      return rows.length > 0 ? Number(rows[0].value) : 0
    }

    return {
      hits: await getMetric('hits'),
      misses: await getMetric('misses'),
      staleServes: await getMetric('stale_serves'),
    }
  } catch {
    return { hits: 0, misses: 0, staleServes: 0 }
  }
}

async function incrementMetric(db: ReturnType<typeof getDb>, key: string): Promise<void> {
  try {
    // UPDATE first; if no rows affected, INSERT
    await safeExecute(db, `UPDATE cache_metrics SET value = value + 1 WHERE key = ?`, [key])
    const { rows } = await safeExecute(db, `SELECT COUNT(*) as cnt FROM cache_metrics WHERE key = ?`, [key])
    if (Number(rows[0]?.cnt ?? 0) === 0) {
      await safeExecute(db, `INSERT INTO cache_metrics (key, value) VALUES (?, 1)`, [key])
    }
  } catch {
    // ignore
  }
}

export function getMemoryCacheSnapshot(): { key: string; expiresAt: number }[] {
  return Array.from(memoryCache.entries()).map(([key, val]) => ({ key, expiresAt: val.expiresAt }))
}
