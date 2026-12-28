import { NextResponse } from 'next/server'
import { getDb, initDb, safeExecute } from '@/lib/db'
import { getMetrics } from '@/lib/cache'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await initDb()
    const db = getDb()

    const [{ rows: historyRows }] = await Promise.all([
      safeExecute(db, 'SELECT COUNT(*) as count FROM lookup_history', []),
      getMetrics(),
    ])

    const totalLookups = Number(historyRows[0]?.count ?? 0)

    const [{ rows: providerRows }] = await Promise.all([
      safeExecute(db, `SELECT provider as id, COUNT(*) as count FROM lookup_history GROUP BY provider`, []),
    ])

    const [{ rows: statusRows }] = await Promise.all([
      safeExecute(db, `SELECT status, COUNT(*) as count FROM lookup_history GROUP BY status`, []),
    ])

    const [{ rows: recentRows }] = await Promise.all([
      safeExecute(
        db,
        `SELECT id, input_url, final_url, provider, status, created_at
         FROM lookup_history
         ORDER BY created_at DESC
         LIMIT 50`,
        []
      ),
    ])

    const { hits, misses, staleServes } = await getMetrics()
    const totalCacheRequests = hits + misses
    const hitRate = totalCacheRequests > 0 ? (hits / totalCacheRequests) * 100 : 0

    return NextResponse.json({
      cacheHitRate: Math.round(hitRate * 100) / 100,
      totalLookups,
      providerBreakdown: providerRows.map((r: any) => ({ id: r.id, count: Number(r.count) })),
      statusBreakdown: statusRows.map((r: any) => ({ status: r.status, count: Number(r.count) })),
      safetyVerdicts: { unchecked: totalLookups },
      cacheMetrics: { hits, misses, staleServes },
      recentLookups: recentRows.map((r: any) => ({
        id: r.id,
        inputUrl: r.input_url,
        finalUrl: r.final_url,
        provider: r.provider,
        status: r.status,
        createdAt: r.created_at,
      })),
    })
  } catch (err) {
    console.error('Stats error:', err)
    return NextResponse.json({
      cacheHitRate: 0,
      totalLookups: 0,
      providerBreakdown: [],
      statusBreakdown: [],
      safetyVerdicts: { unchecked: 0 },
      cacheMetrics: { hits: 0, misses: 0, staleServes: 0 },
      recentLookups: [],
      error: err instanceof Error ? err.message : 'unknown',
    }, { status: 500 })
  }
}
