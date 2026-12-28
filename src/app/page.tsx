'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { Logo } from '@/components/Logo'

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

// CSS variable theme values extracted from Izen.lol
const ZEN2_COLORS = {
  bg: '#050505',
  surface1: '#0e0e0e',
  surface2: '#141414',
  surface3: '#1a1a1a',
  border: '#232323',
  borderStrong: '#303030',
  text: '#f5f5f5',
  textMuted: '#a3a3a3',
  textFaint: '#6b6b6b',
  accent: '#a855f7',
  accentHover: '#c084fc',
  accentFg: '#ffffff',
  danger: '#ff4747',
  success: '#a855f7',
}

export default function Home() {
  const [inputUrl, setInputUrl] = useState('')
  const [batchUrls, setBatchUrls] = useState('')
  const [mode, setMode] = useState<'single' | 'batch'>('single')
  const [resolverStatus, setResolverStatus] = useState<ResolverStatus>('idle')
  const [result, setResult] = useState<ResolveResponse | null>(null)
  const [batchResults, setBatchResults] = useState<ResolveResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copyTooltip, setCopyTooltip] = useState<string | null>(null)
  const [bypass, setBypass] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const resolveSingle = useCallback(async (url: string) => {
    setResolverStatus('resolving')
    setError(null)
    setResult(null)

    try {
      const res = await fetch('/api/v1/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, forceRefresh: false, bypass }),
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
        body: JSON.stringify({ urls, forceRefresh: false, bypass }),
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
    }
  }, [batchUrls])

  const copyToClipboard = async (text: string, label?: string) => {
    await navigator.clipboard.writeText(text)
    if (label) {
      setCopyTooltip(label)
      setTimeout(() => setCopyTooltip(null), 1200)
    }
  }

  const statusColor = (status: number) =>
    STATUS_COLORS[status.toString()] || 'text-slate-400'

  return (
    <div
      className="min-h-screen flex flex-col text-zen2-text relative"
      style={{
        backgroundColor: ZEN2_COLORS.bg,
        color: ZEN2_COLORS.text,
        fontFamily:
          'var(--font-sans-v2), ui-sans-serif, system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Ambient glow orbs (aurora) */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div
          className="aurora-orb aurora-orb-purple-1"
          style={{
            top: '-10%',
            left: '20%',
            width: '600px',
            height: '600px',
            background: 'radial-gradient(circle,#a855f72e,#0000 65%)',
            animation: '32s ease-in-out infinite aurora-float-1',
          }}
        />
        <div
          className="aurora-orb aurora-orb-purple-2"
          style={{
            bottom: '-10%',
            right: '20%',
            width: '500px',
            height: '500px',
            background: 'radial-gradient(circle,#a855f724,#0000 65%)',
            animation: '38s ease-in-out infinite aurora-float-2',
          }}
        />
        <div
          className="aurora-orb aurora-orb-cyan"
          style={{
            top: '20%',
            right: '10%',
            width: '400px',
            height: '400px',
            background: 'radial-gradient(circle,#22d3ee1a,#0000 65%)',
            animation: '44s ease-in-out infinite aurora-float-3',
          }}
        />
      </div>

      {/* Navbar */}
      <nav className="fixed left-0 right-0 top-0 z-50 border-b border-zen2-border">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex h-16 items-center gap-6">
            <a
              href="/"
              className="group flex shrink-0 items-center gap-2.5"
              style={{ color: ZEN2_COLORS.text }}
            >
              <div
                className="flex h-8 w-8 items-center justify-center"
                style={{ boxShadow: '0 0 10px rgba(168,85,247,0.7)' }}
              >
                <Logo />
              </div>
              <span
                className="font-display text-[15px] font-semibold tracking-tight"
                style={{ fontFamily: 'var(--font-display-v2)' }}
              >
                Gre<span style={{ color: ZEN2_COLORS.accent }}>edy</span>
              </span>
            </a>
            <div className="hidden flex-1 md:flex">
              <div className="flex items-center gap-1">
                <a
                  href="/"
                  className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-accent"
                  style={{
                    color: ZEN2_COLORS.accent,
                    borderRadius: '8px',
                  }}
                >
                  Home
                </a>
                <a
                  href="/supported"
                  className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text"
                  style={{
                    color: ZEN2_COLORS.textMuted,
                    borderRadius: '8px',
                  }}
                >
                  Supported
                </a>
                <a
                  href="/docs"
                  className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text"
                  style={{
                    color: ZEN2_COLORS.textMuted,
                    borderRadius: '8px',
                  }}
                >
                  API
                </a>
                <a
                  href="/docs"
                  className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text"
                  style={{
                    color: ZEN2_COLORS.textMuted,
                    borderRadius: '8px',
                  }}
                >
                  Bot
                </a>
                <a
                  href="/docs"
                  className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text"
                  style={{
                    color: ZEN2_COLORS.textMuted,
                    borderRadius: '8px',
                  }}
                >
                  Blog
                </a>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-0.5">
              <a
                href="/status"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius)] text-zen2-text-muted transition-colors hover:bg-zen2-surface-2 hover:text-zen2-text"
                style={{ color: ZEN2_COLORS.textMuted, borderRadius: '12px' }}
                aria-label="Status"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </a>
              <a
                href="/contact"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius)] text-zen2-text-muted transition-colors hover:bg-zen2-surface-2 hover:text-zen2-text"
                style={{ color: ZEN2_COLORS.textMuted, borderRadius: '12px' }}
                aria-label="Contact"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </a>
              <a
                href="/discord"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius)] text-zen2-text-muted transition-colors hover:bg-zen2-surface-2 hover:text-zen2-text"
                style={{ color: ZEN2_COLORS.textMuted, borderRadius: '12px' }}
                aria-label="Discord"
              >
                <img
                  alt="Discord"
                  width={16}
                  height={16}
                  decoding="async"
                  className="opacity-70"
                  src="/discord.svg"
                />
              </a>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-[var(--zen2-radius-sm)] bg-zen2-accent px-3 py-2 text-[13px] font-medium text-zen2-accent-fg transition-colors hover:bg-zen2-accent-hover"
                style={{
                  backgroundColor: ZEN2_COLORS.accent,
                  color: ZEN2_COLORS.accentFg,
                  borderRadius: '8px',
                }}
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 -28.5 256 256"
                  fill="currentColor"
                  preserveAspectRatio="xMidYMid"
                  aria-hidden="true"
                >
                  <path d="M216.856339,16.5966031 C200.285002,8.84328665 182.566144,3.2084988 164.041564,0 C161.766523,4.11318106 159.108624,9.64549908 157.276099,14.0464379 C137.583995,11.0849896 118.072967,11.0849896 98.7430163,14.0464379 C96.9108417,9.64549908 94.1925838,4.11318106 91.8971895,0 C73.3526068,3.2084988 55.6133949,8.86399117 39.0420583,16.6376612 C5.61752293,67.146514 -3.4433191,116.400813 1.08711069,164.955721 C23.2560196,181.510915 44.7403634,191.567697 65.8621325,198.148576 C71.0772151,190.971126 75.7283628,183.341335 79.7352139,175.300261 C72.104019,172.400575 64.7949724,168.822202 57.8887866,164.667963 C59.7209612,163.310589 61.5131304,161.891452 63.2445898,160.431257 C105.36741,180.133187 151.134928,180.133187 192.754523,160.431257 C194.506336,161.891452 196.298154,163.310589 198.110326,164.667963 C191.183787,168.842556 183.854737,172.420929 176.223542,175.320965 C180.230393,183.341335 184.861538,190.991831 190.096624,198.16893 C211.238746,191.588051 232.743023,181.531619 254.911949,164.955721 C260.227747,108.668201 245.831087,59.8662432 216.856339,16.5966031 Z M85.4738752,135.09489 C72.8290281,135.09489 62.4592217,123.290155 62.4592217,108.914901 C62.4592217,94.5396472 72.607595,82.7145587 85.4738752,82.7145587 C98.3405064,82.7145587 108.709962,94.5189427 108.488529,108.914901 C108.508531,123.290155 98.3405064,135.09489 85.4738752,135.09489 Z M170.525237,135.09489 C157.88039,135.09489 147.510584,123.290155 147.510584,108.914901 C147.510584,94.5396472 157.658606,82.7145587 170.525237,82.7145587 C183.391518,82.7145587 193.761324,94.5189427 193.539891,108.914901 C193.539891,123.290155 183.391518,135.09489 170.525237,135.09489 Z" />
                </svg>
                Login
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="h-16" />

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="relative isolate overflow-hidden pb-12 pt-12 md:pb-16 md:pt-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 -z-10 hidden h-[300px] w-[620px] -translate-x-1/2 rounded-full bg-zen2-accent/[0.06] blur-[100px] sm:block"
            style={{
              backgroundColor: `${ZEN2_COLORS.accent}0f`,
              filter: 'blur(100px)',
            }}
          />
          <div className="mx-auto max-w-5xl">
            <div className="mx-auto flex max-w-3xl flex-col items-center text-center animate-slideInUp">
              <div
                className="inline-flex items-center gap-2 rounded-full border border-zen2-accent/25 bg-zen2-accent/[0.06] px-3 py-1.5 text-[12px] font-medium text-zen2-text-muted"
                style={{
                  borderColor: `${ZEN2_COLORS.accent}40`,
                  backgroundColor: `${ZEN2_COLORS.accent}0f`,
                  color: ZEN2_COLORS.textMuted,
                }}
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className="absolute inline-flex h-full w-full animate-ping rounded-full bg-zen2-accent opacity-40"
                    style={{ backgroundColor: ZEN2_COLORS.accent }}
                  />
                  <span
                    className="relative inline-flex h-2 w-2 rounded-full bg-zen2-accent"
                    style={{ backgroundColor: ZEN2_COLORS.accent }}
                  />
                </span>
                Fast, free link bypassing
              </div>

              <h1
                className="mt-5 font-display text-[clamp(2.75rem,6vw,4.75rem)] font-semibold leading-[0.94] tracking-[-0.05em]"
                style={{
                  fontFamily: 'var(--font-display-v2)',
                  fontSize: 'clamp(2.75rem, 6vw, 4.75rem)',
                  fontWeight: '600',
                  lineHeight: '0.94',
                  letterSpacing: '-0.05em',
                }}
              >
                Skip the wait.{' '}
                <span
                  className="mt-1 block text-zen2-accent [text-shadow:none] sm:[text-shadow:var(--zen2-text-glow-accent)]"
                  style={{
                    color: ZEN2_COLORS.accent,
                    textShadow: '0 0 32px rgba(168,85,247,0.45)',
                  }}
                >
                  Get to the link.
                </span>
              </h1>

              <p
                className="mt-5 max-w-xl text-sm leading-relaxed text-zen2-text-muted md:text-base"
                style={{ color: ZEN2_COLORS.textMuted }}
              >
                Paste any supported link and let Greedy take care of the redirects, timers, and clutter.
              </p>

              {/* Resolver Input */}
              <div
                className="mt-8 flex w-full max-w-2xl flex-col items-start gap-4 sm:flex-row sm:items-end"
              >
                <div className="flex w-full flex-1 gap-4 sm:w-auto">
                  <div className="relative flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder="https://t.co/... or https://bit.ly/..."
                      value={inputUrl}
                      onChange={(e) => setInputUrl(e.target.value)}
                      className="w-full input-glass rounded-[var(--zen2-radius)] px-5 py-4 text-sm focus:ring-2 focus:ring-zen2-accent/30 transition-all"
                      style={{
                        backgroundColor: `${ZEN2_COLORS.surface1}`,
                        border: `1px solid ${ZEN2_COLORS.border}`,
                        color: ZEN2_COLORS.text,
                        borderRadius: '12px',
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && resolveSingle(inputUrl)}
                    />
                    <button
                      onClick={() => resolveSingle(inputUrl)}
                      disabled={resolverStatus === 'resolving'}
                      className="absolute right-1 top-1 bg-zen2-accent hover:bg-zen2-accent-hover text-zen2-accent-fg px-5 py-3 rounded-[var(--zen2-radius)] text-sm font-medium transition-colors shadow-lg shadow-zen2-accent/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: ZEN2_COLORS.accent,
                        color: ZEN2_COLORS.accentFg,
                        borderRadius: '12px',
                        boxShadow: '0 0 24px rgba(168,85,247,0.2)',
                      }}
                    >
                      {resolverStatus === 'resolving' ? (
                        <>
                          <svg
                            className="animate-spin h-4 w-4 mr-2"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 2 5.373 2 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            ></path>
                          </svg>
                          Resolving…
                        </>
                      ) : (
                        'Resolve'
                      )}
                    </button>
                  </div>
                </div>
                {mode === 'batch' && (
                  <button
                    onClick={resolveBatch}
                    disabled={resolverStatus === 'resolving'}
                    className="bg-zen2-surface-2 hover:bg-zen2-surface-3 text-zen2-text border border-zen2-border px-5 py-3 rounded-[var(--zen2-radius)] text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: ZEN2_COLORS.surface2,
                      color: ZEN2_COLORS.text,
                      border: `1px solid ${ZEN2_COLORS.border}`,
                      borderRadius: '12px',
                    }}
                  >
                    Resolve Batch
                  </button>
                )}
                <label
                  className="flex items-center gap-2 text-xs text-zen2-text-muted cursor-pointer select-none"
                  style={{ cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={bypass}
                    onChange={(e) => setBypass(e.target.checked)}
                    className="w-4 h-4 rounded border-zen2-border bg-zen2-surface-1 text-zen2-accent focus:ring-0 cursor-pointer"
                    style={{
                      accentColor: ZEN2_COLORS.accent,
                      border: `1px solid ${ZEN2_COLORS.border}`,
                      backgroundColor: ZEN2_COLORS.surface1,
                    }}
                  />
                  Bypass key systems (Linkvertise, Work.ink, LootLabs, etc.)
                </label>
              </div>

              {mode === 'batch' && (
                <textarea
                  value={batchUrls}
                  onChange={(e) => setBatchUrls(e.target.value)}
                  rows={4}
                  className="mt-4 w-full max-w-2xl input-glass rounded-[var(--zen2-radius)] px-4 py-3 text-sm focus:ring-2 focus:ring-zen2-accent/30 transition-all"
                  placeholder="https://t.co/abc123&#10;https://bit.ly/xyz&#10;https://example.com"
                  style={{
                    backgroundColor: `${ZEN2_COLORS.surface1}`,
                    border: `1px solid ${ZEN2_COLORS.border}`,
                    color: ZEN2_COLORS.text,
                    borderRadius: '12px',
                  }}
                />
              )}

              {/* Feature pills */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-zen2-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-zen2-accent" style={{ color: ZEN2_COLORS.accent }}>
                    <svg
                      width={13}
                      height={13}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.75}
                      strokeLinecap="round"
                    >
                      <path d="M22 12c0 4.411-4.957 8-11 8-1.557 0-3.08-.15-4.562-.418a7 7 0 010-11.164C6.2 2.273 7.62 1 11 1c6.043 0 11 3.589 11 8z" />
                      <path d="M22 12c0 4.411-4.957 8-11 8-1.557 0-3.08-.15-4.562-.418a7 7 0 010-11.164C6.2 2.273 7.62 1 11 1c6.043 0 11 3.589 11 8z" />
                    </svg>
                  </span>
                  Linkvertise
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-zen2-accent" style={{ color: ZEN2_COLORS.accent }}>
                    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round">
                      <path d="M22 12c0 4.411-4.957 8-11 8-1.557 0-3.08-.15-4.562-.418a7 7 0 010-11.164C6.2 2.273 7.62 1 11 1c6.043 0 11 3.589 11 8z" />
                    </svg>
                  </span>
                  Work.ink
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-zen2-accent" style={{ color: ZEN2_COLORS.accent }}>
                    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round">
                      <path d="M22 12c0 4.411-4.957 8-11 8-1.557 0-3.08-.15-4.562-.418a7 7 0 010-11.164C6.2 2.273 7.62 1 11 1c6.043 0 11 3.589 11 8z" />
                    </svg>
                  </span>
                  LootLabs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-zen2-accent" style={{ color: ZEN2_COLORS.accent }}>
                    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round">
                      <path d="M22 12c0 4.411-4.957 8-11 8-1.557 0-3.08-.15-4.562-.418a7 7 0 010-11.164C6.2 2.273 7.62 1 11 1c6.043 0 11 3.589 11 8z" />
                    </svg>
                  </span>
                  Admaven
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-zen2-accent" style={{ color: ZEN2_COLORS.accent }}>
                    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round">
                      <path d="M22 12c0 4.411-4.957 8-11 8-1.557 0-3.08-.15-4.562-.418a7 7 0 010-11.164C6.2 2.273 7.62 1 11 1c6.043 0 11 3.589 11 8z" />
                    </svg>
                  </span>
                  Key systems
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Results Section */}
        {mode === 'single' && result && (
          <ResultCard result={result} onCopy={copyToClipboard} copyTooltip={copyTooltip} />
        )}

        {mode === 'batch' && batchResults && (
          <div className="space-y-3 mx-auto max-w-4xl px-6">
            <h3 className="text-[13px] font-medium text-zen2-text">
              Batch Results ({batchResults.length})
            </h3>
            <div className="space-y-3">
              {batchResults.map((r) => (
                <ResultCard
                  key={r.requestId}
                  result={r}
                  onCopy={copyToClipboard}
                  copyTooltip={copyTooltip}
                  compact
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <div
            className="mx-auto max-w-2xl px-6 mt-6"
            style={{ animation: '0.5s cubic-bezier(.16,1,.3,1) slideInDown' }}
          >
            <div
              className="bg-zen2-danger/10 border border-zen2-danger/20 text-zen2-danger rounded-[var(--zen2-radius)] px-4 py-3 text-sm"
              style={{
                backgroundColor: `${ZEN2_COLORS.danger}1a`,
                border: `1px solid ${ZEN2_COLORS.danger}33`,
                color: ZEN2_COLORS.danger,
                borderRadius: '12px',
              }}
            >
              {error}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="zen2-rule-t relative mt-auto w-full bg-zen2-bg" style={{ fontFamily: 'var(--font-sans-v2)' }}>
        <div className="mx-auto w-full max-w-6xl px-6">
          <div className="grid grid-cols-2 gap-10 py-14 md:grid-cols-12">
            <div className="col-span-2 md:col-span-5 animate-slideInUp">
              <a
                href="/"
                className="group inline-flex items-center gap-2.5"
                style={{ color: ZEN2_COLORS.text }}
              >
                <div className="flex h-8 w-8 items-center justify-center">
                  <Logo />
                </div>
                <span
                  className="font-display text-[15px] font-semibold tracking-tight"
                  style={{ fontFamily: 'var(--font-display-v2)' }}
                >
                  Gre<span style={{ color: ZEN2_COLORS.accent }}>edy</span>
                </span>
              </a>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-zen2-text-muted" style={{ color: ZEN2_COLORS.textMuted }}>
                Free bypasser for Linkvertise, Work.ink, LootLabs, Admaven and key systems. No surveys, no downloads.
              </p>
              <div className="mt-6 flex items-center gap-2">
                <a
                  aria-label="Discord"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius-sm)] border border-zen2-border text-zen2-text-muted transition-colors hover:border-zen2-border-strong hover:text-zen2-text"
                  href="/discord"
                  style={{
                    color: ZEN2_COLORS.textMuted,
                    border: `1px solid ${ZEN2_COLORS.border}`,
                    borderRadius: '8px',
                  }}
                >
                  <img alt="Discord" width={16} height={16} decoding="async" className="opacity-80" src="/discord.svg" />
                </a>
                <a
                  href="https://t.me/izenlol"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Telegram"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius-sm)] border border-zen2-border text-zen2-text-muted transition-colors hover:border-zen2-border-strong hover:text-zen2-text"
                  style={{
                    color: ZEN2_COLORS.textMuted,
                    border: `1px solid ${ZEN2_COLORS.border}`,
                    borderRadius: '8px',
                  }}
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                  </svg>
                </a>
                <a
                  href="/cdn-cgi/l/email-protection#23404c4d57424057634a59464d0d4f4c4f"
                  aria-label="Email"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius-sm)] border border-zen2-border text-zen2-text-muted transition-colors hover:border-zen2-border-strong hover:text-zen2-text"
                  style={{
                    color: ZEN2_COLORS.textMuted,
                    border: `1px solid ${ZEN2_COLORS.border}`,
                    borderRadius: '8px',
                  }}
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </a>
              </div>
            </div>
            <div className="col-span-2 grid grid-cols-3 gap-6 md:col-span-7">
              <div className="animate-slideInUp" style={{ animationDelay: '100ms' }}>
                <h3 className="text-[13px] font-medium text-zen2-text">Product</h3>
                <ul className="mt-4 space-y-2.5">
                  <li><a href="/" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Home</a></li>
                  <li><a href="/supported" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Supported</a></li>
                  <li><a href="/docs" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>API</a></li>
                  <li><a href="/docs" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Bot</a></li>
                </ul>
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: '200ms' }}>
                <h3 className="text-[13px] font-medium text-zen2-text">Resources</h3>
                <ul className="mt-4 space-y-2.5">
                  <li><a href="/docs" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Docs</a></li>
                  <li><a href="/status" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Status</a></li>
                  <li><a href="/discord" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Discord</a></li>
                </ul>
              </div>
              <div className="animate-slideInUp" style={{ animationDelay: '300ms' }}>
                <h3 className="text-[13px] font-medium text-zen2-text">Legal</h3>
                <ul className="mt-4 space-y-2.5">
                  <li><a href="/docs" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Terms</a></li>
                  <li><a href="/docs" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Privacy</a></li>
                  <li><a href="/docs" className="text-sm text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>Contact</a></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-start justify-between gap-3 border-t border-zen2-border py-6 sm:flex-row sm:items-center">
            <p className="text-[12px] text-zen2-text-faint" style={{ color: ZEN2_COLORS.textFaint }}>
              Greedy © 2025–2026
            </p>
            <a
              className="inline-flex items-center gap-2 text-[12px] font-medium text-zen2-text-muted transition-colors hover:text-zen2-text"
              href="/status"
              style={{ color: ZEN2_COLORS.textMuted }}
            >
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 bg-zen2-success"
                  style={{ backgroundColor: ZEN2_COLORS.success }}
                />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-zen2-success" style={{ backgroundColor: ZEN2_COLORS.success }} />
              </span>
              Operational
            </a>
          </div>
        </div>
      </footer>

      {/* Copy tooltip */}
      {copyTooltip && (
        <div
          className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-zen2-surface-2 border border-zen2-border text-zen2-text px-3 py-1.5 rounded-[var(--zen2-radius)] text-xs font-medium shadow-zen2-lg z-50 animate-scaleIn"
          style={{
            backgroundColor: ZEN2_COLORS.surface2,
            border: `1px solid ${ZEN2_COLORS.border}`,
            color: ZEN2_COLORS.text,
            borderRadius: '12px',
            boxShadow: '0 0 48px rgba(255,255,255,0.08)',
          }}
        >
          {copyTooltip}
        </div>
      )}
    </div>
  )
}

