// Server-only helpers for third-party integrations: Google Calendar + Sheets,
// Telegram, Gmail (SMTP) and the .ics calendar feed.
// Secrets (Google refresh tokens, Telegram chat ids, feed tokens) live in
// public.user_integrations, which only the srv_* database functions can read,
// and those require INTEGRATIONS_SECRET — known only to this server.
import 'server-only'
import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SECRET = process.env.INTEGRATIONS_SECRET || ''

export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || ''
const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN || ''
const GMAIL_USER = process.env.GMAIL_USER || ''
const GMAIL_APP_PASSWORD = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '')
// Credentials by themselves never enable delivery. This protects test and
// preview deployments that share environment variables with production.
const EMAIL_NOTIFICATIONS_ENABLED = process.env.EMAIL_NOTIFICATIONS_ENABLED === 'true'

export const GOOGLE_SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/drive.file', // only files this app creates (Sheets exports)
]

export const configured = () => ({
  server: !!SECRET,
  google: !!(SECRET && GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET),
  telegram: !!(SECRET && TELEGRAM_TOKEN),
  email: !!(EMAIL_NOTIFICATIONS_ENABLED && GMAIL_USER && GMAIL_APP_PASSWORD),
})

// ---------- Supabase ----------
// Next.js caches fetch() in GET route handlers; database lookups must always be live
// (otherwise a revoked calendar link keeps answering from the cache).
const noStoreFetch = (url, init = {}) => fetch(url, { ...init, cache: 'no-store' })
const anon = () =>
  createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: noStoreFetch } })

export const asUser = (token, orgId) =>
  createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: noStoreFetch, headers: { Authorization: `Bearer ${token}`, ...(orgId ? { 'x-org-id': orgId } : {}) } },
  })

// Verifies the caller's Supabase access token; returns the auth user or null.
export async function getCaller(request) {
  const h = request.headers.get('authorization') || ''
  const token = h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : null
  if (!token) return null
  const { data, error } = await anon().auth.getUser(token)
  if (error || !data?.user) return null
  return { user: data.user, token, orgId: request.headers.get('x-org-id') || null }
}

export async function srv(fn, args = {}) {
  if (!SECRET) throw new Error('Integrations are not configured on the server (INTEGRATIONS_SECRET missing).')
  const { data, error } = await anon().rpc(fn, { p_secret: SECRET, ...args })
  if (error) throw new Error(error.message)
  return data
}

// ---------- Signed state for OAuth ----------
const sign = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url')
export function makeState(payload) {
  const body = Buffer.from(JSON.stringify({ ...payload, ts: Date.now(), n: crypto.randomBytes(8).toString('hex') })).toString('base64url')
  return `${body}.${sign(body)}`
}
export function readState(state, maxAgeMs = 15 * 60 * 1000) {
  const [body, sig] = String(state || '').split('.')
  if (!body || !sig) return null
  const expected = sign(body)
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null
  const data = JSON.parse(Buffer.from(body, 'base64url').toString())
  if (Date.now() - data.ts > maxAgeMs) return null
  return data
}

export const randomToken = (bytes = 24) => crypto.randomBytes(bytes).toString('hex')

// ---------- Google OAuth ----------
export function googleAuthUrl(redirectUri, state) {
  const p = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: GOOGLE_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`
}

export async function googleExchangeCode(code, redirectUri) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code' }),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error_description || json.error || 'Google sign-in failed')
  let email = null
  if (json.id_token) {
    try {
      email = JSON.parse(Buffer.from(json.id_token.split('.')[1], 'base64url').toString()).email || null
    } catch (e) {
      email = null
    }
  }
  return { refreshToken: json.refresh_token, accessToken: json.access_token, email, scope: json.scope || '' }
}

const accessCache = new Map() // refresh token -> { token, exp }
export async function googleAccessToken(refreshToken) {
  const hit = accessCache.get(refreshToken)
  if (hit && hit.exp > Date.now() + 60_000) return hit.token
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ refresh_token: refreshToken, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, grant_type: 'refresh_token' }),
  })
  const json = await res.json()
  if (!res.ok) {
    const e = new Error(json.error === 'invalid_grant' ? 'Google access was removed. Reconnect Google.' : json.error_description || 'Google token refresh failed')
    e.reconnect = json.error === 'invalid_grant'
    throw e
  }
  accessCache.set(refreshToken, { token: json.access_token, exp: Date.now() + (json.expires_in || 3600) * 1000 })
  return json.access_token
}

export async function googleRevoke(refreshToken) {
  if (!refreshToken) return
  await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refreshToken)}`, { method: 'POST' }).catch(() => {})
  accessCache.delete(refreshToken)
}

