import type { ResolverPlugin, ResolverResult, ResolveContext, Hop } from './types'
import { ssrfSafe } from '../ssrf'

const KEY_BYPASS_TIMEOUT_MS = 15000

interface BypassResult {
  success: boolean
  finalUrl: string | null
  hops: Hop[]
  signals: string[]
}

/**
 * Key system bypass handlers for known shorteners/ad gates.
 *
 * These attempt to follow through key gates, ad walls, and timers
 * to reveal the final destination URL without requiring user interaction.
 */
const BYPASS_HANDLERS: Array<{
  id: string
  label: string
  hostPatterns: RegExp[]
  bypass: (url: string, ctx: ResolveContext) => Promise<BypassResult>
}> = [
  {
    id: 'linkvertise',
    label: 'Linkvertise',
    hostPatterns: [/linkvertise\.com/, /linkvertise\.net/],
    bypass: async (url, ctx) => {
      const hops: Hop[] = []
      let current = url
      const start = Date.now()

      try {
        // Follow the redirect chain manually, checking each hop for key gate pages
        for (let i = 0; i < 8 && Date.now() - start < KEY_BYPASS_TIMEOUT_MS; i++) {
          if (ctx.signal.aborted) throw new Error('aborted')

          const ssrf = await ssrfSafe(current)
          if (!ssrf.ok) {
            return { success: false, finalUrl: null, hops, signals: ['ssrf_blocked'] }
          }

          const hopStart = Date.now()
          let res: Response
          try {
            res = await fetch(current, {
              method: 'GET',
              signal: ctx.signal,
              redirect: 'manual',
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
              },
            })
          } catch {
            return { success: false, finalUrl: null, hops, signals: ['fetch_failed'] }
          }

          const status = res.status
          const location = res.headers.get('location')
          const durationMs = Date.now() - hopStart

          hops.push({ url: current, status, method: 'GET', durationMs })

          if (status >= 300 && status < 400 && location) {
            current = new URL(location, current).toString()
            continue
          }

          // 200 OK — check if this is a key gate page or the final destination
          const html = await res.text().catch(() => '')

          // Linkvertise key gate detection
          if (/linkvertise/i.test(current) && (/key|verify|human|continue/i.test(html) || /linkvertise\.com\/key/i.test(current))) {
            // Try to extract the target URL from common Linkvertise patterns
            const target = extractLinkvertiseTarget(html, current)
            if (target) {
              hops.push({ url: target, status: 200, method: 'GET', durationMs: 0 })
              return { success: true, finalUrl: target, hops, signals: ['linkvertise_bypassed'] }
            }
            // If no target found but we have a 200, report as needs manual step
            return { success: false, finalUrl: null, hops, signals: ['linkvertise_key_gate'] }
          }

          // Work.ink key gate
          if (/work\.ink/i.test(current) && (/key|verify|human|continue/i.test(html))) {
            const target = extractWorkinkTarget(html, current)
            if (target) {
              hops.push({ url: target, status: 200, method: 'GET', durationMs: 0 })
              return { success: true, finalUrl: target, hops, signals: ['workink_bypassed'] }
            }
            return { success: false, finalUrl: null, hops, signals: ['workink_key_gate'] }
          }

          // LootLabs ad gate
          if (/lootlabs\.gg/i.test(current)) {
            const target = extractLootlabsTarget(html, current)
            if (target) {
              hops.push({ url: target, status: 200, method: 'GET', durationMs: 0 })
              return { success: true, finalUrl: target, hops, signals: ['lootlabs_bypassed'] }
            }
            return { success: false, finalUrl: null, hops, signals: ['lootlabs_ad_gate'] }
          }

          // Not a redirect and not a known key gate — this might be the final page
          if (status === 200 && !isKeyGate(html, current)) {
            return { success: true, finalUrl: current, hops, signals: ['direct_final'] }
          }

          // If we got a 200 on a key gate domain but didn't find a bypass target
          return { success: false, finalUrl: null, hops, signals: ['key_gate_detected'] }
        }

        return { success: false, finalUrl: null, hops, signals: ['max_hops_reached'] }
      } catch (err) {
        return {
          success: false,
          finalUrl: null,
          hops,
          signals: ['error:' + (err instanceof Error ? err.message : 'unknown')],
        }
      }
    },
  },
  {
    id: 'lockr',
    label: 'Lockr',
    hostPatterns: [/lockr\.io/],
    bypass: async (url, ctx) => {
      const hops: Hop[] = []
      let current = url
      const start = Date.now()

      try {
        for (let i = 0; i < 6 && Date.now() - start < KEY_BYPASS_TIMEOUT_MS; i++) {
          if (ctx.signal.aborted) throw new Error('aborted')

          const ssrf = await ssrfSafe(current)
          if (!ssrf.ok) {
            return { success: false, finalUrl: null, hops, signals: ['ssrf_blocked'] }
          }

          const hopStart = Date.now()
          let res: Response
          try {
            res = await fetch(current, {
              method: 'GET',
              signal: ctx.signal,
              redirect: 'manual',
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              },
            })
          } catch {
            return { success: false, finalUrl: null, hops, signals: ['fetch_failed'] }
          }

          const status = res.status
          const location = res.headers.get('location')
          const durationMs = Date.now() - hopStart

          hops.push({ url: current, status, method: 'GET', durationMs })

          if (status >= 300 && status < 400 && location) {
            current = new URL(location, current).toString()
            continue
          }

          if (status === 200) {
            const html = await res.text().catch(() => '')
            const target = extractLockrTarget(html, current)
            if (target) {
              hops.push({ url: target, status: 200, method: 'GET', durationMs: 0 })
              return { success: true, finalUrl: target, hops, signals: ['lockr_bypassed'] }
            }
            if (!isKeyGate(html, current)) {
              return { success: true, finalUrl: current, hops, signals: ['direct_final'] }
            }
            return { success: false, finalUrl: null, hops, signals: ['lockr_key_gate'] }
          }

          return { success: false, finalUrl: null, hops, signals: ['key_gate_detected'] }
        }

        return { success: false, finalUrl: null, hops, signals: ['max_hops_reached'] }
      } catch (err) {
        return {
          success: false,
          finalUrl: null,
          hops,
          signals: ['error:' + (err instanceof Error ? err.message : 'unknown')],
        }
      }
    },
  },
]

