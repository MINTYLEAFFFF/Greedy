import { ResolverPlugin, ResolverResult, ResolveContext } from './types'
import { httpRedirectResolver } from './httpRedirect'
import { metaRefreshResolver } from './metaRefresh'
import { providerHintsResolver } from './providerHints'

export const plugins: ResolverPlugin[] = [httpRedirectResolver, metaRefreshResolver, providerHintsResolver]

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

    if (result.confidence >= MIN_CONFIDENCE) {
      return result
    }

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
