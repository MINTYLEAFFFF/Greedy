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
 * If a bypass service returns another shortener URL, we recursively resolve
 * that too (up to MAX_RECURSION depth), creating a true bypass chain.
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
  /bypass\.city$/,
  /bypasslinks\.com$/,
]

const MAX_RECURSION = 5

async function resolveWithDepth(
  url: string,
  ctx: ResolveContext,
  depth: number
): Promise<ResolverResult> {
  // Base case: max recursion reached
  if (depth >= MAX_RECURSION) {
    return {
      finalUrl: null,
      hops: 0,
      chain: [],
      provider: { id: 'bypass', label: 'Bypass', category: 'key_system' },
      safety: { verdict: 'unchecked', signals: ['max-recursion-reached'] },
      needsManualStep: true,
      confidence: 0,
    }
  }

  // Try multiple bypass services in sequence
  const result = await resolveViaMultipleBypass(url)

  if (
    result.finalUrl &&
    result.finalUrl !== url &&
    !isSameDomainBypass(url, result.finalUrl)
  ) {
    // Check if the resolved URL is itself another shortener/gate domain
    const targetHostname = new URL(result.finalUrl).hostname.toLowerCase()
    const isAnotherGate = BYPASSABLE_HOSTS.some((re) => re.test(targetHostname))

    if (isAnotherGate) {
      // Recursively resolve the destination URL
      const deeperResult = await resolveWithDepth(
        result.finalUrl,
        ctx,
        depth + 1
      )

      if (deeperResult.finalUrl && deeperResult.finalUrl !== result.finalUrl) {
        // Deeper resolution succeeded - chain the results
        return {
          finalUrl: deeperResult.finalUrl,
          hops: 1 + deeperResult.hops,
          chain: [
            {
              url,
              status: 200,
              method: 'GET',
              durationMs: 0,
            },
            ...deeperResult.chain.map((h) => ({
              ...h,
              url: h.url === result.finalUrl ? result.finalUrl : h.url,
            })),
          ],
          provider: {
            id: `bypass-${result.service}-${deeperResult.provider.id}`,
            label: `${result.service} → ${deeperResult.provider.label}`,
            category: 'key_system',
          },
          safety: {
            verdict: 'clean',
            signals: [
              ...result.signals,
              ...deeperResult.safety.signals,
            ],
          },
          needsManualStep: false,
          confidence: Math.min(result.confidence, deeperResult.confidence),
        }
      }
    }

    // Final URL is not another gate, or deeper resolution failed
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
}

/**
 * Reject bypass results that point back to the input's own domain.
 *
 * A stealth browser scraping an ad-gate page may return the gate's own logo,
 * stylesheet, or other asset URL instead of the real destination (e.g.
 * Linkvertise's logo on linkvertise.com). Those are not valid bypasses.
 */
function isSameDomainBypass(inputUrl: string, finalUrl: string): boolean {
  try {
    const targetHostname = new URL(finalUrl).hostname.toLowerCase()
    const inputHostname = new URL(inputUrl).hostname.toLowerCase()
    return (
      targetHostname === inputHostname ||
      targetHostname.endsWith('.' + inputHostname)
    )
  } catch {
    return false
  }
}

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
    return resolveWithDepth(url, ctx, 0)
  },
}

export { bypassResolver }