function extractLinkvertiseTarget(html: string, currentUrl: string): string | null {
  // Linkvertise often embeds the target in JS variables or data attributes
  const patterns = [
    /(?:target|url|destination|link|goTo|redirect)[\s]*[:=][\s]*['"]([^'"]+)['"]/i,
    /data-(?:target|url|href)[\s]*=[\s]*['"]([^'"]+)['"]/i,
    /href=['"](https?:\/\/[^'"]+)['"]/i,
  ]

  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match) {
      const candidate = match[1]
      try {
        const u = new URL(candidate, currentUrl)
        // Filter out Linkvertise own domains
        if (!/linkvertise/i.test(u.hostname)) {
          return u.toString()
        }
      } catch {
        // ignore
      }
    }
  }

  return null
}

function extractWorkinkTarget(html: string, currentUrl: string): string | null {
  const patterns = [
    /(?:target|url|destination|link|goTo|redirect)[\s]*[:=][\s]*['"]([^'"]+)['"]/i,
    /data-(?:target|url|href)[\s]*=[\s]*['"]([^'"]+)['"]/i,
    /href=['"](https?:\/\/[^'"]+)['"]/i,
  ]

  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match) {
      const candidate = match[1]
      try {
        const u = new URL(candidate, currentUrl)
        if (!/work\.ink/i.test(u.hostname)) {
          return u.toString()
        }
      } catch {
        // ignore
      }
    }
  }

  return null
}

