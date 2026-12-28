'use client'

import { useState, useCallback } from 'react'

type ResolverStatus = 'idle' | 'resolving' | 'done' | 'error'

interface Hop {
  url: string
  status: number
  method: string
  durationMs: number
}

interface Provider {
  id: string
  label: string
  category: string
}

interface Safety {
  verdict: string
  signals: string[]
}

interface ResolveResponse {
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

const STATUS_COLORS: Record<string, string> = {
  301: 'text-amber-400',
  302: 'text-amber-400',
  303: 'text-amber-400',
  307: 'text-amber-400',
  308: 'text-amber-400',
  200: 'text-emerald-400',
  404: 'text-rose-400',
  403: 'text-rose-400',
  500: 'text-rose-500',
}

const CATEGORY_COLORS: Record<string, string> = {
  shortener: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  ad_gate: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  key_system: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  direct: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  unknown: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
}

const VERDICT_COLORS: Record<string, string> = {
  clean: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  suspicious: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  flagged: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  unchecked: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
}

export default function Home() {
  const [inputUrl, setInputUrl] = useState('')
  const [batchUrls, setBatchUrls] = useState('')
  const [mode, setMode] = useState<'single' | 'batch'>('single')
  const [resolverStatus, setResolverStatus] = useState<ResolverStatus>('idle')
  const [result, setResult] = useState<ResolveResponse | null>(null)
  const [batchResults, setBatchResults] = useState<ResolveResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const resolveSingle = useCallback(async (url: string) => {
    setResolverStatus('resolving')
    setError(null)
    setResult(null)

    try {
      const res = await fetch('/api/v1/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, forceRefresh: false }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setError(err.error || `HTTP ${res.status}`)
        setResolverStatus('error')
        return
      }

      const data = await res.json()
      setResult(data)
      setResolverStatus('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error')
      setResolverStatus('error')
    }
  }, [])

  const resolveBatch = useCallback(async () => {
    const urls = batchUrls
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean)

    if (urls.length === 0) {
      setError('Enter at least one URL')
      return
    }
    if (urls.length > 10) {
      setError('Maximum 10 URLs per batch')
      return
    }

    setResolverStatus('resolving')
    setError(null)
    setBatchResults(null)

    try {
      const res = await fetch('/api/v1/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls, forceRefresh: false }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setError(err.error || `HTTP ${res.status}`)
        setResolverStatus('error')
        return
      }

      const data = await res.json()
      setBatchResults(data.results)
      setResolverStatus('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error')
      setResolverStatus('error')
    }
  }, [batchUrls])

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text)
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">LinkForge<span className="text-violet-500">Resolver</span></h1>
        <p className="text-slate-400 mt-1">
          Unshorten links, inspect redirect chains, and diagnose ad gates — safely.
        </p>
      </header>

      <div className="max-w-3xl mx-auto space-y-6">
        <div className="glass-panel rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setMode('single')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'single'
                  ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                  : 'bg-slate-800/50 text-slate-400 border border-slate-700 hover:border-slate-600'
              }`}
            >
              Single URL
            </button>
            <button
              onClick={() => setMode('batch')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'batch'
                  ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                  : 'bg-slate-800/50 text-slate-400 border border-slate-700 hover:border-slate-600'
              }`}
            >
              Batch Mode
            </button>
          </div>

          {mode === 'single' ? (
            <div className="space-y-3">
              <label className="block text-sm text-slate-400 font-medium">URL to resolve</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="https://t.co/... or https://bit.ly/..."
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  className="w-full input-glass rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-violet-500/30 transition-all"
                  onKeyDown={(e) => e.key === 'Enter' && resolveSingle(inputUrl)}
                />
                <button
                  onClick={() => resolveSingle(inputUrl)}
                  disabled={resolverStatus === 'resolving'}
                  className="absolute right-1 top-1 bg-violet-600 hover:bg-violet-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resolverStatus === 'resolving' ? 'Resolving…' : 'Resolve'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-sm text-slate-400 font-medium">URLs (one per line, max 10)</label>
              <textarea
                value={batchUrls}
                onChange={(e) => setBatchUrls(e.target.value)}
                rows={5}
                className="w-full input-glass rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-violet-500/30 transition-all"
                placeholder="https://t.co/abc123\nhttps://bit.ly/xyz\nhttps://example.com"
              />
              <button
                onClick={resolveBatch}
                disabled={resolverStatus === 'resolving'}
                className="bg-violet-600 hover:bg-violet-500 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resolverStatus === 'resolving' ? 'Resolving…' : 'Resolve Batch'}
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {mode === 'single' && result && (
          <ResultCard result={result} onCopy={copyToClipboard} />
        )}

        {mode === 'batch' && batchResults && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-300">Batch Results ({batchResults.length})</h3>
            <div className="space-y-3">
              {batchResults.map((r) => (
                <ResultCard key={r.requestId} result={r} onCopy={copyToClipboard} compact />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ResultCard({
  result,
  onCopy,
  compact = false,
}: {
  result: ResolveResponse
  onCopy: (text: string) => Promise<void>
  compact?: boolean
}) {
  const statusColor = STATUS_COLORS[result.chain[0]?.status.toString()] || 'text-slate-400'
  const categoryColor = CATEGORY_COLORS[result.provider.category] || CATEGORY_COLORS.unknown
  const verdictColor = VERDICT_COLORS[result.safety.verdict] || VERDICT_COLORS.unchecked

  return (
    <div className={`glass-panel rounded-2xl p-5 ${compact ? 'p-4' : ''} shadow-lg border border-slate-700/50`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-violet-400">{result.requestId}</span>
          {result.cached && (
            <span className="px-2 py-0.5 rounded text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Cached
            </span>
          )}
        </div>
        <div className="text-right hidden md:block">
          <div className="text-xs text-slate-500">Latency</div>
          <div className="text-sm font-mono text-slate-300">{result.latencyMs}ms</div>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Input URL</span>
          <span className="text-xs text-slate-500">→</span>
          <span className="text-xs font-mono text-slate-300 truncate max-w-[200px]">{result.inputUrl}</span>
        </div>
        {result.finalUrl && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Final URL</span>
            <span className="text-xs text-slate-500">→</span>
            <span className="text-xs font-mono text-emerald-400 truncate max-w-[200px]">{result.finalUrl}</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 mb-3">
        <span className={`${categoryColor} px-2 py-1 rounded text-xs font-bold`}>
          {result.provider.label}
        </span>
        <span className={`${verdictColor} px-2 py-1 rounded text-xs font-bold`}>
          Safety: {result.safety.verdict}
        </span>
        <span className={`px-2 py-1 rounded bg-slate-800/50 text-slate-400 text-xs font-bold border border-slate-700`}>
          {result.hops} hop{result.hops !== 1 ? 's' : ''}
        </span>
      </div>

      {result.chain.length > 0 && (
        <div className="space-y-2 mb-3">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Redirect Chain
          </h4>
          <div className="space-y-1.5">
            {result.chain.map((hop, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-1 h-1 rounded-full bg-slate-600 mt-1.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-mono ${statusColor}`}>{hop.status}</span>
                    <span className="text-xs text-slate-500">{hop.method}</span>
                    <span className="text-xs text-slate-600">{hop.durationMs}ms</span>
                  </div>
                  <div className="text-xs font-mono text-slate-300 truncate">{hop.url}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 pt-3 border-t border-slate-700/30">
        {result.finalUrl && (
          <button
            onClick={() => onCopy(result.finalUrl as string)}
            className="text-xs text-violet-400 hover:text-violet-300 underline hover:underline"
          >
            Copy Final URL
          </button>
        )}
        <button
          onClick={() => onCopy(JSON.stringify(result, null, 2))}
          className="text-xs text-slate-400 hover:text-slate-200 underline hover:underline"
        >
          Copy JSON
        </button>
      </div>
    </div>
  )
}
