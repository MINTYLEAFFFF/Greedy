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
 * Auto-detects when a URL is from a known shortener/ad-gate domain
 * (Linkvertise, Work.ink, LootLabs, Lockr, etc.) and attempts to bypass
 * it using Zapi's browser-based bypass APIs.
 *
 * Chains multiple Zapi bypass services in sequence until one returns a
 * different final URL. Falls back to needsManualStep if all fail.
 *
 * Required env var: ZAPI_API_KEY (600 free calls/month on Zapi)
 */

// Known shortener/ad-gate/key-system hostnames that trigger bypass
const BYPASSABLE_HOSTS = [
  /linkvertise\.com$/,
  /linkvertise\.net$/,
  /link-to\.net$/,
  /link-hub\.net$/,
  /link-target\.org$/,
  /link-target\.net$/,
  /link-center\.net$/,
  /direct-link\.net$/,
  /work\.ink$/,
  /workink\.com$/,
  /lootlabs\.gg$/,
  /lockr\.io$/,
  /rekonise\.com$/,
  /admaven\.com$/,
  /admaven\.net$/,
  /shortfly\.com$/,
  /sub2unlock\.com$/,
  /sub4unlock\.com$/,
  /boostellar\.com$/,
  /platoboost\.com$/,
]

// Zapi bypass services to try in sequence.
// Order matters: try the most likely match first, then fallbacks.
const ZAPI_SERVICES = [
  'linkvertise',
  'safelinku',
  'move2link',
  'sub4unlock',
  'platoboost',
  // Additional fallback services that may work for various link types
  'yandex',
  'tpi-li',
  'yasir252',
]

// Maximum number of Zapi API calls per resolution to conserve quota
const MAX_BYPASS_ATTEMPTS = 4

const bypassResolver: ResolverPlugin = {
  id: 'bypass',
  label: 'Bypass',
  category: 'key_system',

  async canHandle(url: string, ctx: ResolveContext): Promise<boolean> {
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

    // Build ordered list: matching service first, then fallbacks
    const servicesToTry: string[] = []
    if (service) servicesToTry.push(service)
    for (const s of ZAPI_SERVICES) {
      if (s !== service && servicesToTry.length < MAX_BYPASS_ATTEMPTS) {
        servicesToTry.push(s)
      }
    }

    let lastError: string | null = null

    for (const svc of servicesToTry) {
      const result = await resolveViaZapi(svc, url)

      // If we got a different final URL, bypass succeeded
      if (result.finalUrl && result.finalUrl !== url) {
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
            id: `bypass-${svc}`,
            label: svc.charAt(0).toUpperCase() + svc.slice(1),
            category: 'key_system',
          },
          safety: { verdict: 'clean', signals: result.signals },
          needsManualStep: false,
          confidence: result.confidence,
        }
      }

      lastError = result.signals.join(', ')
    }

    // All bypass attempts failed
    return {
      finalUrl: null,
      hops: 0,
      chain: [],
      provider: { id: 'bypass', label: 'Bypass', category: 'key_system' },
      safety: { verdict: 'unchecked', signals: lastError ? [lastError] : [] },
      needsManualStep: true,
      confidence: 0,
    }
  },
}

export { bypassResolver }