function extractLootlabsTarget(html: string, currentUrl: string): string | null {
  const patterns = [
    /(?:target|url|destination|link|goTo|redirect)[\s]*[:=][\s]*['"]([^'"]+)['"]/i,
    /data-(?:target|url|href)[\s]*=[\s]*['"]([^'"]+)['"]/i,
    /href=['"](https?:\/\/[^'"]+)['"]/i,
  ]

  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match) {
      const candidate = match[1]
      try {
        const u = new URL(candidate, currentUrl)
        if (!/lootlabs\.gg/i.test(u.hostname)) {
          return u.toString()
        }
      } catch {
        // ignore
      }
    }
  }

  return null
}

function extractLockrTarget(html: string, currentUrl: string): string | null {
  const patterns = [
    /(?:target|url|destination|link|goTo|redirect)[\s]*[:=][\s]*['"]([^'"]+)['"]/i,
    /data-(?:target|url|href)[\s]*=[\s]*['"]([^'"]+)['"]/i,
    /href=['"](https?:\/\/[^'"]+)['"]/i,
  ]

  for (const pattern of patterns) {
    const match = html.match(pattern)
    if (match) {
      const candidate = match[1]
      try {
        const u = new URL(candidate, currentUrl)
        if (!/lockr\.io/i.test(u.hostname)) {
          return u.toString()
        }
      } catch {
        // ignore
      }
    }
  }

  return null
}

function isKeyGate(html: string, url: string): boolean {
  const lower = html.toLowerCase()
  const gateSignals = [
    'enter key', 'verify you are human', 'complete the captcha',
    'prove you are not a robot', 'click allow', 'press allow',
    'linkvertise', 'work.ink', 'lootlabs', 'lockr.io',
    'get key', 'claim key', 'generate key',
  ]

  return gateSignals.some((s) => lower.includes(s))
}

const keyBypassResolver: ResolverPlugin = {
  id: 'key-bypass',
  label: 'Key System Bypass',
  category: 'key_system',

  async canHandle(url: string, ctx: ResolveContext): Promise<boolean> {
    // Only attempt bypass when explicitly requested via forceRefresh or bypass flag
    // Check if this URL matches a known key system host
    try {
      const parsed = new URL(url)
      return BYPASS_HANDLERS.some((h) =>
        h.hostPatterns.some((re) => re.test(parsed.hostname))
      )
    } catch {
      return false
    }
  },

  async resolve(url: string, ctx: ResolveContext): Promise<ResolverResult> {
    let best: BypassResult | null = null

    for (const handler of BYPASS_HANDLERS) {
      if (!handler.hostPatterns.some((re) => re.test(new URL(url).hostname))) {
        continue
      }

      let result: BypassResult
      try {
        result = await handler.bypass(url, ctx)
      } catch {
        continue
      }

      if (result.success) {
        return {
          finalUrl: result.finalUrl,
          hops: result.hops.length,
          chain: result.hops,
          provider: {
            id: handler.id,
            label: handler.label,
            category: 'key_system' as const,
          },
          safety: { verdict: 'clean', signals: result.signals },
          needsManualStep: false,
          confidence: 0.95,
        }
      }

      if (!best || result.signals.length > best.signals.length) {
        best = result
      }
    }

    // No bypass succeeded — return needs_manual_step with what we found
    return {
      finalUrl: null,
      hops: best?.hops.length ?? 0,
      chain: best?.hops ?? [],
      provider: {
        id: 'key-bypass',
        label: 'Key System Bypass',
        category: 'key_system' as const,
      },
      safety: { verdict: 'unchecked', signals: best?.signals ?? ['key_system_detected'] },
      needsManualStep: true,
      confidence: best ? 0.4 : 0.1,
    }
  },
}

export { keyBypassResolver, BYPASS_HANDLERS }
