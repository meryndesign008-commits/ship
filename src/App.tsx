import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  ArrowLeft, ArrowLeftRight, ArrowRight, Check, CheckCircle2, CircleHelp,
  ClipboardCheck, Clock3, Copy, FileText, LayoutDashboard, LoaderCircle, LockKeyhole, MessageCircleMore, PackageOpen, PackageSearch,
  Phone, Plane, Plus, Route, Ship, Tag, Trash2, UserRound, X,
} from 'lucide-react'
import {
  campaignCodes, configureMeasurement, conversion, getChoice, getSettings,
  demoStages, exampleParcels, exampleProfile, readDemo, saveDemo, type DemoParcel, type DemoSession,
  rememberChoice, requestQuote, routes, type Choice, type Direction,
  type Method, type Settings, type Shipment,
} from './shipping'

type Channel = 'whatsapp' | 'call'
type Overlay = Channel | 'cookies' | { draft: string } | null
type Freight = Exclude<Method, 'unsure'>
const customerTitles = {
  'shipment-tracking': 'Shipment tracking', 'customer-dashboard': 'Customer dashboard',
  'sign-in': 'Sign in', 'create-account': 'Create account', account: 'My account',
  'my-shipments': 'My shipments', 'new-shipment': 'New shipment',
  'packing-guide': 'Packing guide', 'help-centre': 'Help centre',
}
type CustomerPage = keyof typeof customerTitles
function isCustomerPage(slug: string): slug is CustomerPage { return Object.hasOwn(customerTitles, slug) }
type Page = 'landing' | 'privacy' | 'thanks' | 'quote' | Freight | CustomerPage
const pagePaths: Record<string, Page> = {
  '/privacy-policy': 'privacy', '/thank-you': 'thanks', '/instant-quote': 'quote',
  '/sea-freight': 'sea', '/air-freight': 'air',
}

function shippingLink(path: Direction | 'instant-quote' | `${Freight}-freight` | CustomerPage, direction?: Direction, method?: Method) {
  const query = new URLSearchParams(campaignCodes())
  if (direction) query.set('route', direction)
  if (method && method !== 'unsure') query.set('method', method)
  return `/${path}${query.size ? `?${query}` : ''}`
}

type ShippingContext = {
  direction: Direction
  settings: Settings | null
  show: (overlay: Overlay) => void
  method: Method
  quote: () => void
}
const Shipping = createContext<ShippingContext>(null!)
const useShipping = () => useContext(Shipping)

function currentPage(): { page: Page; direction: Direction; sent: boolean } {
  const path = location.pathname.replace(/\/(?:index\.html)?$/, '')
  const slug = path.slice(1)
  const page = isCustomerPage(slug) ? slug : pagePaths[path] ?? 'landing'
  const reverse = page === 'landing' ? path === '/ghana-to-uk' : new URLSearchParams(location.search).get('route') === 'ghana-to-uk'
  return { page, direction: reverse ? 'ghana-to-uk' : 'uk-to-ghana', sent: page === 'thanks' && history.state?.submitted === true }
}

function Wordmark() {
  return (
    <div aria-label="AquaShipping" className="wordmark inline-flex items-center">
      <svg viewBox="0 0 60 48" aria-hidden="true" fill="none">
        <path fill="#03B2B9" d="M1 26C14 21 17 1 34 1c9 0 17 5 21 12C33 2 27 32 1 26Z" />
        <path fill="#03869F" d="M0 30C28 35 34 4 59 18 38 14 31 49 0 30Z" />
        <path fill="#092C4D" d="M5 38c24 10 33-18 55-15-20 5-23 37-55 15Z" />
      </svg>
      <span>Aqua<span>Shipping</span></span>
    </div>
  )
}

function WhatsAppIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path fillRule="evenodd" d="M12.04 1a10.89 10.89 0 0 0-9.45 16.28L1 23l5.86-1.53A10.91 10.91 0 1 0 12.04 1Zm0 1.98a8.93 8.93 0 1 1-4.56 16.61l-.35-.21-3.3.86.88-3.23-.23-.37a8.91 8.91 0 0 1 7.56-13.66Z" />
      <path d="M9.21 6.97c-.2-.44-.4-.45-.61-.46l-.54-.01c-.19 0-.5.07-.77.36-.26.28-1.02 1-1.02 2.44s1.05 2.82 1.2 3.02c.14.19 2.03 3.13 5 4.4.7.3 1.24.47 1.66.61.7.22 1.33.19 1.84.11.57-.08 1.76-.71 2.01-1.4.24-.68.24-1.26.16-1.39-.07-.12-.27-.19-.55-.34-.3-.14-1.73-.85-2-.95-.26-.09-.46-.14-.65.15-.2.29-.76.95-.93 1.15-.17.19-.34.22-.63.07-.29-.15-1.23-.46-2.35-1.46a8.97 8.97 0 0 1-1.61-2.02c-.17-.29-.03-.45.12-.59.13-.13.29-.34.44-.51.14-.17.19-.29.29-.49.09-.19.04-.36-.03-.51-.07-.14-.63-1.58-.94-2.18Z" />
    </svg>
  )
}

function Flag({ country }: { country: 'uk' | 'ghana' }) {
  return (
    <span className="flag" aria-hidden="true">
      {country === 'uk' ? (
        <svg viewBox="0 0 60 60" fill="none">
          <path fill="#062976" d="M0 0h60v60H0z" />
          <path d="M-18-1 78 61m0-62L-18 61" stroke="white" strokeWidth="12" />
          <path fill="#D5092C" d="m30 30-48-31v5l41 26ZM30 30l48-31h-8L30 25ZM30 30l48 31v-5L37 30ZM30 30l-48 31h8l40-26Z" />
          <path d="M0 30h60M30 0v60" stroke="white" strokeWidth="20" />
          <path d="M0 30h60M30 0v60" stroke="#E0082D" strokeWidth="12" />
        </svg>
      ) : (
        <svg viewBox="0 0 60 60">
          <path fill="#CE1126" d="M0 0h60v21H0z" /><path fill="#FCD116" d="M0 20h60v21H0z" />
          <path fill="#006B3F" d="M0 40h60v20H0z" /><path d="m30 19.7 2.55 7.87h8.3l-6.7 4.85 2.56 7.88L30 35.43l-6.71 4.87 2.56-7.88-6.71-4.85h8.3Z" />
        </svg>
      )}
    </span>
  )
}

function RouteMark() {
  const { direction } = useShipping()
  const { origin, destination, name } = routes[direction]
  return (
    <div className="route-mark inline-flex items-center" role="img" aria-label={name}>
      <Flag country={origin} />
      <span className="flight-path" aria-hidden="true">
        <svg viewBox="0 0 102 32" fill="none"><path d="M2 23Q19 11 35 10M67 10Q85 11 100 23" stroke="currentColor" strokeDasharray="3.3 5.2" strokeLinecap="round" strokeWidth="1.75" /></svg>
        <Plane size={22} strokeWidth={1.5} fill="currentColor" />
      </span>
      <Flag country={destination} />
    </div>
  )
}

function message(direction: Direction, details?: Shipment, method: Method = 'unsure') {
  if (!details && method !== 'unsure') return `Hi AquaShipping, I’d like a free quote for ${method} freight ${routes[direction].journey}.`
  const intro = `Hi AquaShipping, I’d like a free quote to ship items ${routes[direction].journey}.`
  if (!details) return `${intro} Could you help me choose between sea and air freight?`
  return `${intro}\n\nName: ${details.name}\nPhone / WhatsApp: ${details.phone}\nItems: ${details.items}\nShipping method: ${{ sea: 'Sea freight', air: 'Air freight', unsure: 'Not sure' }[details.method]}`
}

