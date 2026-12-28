/**
 * Zapi bypass client
 *
 * Zapi (https://zapi.ink) provides browser-based bypass APIs for link shorteners
 * and ad-gate systems. Each service has its own endpoint under
 * `bypass-tools:<service>`.
 *
 * Required env var:
 *   ZAPI_API_KEY — your Zapi API key (get it from https://zapi.ink)
 *
 * Each call costs 10 Zap; free tier includes 600 Zap/month (no card).
 *
 * Known services (as of integration):
 *   - linkvertise     -> linkvertise.com, link-to.net, link-hub.net,
 *                        link-target.org, link-target.net, link-center.net,
 *                        direct-link.net
 *   - safelinku       -> safelinku.com
 *   - move2link       -> move2link.com
 *   - sub4unlock      -> sub4unlock.com
 *   - platoboost      -> platoboost.com
 */

const BASE = 'https://api.zapi.ink/v1/bypass-tools'

export interface ZapiResolveResult {
  finalUrl: string | null
  signals: string[]
  service: string | null
  confidence: number
}

/**
 * Map a URL to a Zapi service name based on hostname patterns.
 */
export function mapUrlToService(url: string): string | null {
  try {
    const hostname = new URL(url).hostname.toLowerCase()
  } catch {
    return null
  }

  const hostname = new URL(url).hostname.toLowerCase()

  // Linkvertise family
  if (
    hostname.endsWith('linkvertise.com') ||
    hostname === 'linkvertise.com' ||
    hostname.endsWith('link-to.net') ||
    hostname === 'link-to.net' ||
    hostname.endsWith('link-hub.net') ||
    hostname === 'link-hub.net' ||
    hostname.endsWith('link-target.org') ||
    hostname === 'link-target.org' ||
    hostname.endsWith('link-target.net') ||
    hostname === 'link-target.net' ||
    hostname.endsWith('link-center.net') ||
    hostname === 'link-center.net' ||
    hostname.endsWith('direct-link.net') ||
    hostname === 'direct-link.net'
  ) {
    return 'linkvertise'
  }

  // Safelinku
  if (hostname === 'safelinku.com' || hostname.endsWith('safelinku.com')) {
    return 'safelinku'
  }

  // Move2Link
  if (hostname === 'move2link.com' || hostname.endsWith('move2link.com')) {
    return 'move2link'
  }

  // Sub4Unlock
  if (hostname === 'sub4unlock.com' || hostname.endsWith('sub4unlock.com')) {
    return 'sub4unlock'
  }

  // PlatoBoost
  if (hostname === 'platoboost.com' || hostname.endsWith('platoboost.com')) {
    return 'platoboost'
  }

  return null
}

/**
 * Call Zapi's bypass API for a given service and URL.
 * Returns { finalUrl, signals, service, confidence }.
 */
export async function resolveViaZapi(
  service: string,
  url: string
): Promise<ZapiResolveResult> {
  const apiKey = process.env.ZAPI_API_KEY

  if (!apiKey) {
    return {
      finalUrl: null,
      signals: ['zapi_api_key_missing'],
      service,
      confidence: 0,
    }
  }

  const targetUrl = encodeURIComponent(url)
  const endpoint = `${BASE}:${service}/resolve?url=${targetUrl}`

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(30000),
    })

    if (!res.ok) {
      return {
        finalUrl: null,
        signals: [`zapi_${service}_error_${res.status}`],
        service,
        confidence: 0,
      }
    }

    const data = (await res.json()) as any

    // Zapi response shape:
    // { project: "bypass-tools:linkvertise",
    //   data: { url, slug, userId, inputUrl, scrapedAt, viaBrowser },
    //   timestamp }
    const finalUrl = data?.data?.url ?? data?.finalUrl ?? data?.url ?? null

    return {
      finalUrl,
      signals: data?.data?.viaBrowser ? ['zapi_browser_bypass'] : ['zapi_api_bypass'],
      service,
      confidence: finalUrl ? 0.9 : 0.1,
    }
  } catch (err) {
    return {
      finalUrl: null,
      signals: [
        `zapi_${service}_error: ${err instanceof Error ? err.message : 'unknown'}`,
      ],
      service,
      confidence: 0,
    }
  }
}
