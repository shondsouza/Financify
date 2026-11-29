import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

// Load the module with known settings so results don't depend on the real .env.local.
let mod
beforeAll(async () => {
  vi.stubEnv('INTEGRATIONS_SECRET', 'unit-test-secret')
  vi.stubEnv('GOOGLE_CLIENT_ID', 'client-id.apps.googleusercontent.com')
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'client-secret')
  vi.stubEnv('TELEGRAM_BOT_TOKEN', '123:abc')
  vi.stubEnv('GMAIL_USER', '')
  vi.stubEnv('GMAIL_APP_PASSWORD', '')
  vi.resetModules()
  mod = await import('@/lib/server/integrations')
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('configured()', () => {
  it('reports which integrations have their keys', () => {
    expect(mod.configured()).toEqual({ server: true, google: true, telegram: true, email: false })
  })
})

describe('isAutomatedTestEvent()', () => {
  it('recognizes disposable TEST-AUTO events and leaves real titles alone', () => {
    expect(mod.isAutomatedTestEvent({ title: 'TEST-AUTO event 1795852648242' })).toBe(true)
    expect(mod.isAutomatedTestEvent({ title: 'test-auto_today notice' })).toBe(true)
    expect(mod.isAutomatedTestEvent({ title: 'Client event: TEST-AUTO' })).toBe(false)
    expect(mod.isAutomatedTestEvent({ title: 'Wedding reception' })).toBe(false)
  })
})

describe('OAuth state signing', () => {
  it('round-trips a payload', () => {
    const s = mod.makeState({ uid: 'u-1' })
    expect(mod.readState(s)).toMatchObject({ uid: 'u-1' })
  })
  it('rejects a tampered payload', () => {
    const [body, sig] = mod.makeState({ uid: 'u-1' }).split('.')
    const forged = Buffer.from(JSON.stringify({ uid: 'attacker', ts: Date.now() })).toString('base64url')
    expect(mod.readState(`${forged}.${sig}`)).toBeNull()
    expect(mod.readState(`${body}.${sig.slice(0, -2)}xx`)).toBeNull()
  })
  it('rejects garbage', () => {
    expect(mod.readState('')).toBeNull()
    expect(mod.readState('abc')).toBeNull()
    expect(mod.readState(null)).toBeNull()
  })
  it('expires after 15 minutes', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-28T10:00:00Z'))
    const s = mod.makeState({ uid: 'u-1' })
    vi.setSystemTime(new Date('2026-11-28T10:14:00Z'))
    expect(mod.readState(s)).not.toBeNull()
    vi.setSystemTime(new Date('2026-11-28T10:16:00Z'))
    expect(mod.readState(s)).toBeNull()
  })
  it('randomToken gives hex of the requested size', () => {
    expect(mod.randomToken(24)).toMatch(/^[a-f0-9]{48}$/)
    expect(mod.randomToken(24)).not.toBe(mod.randomToken(24))
  })
})