function Contact({ channel, label, className = '' }: { channel: Channel; label?: string; className?: string }) {
  const { direction, settings, show, method } = useShipping()
  const number = settings?.[routes[direction].origin][channel]
  const chat = channel === 'whatsapp'
  const styles = `action ${chat ? 'whatsapp' : 'call'} ${className}`
  const children = <>{chat ? <WhatsAppIcon /> : <Phone size={19} strokeWidth={2.15} />}<span>{label ?? (chat ? 'WhatsApp us' : 'Call us')}</span></>
  if (!number) return <button className={styles} type="button" onClick={() => show(channel)}>{children}</button>
  return (
    <a className={styles} onClick={() => conversion(channel)} target={chat ? '_blank' : undefined} rel="noopener noreferrer"
      href={chat ? `https://wa.me/${number}?text=${encodeURIComponent(message(direction, undefined, method))}` : `tel:+${number}`}>
      {children}
    </a>
  )
}

function Header({ landing }: { landing: boolean }) {
  const { direction } = useShipping()
  const other = routes[direction].other
  return (
    <header className="main-header">
      <div className="wrap flex h-full items-center justify-between">
        <Wordmark />
        {landing ? <div className="header-actions flex items-center">
          <a className="switch-direction inline-flex items-center" href={`/${other}${location.search}`} aria-label={`Switch direction to ${routes[other].name}`}>
            <ArrowLeftRight size={19} strokeWidth={2.25} />{routes[other].name}
          </a>
          <Contact channel="call" className="header-call" />
        </div> : <a className="back-link inline-flex items-center gap-2" href={shippingLink(direction)}><ArrowLeft size={18} /> Back to shipping</a>}
      </div>
    </header>
  )
}

function Mark({ children }: { children: ReactNode }) {
  return (
    <span className="marked">{children}
      <svg aria-hidden="true" viewBox="0 0 275 20" preserveAspectRatio="none"><path fill="#FFBB27" d="M1.6 15C34.7 2.3 183-6.3 258.5 6.8l-6.2.8c8.6 1.9 16.7 3.9 21.4 6.2 1.8.9 1.2 2.1-1.5 1.8C189.4 5.7 68.4 12.4 6.6 19.7.9 20.4-1.3 16.9 1.6 15Z" /></svg>
    </span>
  )
}

function Hero() {
  const { direction } = useShipping()
  const uk = direction === 'uk-to-ghana'
  return (
    <section className={`hero ${uk ? '' : 'reverse'}`}>
      <div className="wrap hero-inner relative z-10">
        <RouteMark />
        <h1 aria-live="polite">{uk ? <>Ship from the<br />UK to <Mark>Ghana</Mark></> : <>Ship from<br />Ghana to the <Mark>UK</Mark></>}</h1>
        <p className="hero-copy">{uk ? <>Send your items to Ghana by <strong>sea or air</strong>. Get a free quote based on what you’re shipping.</> : <><strong>Sea and air freight</strong> for people and businesses in Ghana. Get a free quote for your UK shipment.</>}</p>
        <div className="hero-actions flex items-center">
          <Contact channel="whatsapp" />
          <a className="action primary" href={shippingLink('instant-quote', direction)}>Instant quote<ArrowRight size={20} strokeWidth={2.35} /></a>
        </div>
        <div className="trust flex flex-wrap items-center">
          {['Free quotes', 'Two-way shipping', 'Sea & air freight'].map((fact) => <span key={fact} className="inline-flex items-center"><Check size={16} strokeWidth={3.2} />{fact}</span>)}
        </div>
      </div>
      <picture className="hero-art" aria-hidden="true">
        <source media="(max-width: 760px)" srcSet="/ocean-small.webp 760w, /ocean-medium.webp 1100w" sizes="105vw" />
        <img src="/ocean.webp" srcSet="/ocean-medium.webp 1100w, /ocean.webp 1536w" sizes="70vw" width="1536" height="1024" alt="" fetchPriority="high" />
      </picture>
      <svg className="sea-edge" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 19C405 127 957 -16 1440 31V80H0Z" fill="white" /></svg>
    </section>
  )
}

const methods = [
  { id: 'sea', name: 'Sea freight', use: 'For larger shipments when you’re not in a hurry.', speed: 'Usually slower than air', cost: 'Often lower for bigger loads', picture: '/sea.webp' },
  { id: 'air', name: 'Air freight', use: 'For smaller shipments or items you need sooner.', speed: 'Usually faster than sea', cost: 'Typically higher than sea', picture: '/air.webp' },
] as const

function Comparison() {
  const { direction } = useShipping()
  return (
    <section className="comparison wrap" aria-labelledby="compare-title">
      <h2 id="compare-title" className="text-center">Choose how you ship</h2>
      <div className="comparison-grid grid md:grid-cols-2">
        {methods.map((entry) => (
          <article key={entry.id} className={`mode-card ${entry.id}`}>
            <div className="mode-top">
              <div><h3>{entry.name}</h3><p>{entry.use}</p></div>
              <img src={entry.picture} loading="lazy" width="480" height="242" alt="" />
            </div>
            <dl>
              <div><dt><Clock3 />Speed</dt><dd>{entry.speed}</dd></div>
              <div><dt><Tag />Cost</dt><dd>{entry.cost}</dd></div>
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <a className="mode-button inline-flex items-center gap-1.5" href={shippingLink(`${entry.id}-freight`, direction)}><FileText size={17} />{entry.name} guide</a>
              <a className="mode-button inline-flex items-center gap-2" href={shippingLink('instant-quote', direction, entry.id)} aria-label={`Get a ${entry.id} freight quote`}>Get a quote <ArrowRight size={18} strokeWidth={2.4} /></a>
            </div>
          </article>
        ))}
      </div>
      <div className="customer-entry flex flex-wrap items-center justify-center">
        <span>Customer tools · Demo</span>
        <a href={shippingLink('shipment-tracking', direction)}><PackageSearch size={19} />Shipment tracking</a>
        <a href={shippingLink('customer-dashboard', direction)}><LayoutDashboard size={18} />Customer dashboard</a>
        <a href={shippingLink('account', direction)}><UserRound size={18} />My account</a>
      </div>
    </section>
  )
}

function FreightGuide({ service }: { service: Freight }) {
  const { direction } = useShipping()
  const { journey, to } = routes[direction]
  const sea = service === 'sea'
  const entry = methods[sea ? 0 : 1]
  const tips = sea ? [
    ['List your packages', 'Count the packages and describe what’s in each one. Flag anything that needs special handling.'],
    ['Measure the packed size', 'Note the outside length, width and height of each package. Include the units and weight if you know them.'],
    ['Check the total cost', `Ask what the quote covers and whether there are separate charges for customs or delivery in ${to}.`],
  ] : [
    ['Share your deadline', `Mention when your items need to arrive in ${to}. Ask for a current transit estimate before booking.`],
    ['Check air restrictions', 'Describe the contents before packing. Ask whether anything needs special packaging or cannot travel by air.'],
    ['Weigh each package', 'Include the packed weight and dimensions. A light package can still take up a lot of space on a plane.'],
  ]
  return (
    <main className="freight-guide">
      <section className={`mode-card guide-cover ${service}`}>
        <div className="wrap">
          <div>
            <RouteMark />
            <h1>{entry.name}</h1>
            <p className="hero-copy">{sea ? `Sending a larger load ${journey}? Sea freight is often more economical if your dates are flexible.` : `Need your shipment to travel ${journey} sooner? Air freight is usually faster than sea, but typically costs more.`}</p>
            <div className="hero-actions flex items-center">
              <Contact channel="whatsapp" />
              <a className="action primary" href={shippingLink('instant-quote', direction, service)}>Get a free quote<ArrowRight size={20} /></a>
            </div>
          </div>
          <img src={entry.picture} alt="" width="480" height="242" />
        </div>
      </section>
      <section className="wrap guide-tips">
        <h2>Before shipping by {service}</h2>
        <ul className="grid gap-7 md:grid-cols-3">
          {tips.map(([title, copy]) => <li key={title}><h3><CheckCircle2 size={21} />{title}</h3><p>{copy}</p></li>)}
        </ul>
        <a className="customer-link mt-6" href={shippingLink('packing-guide', direction)}>Open the packing guide <ArrowRight size={17} /></a>
      </section>
    </main>
  )
}

