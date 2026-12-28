import { lookup } from 'dns'

const ALLOWED_SCHEMES = new Set(['http:', 'https:'])

const PRIVATE_IPV4_PREFIXES = [
  '10.',
  '172.16.',
  '172.17.',
  '172.18.',
  '172.19.',
  '172.20.',
  '172.21.',
  '172.22.',
  '172.23.',
  '172.24.',
  '172.25.',
  '172.26.',
  '172.27.',
  '172.28.',
  '172.29.',
  '172.30.',
  '172.31.',
  '192.168.',
]

const LOOPBACK_IPS = new Set(['127.0.0.1', '0.0.0.0', '::1', '0:0:0:0:0:0:0:1'])

const LINK_LOCAL_PREFIXES = ['169.254.', 'fe80:']

const METADATA_IPS = new Set([
  '169.254.169.254',
  '169.254.169.253',
])

export interface ValidatedUrl {
  url: string
  scheme: string
  hostname: string
  port: string | null
}

export class SsrfError extends Error {
  constructor(public reason: string) {
    super(reason)
    this.name = 'SsrfError'
  }
}

export function parseAndValidateUrl(input: string): ValidatedUrl {
  let url: URL

  try {
    url = new URL(input)
  } catch {
    throw new SsrfError('invalid_url')
  }

  if (!ALLOWED_SCHEMES.has(url.protocol)) {
    throw new SsrfError(`scheme_not_allowed: ${url.protocol}`)
  }

  if (!url.hostname) {
    throw new SsrfError('no_hostname')
  }

  return {
    url: url.toString(),
    scheme: url.protocol,
    hostname: url.hostname,
    port: url.port || null,
  }
}

export function isBlockedIp(ip: string): boolean {
  if (LOOPBACK_IPS.has(ip)) return true

  for (const prefix of PRIVATE_IPV4_PREFIXES) {
    if (ip.startsWith(prefix)) return true
  }

  for (const prefix of LINK_LOCAL_PREFIXES) {
    if (ip.startsWith(prefix)) return true
  }

  if (METADATA_IPS.has(ip)) return true

  // IPv6 private ranges
  if (ip.startsWith('fc00:') || ip.startsWith('fd00:')) return true

  return false
}

export async function resolveHostname(hostname: string): Promise<string[]> {
  return new Promise((resolve, reject) => {
    lookup(hostname, { all: true }, (err, addresses) => {
      if (err) {
        reject(err)
      } else {
        const addrList = Array.isArray(addresses) ? addresses : [addresses]
        const ips = addrList.map((a) => a.address)
        resolve(ips)
      }
    })
  })
}

export async function ssrfSafe(input: string): Promise<{ ok: true; url: ValidatedUrl; ips: string[] } | { ok: false; reason: string }> {
  let validated: ValidatedUrl

  try {
    validated = parseAndValidateUrl(input)
  } catch (e) {
    if (e instanceof SsrfError) return { ok: false, reason: e.reason }
    return { ok: false, reason: 'invalid_url' }
  }

  let ips: string[]
  try {
    ips = await resolveHostname(validated.hostname)
  } catch {
    return { ok: false, reason: 'dns_lookup_failed' }
  }

  if (ips.length === 0) {
    return { ok: false, reason: 'no_addresses' }
  }

  for (const ip of ips) {
    if (isBlockedIp(ip)) {
      return { ok: false, reason: 'blocked_ip' }
    }
  }

  return { ok: true, url: validated, ips }
}
