export const routes = {
  'uk-to-ghana': { origin: 'uk', destination: 'ghana', name: 'UK to Ghana', journey: 'from the UK to Ghana', to: 'Ghana', other: 'ghana-to-uk' },
  'ghana-to-uk': { origin: 'ghana', destination: 'uk', name: 'Ghana to UK', journey: 'from Ghana to the UK', to: 'the UK', other: 'uk-to-ghana' },
} as const

export type Direction = keyof typeof routes
export type Method = 'sea' | 'air' | 'unsure'
export type Shipment = { name: string; phone: string; items: string; method: Method }
export type Choice = 'allow' | 'deny'
type Contact = { whatsapp: string; call: string }
type Ads = Contact & { id: string; form: string }
export type Settings = { form: boolean; uk: Contact; ghana: Contact; ads: Ads }

// Frontend-only customer portal. These records never enter the quote API or ads events.
export const demoStages = ['Created', 'Received', 'In transit', 'Delivered'] as const
export type DemoParcel = {
  id: string; direction: Direction; method: 'sea' | 'air'; label: string; pieces: number
  status: typeof demoStages[number]; owner?: string
}
export const exampleParcels: DemoParcel[] = [
  { id: 'DEMO-UK-101', direction: 'uk-to-ghana', method: 'sea', label: 'Family boxes', pieces: 3, status: 'In transit' },
  { id: 'DEMO-UK-102', direction: 'uk-to-ghana', method: 'air', label: 'Sample parcel', pieces: 1, status: 'Received' },
  { id: 'DEMO-UK-103', direction: 'uk-to-ghana', method: 'sea', label: 'Studio cartons', pieces: 2, status: 'Delivered' },
  { id: 'DEMO-GH-201', direction: 'ghana-to-uk', method: 'air', label: 'Business samples', pieces: 2, status: 'In transit' },
  { id: 'DEMO-GH-202', direction: 'ghana-to-uk', method: 'sea', label: 'Shop cartons', pieces: 4, status: 'Created' },
  { id: 'DEMO-GH-203', direction: 'ghana-to-uk', method: 'air', label: 'Personal parcel', pieces: 1, status: 'Delivered' },
]
export const exampleProfile = { name: 'Ama Demo', email: 'ama@example.test', kind: 'Personal' }
export type DemoSession = { profiles: typeof exampleProfile[]; active: string; parcels: DemoParcel[] }
const demoKey = 'aqua:portal-demo:v1'
export function readDemo(): DemoSession {
  try {
    const saved = JSON.parse(sessionStorage.getItem(demoKey) || 'null')
    if (Array.isArray(saved?.profiles) && Array.isArray(saved.parcels)) return saved
  } catch { /* Allow the sample preview without browser storage. */ }
  return { profiles: [exampleProfile], active: '', parcels: [] }
}
export function saveDemo(data: DemoSession) {
  sessionStorage.setItem(demoKey, JSON.stringify(data))
}

const blank: Settings = {
  form: false, uk: { whatsapp: '', call: '' }, ghana: { whatsapp: '', call: '' },
  ads: { id: '', whatsapp: '', call: '', form: '' },
}
let settings: Promise<Settings> | null = null

async function api(options: RequestInit, timeout: number) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch('/api/quote', { ...options, referrerPolicy: 'no-referrer', signal: controller.signal })
    if (!response.ok) throw new Error('Service unavailable')
    return await response.json()
  } finally {
    window.clearTimeout(timer)
  }
}

// This endpoint returns public contact numbers and tag IDs only, never mail credentials.
export function getSettings(): Promise<Settings> {
  return settings ??= api({ headers: { Accept: 'application/json' } }, 10000).then((config) => {
    return config?.uk && config.ghana && config.ads && typeof config.form === 'boolean' ? config as Settings : blank
  }).catch(() => blank)
}

// Keep campaign information on the landing URL, not in advertising storage.
export function campaignCodes() {
  return Object.fromEntries(Array.from(new URLSearchParams(location.search)).filter(([key]) => /^(?:utm_[a-z0-9_]{1,60}|gclid)$/i.test(key)))
}

export async function requestQuote(body: string, id: string) {
  const data = await api({
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id }, body,
  }, 16000)
  if (data?.accepted !== true) throw new Error('Quote not confirmed')
}

const preference = 'aqua:measurement:v1'
export function getChoice(): Choice | null {
  try {
    const option = JSON.parse(localStorage.getItem(preference) || 'null')
    if (option?.expires > Date.now() && (option.value === 'deny' || option.value === 'allow')) return option.value
  } catch { /* Storage can be blocked by the browser. */ }
  return null
}

export function rememberChoice(value: Choice) {
  try {
    localStorage.setItem(preference, JSON.stringify({ value, expires: Date.now() + 180 * 86400000 }))
  } catch { /* Keep the choice in React state for this visit. */ }
}

declare global {
  interface Window {
    dataLayer: IArguments[]
    gtag: (...args: unknown[]) => void
  }
}

// Google's queue uses the arguments object rather than a regular event array.
window.dataLayer = window.dataLayer || []
window.gtag = window.gtag || function () {
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments)
}
const denied = { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }
window.gtag('consent', 'default', denied)
let active: Ads | null = null
let loaded = false

export function configureMeasurement(ads: Ads, choice: Choice | null) {
  const allowed = choice === 'allow' && /^AW-\d+$/.test(ads.id)
  active = allowed ? ads : null
  if (choice || loaded) window.gtag('consent', 'update', allowed ? { ...denied, ad_storage: 'granted', ad_user_data: 'granted' } : denied)
  if (!allowed && loaded) {
    // Remove Google Ads click cookies scoped to the landing subdomain on withdrawal.
    for (const entry of document.cookie.split(';')) {
      const name = entry.split('=')[0].trim()
      if (/^_gcl_[a-z0-9_]+$/i.test(name)) document.cookie = `${name}=; Max-Age=0; path=/; domain=${location.hostname}`
    }
  }
  // Basic consent mode: even the external script is withheld until opt-in.
  if (!allowed || loaded) return
  loaded = true
  window.gtag('js', new Date())
  window.gtag('config', ads.id, { allow_ad_personalization_signals: false, cookie_domain: location.hostname })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ads.id}`
  document.head.appendChild(script)
}

export function conversion(kind: 'call' | 'whatsapp' | 'form', requestId?: string) {
  if (!active || !/^[\w-]+$/.test(active[kind])) return
  try {
    window.gtag('event', 'conversion', {
      send_to: `${active.id}/${active[kind]}`,
      ...(kind === 'form' && requestId ? { transaction_id: requestId } : {}),
    })
  } catch { /* A blocked tag must not turn an accepted request into an error. */ }
}
