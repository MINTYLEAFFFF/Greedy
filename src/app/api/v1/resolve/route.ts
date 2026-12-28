import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { resolve as runResolver } from '@/lib/resolvers/registry'
import { checkSafety } from '@/lib/safety'
import { getCache, setCache } from '@/lib/cache'
import { checkRateLimit, hashIp } from '@/lib/rateLimit'
import { initDb, getDb, safeExecute } from '@/lib/db'

const resolveSchema = z.object({
  url: z.string().url(),
  forceRefresh: z.boolean().optional().default(false),
  bypass: z.boolean().optional().default(false),
})

export const dynamic = 'force-dynamic'

async function bootstrap() {
  try {
    await initDb()
  } catch {
    // DB may not be configured yet; proceed with in-memory fallbacks
  }
}

export async function GET(request: NextRequest) {
  await bootstrap()

  const { searchParams } = new URL(request.url)
  const url = searchParams.get('url')
  const forceRefresh = searchParams.get('forceRefresh') === 'true'
  const bypass = searchParams.get('bypass') === 'true'

  if (!url) {
    return NextResponse.json({ error: 'url query parameter is required' }, { status: 400 })
  }

  return handleResolve(url, forceRefresh, bypass, request)
}

export async function POST(request: NextRequest) {
  await bootstrap()

  let body: { url?: string; forceRefresh?: boolean; bypass?: boolean }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid JSON body' }, { status: 400 })
  }

  const parsed = resolveSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  return handleResolve(parsed.data.url, parsed.data.forceRefresh, parsed.data.bypass, request)
}

async function handleResolve(inputUrl: string, forceRefresh: boolean, bypass: boolean, request: NextRequest) {
  await initDb()
  const startTime = Date.now()
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`

  const ip = request.ip ?? request.headers.get('x-forwarded-for') ?? 'unknown'
  const ipHash = hashIp(ip)

  // Rate limit
  const rateLimit = await checkRateLimit(ipHash)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'rate_limit_exceeded', resetAt: rateLimit.resetAt },
      { status: 429 }
    )
  }

  const cacheKey = `resolve:${Buffer.from(inputUrl).toString('base64')}`
  const force = forceRefresh

  // Cache lookup
  let cached = false
  let cachedValue: string | null = null
  if (!force) {
    const entry = await getCache<string>(cacheKey)
    if (entry) {
      cached = true
      cachedValue = entry.value
    }
  }

  if (cached && cachedValue) {
    const parsed = JSON.parse(cachedValue)
    return NextResponse.json({ ...parsed, requestId, cached: true, latencyMs: Date.now() - startTime })
  }

  // Run resolver
  let result
  try {
    result = await runResolver(inputUrl, {
      forceRefresh: force,
      bypass,
      signal: AbortSignal.timeout(30000),
    })
  } catch (err) {
    return NextResponse.json(
      {
        requestId,
        status: 'error',
        inputUrl,
        finalUrl: null,
        hops: 0,
        chain: [],
        provider: { id: 'error', label: 'Resolver Error', category: 'unknown' },
        safety: { verdict: 'unchecked', signals: [] },
        cached: false,
        ttlSeconds: 0,
        latencyMs: Date.now() - startTime,
        error: err instanceof Error ? err.message : 'unknown_error',
      },
      { status: 502 }
    )
  }

  // Safety check on final URL
  const safety = result.finalUrl ? await checkSafety(result.finalUrl) : result.safety

  const ttlSeconds = 900

  const response = {
    requestId,
    status: result.needsManualStep ? 'needs_manual_step' : 'resolved',
    inputUrl,
    finalUrl: result.finalUrl ?? null,
    hops: result.hops,
    chain: result.chain,
    provider: result.provider,
    safety,
    cached: false,
    ttlSeconds,
    latencyMs: Date.now() - startTime,
  }

  // Write to cache
  try {
    await setCache(cacheKey, JSON.stringify(response), ttlSeconds)
  } catch {
    // ignore cache write failures
  }

  // Write to history
  try {
    const db = getDb()
    await safeExecute(
      db,
      `INSERT INTO lookup_history (id, input_url, final_url, provider, status, ip_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [requestId, inputUrl, result.finalUrl ?? null, result.provider.id, response.status, ipHash, Date.now()]
    )
  } catch (err) {
    console.error('History write error:', err)
  }

  return NextResponse.json(response)
}
