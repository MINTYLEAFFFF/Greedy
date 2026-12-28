export const dynamic = 'force-dynamic'

const EXAMPLE_URL = 'https://t.co/example123'

const CURL_SNIPPET = `curl -X POST https://your-app.vercel.app/api/v1/resolve \
  -H "Content-Type: application/json" \
  -d '{"url": "${EXAMPLE_URL}"}'`

const JS_SNIPPET = `fetch('/api/v1/resolve', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url: '${EXAMPLE_URL}' }),
})
  .then((r) => r.json())
  .then(console.log)`

const PYTHON_SNIPPET = `import requests

response = requests.post(
    'https://your-app.vercel.app/api/v1/resolve',
    json={'url': '${EXAMPLE_URL}'},
)
print(response.json())`

const EXAMPLE_RESPONSE = JSON.stringify(
  {
    requestId: 'req_1700000000_abcd',
    status: 'resolved',
    inputUrl: 'https://t.co/example123',
    finalUrl: 'https://example.com/destination',
    hops: 2,
    chain: [
      { url: 'https://t.co/example123', status: 301, method: 'HEAD', durationMs: 42 },
      { url: 'https://example.com/', status: 200, method: 'HEAD', durationMs: 138 },
    ],
    provider: { id: 'http-redirect', label: 'HTTP Redirect Chain', category: 'direct' },
    safety: { verdict: 'clean', signals: [] },
    cached: false,
    ttlSeconds: 900,
    latencyMs: 185,
  },
  null,
  2
)

export default function DocsPage() {
  return (
    <div className="min-h-screen p-4 md:p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">API Docs<span className="text-violet-500"> • LinkForge Resolver</span></h1>
        <p className="text-slate-400 mt-1">
          Programmatic access to link unshortening, redirect-chain inspection, and gate diagnostics.
        </p>
      </header>

      <div className="max-w-4xl mx-auto space-y-8">
        <section className="glass-panel rounded-2xl p-6 shadow-xl border border-slate-700/30">
          <h2 className="text-xl font-semibold text-slate-200 mb-6">POST /api/v1/resolve</h2>
          <p className="text-sm text-slate-400 mb-4">
            Resolve a single URL. Accepts both GET query param and POST JSON body.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700">
              <h3 className="text-xs font-bold text-violet-400 mb-2 uppercase tracking-wider">GET</h3>
              <code className="text-xs font-mono text-slate-300 block">
                /api/v1/resolve?url=https://...
              </code>
              <p className="text-xs text-slate-500 mt-1">
                Optional: <code className="text-violet-300">forceRefresh=true</code> to bypass cache.
              </p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700">
              <h3 className="text-xs font-bold text-violet-400 mb-2 uppercase tracking-wider">POST</h3>
              <code className="text-xs font-mono text-slate-300 block mb-1">
                {`{ "url": "https://...", "forceRefresh": false }`}
              </code>
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-6 shadow-xl border border-slate-700/30">
          <h2 className="text-xl font-semibold text-slate-200 mb-4">Response Schema</h2>
          <pre className="bg-[#0b0f19] rounded-xl p-4 overflow-x-auto text-xs font-mono text-slate-300 border border-slate-700">{EXAMPLE_RESPONSE}</pre>
        </section>

        <section className="glass-panel rounded-2xl p-6 shadow-xl border border-slate-700/30">
          <h2 className="text-xl font-semibold text-slate-200 mb-4">Code Snippets</h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-300 mb-2">cURL</h3>
              <pre className="bg-[#0b0f19] rounded-xl p-4 overflow-x-auto text-xs font-mono text-slate-300 border border-slate-700">{CURL_SNIPPET}</pre>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-300 mb-2">JavaScript (fetch)</h3>
              <pre className="bg-[#0b0f19] rounded-xl p-4 overflow-x-auto text-xs font-mono text-slate-300 border border-slate-700">{JS_SNIPPET}</pre>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-300 mb-2">Python (requests)</h3>
              <pre className="bg-[#0b0f19] rounded-xl p-4 overflow-x-auto text-xs font-mono text-slate-300 border border-slate-700">{PYTHON_SNIPPET}</pre>
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-6 shadow-xl border border-slate-700/30">
          <h2 className="text-xl font-semibold text-slate-200 mb-4">Other Endpoints</h2>
          <div className="space-y-2 text-sm text-slate-300">
            <div className="flex justify-between">
              <span className="font-mono">POST /api/v1/batch</span>
              <span className="text-slate-500">Resolve up to 10 URLs with concurrency cap</span>
            </div>
            <div className="flex justify-between">
              <span className="font-mono">GET /api/v1/stats</span>
              <span className="text-slate-500">Cache hit rate, provider health, recent lookups</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
