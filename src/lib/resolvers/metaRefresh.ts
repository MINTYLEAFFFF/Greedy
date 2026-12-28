import type { Hop, ResolverPlugin, ResolverResult, ResolveContext } from './types'
import { ssrfSafe } from '../ssrf'

const MAX_READ_BYTES = 64 * 1024
const FETCH_TIMEOUT_MS = 10000

const META_REFRESH_REGEX = /<meta[^>]*http-equiv=["']refresh["'][^>]*content=["']([^"']*)["'][^>]*>/i
const CANONICAL_REGEX = /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i
const JS_LOCATION_REGEX = /(?:window\.|location\.)(?:href|replace|assign)\s*=\s*["']([^"']+)["']/i

const metaRefreshResolver: ResolverPlugin = {
  id: 'meta-refresh',
  label: 'Meta / JS Redirect Inspector',
  category: 'ad_gate',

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

    while (Date.now() - startTime < FETCH_TIMEOUT_MS && chain.length < 3) {
      if (ctx.signal.aborted) {
        throw new Error('aborted')
      }

      const ssrf = await ssrfSafe(currentUrl)
      if (!ssrf.ok) {
        return makeResult(chain, currentUrl, 'blocked')
      }

      let html: string
      try {
        const res = await fetch(currentUrl, {
          signal: ctx.signal,
          redirect: 'manual',
          headers: {
            'User-Agent': 'LinkForge-Resolver/1.0',
            Range: `bytes=0-${MAX_READ_BYTES - 1}`,
          },
        })

        if (!res.ok && res.status !== 200 && res.status !== 206) {
          return makeResult(chain, currentUrl, 'unsupported')
        }

        html = await res.text()
      } catch {
        return makeResult(chain, currentUrl, 'unsupported')
      }

      const metaRefresh = extractMetaRefresh(html)
      if (metaRefresh) {
        const target = resolveUrl(currentUrl, metaRefresh)
        if (target) {
          chain.push({
            url: currentUrl,
            status: 200,
            method: 'GET',
            durationMs: Date.now() - startTime,
          })
          return makeResult(chain, target, 'resolved')
        }
      }

      const canonical = extractCanonical(html)
      if (canonical && canonical !== currentUrl) {
        const target = resolveUrl(currentUrl, canonical)
        if (target) {
          chain.push({
            url: currentUrl,
            status: 200,
            method: 'GET',
            durationMs: Date.now() - startTime,
          })
          return makeResult(chain, target, 'resolved')
        }
      }

      const jsRedirect = extractJsRedirect(html)
      if (jsRedirect) {
        // Report it as a detected hint, not followed (never executes untrusted JS)
        return makeResult(
          chain,
          currentUrl,
          'needs_manual_step'
        )
      }

      // No redirect found in HTML
      return makeResult(chain, currentUrl, 'unsupported')
    }

    return makeResult(chain, currentUrl, 'needs_manual_step')
  },
}

function extractMetaRefresh(html: string): string | null {
  const match = html.match(META_REFRESH_REGEX)
  if (!match) return null

  const content = match[1]
  // content format: "5;url=https://example.com/" or "https://example.com/"
  const parts = content.split(';')
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.toLowerCase().startsWith('url=')) {
      return trimmed.slice(4).trim()
    }
  }

  // If no url= prefix, the whole content might be a URL
  if (/^https?:\/\//i.test(content)) {
    return content
  }

  return null
}

function extractCanonical(html: string): string | null {
  const match = html.match(CANONICAL_REGEX)
  return match ? match[1] : null
}

function extractJsRedirect(html: string): string | null {
  const match = html.match(JS_LOCATION_REGEX)
  return match ? match[1] : null
}

function resolveUrl(base: string, target: string): string | null {
  try {
    return new URL(target, base).toString()
  } catch {
    return null
  }
}

function makeResult(
  chain: Hop[],
  finalUrl: string | null,
  status: 'resolved' | 'needs_manual_step' | 'unsupported' | 'blocked'
): ResolverResult {
  return {
    finalUrl,
    hops: chain.length,
    chain,
    provider: { id: 'meta-refresh', label: 'Meta / JS Redirect Inspector', category: 'ad_gate' },
    safety: { verdict: 'unchecked', signals: [] },
    needsManualStep: status === 'needs_manual_step',
    confidence: chain.length > 0 ? 0.6 : 0.3,
  }
}

export { metaRefreshResolver }
