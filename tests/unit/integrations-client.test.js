import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  assignmentShareText,
  downloadCsv,
  eventShareText,
  exportToGoogleSheets,
  integrationAction,
  mapsDirectionsUrl,
  mapsEmbedUrl,
  mapsSearchUrl,
  notifyEventChange,
  upiUrl,
  UPI_RE,
  waNumber,
  whatsappUrl,
} from '@/lib/integrationsClient'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('WhatsApp links', () => {
  it('adds +91 to 10-digit Indian numbers', () => {
    expect(waNumber('98765 43210')).toBe('919876543210')
  })
  it('drops a leading 0 on 11-digit numbers', () => {
    expect(waNumber('09876543210')).toBe('919876543210')
  })
  it('keeps numbers that already have a country code', () => {
    expect(waNumber('+91 98765-43210')).toBe('919876543210')
    expect(waNumber('+1 (415) 555-0100')).toBe('14155550100')
  })
  it('returns empty for missing numbers', () => {
    expect(waNumber('')).toBe('')
    expect(waNumber(null)).toBe('')
  })
  it('builds a wa.me link with the text encoded', () => {
    expect(whatsappUrl('Hi & bye', '9876543210')).toBe('https://wa.me/919876543210?text=Hi%20%26%20bye')
  })
  it('builds a "choose a chat" link when there is no number', () => {
    expect(whatsappUrl('Hello')).toBe('https://wa.me/?text=Hello')
  })
})

describe('Google Maps links', () => {
  const place = 'TMA Pai Convention Centre, Mangalore'
  it('search link', () => {
    expect(mapsSearchUrl(place)).toBe('https://www.google.com/maps/search/?api=1&query=TMA%20Pai%20Convention%20Centre%2C%20Mangalore')
  })
  it('directions link', () => {
    expect(mapsDirectionsUrl(place)).toContain('/maps/dir/?api=1&destination=TMA%20Pai')
  })
  it('embed link uses output=embed (no API key needed)', () => {
    expect(mapsEmbedUrl(place)).toMatch(/^https:\/\/www\.google\.com\/maps\?q=.+&output=embed$/)
  })
  it('handles empty locations without throwing', () => {
    expect(mapsSearchUrl(undefined)).toBe('https://www.google.com/maps/search/?api=1&query=')
  })
})

describe('Share text', () => {
  it('includes title, date, location, map link and staff', () => {
    const t = eventShareText({ title: 'Wedding', eventDate: '2026-12-20T04:30:00Z', location: 'Mangalore', staffNeeded: 5, requirements: 'Black shirts' })
    expect(t).toContain('*Wedding*')
    expect(t).toContain('📍 Mangalore')
    expect(t).toContain('maps/search')
    expect(t).toContain('👥 5 staff needed')
    expect(t).toContain('📝 Black shirts')
  })
  it('never prints "undefined" or "false" for missing fields', () => {
    const t = eventShareText({ title: 'Bare event' })
    expect(t).not.toMatch(/undefined|false|null/)
    expect(t).toContain('📅 TBA')
  })
  it('assignment message defaults to 7 hours', () => {
    const t = assignmentShareText({ name: 'Ravi', eventTitle: 'Gala', eventDate: '2026-12-20T04:30:00Z', location: 'Udupi', staffAssigned: 3 })
    expect(t).toContain("Hi Ravi, you're assigned to *Gala*")
    expect(t).toContain('3 staff · ⏱ 7 h')
    expect(t).toContain('maps/dir')
  })
})

describe('UPI', () => {
  it('accepts real-looking UPI IDs', () => {
    for (const v of ['name@okhdfcbank', 'john.doe-1@ybl', '9876543210@paytm']) expect(UPI_RE.test(v)).toBe(true)
  })
  it('rejects malformed UPI IDs', () => {
    for (const v of ['', 'name', '@okaxis', 'name@', 'na me@okaxis', 'name@1bank']) expect(UPI_RE.test(v)).toBe(false)
  })
  it('builds a upi://pay link with a literal @, 2-decimal amount and INR', () => {
    const u = upiUrl({ vpa: 'john@okaxis', name: 'John Doe', amount: 350, note: 'Wages · Wedding' })
    expect(u.startsWith('upi://pay?')).toBe(true)
    const p = new URLSearchParams(u.slice('upi://pay?'.length))
    expect(u).toContain('pa=john@okaxis')
    expect(p.get('pn')).toBe('John Doe')
    expect(p.get('am')).toBe('350.00')
    expect(p.get('cu')).toBe('INR')
    expect(p.get('tn')).toBe('Wages · Wedding')
    expect(u).not.toContain('+')
  })
  it('caps the note at 80 characters', () => {
    const u = upiUrl({ vpa: 'a@ybl', name: 'A', amount: 1, note: 'x'.repeat(200) })
    expect(new URLSearchParams(u.split('?')[1]).get('tn')).toHaveLength(80)
  })
})

describe('CSV export', () => {
  it('quotes commas, quotes and newlines and adds a BOM for Excel', async () => {
    let blob
    const click = vi.fn()
    vi.stubGlobal('document', {
      createElement: () => ({ click, remove: vi.fn() }),
      body: { appendChild: vi.fn() },
    })
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blob = b
      return 'blob:x'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    downloadCsv('w.csv', ['Name', 'Note'], [['Ravi, K', 'said "hi"'], ['Line', 'a\nb']])
    expect(click).toHaveBeenCalled()
    const bytes = new Uint8Array(await blob.arrayBuffer())
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]) // UTF-8 BOM so Excel reads ₹ correctly
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)
    expect(text.slice(1)).toBe('Name,Note\r\n"Ravi, K","said ""hi"""\r\nLine,"a\nb"')
  })
})

describe('Server calls', () => {
  it('notifyEventChange posts the event id and options', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    notifyEventChange('evt-1', { notify: 'assigned', teamLeaderId: 'tl-9' })
    expect(fetchMock).toHaveBeenCalledWith('/api/integrations/events/changed', expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ eventId: 'evt-1', action: 'upsert', notify: 'assigned', teamLeaderId: 'tl-9' })
  })
  it('notifyEventChange does nothing without an id and never throws', () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', fetchMock)
    notifyEventChange(null)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(() => notifyEventChange('e')).not.toThrow()
  })
  it('exportToGoogleSheets surfaces the server error message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Connect Google in Integrations first.' }) }))
    await expect(exportToGoogleSheets('t', ['a'], [])).rejects.toThrow('Connect Google in Integrations first.')
  })
  it('integrationAction returns JSON on success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ url: 'u' }) }))
    await expect(integrationAction('feed/create')).resolves.toEqual({ url: 'u' })
  })
})
