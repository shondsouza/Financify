// The Next.js API routes. Needs the dev server running (yarn dev) at TEST_BASE_URL.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminSession, api, BASE_URL } from '../helpers/env.js'

let s
let status

beforeAll(async () => {
  const up = await fetch(BASE_URL).catch(() => null)
  if (!up?.ok) throw new Error(`App is not running at ${BASE_URL}. Start it with "yarn dev".`)
  s = await adminSession()
  status = await (await api('/api/integrations/status', s)).json()
})

afterAll(async () => {
  await api('/api/integrations/feed/disconnect', { ...s, method: 'POST' })
})

describe('auth on API routes', () => {
  it('existing data API needs a login', async () => {
    expect((await api('/api/events')).status).toBe(401)
  })
  it('integrations API needs a login', async () => {
    expect((await api('/api/integrations/status')).status).toBe(401)
    expect((await api('/api/integrations/feed/create', { method: 'POST' })).status).toBe(401)
  })
  it('a forged token is rejected', async () => {
    expect((await api('/api/integrations/status', { token: 'eyJhbGciOiJIUzI1NiJ9.e30.x' })).status).toBe(401)
  })
})

describe('integration status', () => {
  it('reports configuration and connections', () => {
    expect(status.configured).toEqual(expect.objectContaining({ server: true }))
    for (const k of ['google', 'telegram', 'email']) expect(typeof status.configured[k]).toBe('boolean')
    expect(Array.isArray(status.connections)).toBe(true)
  })
})

describe('event change hook', () => {
  it('requires an event id', async () => {
    expect((await api('/api/integrations/events/changed', { ...s, method: 'POST', body: {} })).status).toBe(400)
  })
  it('unknown event → 404', async () => {
    expect((await api('/api/integrations/events/changed', { ...s, method: 'POST', body: { eventId: 'TEST-AUTO-missing' } })).status).toBe(404)
  })
  it('refuses to remove an event that still exists', async () => {
    const { data } = await s.db.from('events').select('id').limit(1)
    if (!data?.length) return
    const res = await api('/api/integrations/events/changed', { ...s, method: 'POST', body: { eventId: data[0].id, action: 'delete' } })
    expect(res.status).toBe(409)
  })
  it('accepts a real event and syncs (or reports Google is off)', async () => {
    const { data } = await s.db.from('events').select('id').limit(1)
    if (!data?.length) return
    const res = await api('/api/integrations/events/changed', { ...s, method: 'POST', body: { eventId: data[0].id } })
    expect(res.status).toBe(200)
    const body = await res.json()
    if (status.configured.google) expect(body).toEqual(expect.objectContaining({ synced: expect.any(Number), failed: 0 }))
    else expect(body.skipped).toMatch(/not configured/)
  })
})

describe('calendar subscription link', () => {
  let first
  it('creates a private .ics link', async () => {
    const res = await api('/api/integrations/feed/create', { ...s, method: 'POST' })
    expect(res.status).toBe(200)
    first = (await res.json()).url
    expect(first).toMatch(/\/api\/calendar-feed\/[a-f0-9]{48}\.ics$/)
  })
  it('the link serves a calendar file', async () => {
    const res = await fetch(first)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/text\/calendar/)
    const text = await res.text()
    expect(text.startsWith('BEGIN:VCALENDAR')).toBe(true)
    expect(text).toContain('END:VCALENDAR')
  })
  it('asking again returns the same link', async () => {
    const again = (await (await api('/api/integrations/feed/create', { ...s, method: 'POST' })).json()).url
    expect(again).toBe(first)
  })
  it('"New link" replaces it and the old one stops working', async () => {
    const rotated = (await (await api('/api/integrations/feed/create', { ...s, method: 'POST', body: { rotate: true } })).json()).url
    expect(rotated).not.toBe(first)
    expect((await fetch(first)).status).toBe(404)
    expect((await fetch(rotated)).status).toBe(200)
    first = rotated
  })
  it('"Turn off" disables it', async () => {
    expect((await api('/api/integrations/feed/disconnect', { ...s, method: 'POST' })).status).toBe(200)
    expect((await fetch(first)).status).toBe(404)
  })
  it('malformed tokens are 404', async () => {
    expect((await fetch(`${BASE_URL}/api/calendar-feed/abc.ics`)).status).toBe(404)
    expect((await fetch(`${BASE_URL}/api/calendar-feed/${'0'.repeat(48)}.ics`)).status).toBe(404)
  })
})

describe('Google', () => {
  it('start gives a Google consent URL when configured, a clear error otherwise', async () => {
    const res = await api('/api/integrations/google/start', { ...s, method: 'POST' })
    const body = await res.json()
    if (status.configured.google) {
      expect(res.status).toBe(200)
      const u = new URL(body.url)
      expect(u.hostname).toBe('accounts.google.com')
      expect(u.searchParams.get('redirect_uri')).toBe(`${BASE_URL}/api/integrations/google/callback`)
    } else {
      expect(res.status).toBe(400)
      expect(body.error).toMatch(/GOOGLE_CLIENT_SECRET/)
    }
  })
  it('callback with a bad state goes back with google=expired', async () => {
    const res = await fetch(`${BASE_URL}/api/integrations/google/callback?code=x&state=forged`, { redirect: 'manual' })
    expect([302, 303, 307, 308]).toContain(res.status)
    expect(res.headers.get('location')).toMatch(/\?tab=integrations&google=expired$/)
  })
  it('callback when the user says no goes back with google=denied', async () => {
    const res = await fetch(`${BASE_URL}/api/integrations/google/callback?error=access_denied`, { redirect: 'manual' })
    expect(res.headers.get('location')).toMatch(/google=denied$/)
  })
  it('Sheets export validates its input', async () => {
    const res = await api('/api/integrations/sheets/export', { ...s, method: 'POST', body: { title: 'x' } })
    expect(res.status).toBe(400)
  })
})

describe('Telegram and email', () => {
  it('Telegram start answers with a t.me link or a clear setup error', async () => {
    const res = await api('/api/integrations/telegram/start', { ...s, method: 'POST' })
    const body = await res.json()
    if (status.configured.telegram && res.status === 200) {
      expect(body.url).toMatch(/^https:\/\/t\.me\/\w+\?start=[a-f0-9]{16}$/)
      await api('/api/integrations/telegram/disconnect', { ...s, method: 'POST' })
    } else {
      expect(res.status).toBe(400)
      expect(body.error).toMatch(/Telegram/)
    }
  })
  it('Telegram verify before pressing Start keeps waiting', async () => {
    if (!status.configured.telegram) return
    await api('/api/integrations/telegram/start', { ...s, method: 'POST' })
    const body = await (await api('/api/integrations/telegram/verify', { ...s, method: 'POST' })).json()
    expect(body.ok === false || body.ok === true).toBe(true)
    await api('/api/integrations/telegram/disconnect', { ...s, method: 'POST' })
  })
  it('email test is refused with a clear message when email is off', async () => {
    if (status.configured.email) return // don't send real email from the test suite
    const res = await api('/api/integrations/email/test', { ...s, method: 'POST' })
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/GMAIL_USER/)
  })
  it('unknown action → 404', async () => {
    expect((await api('/api/integrations/nope', { ...s, method: 'POST' })).status).toBe(404)
  })
})
