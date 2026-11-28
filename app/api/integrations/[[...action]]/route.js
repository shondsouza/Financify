import { NextResponse } from 'next/server'
import {
  asUser,
  backfillCalendar,
  configured,
  createSheet,
  getCaller,
  googleAuthUrl,
  googleExchangeCode,
  googleRevoke,
  makeState,
  notifyAssignment,
  notifyNewEvent,
  randomToken,
  readState,
  sendEmail,
  srv,
  syncEventToCalendars,
  telegramBotName,
  telegramFindStart,
  telegramSend,
} from '@/lib/server/integrations'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

const json = (data, status = 200) => NextResponse.json(data, { status })
const appOrigin = (request) => {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '')
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  const proto = request.headers.get('x-forwarded-proto') || (host?.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}
// Pro features follow the plan of the business the caller is working in.
async function requirePro(db) {
  const { data } = await db.rpc('my_billing')
  const row = Array.isArray(data) ? data[0] : data
  if (row?.effective_plan && row.effective_plan !== 'free') return null
  return json({ error: 'PLAN_LIMIT: This is a Pro feature. ' + (row?.is_admin ? 'Upgrade in Billing to use it.' : 'Ask your admin to upgrade to Financify Pro.') }, 402)
}
const googleRedirect = (request) => `${appOrigin(request)}/api/integrations/google/callback`

export async function GET(request, { params }) {
  const route = (params.action || []).join('/')

  // Google sends the browser back here after the consent screen.
  if (route === 'google/callback') {
    const url = new URL(request.url)
    const back = (status) => NextResponse.redirect(`${appOrigin(request)}/?tab=integrations&google=${encodeURIComponent(status)}`)
    if (url.searchParams.get('error')) return back(url.searchParams.get('error') === 'access_denied' ? 'denied' : 'error')
    const state = readState(url.searchParams.get('state'))
    if (!state?.uid) return back('expired')
    try {
      const tokens = await googleExchangeCode(url.searchParams.get('code'), googleRedirect(request))
      if (!tokens.refreshToken) return back('no-refresh')
      await srv('srv_save_integration', { p_uid: state.uid, p_provider: 'google', p_label: tokens.email, p_value: tokens.refreshToken, p_pending: null })
      // copy upcoming events in right away (don't block the redirect on failures)
      await backfillCalendar(state.uid).catch(() => {})
      return back('connected')
    } catch (e) {
      console.error('Google callback failed:', e.message)
      return back('error')
    }
  }

  const caller = await getCaller(request)
  if (!caller) return json({ error: 'Not signed in' }, 401)

  if (route === 'status') {
    const { data, error } = await asUser(caller.token).rpc('my_integrations')
    if (error) return json({ error: error.message }, 500)
    return json({ configured: configured(), connections: data || [], telegramBot: configured().telegram ? await telegramBotName() : null })
  }

  return json({ error: 'Not found' }, 404)
}