function Process() {
  const { direction } = useShipping()
  const uk = direction === 'uk-to-ghana'
  const steps = [
    { title: 'Describe your items', Icon: PackageOpen, copy: uk ? 'Tell us what you want to send to Ghana and how many items you have.' : 'List the personal or business items you want to send to the UK, including quantities.' },
    { title: 'Choose sea or air', Icon: Route, copy: 'Pick a shipping method, or choose “Not sure” if you’d like help deciding.' },
    { title: 'Request a free quote', Icon: MessageCircleMore, copy: 'Include your name and phone or WhatsApp number so we can reply about your shipment.' },
  ]
  return (
    <section className="process text-center" aria-labelledby="steps-title">
      <div className="wrap">
        <h2 id="steps-title">How to get a quote</h2>
        <ol className="steps grid md:grid-cols-3">
          {steps.map(({ title, Icon, copy }, index) => (
            <li className="step relative" key={title}>
              <div className="step-icon relative inline-grid place-items-center"><Icon size={32} strokeWidth={1.85} /><span>{index + 1}</span></div>
              <div><h3>{title}</h3><p>{copy}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Questions() {
  const { direction } = useShipping()
  const [open, setOpen] = useState<number | null>(0)
  const { journey, to, other } = routes[direction]
  const items = [
    [`What affects the cost of shipping to ${to}?`, 'Shipping costs can vary with the route, the size and weight of your shipment, and whether you choose sea or air. If you know the approximate weight or dimensions, add them to your request.'],
    [`Which is quicker ${journey}: sea or air?`, 'Air freight is generally quicker. If you need your items by a particular date, mention it in your request and ask for the current transit estimate before booking.'],
    ['How can I check if I can send an item?', 'Describe the item in your request and ask about any restrictions before you pack it. Requesting a quote does not confirm that an item can be shipped.'],
    ['Can I get a quote without choosing sea or air?', 'Yes. Select “Not sure” on the form and include any priorities, such as keeping costs down or getting your items there sooner.'],
    [`Do you also ship ${routes[other].journey}?`, `Yes, AquaShipping offers sea and air freight in both directions. Select “${routes[other].name}” at the top of the page to request a quote for that route.`],
  ]
  return (
    <section className="questions wrap" aria-labelledby="questions-title">
      <h2 id="questions-title" className="text-center">Frequently asked questions</h2>
      <div className="answers mx-auto">
        {items.map(([title, copy], i) => (
          <div className="answer" key={title}>
            <h3><button type="button" aria-controls={`detail-${i}`} aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between text-left">
              {title}<Plus className="shrink-0" size={21} />
            </button></h3>
            <p id={`detail-${i}`} hidden={open !== i}>{copy}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function PrivacyLink() {
  const { direction } = useShipping()
  return <a className="legal-link" href={`/privacy-policy?route=${direction}`} target="_blank" rel="noopener noreferrer">Privacy policy</a>
}

const emptyItem = { id: 1, description: '', packaging: 'Box', quantity: '1', weight: '', length: '', width: '', height: '' }
const dimensions = [['length', 'Length', '50'], ['width', 'Width', '40'], ['height', 'Height', '30']] as const

// Fictional frontend pricing only. No rate lookup, booking or enquiry submission.
function mockQuote(items: typeof emptyItem[], direction: Direction) {
  let quantity = 0, kg = 0, volume = 0
  for (const item of items) {
    const count = Number(item.quantity)
    quantity += count
    kg += count * Number(item.weight)
    volume += count * Number(item.length) * Number(item.width) * Number(item.height) / 1_000_000
  }
  const uk = direction === 'uk-to-ghana'
  const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: uk ? 'GBP' : 'GHS' })
  const sea = uk ? 6 * quantity + 0.8 * kg + 140 * volume : 75 * quantity + 10 * kg + 1650 * volume
  const air = uk ? 9 * quantity + 4.5 * kg + 350 * volume : 110 * quantity + 55 * kg + 4300 * volume
  return {
    sea: money.format(sea), air: money.format(air),
    summary: `${quantity} ${quantity === 1 ? 'package' : 'packages'} · ${Number(kg.toFixed(2))} kg · ${volume < 0.001 ? '<0.001' : Number(volume.toFixed(3))} m³`,
  }
}

function InstantQuote({ reverse, sending, prepare }: { reverse: () => void; sending: boolean; prepare: (method: Freight, details: string) => void }) {
  const { direction, method } = useShipping()
  const route = routes[direction]
  const [items, setItems] = useState([emptyItem])
  const [calculated, setCalculated] = useState(false)
  const results = useRef<HTMLElement>(null)
  const nextId = useRef(2)
  const rates = calculated ? mockQuote(items, direction) : null
  const details = items.map(i => `${Number(i.quantity)} × ${i.packaging}: ${i.description.trim()} (${Number(i.weight)} kg, ${Number(i.length)} × ${Number(i.width)} × ${Number(i.height)} cm each)`).join('\n')
  function edit(next: typeof items) {
    setItems(next)
    setCalculated(false)
  }
  function addItem() {
    const id = nextId.current++
    edit([...items, { ...emptyItem, id }])
    requestAnimationFrame(() => document.getElementById(`item-${id}`)?.focus())
  }
  function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCalculated(true)
    requestAnimationFrame(() => {
      results.current?.focus({ preventScroll: true })
      results.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    })
  }
  return <section className="customer-page instant-quote" aria-labelledby="instant-title">
    <div className="wrap">
      <div className="customer-title flex flex-wrap items-center justify-between gap-5">
        <h1 id="instant-title">Instant <Mark>quote</Mark></h1>
        <button className="quote-direction" type="button" onClick={reverse} disabled={sending} aria-label={`${route.name}. Switch direction to ${routes[route.other].name}`}>
          <Flag country={route.origin} />{route.name}<Flag country={route.destination} /><ArrowLeftRight size={18} />
        </button>
      </div>
      <p className="instant-note">Compare sea and air freight. This demo uses <strong>mock prices, not AquaShipping rates.</strong></p>
      <div className="instant-layout grid items-start">
        <form className="customer-card item-form" autoComplete="off" onSubmit={compare} aria-labelledby="items-title">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="items-title">Item details</h2>
            {items.length === 1 && items[0] === emptyItem
              ? <button type="button" className="customer-link" onClick={() => edit([{ ...emptyItem, description: 'Clothes and shoes', quantity: '2', weight: '12.5', length: '50', width: '40', height: '30' }])}>Try an example</button>
              : <button type="button" className="customer-link" onClick={() => edit([emptyItem])}>Start over</button>}
          </div>
          <p>Use the packed weight and size per item.</p>
          {items.map((item, index) => {
            const change = (key: keyof Omit<typeof item, 'id'>, value: string) => edit(items.map(row => row.id === item.id ? { ...row, [key]: value } : row))
            return <fieldset key={item.id} aria-label={`Item ${index + 1}`}>
              {items.length > 1 && <div className="flex items-center justify-between"><strong>Item {index + 1}</strong>
                <button className="customer-link" type="button" aria-label={`Remove item ${index + 1}`} onClick={() => edit(items.filter(row => row.id !== item.id))}><Trash2 size={15} />Remove</button>
              </div>}
              <label>Item description<input id={`item-${item.id}`} type="text" name="description" required pattern=".*\S.*" maxLength={100} placeholder="e.g. Clothes and shoes" value={item.description} onChange={e => change('description', e.target.value)} /></label>
              <div className="package-fields grid">
                <label>Packaging<select name="packaging" value={item.packaging} onChange={e => change('packaging', e.target.value)}>{['Box', 'Bag', 'Suitcase', 'Barrel', 'Pallet', 'Other'].map(kind => <option key={kind}>{kind}</option>)}</select></label>
                <label>Quantity<input name="quantity" type="number" inputMode="numeric" min="1" max="9999" step="1" required value={item.quantity} onChange={e => change('quantity', e.target.value)} /></label>
                <label>Weight (kg)<input name="weight" type="number" inputMode="decimal" min="0.01" max="99999" step="0.01" placeholder="12.5" required value={item.weight} onChange={e => change('weight', e.target.value)} /></label>
              </div>
              <div className="size-fields grid grid-cols-3">
                {dimensions.map(([key, label, hint]) => <label key={key}>{label} (cm)<input type="number" name={key} inputMode="decimal" min="0.01" max="9999" step="0.01" placeholder={hint} required value={item[key]} onChange={e => change(key, e.target.value)} /></label>)}
              </div>
            </fieldset>
          })}
          {items.length < 8 ? <button type="button" className="customer-link" onClick={addItem}><Plus size={18} />Add another item</button> : <p>This demo supports up to eight different items.</p>}
          <button type="submit" className="action primary w-full">{rates ? 'View quote options' : 'Get instant quotes'}<ArrowRight size={19} /></button>
        </form>
        <section className="customer-card instant-results" ref={results} tabIndex={-1} aria-labelledby="options-title">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="options-title">Quote options</h2><span className="mock-badge"><Tag size={14} />Mock pricing</span></div>
          <p role="status">{rates ? rates.summary : 'Complete your item details to see both prices.'}</p>
          {(method === 'air' ? [methods[1], methods[0]] : methods).map(entry => <article key={entry.id} className={`mode-card ${entry.id} quote-option`}>
            <div>
              <h3>{entry.name}</h3>
              {rates ? <>
                <strong className="mock-total">{rates[entry.id]} <small>Mock total</small></strong>
                <button type="button" disabled={sending} className="mode-button inline-flex items-center gap-2" aria-label={`Use ${entry.name.toLowerCase()} in quote request`} onClick={() => prepare(entry.id, details)}>Use in request <ArrowRight size={16} /></button>
              </> : <p>{entry.use}</p>}
            </div>
            <img src={entry.picture} alt="" width="480" height="242" />
          </article>)}
          <p className="instant-caption">{rates ? '“Use in request” copies your item details and shipping method into the form below, without the mock price.' : 'Prices are calculated in your browser. Nothing is sent or booked.'}</p>
        </section>
      </div>
    </div>
  </section>
}

function QuoteForm({ setMethod, complete, reverse }: { setMethod: (method: Method) => void; complete: () => void; reverse?: () => void }) {
  const { direction, settings, show, method, quote } = useShipping()
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState('')
  const attempt = useRef<{ body: string; id: string } | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const uk = direction === 'uk-to-ghana'
  const details = () => {
    const fields = new FormData(form.current!)
    const value = (key: string) => (fields.get(key) as string).trim()
    return { name: value('name'), phone: value('phone'), items: value('items'), method }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending || !settings) return
    const data = details()
    const phone = data.phone.replace(/[ ().-]/g, '')
    for (const [field, error] of [
      ['name', !data.name && 'Please enter your name.'],
      ['phone', !/^\+?[0-9]{7,15}$/.test(phone) && 'Use a phone number with 7 to 15 digits.'],
      ['items', !data.items && 'Please describe what you’re sending.'],
    ] as const) {
      if (error) {
        const input = event.currentTarget.elements.namedItem(field) as HTMLInputElement
        input.setCustomValidity(error)
        input.reportValidity()
        return
      }
    }
    if (!settings.form) {
      show({ draft: message(direction, data) })
      return
    }
    setSending(true)
    setProblem('')
    try {
      const body = JSON.stringify({ ...data, direction, campaign: campaignCodes() })
      if (!attempt.current || attempt.current.body !== body) attempt.current = { body, id: crypto.randomUUID() }
      const { id } = attempt.current
      await requestQuote(body, id)
      conversion('form', id)
      complete()
    } catch {
      setProblem('We couldn’t confirm your request. Check your connection and try again, or copy the details to send another way.')
    } finally {
      setSending(false)
    }
  }
  function prepare(service: Freight, description: string) {
    const items = form.current!.elements.namedItem('items') as HTMLTextAreaElement
    items.value = description
    items.setCustomValidity('')
    setMethod(service)
    quote()
  }
  return <>
    {reverse && <InstantQuote reverse={reverse} sending={sending} prepare={prepare} />}
    <section className="quote-section" id="quote" aria-labelledby="quote-heading">
      <div className="wrap quote-layout grid items-center">
        <div className="quote-intro">
          <RouteMark />
          {reverse ? <>
            <h2 id="quote-heading">Request a quote</h2>
            <p>For an actual price, ask AquaShipping to review your shipment {routes[direction].journey}. The demo prices above don’t apply to this request.</p>
          </> : <>
            <h2 id="quote-heading">Get a free quote</h2>
            <p>Tell us about your shipment {routes[direction].journey}.<span> Not sure whether to ship by sea or air? You can leave that decision for later.</span></p>
          </>}
          <div className="quote-contacts flex items-center"><Contact channel="whatsapp" /><Contact channel="call" /></div>
        </div>
        <form ref={form} id="quote-form" tabIndex={-1} aria-labelledby="quote-heading" onSubmit={submit} onInput={(e) => { const el = e.target; if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.setCustomValidity('') }}>
          {settings && !settings.form && <p className="form-notice">Online sending isn’t available yet. You can prepare a draft here and copy it.</p>}
          <div className="field-pair grid sm:grid-cols-2">
            <label>Name<input autoComplete="name" name="name" placeholder="Your name" required maxLength={100} /></label>
            <label>Phone / WhatsApp<input type="tel" inputMode="tel" autoComplete="tel" name="phone" placeholder={uk ? '+44 for UK numbers' : '+233 for Ghana numbers'} required maxLength={28} /></label>
          </div>
          <label>What are you sending?<textarea name="items" rows={3} maxLength={1500} placeholder={`Describe the items going to ${routes[direction].to}. Include sizes or weights if you know them.`} required /></label>
          <fieldset>
            <legend>Shipping method</legend>
            <div className="method-select grid grid-cols-3">
              {([['sea', 'Sea', Ship], ['air', 'Air', Plane], ['unsure', 'Not sure', CircleHelp]] as const).map(([value, label, Icon]) => (
                <label key={value}><input type="radio" name="method" value={value} className="sr-only" checked={method === value} onChange={() => setMethod(value)} /><span><Icon size={18} />{label}</span></label>
              ))}
            </div>
          </fieldset>
          {problem && <div className="form-error" role="alert">{problem} <button type="button" onClick={() => show({ draft: message(direction, details()) })}>Copy request</button></div>}
          <button type="submit" className="action primary w-full" disabled={sending || !settings}>
            {sending || !settings ? <><LoaderCircle size={20} className="animate-spin" />{sending ? 'Sending…' : 'Checking availability…'}</> : <>{settings.form ? 'Request my free quote' : 'Prepare quote request'}<ArrowRight size={19} /></>}
          </button>
          <p className="form-policy">{settings?.form ? 'We use these details to respond to your request. ' : ''}<PrivacyLink /></p>
        </form>
      </div>
    </section>
  </>
}

function usePortalDemo() {
  const [session, setSession] = useState(readDemo)
  const [error, setError] = useState('')
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setSession(readDemo()) }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])
  const user = session.profiles.find(profile => profile.email === session.active)
  const added = session.parcels.filter(parcel => parcel.owner === session.active)
  function commit(next: DemoSession, destination?: string) {
    try { saveDemo(next) } catch {
      setError('Allow session storage to save demo changes in this tab.')
      return false
    }
    setSession(next)
    if (destination) location.assign(destination)
    return true
  }
  return { session, user, added, commit, error }
}
type PortalDemo = ReturnType<typeof usePortalDemo>

function AccountForm({ page, demo }: { page: CustomerPage; demo: PortalDemo }) {
  const { direction } = useShipping()
  const { session, user, commit } = demo
  const editing = page === 'account' && !!user
  const creating = page === 'create-account'
  const signingIn = !creating && !editing
  const [feedback, setFeedback] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const email = String(fields.get('email')).trim().toLowerCase()
    const name = String(fields.get('displayName') ?? '').trim()
    const existing = session.profiles.find(profile => profile.email === email)
    if (!/^[a-z0-9._+-]+@example\.test$/.test(email)) return setFeedback('Use a made-up email ending in @example.test.')
    const dashboard = shippingLink('customer-dashboard', direction)
    if (signingIn) {
      if (!existing) return setFeedback('No matching demo profile in this tab. Create one or use ama@example.test.')
      if (fields.get('code') !== '123456') return setFeedback('Use the demo code 123456. No email is sent.')
      commit({ ...session, active: email }, dashboard)
      return
    }
    if (!name) return setFeedback('Enter a display name for your demo profile.')
    if (creating && existing) return setFeedback('That demo email is already in use. Try signing in instead.')
    const profile = { email, name, kind: String(fields.get('kind')) }
    const profiles = [...session.profiles.filter(item => item.email !== email), profile]
    if (commit({ ...session, profiles, active: email }, editing ? undefined : dashboard) && editing) setFeedback('Demo profile saved in this tab.')
  }
  return <div className="customer-grid">
    <form className="customer-card rr-block" autoComplete="off" onSubmit={submit} onChange={() => setFeedback('')}>
      <h2>{editing ? 'Profile details' : creating ? 'New demo profile' : 'Demo sign-in'}</h2>
      <p>{signingIn ? 'Use the example account or a demo profile you created in this tab.' : 'Use fictional details only. No real account or email is created.'}</p>
      {!signingIn && <label>Display name<input name="displayName" type="text" maxLength={45} defaultValue={editing ? user.name : ''} placeholder="Alex Example" required /></label>}
      <label>Demo email<input name="email" type="email" maxLength={80} defaultValue={creating ? '' : user?.email ?? exampleProfile.email} readOnly={editing} placeholder="alex@example.test" required /></label>
      {signingIn ? <label>Demo code<input name="code" type="text" inputMode="numeric" maxLength={6} placeholder="123456" required /><small>Use 123456 for any demo profile. No email is sent.</small></label>
        : <label>Account type<select name="kind" defaultValue={editing ? user.kind : 'Personal'}><option>Personal</option><option>Business</option></select></label>}
      <p role="status">{feedback}</p>
      <button className="action primary w-full" type="submit">{editing ? 'Save changes' : creating ? 'Create demo account' : 'Sign in to demo'}<ArrowRight size={18} /></button>
      <a className="customer-link" href={shippingLink(editing ? 'customer-dashboard' : creating ? 'sign-in' : 'create-account', direction)}>{editing ? 'Customer dashboard' : creating ? 'Sign in instead' : 'Create a demo account'}</a>
    </form>
    <section className="customer-card light">
      <RouteMark />
      <h2 className="mt-6">{editing ? user.name : 'Your shipping workspace'}</h2>
      <p>{editing ? `${user.kind} demo account` : 'Explore shipment history, try tracking a sample parcel or add a mock shipment.'}</p>
      <p>Real accounts need secure authentication and customer records. This preview uses no passwords and stores changes only in this tab.</p>
      <a className="customer-link" href={shippingLink(editing ? 'my-shipments' : 'customer-dashboard', direction)}>{editing ? 'View my shipments' : 'Preview the dashboard'} <ArrowRight size={17} /></a>
    </section>
  </div>
}

function trackingLink(parcel: DemoParcel) {
  return `${shippingLink('shipment-tracking', parcel.direction)}&ref=${encodeURIComponent(parcel.id)}`
}

function ParcelStatus({ parcel }: { parcel: DemoParcel }) {
  return <span className="parcel-status" data-stage={parcel.status}>{parcel.status}</span>
}

function TrackingPreview({ demo }: { demo: PortalDemo }) {
  const { direction } = useShipping()
  const samples = exampleParcels.filter(parcel => parcel.direction === direction)
  const records = [...demo.added, ...exampleParcels]
  const initial = new URLSearchParams(location.search).get('ref')?.trim().toUpperCase() ?? samples[0].id
  const [input, setInput] = useState(initial)
  const [selected, setSelected] = useState(initial)
  const parcel = records.find(item => item.id === selected)
  function track(value: string) {
    const id = value.trim().toUpperCase()
    const match = records.find(item => item.id === id)
    if (match && match.direction !== direction) return location.assign(trackingLink(match))
    setInput(id)
    setSelected(id)
    history.replaceState(history.state, '', match ? trackingLink(match) : shippingLink('shipment-tracking', direction))
  }
  return <div className="customer-grid mb-5">
    <section className="customer-card">
      <PackageSearch size={32} /><h2>Track a demo shipment</h2>
      <p>Use a sample reference below. This searches mock data, not a live carrier service.</p>
      <form className="rr-block" onSubmit={e => { e.preventDefault(); track(input) }}>
        <label>Tracking number<input type="text" autoComplete="off" maxLength={60} value={input} onChange={e => setInput(e.target.value)} required /></label>
        <button className="action primary w-full" type="submit">Track shipment <ArrowRight size={18} /></button>
      </form>
      <h3>Sample references</h3>
      <div className="flex flex-wrap gap-2 mt-3">{samples.map(item => <button key={item.id} className="sample-ref" aria-pressed={item.id === selected} onClick={() => track(item.id)}>{item.id}</button>)}</div>
      <a className="customer-link" href={shippingLink('customer-dashboard', direction)}>Customer dashboard <ArrowRight size={17} /></a>
    </section>
    <section className="customer-card light" aria-live="polite">
      {parcel ? <>
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4"><strong>Mock shipment</strong><ParcelStatus parcel={parcel} /></div>
        <h2>{parcel.id}</h2>
        <p>{parcel.label} · {parcel.pieces} {parcel.pieces === 1 ? 'package' : 'packages'}<br />{routes[parcel.direction].name} · {parcel.method === 'sea' ? 'Sea' : 'Air'} freight</p>
        <ol className="parcel-timeline">{demoStages.map((stage, i) => {
          const complete = i <= demoStages.indexOf(parcel.status)
          return <li key={stage} className={complete ? 'reached' : ''} aria-current={stage === parcel.status ? 'step' : undefined}><span>{complete && <Check size={15} strokeWidth={3} />}</span>{stage}</li>
        })}</ol>
      </> : <><CircleHelp size={32} /><h2>No matching demo shipment</h2><p>Choose a sample reference or the ID of a demo shipment you created. No live search was made.</p></>}
    </section>
  </div>
}

function TrackingRequest() {
  const { direction } = useShipping()
  const [reference, setReference] = useState('')
  const [feedback, setFeedback] = useState('')
  const preview = useRef<HTMLTextAreaElement>(null)
  const draft = `Hi AquaShipping, could you please update me on my shipment ${routes[direction].journey}?${reference.trim() ? ` My reference is ${reference.trim()}.` : ''}`
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft)
      setFeedback('Message copied. Paste it into your existing AquaShipping conversation.')
    } catch {
      preview.current?.select()
      setFeedback('Use your device’s Copy command to copy the selected message.')
    }
  }
  return <section className="customer-card rr-block"><details>
      <summary>Need an update on a real shipment?<Plus size={20} /></summary>
      <p>Live tracking requires a connected shipment system or carrier API. You can copy this draft into your existing AquaShipping conversation. Nothing is sent here.</p>
      <label>Shipment reference (optional)<input type="text" autoComplete="off" maxLength={80} value={reference} placeholder="Enter your reference" onChange={e => { setReference(e.target.value); setFeedback('') }} /></label>
      <label>Message preview<textarea ref={preview} value={draft} rows={4} readOnly /></label>
      <button type="button" className="action primary" onClick={copy}><Copy size={18} />Copy message</button>
      <p role="status">{feedback}</p>
  </details></section>
}

