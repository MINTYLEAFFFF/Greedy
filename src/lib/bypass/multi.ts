/**
 * Multi-service bypass resolver
 *
 * Chains multiple bypass API services in sequence. When one service runs out
 * of credits or fails, we automatically try the next. This gives us near-infinite
 * bypass capacity using only free tiers.
 *
 * Services:
 *   1. Zapi (api.zapi.ink) - 600 free Zap/month, browser-based bypass
 *   2. BypassAPI (bypassapi.com) - 25 free credits, real stealth browser
 *   3. URLVanish (urlvanish.com) - 100 req/hour anonymous, no key needed
 *   4. ReefAPI (reefapi.com) - 1000 free credits, URL redirect resolver
 *
 * Required env vars:
 *   ZAPI_API_KEY        - from https://zapi.ink
 *   BYPASSAPI_KEY       - from https://bypassapi.com (optional)
 *   REEFAPI_KEY         - from https://reefapi.com (optional)
 *   URLVANISH_API_KEY   - from https://urlvanish.com (optional, anonymous works without)
 */

export interface BypassResult {
  finalUrl: string | null
  service: string
  signals: string[]
  confidence: number
}

const ZAPI_BASE = 'https://api.zapi.ink/v1/bypass-tools'
const BYPASSAPI_BASE = 'https://bypassapi.com'
const URLVANISH_BASE = 'https://api.urlvanish.com'
const REEFAPI_BASE = 'https://api.reefapi.com'

// Set to true once Zapi returns 401/402 on any service — all Zapi services
// share the same API key, so further attempts would fail identically.
let zapiExhausted = false

// Zapi service names to try in sequence
const ZAPI_SERVICES = [
  'linkvertise',
  'linkvertise-bypass',
  'linkvertise-pro',
  'linkvertise-resolve',
  'linkvertise-unshorten',
  'linkvertise-bypass-pro',
  'linkvertise-resolve-pro',
  'linkvertise-unshorten-pro',
  'safelinku',
  'move2link',
  'sub4unlock',
  'platoboost',
  'rekonise',
  'lootlabs',
  'workink',
  'work.ink',
  'looplabs',
  'admave',
  'admave-bypass',
  'admave-resolve',
  'admave-unshorten',
  'keylink',
  'key-links',
  'keylink',
  'key-link',
  'shortenurl',
  'shorturl',
  // Common shorteners / ad gates not already covered above
  'adfly',
  'ouo',
  'bitly',
  'tinyurl',
  'shorte-st',
  'bcvc',
  'clicfly',
  'adshort',
  'earnshort',
  'bypass-city',
  'bypasslinks',
]

// URLVanish does not require an API key for anonymous use (100 req/hour)
// but accepts an optional key for higher limits
const URLVANISH_API_KEY = process.env.URLVANISH_API_KEY

/**
 * Try Zapi bypass with a specific service name.
 */
async function tryZapi(service: string, url: string): Promise<BypassResult | null> {
  const apiKey = process.env.ZAPI_API_KEY
  if (!apiKey) return null

  try {
    const targetUrl = encodeURIComponent(url)
    const endpoint = `${ZAPI_BASE}:${service}/resolve?url=${targetUrl}`
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(20000),
    })

    if (!res.ok) {
      // 402 = out of credits, 401 = bad key, 429 = rate limited
      if (res.status === 402 || res.status === 401 || res.status === 429) {
        if (res.status === 401 || res.status === 402) {
          zapiExhausted = true
        }
        return null // Skip to next service
      }
      return null
    }

    const data = (await res.json()) as any
    const finalUrl =
      data?.data?.url ??
      data?.finalUrl ??
      data?.url ??
      null

    if (finalUrl && finalUrl !== url) {
      return {
        finalUrl,
        service: `zapi:${service}`,
        signals: data?.data?.viaBrowser ? ['zapi-browser-bypass'] : ['zapi-api-bypass'],
        confidence: 0.9,
      }
    }

    return null
  } catch {
    return null
  }
}

/**
 * Try BypassAPI - real stealth browser scraping.
 */
