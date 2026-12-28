import type { Hop, ResolverPlugin, ResolverResult, ResolveContext, ResolveStatus } from './types'
import { ssrfSafe } from '../ssrf'

const MAX_HOPS = 6
const TOTAL_TIMEOUT_MS = 25000

// Known key system / ad gate hostnames — when bypass is requested,
// httpRedirect stops here and lets keyBypass take over.
const KEY_SYSTEM_HOSTS = [
  /linkvertise\.com/,
  /linkvertise\.net/,
  /work\.ink/,
  /lootlabs\.gg/,
  /lockr\.io/,
  /rekonise\.com/,
  /admaven\.com/,
  /admaven\.net/,
  /shortfly\.com/,
  /sub2unlock\.com/,
  /sub4unlock\.com/,
  /boostellar\.com/,
  /platoboost/,
  /codex/,
  /hydrogen/,
  /trigon/,
  /pandadevelopment/,
]

interface HopResult {
  url: string
  status: number
  method: string
  durationMs: number
  location: string | null
}

const httpRedirectResolver: ResolverPlugin = {
  id: 'http-redirect',
  label: 'HTTP Redirect Chain',
  category: 'direct',

  async canHandle(url: string): Promise<boolean> {
    try {
      const result = await ssrfSafe(url)
      return result.ok
    } catch {
      return false
    }
  },

  async resolve(url: string, ctx: ResolveContext): Promise<ResolverResult> {
    const chain: Hop[] = []
    let currentUrl = url
    const startTime = Date.now()

    while (Date.now() - startTime < TOTAL_TIMEOUT_MS && chain.length < MAX_HOPS) {
      if (ctx.signal.aborted) {
        throw new Error('aborted')
      }

      const ssrf = await ssrfSafe(currentUrl)
      if (!ssrf.ok) {
        return makeResult(chain, currentUrl, 'blocked')
      }

      const hop = await walkHop(currentUrl, ctx.signal)
      chain.push(hop)

      if (hop.status >= 300 && hop.status < 400 && hop.location) {
        currentUrl = hop.location
        continue
      }

      // Got a 2xx (or non-redirect). If bypass is requested and this looks
      // like a key system gate page, stop and let keyBypass handle it.
      // Return null for finalUrl so the pipeline knows we haven't resolved yet.
      if (ctx.bypass && hop.status >= 200 && hop.status < 300 && isKeySystemHost(hop.url)) {
        return makeResult(chain, null, 'needs_manual_step')
      }

      return makeResult(chain, hop.url, 'resolved')
    }

    return makeResult(
      chain,
      currentUrl,
      chain.length >= MAX_HOPS ? 'needs_manual_step' : 'resolved'
    )
  },
}

function makeResult(
  chain: Hop[],
  finalUrl: string | null,
  status: ResolveStatus
): ResolverResult {
  return {
    finalUrl,
    hops: chain.length,
    chain,
    provider: { id: 'http-redirect', label: 'HTTP Redirect Chain', category: 'direct' },
    safety: { verdict: 'unchecked', signals: [] },
    needsManualStep: status === 'needs_manual_step',
    confidence: chain.length > 0 ? 0.9 : 0.1,
  }
}

async function walkHop(url: string, signal: AbortSignal): Promise<HopResult> {
  const start = Date.now()
  let status = 0
  let method = 'HEAD'
  let location: string | null = null
  let finalUrl = url

  try {
    const headRes = await fetch(url, {
      method: 'HEAD',
      signal,
      redirect: 'manual',
      headers: { 'User-Agent': 'LinkForge-Resolver/1.0' },
    })

    status = headRes.status
    finalUrl = headRes.url
    location = headRes.headers.get('location') || null

    if (status === 405 || status === 501) {
      method = 'GET'
      const getRes = await fetch(url, {
        method: 'GET',
        signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'LinkForge-Resolver/1.0',
          Range: 'bytes=0-0',
        },
      })
      status = getRes.status
      finalUrl = getRes.url
      location = getRes.headers.get('location') || null
    }
  } catch {
    method = 'GET'
    try {
      const getRes = await fetch(url, {
        method: 'GET',
        signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'LinkForge-Resolver/1.0',
          Range: 'bytes=0-0',
        },
      })
      status = getRes.status
      finalUrl = getRes.url
      location = getRes.headers.get('location') || null
    } catch {
      status = 0
    }
  }

  return { url: finalUrl, status, method, durationMs: Date.now() - start, location }
}

function isKeySystemHost(urlString: string): boolean {
  try {
    const hostname = new URL(urlString).hostname
    return KEY_SYSTEM_HOSTS.some((re) => re.test(hostname))
  } catch {
    return false
  }
}

export { httpRedirectResolver }
