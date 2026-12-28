import type {
  Hop,
  ResolverPlugin,
  ResolverResult,
  ResolveContext,
} from './types'
import { ssrfSafe } from '../ssrf'
import { mapUrlToService, resolveViaZapi } from '../bypass/zapi'

/**
 * Bypass resolver plugin.
 *
 * When `ctx.bypass` is true and the URL matches a known shortener/ad-gate
 * domain, this plugin calls Zapi's browser-based bypass API to retrieve the
 * real destination URL without requiring the user to click through ads,
 * timers, or key systems.
 *
 * If Zapi is not configured (no ZAPI_API_KEY) or the URL doesn't match a
 * known service, this plugin returns needsManualStep so the caller can
 * present the raw chain to the user.
 */

const BYPASSABLE_HOSTS = [
  /linkvertise\.com$/,
  /linkvertise\.net$/,
  /link-to\.net$/,
  /link-hub\.net$/,
  /link-target\.org$/,
  /link-target\.net$/,
  /link-center\.net$/,
  /direct-link\.net$/,
  /safelinku\.com$/,
  /move2link\.com$/,
  /sub4unlock\.com$/,
  /platoboost\.com$/,
]

const bypassResolver: ResolverPlugin = {
  id: 'bypass',
  label: 'Bypass',
  category: 'key_system',

  async canHandle(url: string, ctx: ResolveContext): Promise<boolean> {
    // Only attempt bypass when explicitly requested
    if (!ctx.bypass) {
      return false
    }

    try {
      const hostname = new URL(url).hostname.toLowerCase()
      return BYPASSABLE_HOSTS.some((re) => re.test(hostname))
    } catch {
      return false
    }
  },

  async resolve(url: string, ctx: ResolveContext): Promise<ResolverResult> {
    const service = mapUrlToService(url)
    if (!service) {
      return {
        finalUrl: null,
        hops: 0,
        chain: [],
        provider: { id: 'bypass', label: 'Bypass', category: 'key_system' },
        safety: { verdict: 'unchecked', signals: [] },
        needsManualStep: true,
        confidence: 0,
      }
    }

    const result = await resolveViaZapi(service, url)

    if (result.finalUrl) {
      return {
        finalUrl: result.finalUrl,
        hops: 1,
        chain: [
          {
            url,
            status: 200,
            method: 'GET',
            durationMs: 0,
          },
        ],
        provider: {
          id: `bypass-${service}`,
          label: service.charAt(0).toUpperCase() + service.slice(1),
          category: 'key_system',
        },
        safety: { verdict: 'clean', signals: result.signals },
        needsManualStep: false,
        confidence: result.confidence,
      }
    }

    return {
      finalUrl: null,
      hops: 0,
      chain: [],
      provider: { id: 'bypass', label: 'Bypass', category: 'key_system' },
      safety: { verdict: 'unchecked', signals: result.signals },
      needsManualStep: true,
      confidence: 0,
    }
  },
}

export { bypassResolver }