// ---------- Google Calendar ----------
const CAL = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
// Google event ids allow a-v and 0-9; hex is a subset. Same Financify event -> same Google id,
// so re-syncing updates instead of duplicating.
const gcalId = (eventId) => `fin${Buffer.from(String(eventId)).toString('hex')}`.slice(0, 1000)

export function eventWindow(ev, hours) {
  const start = new Date(ev.event_date)
  const end = ev.end_date && new Date(ev.end_date) > start ? new Date(ev.end_date) : new Date(start.getTime() + (Number(hours) || 7) * 3600000)
  return { start, end }
}

function calendarBody(ev, who) {
  const { start, end } = eventWindow(ev, who?.assigned_hours)
  const lines = [
    ev.client && `Client: ${ev.client}`,
    ev.event_type && `Type: ${ev.event_type}`,
    who?.is_assignee ? `Your assignment: ${who.staff_assigned ?? '?'} staff · ${who.assigned_hours ?? 7} h` : ev.staff_needed != null && `Staff needed: ${ev.staff_needed}`,
    ev.requirements && `Notes: ${ev.requirements}`,
    '',
    `${ev.org_name || 'Financify'} · via Financify`,
  ].filter((x) => x !== false && x != null)
  return {
    summary: ev.title,
    location: ev.location || undefined,
    description: lines.join('\n'),
    start: { dateTime: start.toISOString() },
    end: { dateTime: end.toISOString() },
    status: 'confirmed',
    extendedProperties: { private: { financify: '1', financifyId: String(ev.id) } },
  }
}