const packingSteps = [
  ['Check your items', 'Ask AquaShipping about restrictions and any special packing instructions before you pack.'],
  ['Make a list', 'Write down the contents and quantity in each package. Keep a copy for yourself.'],
  ['Protect the contents', 'Use a sturdy outer box, wrap items separately and fill gaps to prevent movement.'],
  ['Measure and weigh', 'Note the outside length, width, height and packed weight of each package, including the units.'],
  ['Confirm the handover', 'Check the paperwork, labelling instructions and handover arrangements with AquaShipping.'],
]

function readPacking(key: string) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || '[]')
    return packingSteps.map((_, index) => saved[index] === true)
  } catch { return packingSteps.map(() => false) }
}

function PackingChecklist({ summary = false }: { summary?: boolean }) {
  const { direction } = useShipping()
  const key = `aqua:packing:${direction}`
  const [done, setDone] = useState(() => readPacking(key))
  const [canSave, setCanSave] = useState(true)
  const count = done.filter(Boolean).length
  useEffect(() => {
    const restore = () => setDone(readPacking(key))
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [key])
  function save(next: boolean[]) {
    setDone(next)
    try { sessionStorage.setItem(key, JSON.stringify(next)) } catch { setCanSave(false) }
  }
  return <section className="customer-card">
    <ClipboardCheck size={32} />
    <h2>Packing checklist</h2>
    <p>{count} of {done.length} tasks complete for {routes[direction].name}. {canSave ? 'Progress stays in this browser tab only.' : 'Storage is unavailable. Progress will reset when you leave this page.'}</p>
    <progress className="my-4 h-2 w-full" value={count} max={done.length} aria-label="Packing progress" />
    {summary ? <a className="customer-link" href={shippingLink('packing-guide', direction)}>Open packing guide <ArrowRight size={17} /></a> : <>
      {packingSteps.map(([title, copy], i) => <label className="packing-task" key={title}>
        <input type="checkbox" checked={done[i]} onChange={() => save(done.map((value, n) => n === i ? !value : value))} />
        <span>{title}<small>{copy}</small></span>
      </label>)}
      <div className="flex flex-wrap items-center justify-between gap-x-4 pt-2">
        <a className="customer-link" href={shippingLink('customer-dashboard', direction)}>Customer dashboard <ArrowRight size={17} /></a>
        {count > 0 && <button type="button" className="legal-link" onClick={() => save(done.map(() => false))}>Reset checklist</button>}
      </div>
    </>}
  </section>
}

function NewShipment({ demo }: { demo: PortalDemo }) {
  const { direction } = useShipping()
  const [method, setMethod] = useState<Freight>('sea')
  const [label, setLabel] = useState('Sample boxes')
  const [pieces, setPieces] = useState('1')
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { session } = demo
    const parcel: DemoParcel = {
      id: `DEMO-NEW-${1001 + session.parcels.length}`, owner: session.active,
      direction, method, label: label.trim(), pieces: Number(pieces), status: 'Created',
    }
    demo.commit({ ...session, parcels: [parcel, ...session.parcels] }, trackingLink(parcel))
  }
  return <div className="customer-grid">
    <form className="customer-card rr-block" autoComplete="off" onSubmit={create}>
      <h2>Shipment details</h2>
      <p>Add a mock shipment to {demo.user ? 'your demo account' : 'the guest dashboard'}. This does not book a collection, send an order or take payment.</p>
      <label>Sample shipment name<input type="text" value={label} required maxLength={55} pattern=".*\S.*" onChange={e => setLabel(e.target.value)} /></label>
      <label>Shipping method<select value={method} onChange={e => setMethod(e.target.value === 'sea' ? 'sea' : 'air')}><option value="sea">Sea freight</option><option value="air">Air freight</option></select></label>
      <label>Number of packages<input type="number" inputMode="numeric" min="1" step="1" required value={pieces} onChange={e => setPieces(e.target.value)} /></label>
      <button className="action primary w-full" type="submit">Create demo shipment <ArrowRight size={18} /></button>
      <a className="customer-link" href={shippingLink('my-shipments', direction)}>My shipments <ArrowRight size={17} /></a>
    </form>
    <section className="customer-card light">
      <h2>Mock shipment preview</h2>
      <img className="mx-auto my-6 max-w-[85%]" src={`/${method}.webp`} alt="" width="480" height="242" />
      <h3>{label.trim() || 'Unnamed shipment'}</h3>
      <p>{routes[direction].name} · {method === 'air' ? 'Air' : 'Sea'} freight<br />{pieces || '0'} {pieces === '1' ? 'package' : 'packages'}</p>
    </section>
  </div>
}

