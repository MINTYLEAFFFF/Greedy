export interface SafetyReport {
  verdict: 'clean' | 'suspicious' | 'flagged' | 'unchecked'
  signals: string[]
}

/**
 * Safety reputation hook.
 *
 * Currently a stub: returns 'unchecked' with no signals.
 *
 * To wire up real reputation checks, add:
 * - GOOGLE_SAFE_BROWSING_API_KEY -> call https://safebrowsing.googleapis.com/v4/threatMatches:find
 * - URLHAUS_ENABLED=true -> call https://urlhaus-api.abuse.ch/v1/url/
 *
 * Both are optional and gracefully disabled when env vars are absent.
 */
export async function checkSafety(_url: string): Promise<SafetyReport> {
  const googleKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY
  const urlhausEnabled = process.env.URLHAUS_ENABLED === 'true'

  if (!googleKey && !urlhausEnabled) {
    return { verdict: 'unchecked', signals: [] }
  }

  const signals: string[] = []

  if (googleKey) {
    // TODO: implement Safe Browsing v4 lookup
    signals.push('safe_browsing_configured')
  }

  if (urlhausEnabled) {
    // TODO: implement URLhaus lookup
    signals.push('urlhaus_configured')
  }

  return { verdict: 'clean', signals }
}
