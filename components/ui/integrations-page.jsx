'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  IndianRupee,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  Send,
  Unplug,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getSupabaseClient } from '@/lib/supabase'
import { fetchIntegrationStatus, integrationAction, UPI_RE } from '@/lib/integrationsClient'
import { cleanPlanError } from '@/lib/plans'

// ---------- brand images (same sources as the landing page) ----------
export const BRAND = {
  gcal: { src: 'https://www.gstatic.com/images/branding/product/2x/calendar_2020q4_48dp.png', name: 'Google Calendar' },
  gmail: { src: 'https://www.gstatic.com/images/branding/product/2x/gmail_2020q4_48dp.png', name: 'Gmail' },
  sheets: { src: 'https://www.gstatic.com/images/branding/product/2x/sheets_2020q4_48dp.png', name: 'Google Sheets' },
  maps: { src: 'https://upload.wikimedia.org/wikipedia/commons/a/aa/Google_Maps_icon_%282020%29.svg', name: 'Google Maps' },
  google: { src: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/google/google-original.svg', name: 'Google' },
  whatsapp: { src: 'https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg', name: 'WhatsApp' },
  telegram: { src: 'https://upload.wikimedia.org/wikipedia/commons/8/82/Telegram_logo.svg', name: 'Telegram' },
  apple: { src: 'https://upload.wikimedia.org/wikipedia/commons/5/5e/Apple_Calendar_%28iOS%29.svg', name: 'Apple Calendar' },
  outlook: { src: 'https://img.icons8.com/color/96/microsoft-outlook-2019--v2.png', name: 'Outlook' },
  upi: { src: 'https://upload.wikimedia.org/wikipedia/commons/e/e1/UPI-Logo-vector.svg', name: 'UPI' },
  gpay: { src: 'https://img.icons8.com/color/96/google-pay.png', name: 'Google Pay' },
  phonepe: { src: 'https://img.icons8.com/color/96/phone-pe.png', name: 'PhonePe' },
  paytm: { src: 'https://img.icons8.com/color/96/paytm.png', name: 'Paytm' },
}

// Raised white tile holding a brand image; extra brands show as small overlapping badges.
function BrandTile({ ids = [], size = 'md' }) {
  const [main, ...rest] = ids.map((id) => BRAND[id]).filter(Boolean)
  const box = size === 'lg' ? 'h-16 w-16 rounded-[20px] p-3' : 'h-14 w-14 rounded-2xl p-2.5'
  return (
    <div className="relative shrink-0">
      <span className={`tile-3d brand-tile grid place-items-center ${box}`}>
        <img src={main.src} alt={main.name} className="h-full w-full object-contain" loading="lazy" referrerPolicy="no-referrer" />
      </span>
      {rest.length > 0 && (
        <span className="absolute -bottom-2 -right-2 flex -space-x-1.5">
          {rest.map((b) => (
            <span key={b.name} title={b.name} className="grid h-7 w-7 place-items-center rounded-full border-2 border-card bg-white p-1 shadow-sm">
              <img src={b.src} alt={b.name} className="h-full w-full object-contain" loading="lazy" referrerPolicy="no-referrer" />
            </span>
          ))}
        </span>
      )}
    </div>
  )
}

function Pill({ tone = 'muted', children }) {
  const tones = {
    ok: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    warn: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    err: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    muted: 'bg-muted text-muted-foreground',
  }
  const dots = { ok: 'bg-emerald-500', warn: 'bg-amber-500', err: 'bg-rose-500', muted: 'bg-muted-foreground' }
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 truncate whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${tones[tone]}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dots[tone]}`} />
      {children}
    </span>
  )
}

function IntegrationCard({ logos, name, tagline, status, children, footer }) {
  return (
    <article className="lg-card lg-rise flex min-w-0 flex-col rounded-3xl p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <BrandTile ids={logos} />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[15px] font-semibold leading-tight">{name}</p>
          {tagline && <p className="mt-0.5 text-xs text-muted-foreground">{tagline}</p>}
          {status && <div className="mt-2">{status}</div>}
        </div>
      </div>
      <div className="mt-4 text-sm leading-relaxed text-muted-foreground">{children}</div>
      {footer && (
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">{footer}</div>
        </div>
      )}
    </article>
  )
}

function SectionLabel({ children, hint }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-1 pt-2">
      <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">{children}</h3>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const Msg = ({ msg }) =>
  msg ? (
    <p className={`mt-2 flex items-start gap-1.5 text-xs font-medium ${msg.tone === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
      {msg.tone === 'ok' ? <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" /> : <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />} {msg.text}
    </p>
  ) : null

const ago = (d) => {
  if (!d) return ''
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

const GOOGLE_RETURN = {
  connected: { tone: 'ok', text: 'Google connected. Your upcoming events are being added to your calendar.' },
  denied: { tone: 'err', text: 'Google access was not allowed.' },
  expired: { tone: 'err', text: 'That sign-in link expired. Please try again.' },
  'no-refresh': { tone: 'err', text: 'Google did not grant offline access. Disconnect Financify in your Google account settings, then connect again.' },
  error: { tone: 'err', text: 'Could not connect Google. Please try again.' },
}

// ---------- page ----------
export function IntegrationsPage({ role = 'admin', user }) {
  const isAdmin = role === 'admin'
  const [status, setStatus] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState('')
  const [msgs, setMsgs] = useState({})
  const [feedUrl, setFeedUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [profile, setProfile] = useState({ phone: '', upi_id: '' })
  const [upi, setUpi] = useState('')
  const pollRef = useRef(null)

  const say = (key, tone, text) => setMsgs((m) => ({ ...m, [key]: text ? { tone, text } : null }))
  const conn = (p) => status?.connections?.find((c) => c.provider === p)

  const load = useCallback(async () => {
    try {
      setStatus(await fetchIntegrationStatus())
      setLoadError('')
    } catch (e) {
      setLoadError(e.message)
    }
  }, [])

  useEffect(() => {
    load()
    // phone + UPI for the WhatsApp / UPI cards
    if (user?.id) {
      getSupabaseClient()
        .from('users')
        .select('phone, upi_id')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            setProfile({ phone: data.phone || '', upi_id: data.upi_id || '' })
            setUpi(data.upi_id || '')
          }
        })
    }
    // result of returning from Google's consent screen
    try {
      const params = new URLSearchParams(window.location.search)
      const g = params.get('google')
      if (g && GOOGLE_RETURN[g]) setMsgs((m) => ({ ...m, google: GOOGLE_RETURN[g] }))
      if (params.has('google') || params.has('tab')) window.history.replaceState({}, '', window.location.pathname)
    } catch (e) {
      // ignore
    }
    return () => clearInterval(pollRef.current)
  }, [load, user?.id])

  const run = async (key, fn) => {
    setBusy(key)
    say(key, null, null)
    try {
      await fn()
    } catch (e) {
      say(key, 'err', cleanPlanError(e.message))
    } finally {
      setBusy('')
    }
  }

  // Google
  const google = conn('google')
  const connectGoogle = () =>
    run('google', async () => {
      const { url } = await integrationAction('google/start')
      window.location.href = url
    })
  const resyncGoogle = () =>
    run('google', async () => {
      const r = await integrationAction('google/resync')
      say('google', 'ok', `${r.synced} event${r.synced === 1 ? '' : 's'} synced to Google Calendar.`)
      load()
    })
  const disconnectGoogle = () =>
    run('google', async () => {
      await integrationAction('google/disconnect')
      say('google', 'ok', 'Google disconnected. Events already in your calendar stay there.')
      load()
    })

  // Calendar link
  const feed = conn('calendar_feed')
  const getFeed = (rotate = false) =>
    run('feed', async () => {
      const { url } = await integrationAction('feed/create', { rotate })
      setFeedUrl(url)
      if (rotate) say('feed', 'ok', 'New link created. The old link no longer works.')
      load()
    })
  const removeFeed = () =>
    run('feed', async () => {
      await integrationAction('feed/disconnect')
      setFeedUrl('')
      say('feed', 'ok', 'Calendar link turned off.')
      load()
    })
  const copyFeed = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (e) {
      setCopied(false)
    }
  }
  const webcal = feedUrl.replace(/^https?:/, 'webcal:')

  // Telegram
  const telegram = conn('telegram')
  const connectTelegram = () =>
    run('telegram', async () => {
      const { url } = await integrationAction('telegram/start')
      window.open(url, '_blank', 'noopener')
      say('telegram', 'ok', 'Press "Start" in Telegram. This page connects automatically.')
      clearInterval(pollRef.current)
      let tries = 0
      pollRef.current = setInterval(async () => {
        tries++
        try {
          const r = await integrationAction('telegram/verify')
          if (r.ok) {
            clearInterval(pollRef.current)
            say('telegram', 'ok', `Connected${r.label ? ` as ${r.label}` : ''}. A confirmation was sent to Telegram.`)
            load()
          }
        } catch (e) {
          // keep waiting
        }
        if (tries > 40) {
          clearInterval(pollRef.current)
          say('telegram', 'err', 'Did not see "Start" from Telegram. Try Connect again.')
        }
      }, 3000)
    })
  const testTelegram = () =>
    run('telegram', async () => {
      await integrationAction('telegram/test')
      say('telegram', 'ok', 'Test message sent.')
    })
  const disconnectTelegram = () =>
    run('telegram', async () => {
      await integrationAction('telegram/disconnect')
      say('telegram', 'ok', 'Telegram disconnected.')
      load()
    })

  // Email
  const testEmail = () =>
    run('email', async () => {
      const r = await integrationAction('email/test')
      say('email', 'ok', `Test email sent to ${r.to}.`)
    })

  // UPI
  const saveUpi = () =>
    run('upi', async () => {
      const v = upi.trim()
      if (v && !UPI_RE.test(v)) throw new Error('Enter a valid UPI ID, like name@okhdfcbank')
      const { error } = await getSupabaseClient().rpc('set_my_upi', { p_upi: v })
      if (error) throw new Error(error.message.replace(/^.*exception:\s*/i, ''))
      setProfile((p) => ({ ...p, upi_id: v }))
      say('upi', 'ok', v ? 'UPI ID saved. Your admin can now pay you with one tap.' : 'UPI ID removed.')
    })

  const cfg = status?.configured || {}
  const setupNote = (what) =>
    isAdmin ? <Pill tone="warn">Needs setup</Pill> : <Pill>Not available yet</Pill>
  const loading = !status && !loadError

  return (
    <div className="space-y-5">
      <section className="lg-card lg-rise landing-dots relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight">Connect the apps you already use</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {isAdmin ? 'Events you create, assign or cancel' : 'Events you are assigned to'} update automatically in connected calendars,
              alerts go to Telegram or email, and wages go out over UPI.
            </p>
            {!loading && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {[google?.connected, feed?.connected, telegram?.connected, cfg.email].filter(Boolean).length} of 4 connections active
              </p>
            )}
            {loadError && <Msg msg={{ tone: 'err', text: loadError }} />}
          </div>
          <div className="grid grid-cols-4 gap-3 self-start sm:gap-4 lg:self-center" aria-hidden="true">
            {['gcal', 'gmail', 'whatsapp', 'telegram', 'outlook', 'maps', 'sheets', 'gpay'].map((id, i) => (
              <span key={id} className={`tile-3d brand-tile grid h-12 w-12 place-items-center rounded-2xl p-2.5 sm:h-14 sm:w-14 ${i % 2 ? 'translate-y-2' : ''}`}>
                <img src={BRAND[id].src} alt="" className="h-full w-full object-contain" loading="lazy" referrerPolicy="no-referrer" />
              </span>
            ))}
          </div>
        </div>
      </section>

      <SectionLabel hint="Events appear in your calendar automatically">Calendars</SectionLabel>
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Google Calendar + Sheets */}
        <IntegrationCard
          logos={['gcal', 'sheets']}
          name="Google Calendar"
          tagline="Two-way sync · also unlocks Sheets export"
          status={
            loading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" /> :
            google?.connected ? (google.last_error ? <Pill tone="err">Needs attention</Pill> : <Pill tone="ok"><Check className="h-3 w-3" /> Connected</Pill>) :
            !cfg.google ? setupNote('google') : null
          }
          footer={
            cfg.google && (google?.connected ? (
              <>
                <Button size="sm" variant="outline" onClick={resyncGoogle} disabled={!!busy}>
                  {busy === 'google' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Sync now
                </Button>
                <Button size="sm" variant="ghost" onClick={disconnectGoogle} disabled={!!busy} className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700">
                  <Unplug className="h-4 w-4" /> Disconnect
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={connectGoogle} disabled={!!busy}>
                {busy === 'google' ? <Loader2 className="h-4 w-4 animate-spin" /> : <img src={BRAND.google.src} alt="" className="h-4 w-4" />} Connect Google
              </Button>
            ))
          }
        >
          {google?.connected ? (
            <>
              Syncing to <span className="font-medium text-foreground">{google.account_label || 'your Google account'}</span>
              {google.last_sync_at && <> · last synced {ago(google.last_sync_at)}</>}. {isAdmin ? 'Every event in this business' : 'Your assigned events'} appear{isAdmin ? '' : ''} in
              your calendar automatically. Also enables Google Sheets export.
              {google.last_error && <Msg msg={{ tone: 'err', text: google.last_error }} />}
            </>
          ) : cfg.google ? (
            <>Events show up in your Google Calendar the moment they are {isAdmin ? 'created or changed' : 'assigned to you'}, with phone reminders. Also enables one-click Google Sheets export.</>
          ) : isAdmin ? (
            <>Add <code className="rounded bg-muted px-1 text-xs">GOOGLE_CLIENT_SECRET</code> to the server settings to turn this on.</>
          ) : (
            <>Your admin has not turned on Google Calendar yet. Use the calendar link below instead.</>
          )}
          <Msg msg={msgs.google} />
        </IntegrationCard>

        {/* Apple / Outlook / any calendar */}
        <IntegrationCard
          logos={['apple', 'outlook']}
          name="Apple, Outlook & other calendars"
          tagline="Private subscription link"
          status={feed?.connected ? <Pill tone="ok"><Check className="h-3 w-3" /> Link active</Pill> : null}
          footer={
            feedUrl ? (
              <>
                <Button size="sm" variant="outline" asChild><a href={webcal}><img src={BRAND.apple.src} alt="" className="h-4 w-4" /> Apple Calendar</a></Button>
                <Button size="sm" variant="outline" asChild>
                  <a href={`https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}&name=Financify`} target="_blank" rel="noreferrer">
                    <img src={BRAND.outlook.src} alt="" className="h-4 w-4" /> Outlook
                  </a>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => getFeed(true)} disabled={!!busy}>New link</Button>
                <Button size="sm" variant="ghost" onClick={removeFeed} disabled={!!busy} className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700">Turn off</Button>
              </>
            ) : (
              <Button size="sm" variant={feed?.connected ? 'outline' : 'default'} onClick={() => getFeed(false)} disabled={!!busy}>
                {busy === 'feed' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />}
                {feed?.connected ? 'Show my link' : 'Get calendar link'}
              </Button>
            )
          }
        >
          A private subscription link for Apple Calendar, Outlook or any calendar app. It refreshes on its own (usually within a few hours). Keep it private —
          anyone with the link can see your events.
          {feedUrl && (
            <div className="mt-3 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs">{feedUrl}</code>
              <Button size="icon" variant="outline" className="h-8 w-8 shrink-0" onClick={copyFeed} title="Copy link">
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          )}
          <Msg msg={msgs.feed} />
        </IntegrationCard>
      </div>

      <SectionLabel hint="Alerts for new events and assignments">Notifications</SectionLabel>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {/* Telegram */}
        <IntegrationCard
          logos={['telegram']}
          name="Telegram"
          tagline="Instant alerts in a chat"
          status={
            loading ? null :
            telegram?.connected ? <Pill tone="ok"><Check className="h-3 w-3" /> {telegram.account_label || 'Connected'}</Pill> :
            !cfg.telegram ? setupNote('telegram') : null
          }
          footer={
            cfg.telegram && (telegram?.connected ? (
              <>
                <Button size="sm" variant="outline" onClick={testTelegram} disabled={!!busy}>
                  {busy === 'telegram' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send test
                </Button>
                <Button size="sm" variant="ghost" onClick={disconnectTelegram} disabled={!!busy} className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700">
                  <Unplug className="h-4 w-4" /> Disconnect
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={connectTelegram} disabled={!!busy}>
                {busy === 'telegram' ? <Loader2 className="h-4 w-4 animate-spin" /> : <img src={BRAND.telegram.src} alt="" className="h-4 w-4" />} Connect Telegram
              </Button>
            ))
          }
        >
          {isAdmin ? 'Team leaders who connect get instant alerts for new events and assignments.' : 'Get an instant message when a new event is posted or you are assigned.'}
          {!cfg.telegram && isAdmin && <> Add <code className="rounded bg-muted px-1 text-xs">TELEGRAM_BOT_TOKEN</code> to the server settings to turn this on.</>}
          <Msg msg={msgs.telegram} />
        </IntegrationCard>

        {/* Email */}
        <IntegrationCard
          logos={['gmail']}
          name="Email (Gmail)"
          tagline="Event and assignment emails"
          status={loading ? null : cfg.email ? <Pill tone="ok"><Check className="h-3 w-3" /> On</Pill> : setupNote('email')}
          footer={
            cfg.email && (
              <Button size="sm" variant="outline" onClick={testEmail} disabled={!!busy}>
                {busy === 'email' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send me a test
              </Button>
            )
          }
        >
          {cfg.email
            ? isAdmin
              ? 'Team leaders get an email for every new event and assignment.'
              : `You get an email at ${user?.email || 'your address'} for new events and assignments.`
            : isAdmin
              ? <>Add <code className="rounded bg-muted px-1 text-xs">GMAIL_USER</code> and <code className="rounded bg-muted px-1 text-xs">GMAIL_APP_PASSWORD</code> to the server settings to turn this on.</>
              : 'Your admin has not turned on email alerts yet.'}
          <Msg msg={msgs.email} />
        </IntegrationCard>

        {/* WhatsApp */}
        <IntegrationCard
          logos={['whatsapp']}
          name="WhatsApp"
          tagline="Share with details filled in"
          status={<Pill tone="ok"><Check className="h-3 w-3" /> Ready</Pill>}
        >
          {isAdmin
            ? 'Share events from the Events page and message a team leader from Assignments — WhatsApp opens with the details filled in. Free, nothing to set up.'
            : 'Share an event with your staff group from Available Events — WhatsApp opens with the details filled in.'}
          {!isAdmin && !profile.phone && <p className="mt-1.5 text-xs">Tip: add your phone number in Settings so your admin can message you directly.</p>}
        </IntegrationCard>
      </div>

      <SectionLabel>Payments & tools</SectionLabel>
      <div className="grid gap-4 lg:grid-cols-2">
        {/* UPI */}
        <IntegrationCard
          logos={['upi', 'gpay', 'phonepe']}
          name="UPI payments"
          tagline="GPay, PhonePe, Paytm or any UPI app"
          status={isAdmin ? <Pill tone="ok"><Check className="h-3 w-3" /> Ready</Pill> : profile.upi_id ? <Pill tone="ok"><Check className="h-3 w-3" /> {profile.upi_id}</Pill> : <Pill tone="warn">Add your UPI ID</Pill>}
          footer={
            !isAdmin && (
              <form
                className="flex w-full gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  saveUpi()
                }}
              >
                <Input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="yourname@okhdfcbank" className="h-10 flex-1 rounded-xl" aria-label="UPI ID" />
                <Button size="sm" type="submit" disabled={!!busy || upi.trim() === (profile.upi_id || '')} className="h-10">
                  {busy === 'upi' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                </Button>
              </form>
            )
          }
        >
          {isAdmin
            ? 'Pay team leaders from Assignments with GPay, PhonePe, Paytm or any UPI app — scan a QR or tap on your phone, then mark as paid. No fees from Financify.'
            : 'Add your UPI ID so your admin can pay your wages straight to your bank with one tap.'}
          <Msg msg={msgs.upi} />
        </IntegrationCard>

        {/* Maps + Sheets */}
        <IntegrationCard
          logos={['maps', 'sheets']}
          name="Google Maps & Sheets"
          tagline="Directions and wage exports"
          status={<Pill tone="ok"><Check className="h-3 w-3" /> Maps ready</Pill>}
        >
          Every event has a <span className="font-medium text-foreground">Map</span> button with directions to the venue.
          {isAdmin && (
            <> Export wages from Assignments as CSV, or straight to <span className="font-medium text-foreground">Google Sheets</span> once Google is connected above.</>
          )}
        </IntegrationCard>
      </div>
    </div>
  )
}