function ResultCard({
  result,
  onCopy,
  copyTooltip,
  compact = false,
}: {
  result: ResolveResponse
  onCopy: (text: string, label?: string) => Promise<void>
  copyTooltip: string | null
  compact?: boolean
}) {
  const statusColor = (status: number) =>
    STATUS_COLORS[status.toString()] || 'text-slate-400'

  const categoryColor = CATEGORY_COLORS[result.provider.category] || CATEGORY_COLORS.unknown
  const verdictColor = VERDICT_COLORS[result.safety.verdict] || VERDICT_COLORS.unchecked

  const needsManualStep = result.status === 'needs_manual_step'

  return (
    <div
      className={`bg-zen2-surface-1 border border-zen2-border rounded-[var(--zen2-radius-lg)] p-5 shadow-zen2-lg ${compact ? 'p-4' : ''} transition-all hover:border-zen2-border-strong/50`}
      style={{
        backgroundColor: ZEN2_COLORS.surface1,
        border: `1px solid ${ZEN2_COLORS.border}`,
        borderRadius: '16px',
        boxShadow: '0 0 48px rgba(255,255,255,0.04)',
      }}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-zen2-accent" style={{ color: ZEN2_COLORS.accent }}>
            {result.requestId}
          </span>
          {result.cached && (
            <span className="px-2 py-0.5 rounded text-xs bg-zen2-success/20 text-zen2-success border border-zen2-success/30" style={{
              backgroundColor: `${ZEN2_COLORS.success}33`,
              color: ZEN2_COLORS.success,
              border: `1px solid ${ZEN2_COLORS.success}4d`,
            }}>
              Cached
            </span>
          )}
        </div>
        <div className="text-right hidden md:block">
          <div className="text-xs text-zen2-text-faint">Latency</div>
          <div className="text-sm font-mono text-zen2-text">{result.latencyMs}ms</div>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold text-zen2-text-faint uppercase tracking-wider">Input URL</span>
          <span className="text-xs text-zen2-text-faint">→</span>
          <span className="text-xs font-mono text-zen2-text truncated max-w-[200px]">{result.inputUrl}</span>
        </div>
        {result.finalUrl && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zen2-text-faint uppercase tracking-wider">Final URL</span>
            <span className="text-xs text-zen2-text-faint">→</span>
            <span className="text-xs font-mono text-zen2-success truncated max-w-[200px]">{result.finalUrl}</span>
          </div>
        )}
        {needsManualStep && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs font-semibold text-zen2-danger uppercase tracking-wider">Manual Step Required</span>
            <span className="text-xs text-zen2-text-faint">Some gates need manual interaction</span>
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
        <span className="px-2 py-1 rounded bg-zen2-surface-2 text-zen2-text-muted text-xs font-bold border border-zen2-border" style={{
          backgroundColor: ZEN2_COLORS.surface2,
          color: ZEN2_COLORS.textMuted,
          border: `1px solid ${ZEN2_COLORS.border}`,
          borderRadius: '8px',
        }}>
          {result.hops} hop{result.hops !== 1 ? 's' : ''}
        </span>
      </div>

      {result.chain.length > 0 && (
        <div className="space-y-2 mb-3">
          <h4 className="text-xs font-semibold text-zen2-text-faint uppercase tracking-wider mb-2">Redirect Chain</h4>
          <div className="space-y-1.5">
            {result.chain.map((hop, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-1 h-1 rounded-full bg-zen2-text-muted mt-1.5 flex-shrink-0" style={{ backgroundColor: ZEN2_COLORS.textMuted }} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-mono ${statusColor(hop.status)}`}>{hop.status}</span>
                    <span className="text-xs text-zen2-text-faint">{hop.method}</span>
                    <span className="text-xs text-zen2-text-faint">{hop.durationMs}ms</span>
                  </div>
                  <div className="text-xs font-mono text-zen2-text truncated">{hop.url}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 pt-3 border-t border-zen2-border" style={{ borderColor: ZEN2_COLORS.border }}>
        {result.finalUrl && (
          <button
            onClick={() => onCopy(result.finalUrl as string, 'Final URL copied')}
            className="text-xs text-zen2-accent hover:text-zen2-accent-hover underline hover:underline transition-colors"
            style={{ color: ZEN2_COLORS.accent }}
          >
            Copy Final URL
          </button>
        )}
        <button
          onClick={() => onCopy(JSON.stringify(result, null, 2), 'JSON copied')}
          className="text-xs text-zen2-text-muted hover:text-zen2-text underline hover:underline transition-colors"
          style={{ color: ZEN2_COLORS.textMuted }}
        >
          Copy JSON
        </button>
      </div>
    </div>
  )
}
