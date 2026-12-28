import { getDb, safeExecute } from './db'

const ANONYMOUS_LIMIT = 60 // requests per minute per IP
const WINDOW_MS = 60 * 1000

const memoryWindows = new Map<string, { start: number; count: number }>()

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: number
}

export async function checkRateLimit(identifier: string): Promise<RateLimitResult> {
  const now = Date.now()
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS
  const resetAt = windowStart + WINDOW_MS

  try {
    const db = getDb()
    const { rows } = await safeExecute(
      db,
      'SELECT count FROM rate_limit_windows WHERE identifier = ? AND window_start = ?',
      [identifier, windowStart]
    )

    const currentCount = rows.length > 0 ? Number(rows[0].count) : 0

    if (currentCount >= ANONYMOUS_LIMIT) {
      return { allowed: false, remaining: 0, resetAt }
    }

    if (rows.length > 0) {
      await safeExecute(
        db,
        'UPDATE rate_limit_windows SET count = count + 1 WHERE identifier = ? AND window_start = ?',
        [identifier, windowStart]
      )
    } else {
      await safeExecute(
        db,
        'INSERT INTO rate_limit_windows (identifier, window_start, count) VALUES (?, ?, 1)',
        [identifier, windowStart, 1]
      )
    }

    return { allowed: true, remaining: ANONYMOUS_LIMIT - currentCount - 1, resetAt }
  } catch {
    // Fallback to in-memory rate limiting
    const mem = memoryWindows.get(identifier)
    if (!mem || now > mem.start + WINDOW_MS) {
      memoryWindows.set(identifier, { start: now, count: 1 })
      return { allowed: true, remaining: ANONYMOUS_LIMIT - 1, resetAt: now + WINDOW_MS }
    }

    if (mem.count >= ANONYMOUS_LIMIT) {
      return { allowed: false, remaining: 0, resetAt: mem.start + WINDOW_MS }
    }

    mem.count++
    return { allowed: true, remaining: ANONYMOUS_LIMIT - mem.count, resetAt: mem.start + WINDOW_MS }
  }
}

export function hashIp(ip: string): string {
  let hash = 0
  for (let i = 0; i < ip.length; i++) {
    const char = ip.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  return `ip_${Math.abs(hash)}`
}