function ShipmentList({ demo, recent = false }: { demo: PortalDemo; recent?: boolean }) {
  const { direction } = useShipping()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const samples = !demo.user || demo.user.email === exampleProfile.email ? exampleParcels : []
  const parcels = [...demo.added, ...samples].filter(item => item.direction === direction)
  const visible = recent ? parcels.slice(0, 3) : parcels.filter(item =>
    (!status || item.status === status) && `${item.id} ${item.label} ${item.method}`.toLowerCase().includes(search.trim().toLowerCase()))
  return <>
    {recent && <dl className="portal-stats">
      <div><dt>Mock shipments</dt><dd>{parcels.length}</dd></div>
      <div><dt>In transit</dt><dd>{parcels.filter(p => p.status === 'In transit').length}</dd></div>
      <div><dt>Delivered</dt><dd>{parcels.filter(p => p.status === 'Delivered').length}</dd></div>
    </dl>}
    <section className="customer-card shipment-list">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
        <h2>{recent ? 'Recent shipments' : 'Shipment history'}</h2>
        <a className="action primary" href={shippingLink('new-shipment', direction)}><Plus size={18} />New shipment</a>
      </div>
      {!recent && <div className="grid gap-x-5 sm:grid-cols-[2fr_1fr] mb-6">
        <label>Search mock shipments<input type="search" placeholder="Reference, name or method" value={search} onChange={e => setSearch(e.target.value)} /></label>
        <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{demoStages.map(stage => <option key={stage}>{stage}</option>)}</select></label>
      </div>}
      {visible.map(parcel => <a key={parcel.id} href={trackingLink(parcel)} className="parcel-row">
        {parcel.method === 'air' ? <Plane /> : <Ship />}
        <span><strong>{parcel.label}</strong><small>{parcel.id}</small></span>
        <span>{routes[direction].name}<small>{parcel.method === 'sea' ? 'Sea' : 'Air'} freight</small></span>
        <ParcelStatus parcel={parcel} /><ArrowRight size={19} />
      </a>)}
      {!visible.length && <p className="pb-4" role="status">{parcels.length ? 'No mock shipments match these filters.' : 'No demo shipments on this route yet. Add one to try tracking.'}</p>}
      <a className="customer-link" href={shippingLink(recent ? 'my-shipments' : 'customer-dashboard', direction)}>{recent ? 'View all shipments' : 'Customer dashboard'} <ArrowRight size={17} /></a>
    </section>
  </>
}