async function gfetch(accessToken, url, method, body) {
  return fetch(url, {
    method,
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function gcalUpsert(accessToken, ev, who) {
  const id = gcalId(ev.id)
  const body = calendarBody(ev, who)
  const upd = await gfetch(accessToken, `${CAL}/${id}`, 'PUT', body)
  if (upd.ok) return 'updated'
  if (upd.status === 404) {
    const ins = await gfetch(accessToken, CAL, 'POST', { ...body, id })
    if (ins.ok) return 'created'
    throw new Error(`Google Calendar: ${(await ins.json().catch(() => ({})))?.error?.message || ins.status}`)
  }
  throw new Error(`Google Calendar: ${(await upd.json().catch(() => ({})))?.error?.message || upd.status}`)
}

export async function gcalDelete(accessToken, eventId) {
  const res = await gfetch(accessToken, `${CAL}/${gcalId(eventId)}`, 'DELETE')
  if (res.ok || res.status === 404 || res.status === 410) return 'deleted'
  throw new Error(`Google Calendar: ${res.status}`)
}

// Push one event to everyone who should have it (or remove it everywhere).
export async function syncEventToCalendars(eventId, { action = 'upsert', orgId = null } = {}) {
  if (!configured().google) return { skipped: 'google not configured' }
  const ev = action === 'delete' ? null : (await srv('srv_event', { p_event_id: eventId }))?.[0]
  const remove = action === 'delete' || !ev || ev.status === 'cancelled'
  const audience = await srv('srv_event_audience', { p_event_id: eventId, p_org_id: orgId })
  const out = { synced: 0, failed: 0 }
  await Promise.all(
    (audience || [])
      .filter((a) => a.google_token)
      .map(async (a) => {
        try {
          const at = await googleAccessToken(a.google_token)
          if (remove) await gcalDelete(at, eventId)
          else await gcalUpsert(at, ev, a)
          out.synced++
          await srv('srv_mark_sync', { p_uid: a.auth_user_id, p_provider: 'google', p_error: null })
        } catch (e) {
          out.failed++
          await srv('srv_mark_sync', { p_uid: a.auth_user_id, p_provider: 'google', p_error: e.message }).catch(() => {})
        }
      })
  )
  return out
}

// Copy a user's recent + upcoming events into their calendar (used right after connecting).
export async function backfillCalendar(uid) {
  const conn = (await srv('srv_get_integration', { p_uid: uid, p_provider: 'google' }))?.[0]
  if (!conn?.secret) throw new Error('Google is not connected')
  const at = await googleAccessToken(conn.secret)
  const since = new Date(Date.now() - 2 * 86400000).toISOString()
  const events = (await srv('srv_user_events', { p_uid: uid, p_since: since })) || []
  let ok = 0
  for (const ev of events) {
    if (ev.status === 'cancelled') continue
    await gcalUpsert(at, ev, ev)
    ok++
  }
  await srv('srv_mark_sync', { p_uid: uid, p_provider: 'google', p_error: null })
  return ok
}

// ---------- Google Sheets ----------
export async function createSheet(uid, title, header, rows) {
  const conn = (await srv('srv_get_integration', { p_uid: uid, p_provider: 'google' }))?.[0]
  if (!conn?.secret) throw new Error('Connect Google in Integrations first.')
  const at = await googleAccessToken(conn.secret)
  const created = await gfetch(at, 'https://sheets.googleapis.com/v4/spreadsheets', 'POST', {
    properties: { title },
    sheets: [{ properties: { title: 'Data', gridProperties: { frozenRowCount: 1 } } }],
  })
  const sheet = await created.json()
  if (!created.ok) {
    const msg = sheet?.error?.message || ''
    throw new Error(/insufficient|scope/i.test(msg) ? 'Reconnect Google to allow Sheets export.' : `Google Sheets: ${msg || created.status}`)
  }
  const put = await gfetch(
    at,
    `https://sheets.googleapis.com/v4/spreadsheets/${sheet.spreadsheetId}/values/Data!A1?valueInputOption=USER_ENTERED`,
    'PUT',
    { values: [header, ...rows] }
  )
  if (!put.ok) throw new Error(`Google Sheets: ${(await put.json().catch(() => ({})))?.error?.message || put.status}`)
  // bold header
  const sheetId = sheet.sheets?.[0]?.properties?.sheetId ?? 0
  await gfetch(at, `https://sheets.googleapis.com/v4/spreadsheets/${sheet.spreadsheetId}:batchUpdate`, 'POST', {
    requests: [
      { repeatCell: { range: { sheetId, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
      { autoResizeDimensions: { dimensions: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: header.length } } },
    ],
  }).catch(() => {})
  return sheet.spreadsheetUrl
}

// ---------- Telegram ----------
export const telegramBotName = async () => {
  if (!TELEGRAM_TOKEN) return null
  const r = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getMe`).then((x) => x.json()).catch(() => null)
  return r?.ok ? r.result.username : null
}

export async function telegramSend(chatId, text) {
  if (!TELEGRAM_TOKEN || !chatId) return false
  const r = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  }).then((x) => x.json()).catch(() => null)
  return !!r?.ok
}

// Looks through recent messages to the bot for "/start <code>" (works without a public webhook).
export async function telegramFindStart(code) {
  if (!TELEGRAM_TOKEN) return null
  const r = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getUpdates?allowed_updates=["message"]`).then((x) => x.json()).catch(() => null)
  if (!r?.ok) return null
  const hit = [...r.result].reverse().find((u) => u.message?.text?.trim() === `/start ${code}`)
  if (!hit) return null
  const m = hit.message
  return { chatId: String(m.chat.id), label: m.from?.username ? `@${m.from.username}` : [m.from?.first_name, m.from?.last_name].filter(Boolean).join(' ') }
}

// ---------- Email (Gmail SMTP) ----------
let transporter = null
async function mailer() {
  if (!configured().email) return null
  if (!transporter) {
    const nodemailer = (await import('nodemailer')).default
    transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } })
  }
  return transporter
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Browser/integration tests use this prefix for disposable events. They may
// exercise notification code but must never send external messages.
export const isAutomatedTestEvent = (event) => /^TEST-AUTO(?:\b|[-_])/i.test(String(event?.title || '').trim())

export async function sendEmail(to, subject, html, text) {
  const t = await mailer()
  if (!t || !to) return false
  await t.sendMail({ from: `Financify <${GMAIL_USER}>`, to, subject, html, text })
  return true
}

function emailShell(heading, rows, cta) {
  return `<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
  <div style="max-width:520px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb">
    <div style="background:#0b1636;color:#fff;padding:18px 24px;font-weight:700;font-size:18px">Financify</div>
    <div style="padding:24px">
      <h2 style="margin:0 0 14px;font-size:20px">${esc(heading)}</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows
        .filter(([, v]) => v)
        .map(([k, v]) => `<tr><td style="padding:6px 0;color:#64748b;width:110px">${esc(k)}</td><td style="padding:6px 0;font-weight:600">${esc(v)}</td></tr>`)
        .join('')}</table>
      ${cta ? `<a href="${esc(cta.url)}" style="display:inline-block;margin-top:20px;background:#3b82f6;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">${esc(cta.label)}</a>` : ''}
    </div>
  </div></body></html>`
}

const fmtWhen = (ev) =>
  new Date(ev.event_date).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

// ---------- Notifications ----------
// New event posted -> tell the business's team leaders (Telegram + email) so they respond.
export async function notifyNewEvent(eventId, appUrl) {
  const ev = (await srv('srv_event', { p_event_id: eventId }))?.[0]
  if (!ev || isAutomatedTestEvent(ev)) return { sent: 0 }
  const tls = (await srv('srv_org_team_leaders', { p_org_id: ev.org_id })) || []
  const rows = [['When', fmtWhen(ev)], ['Where', ev.location], ['Client', ev.client], ['Staff needed', ev.staff_needed]]
  const tg = `🆕 <b>New event: ${esc(ev.title)}</b>\n📅 ${esc(fmtWhen(ev))}\n📍 ${esc(ev.location || '-')}\n👥 ${esc(ev.staff_needed ?? '-')} staff needed\n\nReply with your availability in Financify: ${esc(appUrl)}`
  let sent = 0
  await Promise.all(
    tls.map(async (t) => {
      if (t.telegram_chat && (await telegramSend(t.telegram_chat, tg))) sent++
      if (t.email && (await sendEmail(t.email, `New event: ${ev.title}`, emailShell(`New event: ${ev.title}`, rows, { label: 'Respond in Financify', url: appUrl }), `${ev.title} — ${fmtWhen(ev)} — ${ev.location || ''}\nRespond: ${appUrl}`).catch(() => false))) sent++
    })
  )
  return { sent }
}

// Team leader assigned -> tell them (Telegram + email).
export async function notifyAssignment(eventId, teamLeaderUserId, appUrl) {
  const ev = (await srv('srv_event', { p_event_id: eventId }))?.[0]
  if (!ev || isAutomatedTestEvent(ev)) return { sent: 0 }
  const who = ((await srv('srv_event_audience', { p_event_id: eventId })) || []).find((a) => a.user_id === teamLeaderUserId)
  if (!who) return { sent: 0 }
  const rows = [['When', fmtWhen(ev)], ['Where', ev.location], ['Client', ev.client], ['Your staff', who.staff_assigned], ['Hours', who.assigned_hours]]
  const tg = `✅ <b>You're assigned: ${esc(ev.title)}</b>\n📅 ${esc(fmtWhen(ev))}\n📍 ${esc(ev.location || '-')}\n👥 ${esc(who.staff_assigned ?? '-')} staff · ⏱ ${esc(who.assigned_hours ?? 7)} h\n\nDetails: ${esc(appUrl)}`
  let sent = 0
  if (who.telegram_chat && (await telegramSend(who.telegram_chat, tg))) sent++
  if (who.email && (await sendEmail(who.email, `You're assigned: ${ev.title}`, emailShell(`You're assigned: ${ev.title}`, rows, { label: 'Open Financify', url: appUrl }), `${ev.title} — ${fmtWhen(ev)}\n${appUrl}`).catch(() => false))) sent++
  return { sent }
}

// ---------- .ics feed ----------
const icsEsc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
const icsDate = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
// RFC 5545 lines must be folded at 75 octets
const fold = (line) => {
  const out = []
  let s = line
  while (Buffer.byteLength(s) > 74) {
    let i = 74
    while (Buffer.byteLength(s.slice(0, i)) > 74) i--
    out.push(s.slice(0, i))
    s = ' ' + s.slice(i)
  }
  out.push(s)
  return out.join('\r\n')
}

export function buildIcs(events, calName = 'Financify') {
  const now = icsDate(new Date())
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Financify//Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsEsc(calName)}`, 'X-PUBLISHED-TTL:PT1H', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H']
  for (const ev of events) {
    if (ev.status === 'cancelled') continue
    const { start, end } = eventWindow(ev, ev.assigned_hours)
    const desc = [ev.client && `Client: ${ev.client}`, ev.event_type && `Type: ${ev.event_type}`, ev.is_assignee ? `Your assignment: ${ev.staff_assigned ?? '?'} staff · ${ev.assigned_hours ?? 7} h` : ev.staff_needed != null && `Staff needed: ${ev.staff_needed}`, ev.requirements && `Notes: ${ev.requirements}`, `${ev.org_name} · via Financify`]
      .filter(Boolean)
      .join('\n')
    lines.push('BEGIN:VEVENT', `UID:${ev.id}@financify`, `DTSTAMP:${now}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`, `SUMMARY:${icsEsc(ev.title)}`)
    if (ev.location) lines.push(`LOCATION:${icsEsc(ev.location)}`)
    lines.push(`DESCRIPTION:${icsEsc(desc)}`, 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
