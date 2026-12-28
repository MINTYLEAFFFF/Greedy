import { ResolverPlugin, ResolverResult, ResolveContext } from './types'
import { httpRedirectResolver } from './httpRedirect'
import { bypassResolver } from './bypass'
import { metaRefreshResolver } from './metaRefresh'
import { providerHintsResolver } from './providerHints'

// Pipeline order:
// 1. bypass — auto-detects shortener/ad-gate domains, chains multiple bypass
//    APIs (Zapi → BypassAPI → URLVanish → ReefAPI) with failover between them
// 2. httpRedirect — walk HTTP redirects (max 6 hops)
// 3. metaRefresh — check HTML <meta refresh> / canonical
// 4. providerHints — classify unknown providers as fallback
export const plugins: ResolverPlugin[] = [
  bypassResolver,
  httpRedirectResolver,
  metaRefreshResolver,
  providerHintsResolver,
]

const MIN_CONFIDENCE = 0.5

export async function resolve(url: string, ctx: ResolveContext): Promise<ResolverResult> {
  let best: ResolverResult | null = null

  for (const plugin of plugins) {
    let canHandle = false
    try {
      canHandle = await plugin.canHandle(url, ctx)
    } catch {
      canHandle = false
    }

    if (!canHandle) continue

    let result: ResolverResult
    try {
      result = await plugin.resolve(url, ctx)
    } catch {
      continue
    }

    // If a plugin successfully resolved (not needs_manual_step), return it immediately
    if (!result.needsManualStep && result.confidence >= MIN_CONFIDENCE) {
      return result
    }

    // Track the best non-success result for fallback
    if (!best || result.confidence > best.confidence) {
      best = result
    }
  }

  if (best) return best

  return {
    finalUrl: null,
    hops: 0,
    chain: [],
    provider: { id: 'none', label: 'No Resolver', category: 'unknown' },
    safety: { verdict: 'unchecked', signals: [] },
    needsManualStep: true,
    confidence: 0,
  }
}