function CustomerDashboard({ demo }: { demo: PortalDemo }) {
  const { direction } = useShipping()
  return <>
    <ShipmentList demo={demo} recent />
    <div className="customer-grid">
      <PackingChecklist summary />
      <section className="customer-card light">
        <PackageSearch size={32} />
        <h2>Shipment updates</h2>
        <p>Preview a tracking timeline with a demo reference, or draft a message for your original booking contact.</p>
        <a className="customer-link" href={shippingLink('shipment-tracking', direction)}>Shipment tracking <ArrowRight size={17} /></a>
      </section>
    </div>
    <div className="flex flex-wrap items-center gap-x-7 gap-y-2 mt-6">
      <a className="action primary" href={shippingLink('instant-quote', direction)}>Get a free quote <ArrowRight size={18} /></a>
      <a className="customer-link" href={shippingLink('help-centre', direction)}><CircleHelp size={18} />Help centre</a>
    </div>
  </>
}

function HelpCentre() {
  const { direction } = useShipping()
  const topics = [
    ['How can I check on a shipment?', 'Tracking uses mock references only. For a real shipment, open the update request below the demo and copy a message for your booking contact.', 'shipment-tracking', 'Open shipment tracking'],
    ['Can I sign in to see my bookings?', 'The frontend demo lets you try an example account or create a fictional profile in this tab. It does not retrieve real bookings.', 'sign-in', 'Try demo sign-in'],
    ['Where can I see my demo shipments?', 'The dashboard shows records for your selected direction. New demo shipments stay in the guest view or the demo account that created them.', 'customer-dashboard', 'Open customer dashboard'],
    [`What should I do before packing for ${routes[direction].to}?`, 'Ask about item restrictions and required paperwork before sealing anything. Confirm what the quote covers, including any separate duties and delivery costs.', 'packing-guide', 'View packing guide'],
    ['Does requesting a quote book my shipment?', 'No. A quote request is an enquiry. Confirm the price and arrangements with AquaShipping before handing over your items.', 'instant-quote', 'Prepare a quote request'],
  ] as const
  return <section className="customer-card">
    {topics.map(([title, copy, path, label], index) => <details key={path} open={index === 0}>
      <summary>{title}<Plus size={20} /></summary>
      <p>{copy}</p>
      <a className="customer-link" href={shippingLink(path, direction)}>{label} <ArrowRight size={17} /></a>
    </details>)}
  </section>
}

