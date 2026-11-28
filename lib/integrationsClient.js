'use client'

// Browser-side helpers for integrations. Free, no-setup ones (Maps, WhatsApp, UPI, CSV)
// work directly; the rest call /api/integrations/* (which adds auth via lib/apiAuth).

// Tell the server an event changed so it can update connected calendars and notify people.
// Fire-and-forget: never blocks or breaks the UI.
export function notifyEventChange(eventId, { action = 'upsert', notify, teamLeaderId } = {}) {
  if (!eventId) return
  fetch('/api/integrations/events/changed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventId, action, notify, teamLeaderId }),
  }).catch(() => {})
}

// ---------- Google Maps (no API key needed) ----------
const q = (s) => encodeURIComponent(String(s || '').trim())
export const mapsSearchUrl = (location) => `https://www.google.com/maps/search/?api=1&query=${q(location)}`
export const mapsDirectionsUrl = (location) => `https://www.google.com/maps/dir/?api=1&destination=${q(location)}`
export const mapsEmbedUrl = (location) => `https://www.google.com/maps?q=${q(location)}&output=embed`

// ---------- WhatsApp click-to-chat (free) ----------
// 10-digit Indian numbers get +91; anything else is used as typed (digits only).
export function waNumber(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.length === 10) return `91${d}`
  if (d.length === 11 && d.startsWith('0')) return `91${d.slice(1)}`
  return d
}
export const whatsappUrl = (text, phone) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`

const when = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'TBA'

export function eventShareText(ev) {
  return [
    `*${ev.title}*`,
    `📅 ${when(ev.eventDate)}`,
    ev.location && `📍 ${ev.location}`,
    ev.location && `🗺️ ${mapsSearchUrl(ev.location)}`,
    ev.staffNeeded && `👥 ${ev.staffNeeded} staff needed`,
    ev.requirements && `📝 ${ev.requirements}`,
    '',
    `Reply in Financify: ${typeof window !== 'undefined' ? window.location.origin : ''}`,
  ]
    .filter((x) => x !== false && x != null && x !== undefined)
    .join('\n')
}

export function assignmentShareText({ name, eventTitle, eventDate, location, staffAssigned, hours }) {
  return [
    `Hi ${name || ''}, you're assigned to *${eventTitle}*.`,
    `📅 ${when(eventDate)}`,
    location && `📍 ${location}`,
    location && `🗺️ ${mapsDirectionsUrl(location)}`,
    staffAssigned && `👥 ${staffAssigned} staff · ⏱ ${hours || 7} h`,
    '',
    `Details: ${typeof window !== 'undefined' ? window.location.origin : ''}`,
  ]
    .filter(Boolean)
    .join('\n')
}

// ---------- UPI (free, any UPI app) ----------
export const UPI_RE = /^[A-Za-z0-9._-]{2,200}@[A-Za-z][A-Za-z0-9.-]{1,64}$/
export function upiUrl({ vpa, name, amount, note }) {
  const p = new URLSearchParams({ pa: vpa, pn: name || 'Payee', am: Number(amount || 0).toFixed(2), cu: 'INR' })
  if (note) p.set('tn', String(note).slice(0, 80))
  // some UPI apps don't decode %40 in the payee address, so keep a literal "@"
  return `upi://pay?${p.toString().replace(/\+/g, '%20').replace(/%40/g, '@')}`
}

// ---------- Export ----------
const csvCell = (v) => {
  const s = v == null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function downloadCsv(filename, header, rows) {
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportToGoogleSheets(title, header, rows) {
  const res = await fetch('/api/integrations/sheets/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, header, rows }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Export failed')
  return data.url
}

// ---------- Status ----------
export async function fetchIntegrationStatus() {
  const res = await fetch('/api/integrations/status')
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Could not load integrations')
  return data
}

export async function integrationAction(path, body) {
  const res = await fetch(`/api/integrations/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Something went wrong')
  return data
}
