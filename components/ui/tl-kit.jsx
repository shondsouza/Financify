'use client'

// Building blocks for the team leader screens, in the landing design language
// (raised white tiles, glossy blue badges, dotted panels, rounded-3xl cards).
import { cn } from '@/lib/utils'

// ---------- icons in tiles ----------
// Glossy blue badge inside a raised white tile — same as the active sidebar item.
export function IconTile({ icon: Icon, size = 'md', className }) {
  const s = size === 'lg' ? ['h-14 w-14 rounded-2xl', 'h-9 w-9 rounded-xl', 'h-[18px] w-[18px]'] : size === 'sm' ? ['h-9 w-9 rounded-xl', 'h-6 w-6 rounded-lg', 'h-3.5 w-3.5'] : ['h-11 w-11 rounded-2xl', 'h-7 w-7 rounded-lg', 'h-4 w-4']
  return (
    <span className={cn('tile-3d grid shrink-0 place-items-center', s[0], className)}>
      <span className={cn('badge-3d grid place-items-center', s[1])}>
        <Icon className={cn('relative', s[2])} />
      </span>
    </span>
  )
}

// ---------- cards ----------
export function SectionCard({ icon, title, description, action, children, className, bodyClassName, style }) {
  return (
    <section className={cn('lg-card lg-rise rounded-3xl', className)} style={style}>
      {(title || action) && (
        <header className="flex flex-wrap items-center gap-3 px-5 pb-1 pt-5 sm:px-6">
          {icon && <IconTile icon={icon} size="sm" />}
          {/* basis keeps the text readable; actions wrap below it on narrow screens */}
          <div className="min-w-0 flex-1 basis-[11rem]">
            {title && <h2 className="text-[15px] font-semibold leading-tight tracking-tight">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={cn('px-5 pb-5 pt-4 sm:px-6', bodyClassName)}>{children}</div>
    </section>
  )
}

// Compact stat tile (icon + label + value), for summary strips.
export function StatTile({ icon, label, value, hint, active, onClick, style }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      style={style}
      className={cn(
        'lg-card lg-rise flex items-center gap-3.5 rounded-3xl p-4 text-left transition',
        onClick && 'hover:-translate-y-0.5',
        active && 'ring-2 ring-brand/40'
      )}
    >
      <IconTile icon={icon} />
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold leading-tight tracking-tight tabular-nums">{value}</p>
        {hint && <p className="truncate text-[11px] text-muted-foreground">{hint}</p>}
      </div>
    </Comp>
  )
}

// ---------- small pieces ----------
const STATUS = {
  assigned: ['Assigned', 'bg-sky-500/10 text-sky-700 dark:text-sky-300', 'bg-sky-500'],
  in_progress: ['In progress', 'bg-amber-500/10 text-amber-700 dark:text-amber-300', 'bg-amber-500'],
  completed: ['Completed', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', 'bg-emerald-500'],
  paid: ['Paid', 'bg-blue-500/10 text-blue-700 dark:text-blue-300', 'bg-blue-500'],
  pending: ['Needs reply', 'bg-amber-500/10 text-amber-700 dark:text-amber-300', 'bg-amber-500'],
  available: ['Available', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', 'bg-emerald-500'],
  unavailable: ['Not available', 'bg-rose-500/10 text-rose-700 dark:text-rose-300', 'bg-rose-500'],
  open: ['Open', 'bg-sky-500/10 text-sky-700 dark:text-sky-300', 'bg-sky-500'],
  cancelled: ['Cancelled', 'bg-rose-500/10 text-rose-700 dark:text-rose-300', 'bg-rose-500'],
  active: ['Active', 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', 'bg-emerald-500'],
  inactive: ['Deactivated', 'bg-muted text-muted-foreground', 'bg-muted-foreground'],
}
export function StatusPill({ status, children, className }) {
  const [label, tone, dot] = STATUS[status] || STATUS.assigned
  return (
    <span className={cn('inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold', tone, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />
      {children || label}
    </span>
  )
}

// Calendar-style date block: MON / 12
export function DateChip({ date, muted = false, className }) {
  const d = new Date(date)
  const ok = !isNaN(d)
  return (
    <div className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-center leading-none', muted ? 'bg-muted text-muted-foreground' : 'tile-3d', className)}>
      <div>
        <p className={cn('text-[10px] font-bold uppercase tracking-wider', muted ? '' : 'text-brand')}>{ok ? d.toLocaleDateString('en-IN', { month: 'short' }) : '—'}</p>
        <p className="mt-1 text-xl font-bold tabular-nums">{ok ? d.getDate() : '?'}</p>
      </div>
    </div>
  )
}

// Little icon + text chip, for event details.
export function InfoChip({ icon: Icon, children, title, className }) {
  return (
    <span title={title} className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground', className)}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  )
}

export function EmptyState({ icon, title, text, action, className }) {
  return (
    <div className={cn('landing-dots flex flex-col items-center rounded-3xl border border-dashed border-border px-6 py-12 text-center', className)}>
      <IconTile icon={icon} size="lg" />
      <p className="mt-4 font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

// Pill tabs with counts (like the Sign In / Sign Up switch).
export function Segmented({ options, value, onChange, className }) {
  return (
    <div className={cn('flex gap-0.5 overflow-x-auto rounded-2xl bg-muted p-1 sm:gap-1 sm:p-1.5 lg-scroll', className)} role="tablist">
      {options.map((o) => {
        const on = value === o.id
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.id)}
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 text-[13px] transition-all sm:flex-none sm:gap-2 sm:px-3.5 sm:text-sm',
              on ? 'bg-card font-semibold text-foreground shadow-sm' : 'font-medium text-muted-foreground hover:text-foreground'
            )}
          >
            {o.icon && <o.icon className="h-4 w-4" />}
            {o.label}
            {o.count != null && (
              <span className={cn('rounded-full px-1.5 text-[11px] font-semibold tabular-nums', on ? 'bg-brand text-brand-foreground' : 'bg-border text-muted-foreground')}>{o.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

// Field in the sign-in style: icon | divider | small label above the value.
export function FieldBox({ id, label, icon: Icon, hint, error, right, disabled, className, ...props }) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={cn(
          'flex h-[60px] items-center rounded-2xl border bg-card px-4 transition focus-within:ring-4',
          error ? 'border-rose-400 focus-within:ring-rose-500/15' : 'border-border focus-within:border-brand focus-within:ring-brand/15',
          disabled && 'bg-muted/40'
        )}
      >
        <Icon className="h-[18px] w-[18px] shrink-0 text-foreground/70" />
        <span className="mx-3.5 h-7 w-px shrink-0 bg-border" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11px] font-medium leading-none text-muted-foreground">{label}</span>
          <input
            id={id}
            disabled={disabled}
            className="mt-1.5 w-full bg-transparent text-[15px] font-medium leading-none text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground/60 disabled:cursor-not-allowed disabled:text-muted-foreground"
            {...props}
          />
        </span>
        {right}
      </label>
      {(error || hint) && <p className={cn('mt-1.5 pl-1 text-xs', error ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted-foreground')}>{error || hint}</p>}
    </div>
  )
}

// One row in a settings list: icon tile, title + description, control on the right.
export function SettingRow({ icon, title, text, children }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <IconTile icon={icon} size="sm" />
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          {text && <p className="text-xs text-muted-foreground">{text}</p>}
        </div>
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  )
}