function CustomerTools({ page }: { page: CustomerPage }) {
  const { direction } = useShipping()
  const route = routes[direction]
  const demo = usePortalDemo()
  const portal = page !== 'help-centre' && page !== 'packing-guide'
  return <main className="customer-page"><div className="wrap">
    <div className="customer-title flex flex-wrap items-center justify-between gap-4">
      <h1>{customerTitles[page]}</h1>
      <a className="quote-direction" aria-label={`${route.name}. Switch to ${routes[route.other].name}`} href={shippingLink(page, route.other)}>
        <Flag country={route.origin} />{route.name}<Flag country={route.destination} /><ArrowLeftRight size={18} />
      </a>
    </div>
    {portal && <aside className="guest-notice portal-banner">
      <p><strong>Frontend demo · Mock data only</strong><br />No real accounts, bookings or live tracking. Changes stay in this tab.</p>
      <div className="flex flex-wrap items-center gap-x-5">
        {demo.user ? <>
          <a className="customer-link" href={shippingLink('account', direction)}><UserRound size={18} />{demo.user.name}</a>
          <button type="button" className="customer-link" onClick={() => demo.commit({ ...demo.session, active: '' }, shippingLink('sign-in', direction))}>Sign out</button>
        </> : <>
          <a className="customer-link" href={shippingLink('sign-in', direction)}><LockKeyhole size={16} />Sign in</a>
          <a className="customer-link" href={shippingLink('create-account', direction)}>Create account</a>
        </>}
      </div>
      {demo.error && <p role="alert">{demo.error}</p>}
    </aside>}
    {page === 'shipment-tracking' && <><TrackingPreview demo={demo} /><TrackingRequest /></>}
    {page === 'customer-dashboard' && <CustomerDashboard demo={demo} />}
    {page === 'my-shipments' && <ShipmentList demo={demo} />}
    {page === 'new-shipment' && <NewShipment demo={demo} />}
    {(page === 'account' || page === 'sign-in' || page === 'create-account') && <AccountForm page={page} demo={demo} />}
    {page === 'packing-guide' && <PackingChecklist />}
    {page === 'help-centre' && <HelpCentre />}
  </div></main>
}

function Footer() {
  const { show, direction } = useShipping()
  return (
    <footer className="footer">
      <div className="wrap flex flex-wrap items-center justify-between">
        <Wordmark />
        <div className="footer-links flex flex-wrap items-center">
          <a className="legal-link" href={shippingLink('help-centre', direction)}>Help centre</a>
          <PrivacyLink /><button type="button" className="legal-link" onClick={() => show('cookies')}>Cookie settings</button>
          <span>© {new Date().getFullYear()} AquaShipping</span>
        </div>
      </div>
    </footer>
  )
}

function Modal({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  const { show } = useShipping()
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return (
    <dialog ref={dialog} aria-labelledby={id} onCancel={() => show(null)} onClick={(e) => { if (e.target === dialog.current) show(null) }}>
      <div className="dialog-inner">
        <button type="button" className="modal-close inline-grid place-items-center" aria-label="Close" onClick={() => show(null)}><X size={21} /></button>
        <span className="dialog-icon inline-flex items-center justify-center">{icon}</span>
        <h2 id={id}>{title}</h2>{children}
      </div>
    </dialog>
  )
}

function EnquiryModal({ overlay }: { overlay: NonNullable<Exclude<Overlay, 'cookies'>> }) {
  const { direction, settings, quote, show, method } = useShipping()
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const draft = typeof overlay === 'object'
  const call = overlay === 'call'
  const region = direction === 'uk-to-ghana' ? 'UK' : 'Ghana'
  const contact = settings?.[routes[direction].origin]
  const text = draft ? overlay.draft : message(direction, undefined, method)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      field.current?.select()
      setManual(true)
    }
  }
  return (
    <Modal title={draft ? 'Your quote request' : call ? 'Call AquaShipping' : 'Quote by WhatsApp'} icon={draft ? <FileText /> : call ? <Phone /> : <WhatsAppIcon size={26} />}>
      {!settings && !draft ? <p>Checking contact options…</p> : !draft && contact?.[overlay] ? <Contact channel={overlay} className="w-full" /> : <>
        <p>{draft ? 'This is a draft, not a submitted enquiry. Copy it to share with AquaShipping.' : call ? `Our ${region} phone number isn’t available on this page yet.` : `Our ${region} WhatsApp number isn’t listed yet. If you already have it, copy this message into your chat.`}</p>
        {!call && <>
          <textarea aria-label="Quote message" readOnly ref={field} value={text} rows={draft ? 7 : 4} />
          <button type="button" className="action primary w-full" onClick={copy}>{copied ? <Check size={19} /> : <Copy size={19} />}{copied ? 'Copied' : 'Copy message'}</button>
          {manual && <p role="status">Your message is selected. Use your device’s Copy command.</p>}
        </>}
        {call && contact?.whatsapp && <Contact channel="whatsapp" className="w-full" />}
        {draft ? <button className="dialog-link" type="button" onClick={() => show(null)}>Edit request</button> : <button className={call && !contact?.whatsapp ? 'action primary w-full' : 'dialog-link'} type="button" onClick={() => quote()}>{settings?.form ? 'Use the quote form' : 'Prepare a quote request'} <ArrowRight size={17} /></button>}
      </>}
    </Modal>
  )
}

