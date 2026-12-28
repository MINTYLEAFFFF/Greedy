import type { ResolverPlugin, ResolverResult, ResolveContext } from './types'

const SHORTENER_PATTERNS: Array<{
  id: string
  label: string
  category: 'shortener' | 'ad_gate' | 'key_system'
  hostPatterns: RegExp[]
  pathPatterns: RegExp[]
}> = [
  {
    id: 'linkvertise',
    label: 'Linkvertise',
    category: 'ad_gate',
    hostPatterns: [/linkvertise\.com/, /linkvertise\.net/],
    pathPatterns: [],
  },
  {
    id: 'workink',
    label: 'Work.ink',
    category: 'key_system',
    hostPatterns: [/work\.ink/],
    pathPatterns: [],
  },
  {
    id: 'lootlabs',
    label: 'LootLabs',
    category: 'ad_gate',
    hostPatterns: [/lootlabs\.gg/],
    pathPatterns: [],
  },
  {
    id: 'lockr',
    label: 'Lockr',
    category: 'key_system',
    hostPatterns: [/lockr\.io/],
    pathPatterns: [],
  },
  {
    id: 'rekonise',
    label: 'Rekonise',
    category: 'shortener',
    hostPatterns: [/rekonise\.com/],
    pathPatterns: [],
  },
  {
    id: 'keylink',
    label: 'Key Link System',
    category: 'key_system',
    hostPatterns: [/key[-_]link/, /keylink/],
    pathPatterns: [/key/, /get[-_]key/, /verify/],
  },
  {
    id: 'adfly',
    label: 'AdFly',
    category: 'shortener',
    hostPatterns: [/adf\.ly/, /adfly\.com/],
    pathPatterns: [],
  },
  {
    id: 'ouo',
    label: 'OUO',
    category: 'shortener',
    hostPatterns: [/ouo\.io/, /ouo\.press/],
    pathPatterns: [],
  },
  {
    id: 'bitly',
    label: 'Bitly',
    category: 'shortener',
    hostPatterns: [/bit\.ly/, /bitly\.com/],
    pathPatterns: [],
  },
  {
    id: 'tinyurl',
    label: 'TinyURL',
    category: 'shortener',
    hostPatterns: [/tinyurl\.com/],
    pathPatterns: [],
  },
]

const providerHintsResolver: ResolverPlugin = {
  id: 'provider-hints',
  label: 'Provider Classifier',
  category: 'unknown',

  async canHandle(url: string): Promise<boolean> {
    try {
      const parsed = new URL(url)
      return SHORTENER_PATTERNS.some((p) =>
        p.hostPatterns.some((re) => re.test(parsed.hostname))
      )
    } catch {
      return false
    }
  },

  async resolve(url: string, ctx: ResolveContext): Promise<ResolverResult> {
    let matched: (typeof SHORTENER_PATTERNS)[number] | null = null

    try {
      const parsed = new URL(url)
      matched = SHORTENER_PATTERNS.find((p) =>
        p.hostPatterns.some((re) => re.test(parsed.hostname)) ||
        p.pathPatterns.some((re) => re.test(parsed.pathname))
      ) || null
    } catch {
      matched = null
    }

    const provider = matched
      ? { id: matched.id, label: matched.label, category: matched.category }
      : { id: 'unknown', label: 'Unknown Provider', category: 'unknown' as const }

    return {
      finalUrl: null,
      hops: 0,
      chain: [],
      provider,
      safety: { verdict: 'unchecked', signals: [] },
      needsManualStep: true,
      confidence: matched ? 0.8 : 0.1,
    }
  },
}

export { providerHintsResolver }
