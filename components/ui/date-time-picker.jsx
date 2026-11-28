'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

/*
 * Select-style date & time picker.
 * Value format matches <input type="datetime-local">: "YYYY-MM-DDTHH:mm" (or "" when empty),
 * so it is a drop-in replacement: onChange receives the string, not an event.
 */

const pad = (n) => String(n).padStart(2, '0')
const toValue = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
const parse = (v) => {
  if (!v) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v)
  if (!m) return null
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
}
const sameDay = (a, b) => a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1)
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5)

function Column({ items, selected, onPick, format, label }) {
  const ref = useRef(null)
  // keep the selected option in view when the picker opens
  useEffect(() => {
    const el = ref.current?.querySelector('[data-selected="true"]')
    if (el) el.scrollIntoView({ block: 'center' })
  }, [selected])
  return (
    <div className="flex flex-col">
      <p className="mb-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div ref={ref} className="lg-scroll h-[236px] w-14 space-y-1 overflow-y-auto rounded-xl bg-slate-50 p-1 dark:bg-white/[0.04]">
        {items.map((it) => {
          const on = it === selected
          return (
            <button
              key={it}
              type="button"
              data-selected={on}
              onClick={() => onPick(it)}
              className={cn(
                'w-full rounded-lg py-1.5 text-sm tabular-nums transition',
                on ? 'badge-3d font-semibold' : 'text-foreground hover:bg-white hover:shadow-sm dark:hover:bg-white/10'
              )}
            >
              <span className="relative">{format ? format(it) : it}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function DateTimePicker({ id, value, onChange, min, placeholder = 'Pick date & time', invalid = false, className, clearable = true, defaultHour = 9 }) {
  const selected = parse(value)
  const minDate = parse(min)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => selected || minDate || new Date())

  useEffect(() => {
    if (open) setView(selected || minDate || new Date())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const days = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1)
    const offset = (first.getDay() + 6) % 7 // Monday first
    const start = new Date(first); start.setDate(1 - offset)
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d })
  }, [view])

  const base = selected || (() => { const d = new Date(); d.setHours(defaultHour, 0, 0, 0); return d })()
  const hour12 = ((base.getHours() + 11) % 12) + 1
  const pm = base.getHours() >= 12
  const minutes = MINUTES.includes(base.getMinutes()) ? MINUTES : [...MINUTES, base.getMinutes()].sort((a, b) => a - b)

  const commit = (d) => onChange?.(toValue(d))
  const pickDay = (d) => {
    const n = new Date(base); n.setFullYear(d.getFullYear(), d.getMonth(), d.getDate()); commit(n)
    if (d.getMonth() !== view.getMonth()) setView(new Date(d.getFullYear(), d.getMonth(), 1))
  }
  const pickHour = (h) => { const n = new Date(base); n.setHours((h % 12) + (pm ? 12 : 0)); commit(n) }
  const pickMinute = (m) => { const n = new Date(base); n.setMinutes(m); commit(n) }
  const pickMeridiem = (isPm) => { const n = new Date(base); const h = n.getHours() % 12; n.setHours(h + (isPm ? 12 : 0)); commit(n) }

  const label = selected
    ? `${selected.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${selected.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
    : null
  const today = new Date()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-invalid={invalid}
          className={cn(
            'flex h-12 w-full items-center gap-2.5 whitespace-nowrap rounded-xl border bg-card px-3.5 text-left text-sm shadow-sm transition-all hover:border-foreground/20 focus:outline-none focus:ring-2 focus:ring-brand/40',
            invalid ? 'border-rose-300 dark:border-rose-500/50' : 'border-input',
            open && 'border-brand ring-2 ring-brand/30',
            className
          )}
        >
          <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-lg', selected ? 'badge-3d' : 'bg-slate-100 text-muted-foreground dark:bg-white/10')}>
            <CalendarDays className="relative h-3.5 w-3.5" />
          </span>
          <span className={cn('flex-1 truncate', !selected && 'text-muted-foreground')}>{label || placeholder}</span>
          {clearable && selected ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear date"
              onClick={(e) => { e.stopPropagation(); onChange?.('') }}
              className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-slate-100 hover:text-foreground dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : (
            <ChevronDown className="h-4 w-4 opacity-50" />
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" sideOffset={8} className="w-auto p-0">
        <div className="flex flex-col gap-4 p-4 sm:flex-row">
          {/* calendar */}
          <div className="w-[264px]">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">{view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
              <div className="flex gap-1">
                <button type="button" aria-label="Previous month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-slate-50 dark:hover:bg-white/10"><ChevronLeft className="h-4 w-4" /></button>
                <button type="button" aria-label="Next month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-border hover:bg-slate-50 dark:hover:bg-white/10"><ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((w) => <span key={w} className="pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{w}</span>)}
              {days.map((d) => {
                const outside = d.getMonth() !== view.getMonth()
                const disabled = minDate && startOfDay(d) < startOfDay(minDate)
                const isSel = sameDay(d, selected)
                const isToday = sameDay(d, today)
                return (
                  <button
                    key={d.toISOString()}
                    type="button"
                    disabled={disabled}
                    onClick={() => pickDay(d)}
                    className={cn(
                      'relative grid h-9 w-9 place-items-center rounded-xl text-sm tabular-nums transition',
                      isSel ? 'badge-3d font-semibold' : 'hover:bg-slate-100 dark:hover:bg-white/10',
                      outside && !isSel && 'text-muted-foreground/50',
                      disabled && 'pointer-events-none opacity-30',
                      isToday && !isSel && 'font-semibold text-brand'
                    )}
                  >
                    <span className="relative">{d.getDate()}</span>
                    {isToday && !isSel && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* time */}
          <div className="flex gap-2 border-t border-border pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
            <Column label="Hour" items={HOURS} selected={hour12} onPick={pickHour} />
            <Column label="Min" items={minutes} selected={base.getMinutes()} onPick={pickMinute} format={pad} />
            <Column label="AM/PM" items={['AM', 'PM']} selected={pm ? 'PM' : 'AM'} onPick={(m) => pickMeridiem(m === 'PM')} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => { const n = new Date(); n.setSeconds(0, 0); n.setMinutes(Math.ceil(n.getMinutes() / 5) * 5); commit(n); setView(n) }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-brand/10"
            >
              Now
            </button>
            {clearable && (
              <button type="button" onClick={() => onChange?.('')} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-slate-100 hover:text-foreground dark:hover:bg-white/10">
                Clear
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_18px_-8px_hsl(var(--brand)/0.8)] transition hover:brightness-110"
          >
            Done
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default DateTimePicker