function Consent({ select, popup, choice }: { select: (value: Choice) => void; popup: boolean; choice: Choice | null }) {
  const { settings } = useShipping()
  const content = <>
    <p>{settings?.ads.id ? 'Allow Google Ads cookies to measure quote requests and contact clicks?' : 'Google Ads cookies are currently off. You can choose whether to allow them to measure quote requests and contact clicks.'} <PrivacyLink /></p>
    {popup && <p>Analytics and ad personalisation stay off. Your choice is saved on this device. {choice && `Current choice: ${choice === 'allow' ? 'accepted' : 'rejected'}.`}</p>}
    <div className="consent-actions flex gap-3">
      <button className="action" type="button" onClick={() => select('deny')}>Reject</button>
      <button className="action" type="button" onClick={() => select('allow')}>Accept</button>
    </div>
  </>
  return popup ? <Modal title="Cookie settings" icon={<CheckCircle2 />}>{content}</Modal> : <aside aria-label="Cookie consent" className="consent-bar">{content}</aside>
}

function Privacy() {
  const { show, direction } = useShipping()
  return (
    <main className="policy wrap">
      <h1>Privacy policy</h1>
      <p>This notice covers the AquaShipping UK and Ghana shipping quote pages. It explains what happens when you use them to make an enquiry.</p>
      <h2>Information you share</h2>
      <p>When you submit a quote request, AquaShipping uses your name, phone or WhatsApp number, shipment description, direction and shipping preference to answer your enquiry. Please don’t include payment information or identity documents.</p>
      <p>Preparing or copying a draft does not submit it. If you submit the form after following an ad or campaign link, campaign details (UTM parameters) and the click ID (gclid) in the page address are included with your enquiry to identify its source. The form doesn’t set advertising cookies to collect them.</p>
      <h2>Contact and service providers</h2>
      <p>Vercel hosts these pages and processes technical data such as your IP address and browser information to serve the site. When online submission is available, the form sends your enquiry to AquaShipping by email using Resend. These services may process data outside your country.</p>
      <p>If you choose WhatsApp or phone, your messaging app or phone provider handles the contact under its own privacy terms. A prefilled WhatsApp message is not sent until you send it in WhatsApp.</p>
      <h2>Cookies and measurement</h2>
      <p>This tab’s session storage holds packing checklist ticks, demo profiles, the selected demo account and mock shipments. Closing the tab clears them. Use fictional details only. The demo code is not a password and provides no security. Tracking searches sample data only. Preparing an update request does not send a message.</p>
      <p>Your cookie choice is saved in local storage on this device for up to six months. Optional Google Ads tags stay off unless you accept. If enabled, Google can use advertising cookies and technical information to connect ad visits to submitted quote requests and clicks on phone and WhatsApp links. The conversion events do not include the details you type into the form.</p>
      <p>You can reject optional cookies or change your choice at any time. You can also clear site data in your browser. <button type="button" className="legal-link" onClick={() => show('cookies')}>Cookie settings</button></p>
      <h2>Your information</h2>
      <p>You can ask AquaShipping how long your information is kept, request access or corrections, or ask for deletion. Use your existing AquaShipping correspondence for privacy questions. You can also contact your local data protection authority.</p>
      <a className="action primary" href={`/${direction}`}><ArrowLeft size={18} /> Back to shipping</a>
    </main>
  )
}

function Thanks({ sent }: { sent: boolean }) {
  const { direction } = useShipping()
  return (
    <main className="thanks flex flex-col items-center justify-center text-center">
      {sent ? <CheckCircle2 size={62} strokeWidth={1.7} /> : <RouteMark />}
      <h1>Thank you{sent ? '!' : ' for visiting'}</h1>
      <p>{sent ? `Your quote request for shipping ${routes[direction].journey} has been submitted.` : `Return to the ${routes[direction].name} page to request a shipping quote.`}</p>
      <a href={`/${direction}`} className="action primary"><ArrowLeft size={18} />Back to shipping</a>
    </main>
  )
}

export default function App() {
  const [{ page, direction, sent }, setLocation] = useState(currentPage)
  const [settings, setSettings] = useState<Settings | null>(null)
  const [method, setMethod] = useState<Method>(() => {
    const requested = new URLSearchParams(location.search).get('method')
    return page === 'quote' && (requested === 'sea' || requested === 'air') ? requested : 'unsure'
  })
  const [overlay, show] = useState<Overlay>(null)
  const [choice, setChoice] = useState(getChoice)
  const landing = page === 'landing'
  const service = page === 'sea' || page === 'air' ? page : null
  const shippingPage = landing || page === 'quote' || !!service
  useEffect(() => {
    getSettings().then(setSettings)
    function pop() { setLocation(currentPage()); show(null) }
    function syncChoice() { setChoice(getChoice()) }
    window.addEventListener('popstate', pop)
    window.addEventListener('storage', syncChoice)
    return () => {
      window.removeEventListener('popstate', pop)
      window.removeEventListener('storage', syncChoice)
    }
  }, [])
  useEffect(() => {
    if (settings) configureMeasurement(settings.ads, choice)
  }, [settings, choice])
  useEffect(() => {
    const titles = {
      ...customerTitles,
      landing: `${routes[direction].name} Shipping by Sea & Air`, thanks: 'Thank you', privacy: 'Privacy policy',
      quote: `Instant quote demo – ${routes[direction].name}`, sea: `Sea freight – ${routes[direction].name}`, air: `Air freight – ${routes[direction].name}`,
    }
    document.title = `${titles[page]} | AquaShipping`
  }, [page, direction])
  function navigate(url: string, submitted = false) {
    history.pushState({ submitted }, '', url)
    setLocation(currentPage())
    show(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function quote() {
    if (page !== 'quote') {
      location.assign(shippingLink('instant-quote', direction, service ?? method))
      return
    }
    show(null)
    requestAnimationFrame(() => {
      const mobile = window.innerWidth <= 760
      const form = document.getElementById('quote-form')
      const target = !mobile ? 'quote' : window.innerHeight >= 800 ? 'quote-heading' : 'quote-form'
      form?.focus({ preventScroll: true })
      document.getElementById(target)?.scrollIntoView({ block: mobile ? 'start' : 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    })
  }
  function select(value: Choice) { rememberChoice(value); setChoice(value); show(null) }
  const consentPrompt = !!settings?.ads.id && !choice && !overlay
  return (
    <Shipping.Provider value={{ direction, settings, show, quote, method: service ?? method }}>
      <div className={`site ${shippingPage ? 'landing' : 'other'} ${consentPrompt ? 'has-prompt' : ''}`}>
        <Header landing={landing} />
        {isCustomerPage(page) ? <CustomerTools page={page} /> : service ? <FreightGuide service={service} /> : shippingPage ? <main>
          {landing && <><Hero /><Comparison /><Process /><Questions /></>}
          <QuoteForm setMethod={setMethod} complete={() => navigate(`/thank-you?route=${direction}`, true)}
            reverse={landing ? undefined : () => navigate(shippingLink('instant-quote', routes[direction].other, method))} />
        </main> : page === 'privacy' ? <Privacy /> : <Thanks sent={sent} />}
        <Footer />
        {shippingPage && <div className="mobile-bar" aria-label="Contact AquaShipping"><Contact channel="whatsapp" label="WhatsApp" /><Contact channel="call" label="Call" /></div>}
        {consentPrompt && <Consent select={select} popup={false} choice={choice} />}
        {overlay && (overlay === 'cookies' ? <Consent select={select} popup choice={choice} /> : <EnquiryModal overlay={overlay} />)}
      </div>
    </Shipping.Provider>
  )
}
