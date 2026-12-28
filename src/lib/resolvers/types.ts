export type ResolverCategory = 'shortener' | 'ad_gate' | 'key_system' | 'direct' | 'unknown'

export type ResolveStatus = 'resolved' | 'needs_manual_step' | 'blocked' | 'unsupported' | 'error'

export interface Hop {
  url: string
  status: number
  method: string
  durationMs: number
}

export interface Provider {
  id: string
  label: string
  category: ResolverCategory
}

export interface Safety {
  verdict: string
  signals: string[]
}

export interface ResolveResponse {
  requestId: string
  status: string
  inputUrl: string
  finalUrl: string | null
  hops: number
  chain: Hop[]
  provider: Provider
  safety: Safety
  cached: boolean
  ttlSeconds: number
  latencyMs: number
}

export interface ResolverResult {
  finalUrl: string | null
  hops: number
  chain: Hop[]
  provider: {
    id: string
    label: string
    category: ResolverCategory
  }
  safety: {
    verdict: string
    signals: string[]
  }
  needsManualStep: boolean
  confidence: number // 0–1
}

export interface ResolveContext {
  forceRefresh: boolean
  signal: AbortSignal
}

export interface ResolverPlugin {
  id: string
  label: string
  category: ResolverCategory
  canHandle(url: string, ctx: ResolveContext): boolean | Promise<boolean>
  resolve(url: string, ctx: ResolveContext): Promise<ResolverResult>
}
