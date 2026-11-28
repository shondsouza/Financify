'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Clock, MapPin, Plug } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

// items: [{ id, title, start: Date, end: Date, location, client, eventType, staff, kind }]
//   kind: 'assigned' | 'open' | 'event' — only colours the chip
// onOpenIntegrations: shows a link to the Integrations page (calendar sync lives there)

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const fmtTime = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
const fmtDay = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

const KIND_STYLE = {
  assigned: 'bg-brand text-brand-foreground',
  event: 'bg-brand/15 text-brand dark:bg-brand/25 dark:text-blue-200',
  open: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
}
const KIND_DOT = { assigned: 'bg-brand', event: 'bg-brand', open: 'bg-amber-500' }

function EventRow({ item, now }) {
  const live = item.start <= now && now < item.end
  return (
    <li className="flex gap-3 rounded-xl border border-border/70 bg-card p-3 transition hover:border-brand/40">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted text-center leading-none">
        <span className="text-[10px] font-semibold uppercase text-muted-foreground">{item.start.toLocaleDateString('en-IN', { month: 'short' })}</span>
        <span className="text-base font-bold">{item.start.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold">{item.title}</p>
          {live && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> Live
            </span>
          )}
          {item.kind === 'open' && (
            <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">Open</span>
          )}
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" /> {fmtDay(item.start)} · {fmtTime(item.start)} – {fmtTime(item.end)}
        </p>
        {item.location && (
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0" /> <span className="truncate">{item.location}</span>
          </p>
        )}
      </div>
    </li>
  )
}

export function CalendarView({ items = [], onOpenIntegrations }) {
  const [now, setNow] = useState(() => new Date())
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  const sorted = useMemo(() => [...items].sort((a, b) => a.start - b.start), [items])

  // 6-week grid starting on Monday
  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const offset = (first.getDay() + 6) % 7
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset)
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  }, [cursor])

  const byDay = useMemo(() => {
    const m = new Map()
    for (const it of sorted) {
      const k = it.start.toDateString()
      if (!m.has(k)) m.set(k, [])
      m.get(k).push(it)
    }
    return m
  }, [sorted])

  // live now, or starting later today
  const current = sorted.filter((it) => it.end > now && (it.start <= now || sameDay(it.start, now)))
  const upcoming = sorted.filter((it) => it.start > now && !current.includes(it)).slice(0, 8)
  const selectedItems = selected ? byDay.get(selected.toDateString()) || [] : []

  const shiftMonth = (n) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1))
  const goToday = () => {
    setCursor(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelected(startOfDay(now))
  }

  return (
    <div className="space-y-5">
      {onOpenIntegrations && (
        <button
          type="button"
          onClick={onOpenIntegrations}
          className="lg-rise flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left text-sm transition hover:border-brand/40"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><Plug className="h-4 w-4" /></span>
          <span className="flex-1 text-muted-foreground">
            Want these in <span className="font-medium text-foreground">Google, Apple or Outlook Calendar</span>? Connect it once in Integrations and events update automatically.
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Month grid */}
        <Card className="lg-rise rounded-2xl xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-3">
            <CardTitle className="text-[15px]">
              {cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </CardTitle>
            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" className="h-8" onClick={goToday}>Today</Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => shiftMonth(1)} aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-3 pb-4 sm:px-6">
            <div className="grid grid-cols-7 pb-2 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {WEEKDAYS.map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((day) => {
                const inMonth = day.getMonth() === cursor.getMonth()
                const isToday = sameDay(day, now)
                const isSel = selected && sameDay(day, selected)
                const dayItems = byDay.get(day.toDateString()) || []
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => setSelected(isSel ? null : day)}
                    className={`group flex min-h-[64px] flex-col rounded-xl border p-1.5 text-left transition sm:min-h-[92px] ${
                      isSel ? 'border-brand bg-brand/5 ring-2 ring-brand/20' : 'border-transparent hover:border-border hover:bg-muted/50'
                    } ${inMonth ? '' : 'opacity-40'}`}
                  >
                    <span
                      className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${
                        isToday ? 'bg-brand text-brand-foreground' : 'text-foreground/80'
                      }`}
                    >
                      {day.getDate()}
                    </span>
                    {/* chips on wider screens, dots on phones */}
                    <div className="mt-1 hidden w-full space-y-0.5 sm:block">
                      {dayItems.slice(0, 2).map((it) => (
                        <span key={it.id} title={`${fmtTime(it.start)} · ${it.title}`} className={`block truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium ${KIND_STYLE[it.kind] || KIND_STYLE.event}`}>
                          {it.title}
                        </span>
                      ))}
                      {dayItems.length > 2 && <span className="block px-1.5 text-[10px] text-muted-foreground">+{dayItems.length - 2} more</span>}
                    </div>
                    <div className="mt-1 flex gap-0.5 sm:hidden">
                      {dayItems.slice(0, 3).map((it) => <span key={it.id} className={`h-1.5 w-1.5 rounded-full ${KIND_DOT[it.kind] || KIND_DOT.event}`} />)}
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Lists */}
        <div className="space-y-5">
          {selected ? (
            <Card className="lg-rise rounded-2xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-[15px]">{fmtDay(selected)}</CardTitle>
                <button className="text-xs font-medium text-muted-foreground hover:text-foreground" onClick={() => setSelected(null)}>Clear</button>
              </CardHeader>
              <CardContent>
                {selectedItems.length ? (
                  <ul className="space-y-2">{selectedItems.map((it) => <EventRow key={it.id} item={it} now={now} />)}</ul>
                ) : (
                  <p className="rounded-xl bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">No events on this day.</p>
                )}
              </CardContent>
            </Card>
          ) : null}

          <Card className="lg-rise rounded-2xl">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[15px]">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Happening today
              </CardTitle>
            </CardHeader>
            <CardContent>
              {current.length ? (
                <ul className="space-y-2">{current.map((it) => <EventRow key={it.id} item={it} now={now} />)}</ul>
              ) : (
                <p className="rounded-xl bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">Nothing on today.</p>
              )}
            </CardContent>
          </Card>

          <Card className="lg-rise rounded-2xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-[15px]">Upcoming</CardTitle>
            </CardHeader>
            <CardContent>
              {upcoming.length ? (
                <ul className="space-y-2">{upcoming.map((it) => <EventRow key={it.id} item={it} now={now} />)}</ul>
              ) : (
                <p className="rounded-xl bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">No upcoming events.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