async function tryBypassAPI(url: string): Promise<BypassResult | null> {
  const apiKey = process.env.BYPASSAPI_KEY
  if (!apiKey) return null

  try {
    const res = await fetch(`${BYPASSAPI_BASE}/scrape`, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url,
        render: true,
        extract_prompt: 'return the final destination URL after all redirects and ad gates',
        wait_for_selector: 'body',
        wait_ms: 5000,
      }),
      signal: AbortSignal.timeout(30000),
    })

    if (!res.ok) {
      if (res.status === 402 || res.status === 401 || res.status === 429) {
        return null
      }
      return null
    }

    const data = (await res.json()) as any

    // Look for the final URL in extracted_data or raw text
    const extracted = data?.extracted_data
    const markdown = data?.markdown || data?.raw_text || ''

    // Try to extract a URL from extracted_data
    let finalUrl: string | null = null
    if (extracted && typeof extracted === 'object') {
      for (const key of Object.keys(extracted)) {
        const val = extracted[key]
        if (typeof val === 'string' && val.startsWith('http')) {
          finalUrl = val
          break
        }
      }
    }

    // Fallback: look for URLs in markdown text
    if (!finalUrl && markdown) {
      const urlMatch = markdown.match(/https?:\/\/[^\s\)]+/)
      if (urlMatch) {
        finalUrl = urlMatch[0]
      }
    }

    if (finalUrl && finalUrl !== url && !finalUrl.includes('bypassapi.com')) {
      return {
        finalUrl,
        service: 'bypassapi',
        signals: ['bypassapi-browser-bypass'],
        confidence: 0.85,
      }
    }

    return null
  } catch {
    return null
  }
}

/**
 * Try URLVanish - free URL unshortener/resolver, no key required.
 */
async function tryURLVanish(url: string): Promise<BypassResult | null> {
  try {
    const targetUrl = encodeURIComponent(url)
    const endpoint = URLVANISH_API_KEY
      ? `${URLVANISH_BASE}/api/v1/resolve?url=${targetUrl}&key=${URLVANISH_API_KEY}`
      : `${URLVANISH_BASE}/api/v1/resolve?url=${targetUrl}`

    const res = await fetch(endpoint, {
      method: 'GET',
      signal: AbortSignal.timeout(15000),
    })

    if (!res.ok) return null

    const data = (await res.json()) as any

    const finalUrl =
      data?.final_url ??
      data?.finalUrl ??
      data?.url ??
      data?.destination ??
      null

    if (finalUrl && finalUrl !== url) {
      return {
        finalUrl,
        service: 'urlvanish',
        signals: ['urlvanish-api'],
        confidence: 0.7,
      }
    }

    return null
  } catch {
    return null
  }
}

/**
 * Try ReefAPI - URL resolver, follows redirect chains.
 */
async function tryReefAPI(url: string): Promise<BypassResult | null> {
  const apiKey = process.env.REEFAPI_KEY
  if (!apiKey) return null

  try {
    const res = await fetch(`${REEFAPI_BASE}/url-resolver/v1/resolve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({ url, max_hops: 10 }),
      signal: AbortSignal.timeout(20000),
    })

    if (!res.ok) {
      if (res.status === 402 || res.status === 401 || res.status === 429) {
        return null
      }
      return null
    }

    const data = (await res.json()) as any

    if (!data?.ok) return null

    const finalUrl = data?.data?.final_url ?? null

    if (finalUrl && finalUrl !== url) {
      return {
        finalUrl,
        service: 'reefapi',
        signals: ['reefapi-redirect-chain'],
        confidence: 0.75,
      }
    }

    return null
  } catch {
    return null
  }
}

/**
 * Try multiple bypass services in sequence until one succeeds.
 * Falls back through all services until one returns a different final URL.
 */
export async function resolveViaMultipleBypass(
  url: string
): Promise<BypassResult> {
  zapiExhausted = false

  // Phase 1: Try Zapi services (multiple services per API key)
  for (const service of ZAPI_SERVICES) {
    if (zapiExhausted) break
    const result = await tryZapi(service, url)
    if (result) return result
  }

  // Phase 2: Try BypassAPI (real browser)
  const bypassAPIResult = await tryBypassAPI(url)
  if (bypassAPIResult) return bypassAPIResult

  // Phase 3: Try URLVanish (no key required)
  const urlvanishResult = await tryURLVanish(url)
  if (urlvanishResult) return urlvanishResult

  // Phase 4: Try ReefAPI (redirect resolver)
  const reefAPIResult = await tryReefAPI(url)
  if (reefAPIResult) return reefAPIResult

  // All services failed
  return {
    finalUrl: null,
    service: 'none',
    signals: ['all-bypass-services-failed'],
    confidence: 0,
  }
}
