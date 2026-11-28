'use client'

import { ArrowDownRight, ArrowUpRight, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '@/lib/utils'

// Chart / category palette: blues → navy (readable in light and dark).
export const GREEN_SCALE = ['#3b82f6', '#1e3a8a', '#60a5fa', '#0ea5e9', '#93c5fd', '#6366f1']

// Kept for callers that pick a color by name; all map onto the blue family.
export const ACCENTS = {
  indigo: { hex: '#3b82f6' },
  emerald: { hex: '#1e3a8a' },
  violet: { hex: '#60a5fa' },
  amber: { hex: '#0ea5e9' },
  sky: { hex: '#93c5fd' },
  rose: { hex: '#6366f1' },
}

// Small square icon tile used in lists, cards and quick actions.
export function GlassIcon({ icon: Icon, className, size = 'md' }) {
  const dims = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-11 w-11 rounded-2xl'
  return (
    <div
      className={cn(
        'tile-3d grid shrink-0 place-items-center text-brand',
        dims,
        className
      )}
    >
      <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
    </div>
  )
}

// KPI card. `highlight` renders the dark forest variant used for the lead metric.
export function GlassStat({ label, value, icon: Icon, delta, footnote, progress, highlight = false, onClick, className, style }) {
  const positive = delta === undefined || delta >= 0
  return (
    <div
      onClick={onClick}
      className={cn(
        'lg-rise group relative min-w-0 overflow-hidden rounded-3xl p-4 sm:p-5',
        highlight ? 'glass-ink' : 'lg-card',
        onClick && 'cursor-pointer',
        className
      )}
      style={style}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={cn('flex min-w-0 items-center gap-2 text-xs font-semibold sm:text-[13px]', highlight ? 'text-white/85' : 'text-muted-foreground')}>
          {Icon && <Icon className="h-4 w-4 shrink-0" />}
          <span className="truncate">{label}</span>
        </p>
        <span
          className={cn(
            'hidden h-8 w-8 shrink-0 place-items-center rounded-full border sm:grid',
            highlight ? 'border-white/30 bg-white/20 text-white' : 'border-border text-foreground'
          )}
        >
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>

      <p className={cn('mt-3 flex items-center gap-1.5 truncate text-2xl font-bold leading-none tracking-tight tabular-nums sm:text-[28px]', highlight ? 'text-white' : 'text-foreground')}>
        {value}
        {delta !== undefined && (
          positive
            ? <ArrowUp className="h-5 w-5 text-emerald-500" />
            : <ArrowDown className="h-5 w-5 text-rose-500" />
        )}
      </p>

      <div className="mt-3 flex min-w-0 items-center gap-2 text-[11px] sm:mt-4 sm:text-xs">
        {delta !== undefined && (
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-0.5 rounded-full border px-2 py-0.5 font-semibold',
              positive
                ? highlight ? 'border-white/30 bg-white/20 text-white' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
            )}
          >
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(delta)}%
          </span>
        )}
        {footnote && <span className={cn('truncate', highlight ? 'text-white/80' : 'text-muted-foreground')}>{footnote}</span>}
      </div>

      {progress !== undefined && (
        <div className={cn('mt-3 h-1.5 overflow-hidden rounded-full', highlight ? 'bg-white/25' : 'bg-surface')}>
          <div
            className={cn('h-full rounded-full transition-all duration-700', highlight ? 'bg-white' : 'bg-brand')}
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      )}
    </div>
  )
}

// Section heading used at the top of each tab — pill label + two-tone title, like the landing sections.
export function PageTitle({ title, subtitle, actions, eyebrow }) {
  return (
    <div className="lg-rise flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <span className="mb-3 inline-block rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
            {eyebrow}
          </span>
        )}
        <h2 className="text-[28px] font-semibold leading-tight tracking-tight text-foreground lg:text-[32px]">{title}</h2>
        {subtitle && <p className="mt-1 text-base text-slate-400 dark:text-slate-500 lg:text-lg">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

// Raised white tile holding a glossy blue 3D icon badge (landing "How it works" style).
export function Tile3D({ icon: Icon, size = 'md', className }) {
  const dims = { sm: ['h-12 w-12 rounded-2xl', 'h-8 w-8 rounded-xl', 'h-4 w-4'], md: ['h-16 w-16 rounded-[22px]', 'h-10 w-10 rounded-xl', 'h-5 w-5'], lg: ['h-20 w-20 rounded-3xl', 'h-12 w-12 rounded-2xl', 'h-6 w-6'] }[size]
  return (
    <div className={cn('tile-3d grid shrink-0 place-items-center', dims[0], className)}>
      <span className={cn('badge-3d grid place-items-center', dims[1])}>
        <Icon className={cn('relative', dims[2])} strokeWidth={2.2} />
      </span>
    </div>
  )
}

// Friendly empty state: dotted well + raised 3D icon tile + title + hint + optional action.
export function EmptyState({ icon, title, text, action, className }) {
  return (
    <div className={cn('landing-dots flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center dark:border-white/10 dark:bg-white/[0.02]', className)}>
      <Tile3D icon={icon} />
      <p className="mt-5 text-lg font-semibold tracking-tight text-foreground">{title}</p>
      {text && <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

// Recharts tooltip: dark forest pill, like the reference design.
export function GlassTooltip({ active, payload, label, formatter, labelFormatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-[140px] rounded-xl bg-forest px-3 py-2 text-xs text-white shadow-xl ring-1 ring-brand/30">
      {label !== undefined && (
        <p className="mb-1 font-semibold text-blue-300">{labelFormatter ? labelFormatter(label) : label}</p>
      )}
      <div className="space-y-0.5">
        {payload.map((p) => (
          <div key={p.dataKey || p.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 capitalize text-white/70">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.color || p.fill }} />
              {p.name}
            </span>
            <span className="font-semibold tabular-nums">{formatter ? formatter(p.value, p.name) : p.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export const inrCompact = (n) => {
  const v = Number(n || 0)
  const fmt = (x) => x.toFixed(1).replace(/\.0$/, '')
  if (Math.abs(v) >= 1e7) return `₹${fmt(v / 1e7)}Cr`
  if (Math.abs(v) >= 1e5) return `₹${fmt(v / 1e5)}L`
  if (Math.abs(v) >= 1e3) return `₹${fmt(v / 1e3)}k`
  return `₹${Math.round(v)}`
}
