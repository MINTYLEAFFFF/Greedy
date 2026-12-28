import type {
  Hop,
  ResolverPlugin,
  ResolverResult,
  ResolveContext,
} from './types'
import { ssrfSafe } from '../ssrf'
import { resolveViaMultipleBypass } from '../bypass/multi'

/**
 * Bypass resolver plugin.
 *
 * Auto-detects when a URL is from a known shortener/ad-gate domain
 * (Linkvertise, Work.ink, LootLabs, Lockr, etc.) and attempts to bypass
 * it using a chain of free bypass APIs (Zapi, BypassAPI, URLVanish, ReefAPI).
 *
 * If all bypass services fail (out of credits, errors, etc.), the plugin
 * returns needsManualStep so the caller can present the raw chain to the user.
 *
 * Required env vars:
 *   ZAPI_API_KEY     - from https://zapi.ink (600 free/month)
 *   BYPASSAPI_KEY    - from https://bypassapi.com (25 free credits)
 *   REEFAPI_KEY      - from https://reefapi.com (1000 free credits)
 *   URLVANISH_API_KEY - from https://urlvanish.com (optional, works without key)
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
  /aylink\.co$/,
  /ay\.live$/,
  /cpmlink\.co$/,
  /cpmlink\.pro$/,
  /adf\.ly$/,
  /ouo\.io$/,
  /ouo\.press$/,
  /try2link\.com$/,
  /gplinks\.co$/,
  /gplinks\.in$/,
  /bit\.ly$/,
  /tinyurl\.com$/,
  /cutt\.ly$/,
  /shorte\.st$/,
]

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
    // Try multiple bypass services in sequence
    const result = await resolveViaMultipleBypass(url)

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
          id: `bypass-${result.service}`,
          label: result.service.charAt(0).toUpperCase() + result.service.slice(1),
          category: 'key_system',
        },
        safety: { verdict: 'clean', signals: result.signals },
        needsManualStep: false,
        confidence: result.confidence,
      }
    }

    // All bypass attempts failed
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
