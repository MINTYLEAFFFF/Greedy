import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { resolve as runResolver } from '@/lib/resolvers/registry'
import { checkSafety } from '@/lib/safety'
import { checkRateLimit, hashIp } from '@/lib/rateLimit'
import { initDb, getDb, safeExecute } from '@/lib/db'

const batchSchema = z.object({
  urls: z.array(z.string().url()).max(10),
  forceRefresh: z.boolean().optional().default(false),
  bypass: z.boolean().optional().default(false),
})

const CONCURRENCY_CAP = 3

export const dynamic = 'force-dynamic'

async function bootstrap() {
  try {
    await initDb()
  } catch {
    // ignore
  }
}

export async function POST(request: NextRequest) {
  await bootstrap()
  await initDb()

  let body: { urls?: string[]; forceRefresh?: boolean; bypass?: boolean }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid JSON body' }, { status: 400 })
  }

  const parsed = batchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const ip = request.ip ?? request.headers.get('x-forwarded-for') ?? 'unknown'
  const ipHash = hashIp(ip)

  const rateLimit = await checkRateLimit(ipHash)
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'rate_limit_exceeded', resetAt: rateLimit.resetAt },
      { status: 429 }
    )
  }

  const { urls, forceRefresh, bypass } = parsed.data
  const startTime = Date.now()

  // Process with concurrency cap
  const results: any[] = []

  for (let i = 0; i < urls.length; i += CONCURRENCY_CAP) {
    const batch = urls.slice(i, i + CONCURRENCY_CAP)
    const batchResults = await Promise.all(
      batch.map(async (url) => {
        const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`

        try {
          const result = await runResolver(url, {
            forceRefresh,
            bypass,
            signal: AbortSignal.timeout(30000),
          })

          const safety = result.finalUrl ? await checkSafety(result.finalUrl) : result.safety

          return {
            requestId,
            url,
            status: result.needsManualStep ? 'needs_manual_step' : 'resolved',
            inputUrl: url,
            finalUrl: result.finalUrl ?? null,
            hops: result.hops,
            chain: result.chain,
            provider: result.provider,
            safety,
            cached: false,
            ttlSeconds: 900,
            latencyMs: Date.now() - startTime,
          }
        } catch (err) {
          return {
            requestId,
            url,
            status: 'error',
            inputUrl: url,
            finalUrl: null,
            hops: 0,
            chain: [],
            provider: { id: 'error', label: 'Resolver Error', category: 'unknown' as const },
            safety: { verdict: 'unchecked', signals: [] },
            cached: false,
            ttlSeconds: 0,
            latencyMs: Date.now() - startTime,
            error: err instanceof Error ? err.message : 'unknown_error',
          }
        }
      })
    )

    results.push(...batchResults)
  }

  // Write history
  try {
    const db = getDb()
    for (const r of results) {
      await safeExecute(
        db,
        `INSERT INTO lookup_history (id, input_url, final_url, provider, status, ip_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [r.requestId, r.url, r.finalUrl, r.provider.id, r.status, ipHash, Date.now()]
      )
    }
  } catch {
    // ignore
  }

  return NextResponse.json({ results, totalLatencyMs: Date.now() - startTime })
}