describe('Google consent URL', () => {
  it('asks for offline access, consent, calendar + sheets-file scopes and carries state', () => {
    const u = new URL(mod.googleAuthUrl('http://localhost:3000/api/integrations/google/callback', 'STATE'))
    expect(u.origin + u.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(u.searchParams.get('access_type')).toBe('offline')
    expect(u.searchParams.get('prompt')).toBe('consent')
    expect(u.searchParams.get('state')).toBe('STATE')
    expect(u.searchParams.get('redirect_uri')).toBe('http://localhost:3000/api/integrations/google/callback')
    const scope = u.searchParams.get('scope')
    expect(scope).toContain('https://www.googleapis.com/auth/calendar.events')
    expect(scope).toContain('https://www.googleapis.com/auth/drive.file')
    expect(scope).not.toContain('auth/calendar ') // never full calendar access
  })
})

describe('eventWindow()', () => {
  const ev = { event_date: '2026-12-20T04:30:00Z' }
  it('uses the end date when it is after the start', () => {
    const { start, end } = mod.eventWindow({ ...ev, end_date: '2026-12-20T13:00:00Z' })
    expect(start.toISOString()).toBe('2026-12-20T04:30:00.000Z')
    expect(end.toISOString()).toBe('2026-12-20T13:00:00.000Z')
  })
  it('falls back to assigned hours, then 7 hours', () => {
    expect(mod.eventWindow(ev, 5).end.toISOString()).toBe('2026-12-20T09:30:00.000Z')
    expect(mod.eventWindow(ev).end.toISOString()).toBe('2026-12-20T11:30:00.000Z')
  })
  it('ignores an end date before the start', () => {
    expect(mod.eventWindow({ ...ev, end_date: '2026-12-19T00:00:00Z' }).end.toISOString()).toBe('2026-12-20T11:30:00.000Z')
  })
})

describe('buildIcs()', () => {
  const base = {
    id: 'evt-1', org_name: 'Financify', title: 'Wedding; Hall, A', client: 'Rao', event_type: 'Wedding',
    event_date: '2026-12-20T04:30:00Z', end_date: '2026-12-20T13:00:00Z', location: 'TMA Pai, Mangalore',
    staff_needed: 5, status: 'open', requirements: 'Line1\nLine2',
  }
  const ics = () => mod.buildIcs([base, { ...base, id: 'evt-2', status: 'cancelled' }, { ...base, id: 'evt-3', is_assignee: true, staff_assigned: 3, assigned_hours: 6, end_date: null }])

  it('is a valid calendar with CRLF line endings', () => {
    const t = ics()
    expect(t.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(t.trimEnd().endsWith('END:VCALENDAR')).toBe(true)
    expect(t.replace(/\r\n/g, '')).not.toContain('\n')
  })
  it('skips cancelled events', () => {
    const t = ics()
    expect(t).toContain('UID:evt-1@financify')
    expect(t).not.toContain('UID:evt-2@financify')
    expect(t.match(/BEGIN:VEVENT/g)).toHaveLength(2)
  })
  it('escapes commas, semicolons and newlines', () => {
    const t = ics().replace(/\r\n /g, '')
    expect(t).toContain('SUMMARY:Wedding\\; Hall\\, A')
    expect(t).toContain('LOCATION:TMA Pai\\, Mangalore')
    expect(t).toContain('Notes: Line1\\nLine2')
  })
  it('uses UTC times and the assignment length for assignees', () => {
    const t = ics()
    expect(t).toContain('DTSTART:20261220T043000Z')
    expect(t).toContain('DTEND:20261220T130000Z')
    expect(t).toContain('DTEND:20261220T103000Z') // evt-3: 6 h
    expect(t.replace(/\r\n /g, '')).toContain('Your assignment: 3 staff · 6 h')
  })
  it('folds every line to at most 75 bytes', () => {
    const long = mod.buildIcs([{ ...base, requirements: 'é'.repeat(200) }])
    for (const line of long.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75)
  })
})

describe('Google Calendar writes', () => {
  const ev = { id: 'abc-123', title: 'Gala', event_date: '2026-12-20T04:30:00Z', org_name: 'Financify', status: 'open' }

  it('updates first, then creates with a stable a-v/0-9 id when missing', async () => {
    const calls = []
    vi.stubGlobal('fetch', vi.fn(async (url, init) => {
      calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body) })
      return init.method === 'PUT' ? { ok: false, status: 404, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({}) }
    }))
    await expect(mod.gcalUpsert('token', ev, null)).resolves.toBe('created')
    const id = calls[0].url.split('/').pop()
    expect(id).toBe(`fin${Buffer.from('abc-123').toString('hex')}`)
    expect(id).toMatch(/^[a-v0-9]{5,1024}$/)
    expect(calls[1]).toMatchObject({ method: 'POST', body: { id, summary: 'Gala' } })
    expect(calls[1].body.end.dateTime).toBe('2026-12-20T11:30:00.000Z')
  })

  it('reports "updated" when the event already exists', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) })))
    await expect(mod.gcalUpsert('token', ev, null)).resolves.toBe('updated')
  })

  it('treats delete of a missing event as success', async () => {
    for (const status of [204, 404, 410]) {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: status === 204, status })))
      await expect(mod.gcalDelete('token', 'abc-123')).resolves.toBe('deleted')
    }
  })

  it('raises other Google errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403, json: async () => ({ error: { message: 'Forbidden' } }) })))
    await expect(mod.gcalUpsert('token', ev, null)).rejects.toThrow('Google Calendar: Forbidden')
  })
})

describe('Telegram linking', () => {
  it('finds the latest "/start <code>" message and returns chat + label', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      json: async () => ({
        ok: true,
        result: [
          { message: { text: '/start other', chat: { id: 1 }, from: { username: 'x' } } },
          { message: { text: '/start abc123', chat: { id: 42 }, from: { username: 'ravi' } } },
        ],
      }),
    })))
    await expect(mod.telegramFindStart('abc123')).resolves.toEqual({ chatId: '42', label: '@ravi' })
  })
  it('returns null when the user has not pressed Start yet', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ json: async () => ({ ok: true, result: [] }) })))
    await expect(mod.telegramFindStart('abc123')).resolves.toBeNull()
  })
})
