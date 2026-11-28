'use client'

// "Today" notification: a short card (like a phone notification) when there are events
// today. Shows the next one with its time and place, "+N more today", a View button and ×.
// Dismissing hides it until tomorrow (or until another event is added for today).
// If the browser already allows notifications, it also sends one system notification a day.
import { useEffect, useMemo, useState } from 'react'
import { Bell, ChevronRight, MapPin, X } from 'lucide-react'

const sameLocalDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const timeOf = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
const dayKey = () => new Date().toISOString().slice(0, 10)

export default function NotificationBanner({ events = [], onView }) {
  const today = useMemo(() => {
    const now = new Date()
    return events
      .filter((e) => e?.eventDate && e.status !== 'cancelled')
      .map((e) => ({ ...e, at: new Date(e.eventDate) }))
      .filter((e) => !isNaN(e.at) && sameLocalDay(e.at, now))
      .sort((a, b) => a.at - b.at)
  }, [events])

  // what's been dismissed today: a fingerprint of today's event ids
  const fingerprint = today.map((e) => e.id).join(',')
  const storeKey = `financify.todayNotice.${dayKey()}`
  const [hidden, setHidden] = useState(true)
  useEffect(() => {
    if (!fingerprint) return setHidden(true)
    let seen = ''
    try { seen = localStorage.getItem(storeKey) || '' } catch {}
    setHidden(seen === fingerprint)
  }, [fingerprint, storeKey])

  // the next event that hasn't started, or the latest one if all have
  const now = new Date()
  const next = today.find((e) => e.at >= now) || today[today.length - 1]
  const more = today.length - 1

  // one system notification a day, only if permission was already given
  useEffect(() => {
    if (!next || hidden || typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const sysKey = `financify.todaySystemNotice.${dayKey()}`
    try {
      if (localStorage.getItem(sysKey) === fingerprint) return
      localStorage.setItem(sysKey, fingerprint)
    } catch {}
    try {
      new Notification(`Today: ${next.title}`, {
        body: [timeOf(next.at), next.location].filter(Boolean).join(' · ') + (more > 0 ? ` (+${more} more)` : ''),
        icon: '/logo/logo.png',
        tag: 'financify-today',
      })
    } catch {}
  }, [next, hidden, fingerprint, more])

  if (!next || hidden) return null

  const dismiss = () => {
    setHidden(true)
    try { localStorage.setItem(storeKey, fingerprint) } catch {}
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 top-[72px] z-40 mx-auto max-w-md animate-in fade-in-0 slide-in-from-top-2 duration-300 sm:inset-x-auto sm:right-5 sm:mx-0 sm:w-[360px]"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 pr-2 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.35)] backdrop-blur-md">
        <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.4)]">
          <Bell className="h-[18px] w-[18px]" />
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-card" aria-hidden="true" />
        </span>

        <button type="button" onClick={onView} className="min-w-0 flex-1 text-left" aria-label={`View today's events: ${next.title}`}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
            Today{more > 0 ? ` · ${today.length} events` : ''}
          </p>
          <p className="truncate text-sm font-semibold leading-tight">{next.title}</p>
          <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted-foreground">
            <span className="shrink-0 font-medium text-foreground/80">{timeOf(next.at)}</span>
            {next.location && (
              <>
                <span aria-hidden="true">·</span>
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{next.location}</span>
              </>
            )}
            {more > 0 && <span className="shrink-0">· +{more} more</span>}
          </p>
        </button>

        {onView && (
          <button
            type="button"
            onClick={onView}
            className="hidden shrink-0 items-center gap-0.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand/10 sm:flex"
          >
            View <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss for today"
          title="Dismiss for today"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
