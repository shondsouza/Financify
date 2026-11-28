'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronRight, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'

// Settings shell, organised like Telegram / WhatsApp / GitHub settings:
//  • a profile card on top (who you are), then grouped sections
//    (personal settings first, business settings after), Log out last
//  • desktop: menu on the left, the chosen section on the right
//  • phone: the menu is a list; tapping a section opens it with a back arrow
// The open section is kept in the URL (?tab=settings&section=account) so a refresh stays put.
//
// groups: [{ label, items: [{ id, label, description, icon, content }] }]
// profile: { name, email, subtitle }
export function SettingsLayout({ groups, profile, onLogout, defaultSection = 'profile' }) {
  const items = groups.flatMap((g) => g.items)
  const valid = (id) => items.some((i) => i.id === id)

  const [active, setActive] = useState(defaultSection)
  const [mobileOpen, setMobileOpen] = useState(false) // phone: list vs. section

  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('section')
    if (s && valid(s)) { setActive(s); setMobileOpen(true) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const open = (id) => {
    setActive(id)
    setMobileOpen(true)
    const url = new URL(window.location.href)
    url.searchParams.set('section', id)
    window.history.replaceState(window.history.state, '', url)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Leaving Settings drops ?section so other tabs keep clean URLs.
  useEffect(() => () => {
    const url = new URL(window.location.href)
    if (url.searchParams.has('section')) {
      url.searchParams.delete('section')
      window.history.replaceState(window.history.state, '', url)
    }
  }, [])

  const current = items.find((i) => i.id === active) || items[0]
  const initials = (profile?.name || '?').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
      {/* Menu */}
      <aside className={cn('space-y-4 lg:sticky lg:top-24', mobileOpen && 'hidden lg:block')} aria-label="Settings sections">
        <button
          type="button"
          onClick={() => open('profile')}
          className="flex w-full items-center gap-3.5 rounded-3xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-brand/40"
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-blue-600 text-lg font-semibold text-white">
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-semibold">{profile?.name || 'Your profile'}</span>
            <span className="block truncate text-[13px] text-muted-foreground">{profile?.email}</span>
            {profile?.subtitle && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{profile.subtitle}</span>}
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground lg:hidden" />
        </button>

        {groups.map((g) => (
          <nav key={g.label} className="rounded-3xl border border-border bg-card p-2 shadow-sm" aria-label={g.label}>
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">{g.label}</p>
            <ul>
              {g.items.map((item) => {
                const selected = item.id === current?.id
                const Icon = item.icon
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => open(item.id)}
                      aria-current={selected ? 'page' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition',
                        selected ? 'lg:bg-brand/10 lg:text-brand' : 'hover:bg-muted/70'
                      )}
                    >
                      <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white', item.tile || 'bg-slate-500')}>
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{item.label}</span>
                        {item.description && <span className="block truncate text-xs text-muted-foreground">{item.description}</span>}
                      </span>
                      <ChevronRight className={cn('h-4 w-4 shrink-0 text-muted-foreground', selected && 'lg:text-brand')} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        ))}

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-3xl border border-border bg-card px-5 py-3.5 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-500/5 dark:text-rose-400"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        )}
      </aside>

      {/* Section */}
      <section className={cn('min-w-0', !mobileOpen && 'hidden lg:block')} aria-labelledby="settings-section-title">
        <div className="mb-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground lg:hidden"
            aria-label="Back to settings"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h2 id="settings-section-title" className="text-xl font-bold tracking-tight">{current?.label}</h2>
            {current?.description && <p className="text-sm text-muted-foreground">{current.description}</p>}
          </div>
        </div>
        <div key={current?.id} className="animate-in fade-in-0 slide-in-from-bottom-1 duration-200">
          {current?.content}
        </div>
      </section>
    </div>
  )
}
