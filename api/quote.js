// Vercel Node function. Configuration is read on the server; never expose mail addresses or keys.
function international(value = '') {
  const digits = value.replace(/[\s().-]/g, '').replace(/^(\+|00)/, '')
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : ''
}
function adsLabel(value = '') {
  return /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : ''
}
function address(value = '') {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)
}
function publicSettings(env) {
  return {
    uk: { whatsapp: international(env.UK_WHATSAPP), call: international(env.UK_PHONE) },
    ghana: { whatsapp: international(env.GHANA_WHATSAPP), call: international(env.GHANA_PHONE) },
    form: Boolean(env.RESEND_API_KEY?.trim() && address(env.QUOTE_TO_EMAIL) && address(env.QUOTE_FROM_EMAIL)),
    ads: {
      id: /^AW-\d+$/.test(env.GOOGLE_ADS_ID) ? env.GOOGLE_ADS_ID : '',
      call: adsLabel(env.ADS_CALL_LABEL), whatsapp: adsLabel(env.ADS_WHATSAPP_LABEL), form: adsLabel(env.ADS_FORM_LABEL),
    },
  }
}
const routes = { 'uk-to-ghana': 'UK to Ghana', 'ghana-to-uk': 'Ghana to UK' }
const methods = { sea: 'Sea freight', air: 'Air freight', unsure: 'Not sure' }
function line(s, size) {
  return typeof s === 'string' && s.length <= size ? s.replace(/[\u0000-\u001F\u007F]/g, ' ').trim() : ''
}
function emailContent(data) {
  if (!data || typeof data !== 'object') return null
  const name = line(data.name, 100)
  const phone = line(data.phone, 28)
  const items = line(data.items, 1500)
  const route = line(data.direction, 20)
  const method = line(data.method, 12)
  if (!name || !items || !/^\+?\d{7,15}$/.test(phone.replace(/[ ().-]/g, '')) || !Object.hasOwn(routes, route) || !Object.hasOwn(methods, method)) return null
  const campaign = Object.entries(data.campaign || {}).filter(([k, v]) => /^(?:utm_[a-z0-9_]{1,60}|gclid)$/i.test(k) && typeof v === 'string').map(([k, v]) => `${k}: ${line(v, 2048)}`)
  return {
    subject: `AquaShipping quote: ${routes[route]} — ${methods[method]}`,
    text: [`Route: ${routes[route]}`, `Name: ${name}`, `Phone / WhatsApp: ${phone}`, `Shipping method: ${methods[method]}`, `Items: ${items}`, ...(campaign.length ? ['', 'Campaign details', ...campaign] : [])].join('\n'),
  }
}
export default async function handler(req, res) {
  const env = process.env
  const settings = publicSettings(env)
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET') return res.status(200).json(settings)
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ accepted: false })
  }
  const fail = (code) => res.status(code).json({ accepted: false })
  if (!settings.form) return fail(503)
  if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403)
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return fail(415)
  if (Number(req.headers['content-length']) > 24576) return fail(413)
  const id = req.headers['idempotency-key'] || ''
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) return fail(400)
  let email
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    if (JSON.stringify(body).length > 24576) return fail(413)
    email = emailContent(body)
  } catch { return fail(400) }
  if (!email) return fail(400)
  try {
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `shipping-quote/${id}` },
      body: JSON.stringify({ from: `AquaShipping <${env.QUOTE_FROM_EMAIL}>`, to: [env.QUOTE_TO_EMAIL], ...email }),
    })
    if (!result.ok || !(await result.json())?.id) return fail(502)
    return res.status(200).json({ accepted: true })
  } catch { return fail(502) }
}