export async function POST(request, { params }) {
  const route = (params.action || []).join('/')
  const caller = await getCaller(request)
  if (!caller) return json({ error: 'Not signed in' }, 401)
  const uid = caller.user.id
  const body = await request.json().catch(() => ({}))
  const db = asUser(caller.token, caller.orgId)

  try {
    // ----- Google -----
    if (route === 'google/start') {
      const blocked = await requirePro(db)
      if (blocked) return blocked
      if (!configured().google) return json({ error: 'Google is not set up on the server yet (GOOGLE_CLIENT_SECRET missing).' }, 400)
      return json({ url: googleAuthUrl(googleRedirect(request), makeState({ uid })) })
    }
    if (route === 'google/disconnect') {
      const token = await srv('srv_delete_integration', { p_uid: uid, p_provider: 'google' })
      await googleRevoke(token)
      return json({ ok: true })
    }
    if (route === 'google/resync') {
      const n = await backfillCalendar(uid)
      return json({ ok: true, synced: n })
    }

    // ----- Calendar change (called by the app after events/assignments change) -----
    if (route === 'events/changed') {
      const { eventId, action = 'upsert', notify } = body
      if (!eventId) return json({ error: 'eventId required' }, 400)
      if (action === 'delete') {
        // only an admin of the active business may remove an event everywhere
        const { data: isAdmin } = await db.rpc('is_org_admin', { p_org: caller.orgId })
        if (!isAdmin) return json({ error: 'Forbidden' }, 403)
        const { data: still } = await db.from('events').select('id').eq('id', eventId).maybeSingle()
        if (still) return json({ error: 'Event still exists' }, 409)
        return json(await syncEventToCalendars(eventId, { action: 'delete', orgId: caller.orgId }))
      }
      // caller must be able to see the event
      const { data: ev } = await db.from('events').select('id').eq('id', eventId).maybeSingle()
      if (!ev) return json({ error: 'Not found' }, 404)
      const result = await syncEventToCalendars(eventId)
      if (notify === 'new-event') result.notified = (await notifyNewEvent(eventId, appOrigin(request)).catch(() => ({ sent: 0 }))).sent
      if (notify === 'assigned' && body.teamLeaderId) result.notified = (await notifyAssignment(eventId, body.teamLeaderId, appOrigin(request)).catch(() => ({ sent: 0 }))).sent
      return json(result)
    }

    // ----- Calendar subscription link (Apple / Outlook / any calendar app) -----
    if (route === 'feed/create') {
      const existing = (await srv('srv_get_integration', { p_uid: uid, p_provider: 'calendar_feed' }))?.[0]
      const token = !body.rotate && existing?.secret ? existing.secret : randomToken(24)
      if (token !== existing?.secret) await srv('srv_save_integration', { p_uid: uid, p_provider: 'calendar_feed', p_label: 'Calendar link', p_value: token, p_pending: null })
      return json({ url: `${appOrigin(request)}/api/calendar-feed/${token}.ics` })
    }
    if (route === 'feed/disconnect') {
      await srv('srv_delete_integration', { p_uid: uid, p_provider: 'calendar_feed' })
      return json({ ok: true })
    }

    // ----- Telegram -----
    if (route === 'telegram/start') {
      if (!configured().telegram) return json({ error: 'Telegram is not set up on the server yet (TELEGRAM_BOT_TOKEN missing).' }, 400)
      const bot = await telegramBotName()
      if (!bot) return json({ error: 'The Telegram bot token is not valid.' }, 400)
      const code = randomToken(8)
      await srv('srv_save_integration', { p_uid: uid, p_provider: 'telegram', p_label: null, p_value: null, p_pending: code })
      return json({ url: `https://t.me/${bot}?start=${code}`, bot })
    }
    if (route === 'telegram/verify') {
      const row = (await srv('srv_get_integration', { p_uid: uid, p_provider: 'telegram' }))?.[0]
      if (row?.connected_at) return json({ ok: true, label: row.account_label })
      if (!row?.pending_code) return json({ error: 'Start linking again.' }, 400)
      const found = await telegramFindStart(row.pending_code)
      if (!found) return json({ ok: false, waiting: true })
      await srv('srv_save_integration', { p_uid: uid, p_provider: 'telegram', p_label: found.label, p_value: found.chatId, p_pending: null })
      await telegramSend(found.chatId, '✅ <b>Financify is connected.</b>\nYou will get new events and assignments here.')
      return json({ ok: true, label: found.label })
    }
    if (route === 'telegram/disconnect') {
      await srv('srv_delete_integration', { p_uid: uid, p_provider: 'telegram' })
      return json({ ok: true })
    }
    if (route === 'telegram/test') {
      const row = (await srv('srv_get_integration', { p_uid: uid, p_provider: 'telegram' }))?.[0]
      const ok = await telegramSend(row?.secret, '👋 Test message from Financify. Notifications are working.')
      return json(ok ? { ok } : { error: 'Could not send. Reconnect Telegram.' }, ok ? 200 : 400)
    }

    // ----- Email -----
    if (route === 'email/test') {
      if (!configured().email) return json({ error: 'Email is not set up on the server yet (GMAIL_USER / GMAIL_APP_PASSWORD missing).' }, 400)
      await sendEmail(caller.user.email, 'Financify test email', '<p>Email notifications from Financify are working. ✅</p>', 'Email notifications from Financify are working.')
      return json({ ok: true, to: caller.user.email })
    }

    // ----- Google Sheets export -----
    if (route === 'sheets/export') {
      const blocked = await requirePro(db)
      if (blocked) return blocked
      const { title, header, rows } = body
      if (!Array.isArray(header) || !Array.isArray(rows)) return json({ error: 'header and rows required' }, 400)
      if (rows.length > 20000) return json({ error: 'Too many rows' }, 400)
      const url = await createSheet(uid, String(title || 'Financify export').slice(0, 120), header, rows)
      return json({ url })
    }

    return json({ error: 'Not found' }, 404)
  } catch (e) {
    console.error(`integrations/${route}:`, e.message)
    return json({ error: e.message }, 500)
  }
}
