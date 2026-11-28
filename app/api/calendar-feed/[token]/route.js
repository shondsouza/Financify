import { buildIcs, srv } from '@/lib/server/integrations'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

// Private calendar subscription (Apple Calendar, Outlook, Google "From URL", …).
// The token in the URL is the only credential; rotate it from Integrations to revoke old links.
export async function GET(_request, { params }) {
  const token = String(params.token || '').replace(/\.ics$/i, '')
  if (!/^[a-f0-9]{48}$/.test(token)) return new Response('Not found', { status: 404 })
  try {
    const uid = await srv('srv_feed_owner', { p_token: token })
    if (!uid) return new Response('Not found', { status: 404 })
    const since = new Date(Date.now() - 60 * 86400000).toISOString()
    const events = (await srv('srv_user_events', { p_uid: uid, p_since: since })) || []
    return new Response(buildIcs(events, 'Financify'), {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'inline; filename="financify.ics"',
        'Cache-Control': 'private, no-cache',
      },
    })
  } catch (e) {
    console.error('calendar feed:', e.message)
    return new Response('Unavailable', { status: 503 })
  }
}
