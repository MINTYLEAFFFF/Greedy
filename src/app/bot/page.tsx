import { Logo } from '@/components/Logo'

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

export default function BotPage() {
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
      <nav className="fixed left-0 right-0 top-0 z-50 border-b border-zen2-border">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex h-16 items-center gap-6">
            <a href="/" className="group flex shrink-0 items-center gap-2.5" style={{ color: ZEN2_COLORS.text }}>
              <div className="flex h-8 w-8 items-center justify-center" style={{ boxShadow: '0 0 10px rgba(168,85,247,0.7)' }}>
                <Logo />
              </div>
              <span className="font-display text-[15px] font-semibold tracking-tight" style={{ fontFamily: 'var(--font-display-v2)' }}>
                Gre<span style={{ color: ZEN2_COLORS.accent }}>edy</span>
              </span>
            </a>
            <div className="hidden flex-1 md:flex">
              <div className="flex items-center gap-1">
                <a href="/" className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted, borderRadius: '8px' }}>
                  Home
                </a>
                <a href="/supported" className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted, borderRadius: '8px' }}>
                  Supported
                </a>
                <a href="/pricing" className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted, borderRadius: '8px' }}>
                  API
                </a>
                <a href="/bot" className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-accent" style={{ color: ZEN2_COLORS.accent, borderRadius: '8px' }}>
                  Bot
                </a>
                <a href="/docs" className="rounded-[var(--zen2-radius-sm)] px-3 py-2 text-sm font-medium transition-colors text-zen2-text-muted hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted, borderRadius: '8px' }}>
                  Blog
                </a>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-0.5">
              <a href="/status" className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius)] text-zen2-text-muted transition-colors hover:bg-zen2-surface-2 hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted, borderRadius: '12px' }} aria-label="Status">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              </a>
              <a href="/contact" className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius)] text-zen2-text-muted transition-colors hover:bg-zen2-surface-2 hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted, borderRadius: '12px' }} aria-label="Contact">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
              </a>
              <a href="/discord" className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--zen2-radius)] text-zen2-text-muted transition-colors hover:bg-zen2-surface-2 hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted, borderRadius: '12px' }} aria-label="Discord">
                <img alt="Discord" width={16} height={16} decoding="async" className="opacity-70" src="/discord.svg" />
              </a>
              <button type="button" className="inline-flex items-center justify-center gap-2 rounded-[var(--zen2-radius-sm)] bg-zen2-accent px-3 py-2 text-[13px] font-medium text-zen2-accent-fg transition-colors hover:bg-zen2-accent-hover" style={{ backgroundColor: ZEN2_COLORS.accent, color: ZEN2_COLORS.accentFg, borderRadius: '8px' }}>
                <svg className="h-4 w-4" viewBox="0 -28.5 256 256" fill="currentColor" preserveAspectRatio="xMidYMid" aria-hidden="true"><path d="M216.856339,16.5966031 C200.285002,8.84328665 182.566144,3.2084988 164.041564,0 C161.766523,4.11318106 159.108624,9.64549908 157.276099,14.0464379 C137.583995,11.0849896 118.072967,11.0849896 98.7430163,14.0464379 C96.9108417,9.64549908 94.1925838,4.11318106 91.8971895,0 C73.3526068,3.2084988 55.6133949,8.86399117 39.0420583,16.6376612 C5.61752293,67.146514 -3.4433191,116.400813 1.08711069,164.955721 C23.2560196,181.510915 44.7403634,191.567697 65.8621325,198.148576 C71.0772151,190.971126 75.7283628,183.341335 79.7352139,175.300261 C72.104019,172.400575 64.7949724,168.822202 57.8887866,164.667963 C59.7209612,163.310589 61.5131304,161.891452 63.2445898,160.431257 C105.36741,180.133187 151.134928,180.133187 192.754523,160.431257 C194.506336,161.891452 196.298154,163.310589 198.110326,164.667963 C191.183787,168.842556 183.854737,172.420929 176.223542,175.320965 C180.230393,183.341335 184.861538,190.991831 190.096624,198.16893 C211.238746,191.588051 232.743023,181.531619 254.911949,164.955721 C260.227747,108.668201 245.831087,59.8662432 216.856339,16.5966031 Z M85.4738752,135.09489 C72.8290281,135.09489 62.4592217,123.290155 62.4592217,108.914901 C62.4592217,94.5396472 72.607595,82.7145587 85.4738752,82.7145587 C98.3405064,82.7145587 108.709962,94.5189427 108.488529,108.914901 C108.508531,123.290155 98.3405064,135.09489 85.4738752,135.09489 Z M170.525237,135.09489 C157.88039,135.09489 147.510584,123.290155 147.510584,108.914901 C147.510584,94.5396472 157.658606,82.7145587 170.525237,82.7145587 C183.391518,82.7145587 193.761324,94.5189427 193.539891,108.914901 C193.539891,123.290155 183.391518,135.09489 170.525237,135.09489 Z"/></svg>
                Login
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="h-16" />

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-12">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-display font-bold tracking-tight" style={{ fontFamily: 'var(--font-display-v2)' }}>
              Discord Bot
            </h1>
            <p className="mt-2 text-zen2-text-muted">
              Bypass links directly in Discord with the Greedy bot.
            </p>
          </div>

          <div className="bg-zen2-surface-1 border border-zen2-border rounded-[var(--zen2-radius-lg)] p-8">
            <h2 className="text-xl font-display font-semibold mb-4" style={{ fontFamily: 'var(--font-display-v2)' }}>
              Add Greedy to Discord
            </h2>
            <p className="text-zen2-text-muted mb-6">
              Invite the Greedy bot to your Discord server to bypass links
              directly in chat. Just mention the bot with a link and it will
              reply with the final destination.
            </p>
            <a
              href="https://discord.com/api/oauth2/authorize?client_id=0&permissions=0&scope=bot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-[var(--zen2-radius)] bg-zen2-accent px-5 py-2.5 text-sm font-medium text-zen2-accent-fg transition-colors hover:bg-zen2-accent-hover shadow-zen2-accent/20"
              style={{
                backgroundColor: ZEN2_COLORS.accent,
                color: ZEN2_COLORS.accentFg,
                borderRadius: '12px',
                boxShadow: '0 0 24px rgba(168,85,247,0.2)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M216.856339,16.5966031 C200.285002,8.84328665 182.566144,3.2084988 164.041564,0 C161.766523,4.11318106 159.108624,9.64549908 157.276099,14.0464379 C137.583995,11.0849896 118.072967,11.0849896 98.7430163,14.0464379 C96.9108417,9.64549908 94.1925838,4.11318106 91.8971895,0 C73.3526068,3.2084988 55.6133949,8.86399117 39.0420583,16.6376612 C5.61752293,67.146514 -3.4433191,116.400813 1.08711069,164.955721 C23.2560196,181.510915 44.7403634,191.567697 65.8621325,198.148576 C71.0772151,190.971126 75.7283628,183.341335 79.7352139,175.300261 C72.104019,172.400575 64.7949724,168.822202 57.8887866,164.667963 C59.7209612,163.310589 61.5131304,161.891452 63.2445898,160.431257 C105.36741,180.133187 151.134928,180.133187 192.754523,160.431257 C194.506336,161.891452 196.298154,163.310589 198.110326,164.667963 C191.183787,168.842556 183.854737,172.420929 176.223542,175.320965 C180.230393,183.341335 184.861538,190.991831 190.096624,198.16893 C211.238746,191.588051 232.743023,181.531619 254.911949,164.955721 C260.227747,108.668201 245.831087,59.8662432 216.856339,16.5966031 Z M85.4738752,135.09489 C72.8290281,135.09489 62.4592217,123.290155 62.4592217,108.914901 C62.4592217,94.5396472 72.607595,82.7145587 85.4738752,82.7145587 C98.3405064,82.7145587 108.709962,94.5189427 108.488529,108.914901 C108.508531,123.290155 98.3405064,135.09489 85.4738752,135.09489 Z M170.525237,135.09489 C157.88039,135.09489 147.510584,123.290155 147.510584,108.914901 C147.510584,94.5396472 157.658606,82.7145587 170.525237,82.7145587 C183.391518,82.7145587 193.761324,94.5189427 193.539891,108.914901 C193.539891,123.290155 183.391518,135.09489 170.525237,135.09489 Z"/>
              </svg>
              Add to Discord
            </a>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-display font-semibold mb-4" style={{ fontFamily: 'var(--font-display-v2)' }}>
              Commands
            </h2>
            <div className="space-y-3">
              <div className="bg-zen2-surface-2 p-3 rounded-[var(--zen2-radius)] border border-zen2-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-zen2-accent">/bypass</span>
                  <span className="text-zen2-text-muted text-sm">Bypass a link and get the final destination</span>
                </div>
                <p className="text-xs text-zen2-text-muted mt-1">
                  Usage: <span className="font-mono">/bypass url:https://t.co/...</span>
                </p>
              </div>
              <div className="bg-zen2-surface-2 p-3 rounded-[var(--zen2-radius)] border border-zen2-border">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-zen2-accent">/status</span>
                  <span className="text-zen2-text-muted text-sm">Check Greedy service status</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="zen2-rule-t relative mt-auto w-full bg-zen2-bg" style={{ fontFamily: 'var(--font-sans-v2)' }}>
        <div className="mx-auto w-full max-w-6xl px-6">
          <div className="flex flex-col items-start justify-between gap-3 border-t border-zen2-border py-6 sm:flex-row sm:items-center">
            <p className="text-[12px] text-zen2-text-faint" style={{ color: ZEN2_COLORS.textFaint }}>
              Greedy © 2025–2026
            </p>
            <a href="/" className="text-[12px] font-medium text-zen2-text-muted transition-colors hover:text-zen2-text" style={{ color: ZEN2_COLORS.textMuted }}>
              Back to Resolver
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
