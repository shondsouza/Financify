'use client'

// "Today" notification: a compact card in the app's own language (lg-card, tile-3d,
// badge-3d) when there are events today. Shows the next one with its time and place,
// "+N", a View button and ×. Dismissing hides it until tomorrow (or until another
// event is added for today). If the browser already allows notifications, it also
// sends one system notification a day.
import { useEffect, useMemo, useState } from 'react'
import { Bell, MapPin, X } from 'lucide-react'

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
      className="fixed inset-x-3 top-[4.5rem] z-40 animate-in fade-in-0 slide-in-from-top-2 duration-300 sm:inset-x-auto sm:right-5 sm:w-[17.5rem]"
    >
      <div className="lg-card flex items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-1">
        <span className="tile-3d grid h-8 w-8 shrink-0 place-items-center rounded-xl" aria-hidden="true">
          <span className="badge-3d grid h-5 w-5 place-items-center rounded-md">
            <Bell className="relative h-3 w-3" />
          </span>
        </span>

        <button type="button" onClick={onView} className="min-w-0 flex-1 py-0.5 text-left" aria-label={`View today's events: ${next.title}`}>
          <p className="truncate text-xs font-semibold leading-tight tracking-tight">
            <span className="text-brand">Today</span>
            {more > 0 && <span className="font-medium text-muted-foreground"> · {today.length}</span>}
            <span className="text-muted-foreground"> · </span>
            {next.title}
          </p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-[11px] leading-none text-muted-foreground">
            <span className="shrink-0 font-medium tabular-nums text-foreground/80">{timeOf(next.at)}</span>
            {next.location && (
              <>
                <span aria-hidden="true">·</span>
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{next.location}</span>
              </>
            )}
            {more > 0 && <span className="shrink-0 font-semibold text-brand">+{more}</span>}
          </p>
        </button>

        {onView && (
          <button
            type="button"
            onClick={onView}
            className="hidden h-7 shrink-0 items-center rounded-lg bg-brand px-2 text-[11px] font-semibold text-brand-foreground shadow-[0_6px_14px_-8px_hsl(var(--brand)/0.9)] transition hover:brightness-110 sm:inline-flex"
          >
            View
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss for today"
          title="Dismiss for today"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-surface hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
