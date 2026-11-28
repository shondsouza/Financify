'use client'

import { useEffect, useState } from 'react'
import { Check, ChevronsUpDown, LogOut, MailOpen, Plus, X } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

// Light sidebar (landing design language) shared by the admin and team leader dashboards.
// sections: [{ label, items: [{ id, label, icon }] }]
// promo (optional): { icon, title, text, cta, onClick, dismissKey }
//   dismissKey: once closed with ×, the card stays hidden until the key changes
//   (e.g. include the pending count so a new event brings it back).
// workspace (optional): { memberships: [{org_id, org_name, role}], activeOrgId, onSwitch(orgId), onCreate(), onLogout() }
export function AppSidebar({ sections, activeTab, onSelect, user, avatarUrl, onClose, promo, workspace }) {
  const storageKey = promo?.dismissKey ? `financify-promo-dismissed:${user?.id || 'anon'}:${promo.dismissKey}` : null
  const [promoHidden, setPromoHidden] = useState(false)

  useEffect(() => {
    if (!storageKey) return setPromoHidden(false)
    try {
      setPromoHidden(localStorage.getItem(storageKey) === '1')
    } catch (e) {
      setPromoHidden(false)
    }
  }, [storageKey])

  const dismissPromo = () => {
    setPromoHidden(true)
    try {
      if (storageKey) localStorage.setItem(storageKey, '1')
    } catch (e) {
      // storage unavailable — hidden for this session only
    }
  }

  return (
    <div className="flex h-full w-full flex-col border-r border-black/5 bg-white px-4 py-5 text-foreground dark:border-white/10 dark:bg-[hsl(var(--sidebar-background))]">
      <div className="flex items-center justify-between px-2">
        <button
          type="button"
          onClick={() => { onSelect?.('overview'); onClose?.() }}
          className="flex items-center gap-2.5 rounded-xl pr-2 transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          aria-label="Financify: go to dashboard"
          title="Go to dashboard"
        >
          <img src="/logo/logo.png" alt="" className="h-9 w-9 object-contain" />
          <span className="text-[18px] font-bold tracking-tight">Financify</span>
        </button>
        {onClose && (
          <button
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-slate-100 dark:hover:bg-white/10 lg:hidden"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close sidebar</span>
          </button>
        )}
      </div>

      <nav className="lg-scroll mt-5 flex-1 space-y-5 overflow-y-auto px-0.5 pb-1">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground/70">{section.label}</p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onSelect(item.id)
                      onClose?.()
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl px-2 py-1 text-sm font-medium transition-all ${
                      active
                        ? 'tile-3d text-foreground'
                        : 'text-muted-foreground hover:bg-slate-100 hover:text-foreground dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg transition ${active ? 'badge-3d' : ''}`}>
                      <Icon className="relative h-4 w-4" />
                    </span>
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.count > 0 ? (
                      // Unread counter (e.g. chat), Telegram-style filled bubble
                      <span
                        className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold leading-none text-white shadow-[0_4px_10px_-4px_hsl(var(--brand)/0.8)] animate-in zoom-in-50"
                        aria-label={`${item.count} unread`}
                      >
                        {item.count > 99 ? '99+' : item.count}
                      </span>
                    ) : item.badge ? (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${active ? 'bg-brand/10 text-brand' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-white/80'}`}>
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {promo && !promoHidden && (
        <div className="landing-dots relative mt-4 rounded-3xl border border-black/5 bg-slate-100/80 p-4 animate-in fade-in-0 dark:border-white/10 dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={dismissPromo}
            className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-md opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
            aria-label="Dismiss"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="tile-3d grid h-11 w-11 place-items-center rounded-2xl">
            <span className="badge-3d grid h-7 w-7 place-items-center rounded-lg"><promo.icon className="relative h-3.5 w-3.5" /></span>
          </div>
          <p className="mt-3 pr-6 text-sm font-semibold">{promo.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{promo.text}</p>
          <button
            onClick={promo.onClick}
            className="mt-3 w-full rounded-xl bg-brand py-2 text-xs font-semibold text-brand-foreground shadow-[0_8px_18px_-8px_hsl(var(--brand)/0.8)] transition hover:brightness-110"
          >
            {promo.cta}
          </button>
        </div>
      )}


      {workspace && <WorkspaceSwitcher workspace={workspace} user={user} avatarUrl={avatarUrl} />}

      {workspace?.onLogout && (
        <button
          type="button"
          onClick={workspace.onLogout}
          className="mt-1.5 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      )}

      {!workspace && (
        <div className="mt-2 border-t border-border px-2 pt-4">
          <AccountRow user={user} avatarUrl={avatarUrl} muted="text-muted-foreground" />
        </div>
      )}
    </div>
  )
}

const ROLE_LABEL = { owner: 'Owner', admin: 'Admin', team_leader: 'Team leader' }

function AccountRow({ user, avatarUrl, muted }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-8 w-8">
        {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
        <AvatarFallback className="bg-brand text-xs font-semibold text-brand-foreground">
          {user?.name?.charAt(0) || 'U'}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{user?.name || 'User'}</p>
        <p className={`truncate text-xs ${muted}`}>{user?.email || ''}</p>
      </div>
    </div>
  )
}

function WorkspaceSwitcher({ workspace, user, avatarUrl }) {
  const { memberships = [], activeOrgId, onSwitch, onCreate, invites = [], onShowInvites } = workspace
  const current = memberships.find((m) => m.org_id === activeOrgId) || memberships[0]
  if (!current) return null
  return (
    <div className="mt-3 border-t border-border pt-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="tile-3d flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:-translate-y-0.5">
            <span className="badge-3d grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-bold">
              {current.org_name?.charAt(0)?.toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{current.org_name}</span>
              <span className="block truncate text-[11px] text-muted-foreground">
                {ROLE_LABEL[current.role] || current.role}
                {memberships.length > 1 ? ` · ${memberships.length} businesses` : ''}
              </span>
            </span>
            {invites.length > 0 && (
              <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white" title={`${invites.length} new invite${invites.length > 1 ? 's' : ''}`}>
                {invites.length}
              </span>
            )}
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-60">
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Your businesses</DropdownMenuLabel>
          {memberships.map((m) => (
            <DropdownMenuItem key={m.org_id} onClick={() => m.org_id !== current.org_id && onSwitch(m.org_id)} className="cursor-pointer">
              <span className="badge-3d grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-bold">
                {m.org_name?.charAt(0)?.toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{m.org_name}</span>
                <span className="block text-[11px] text-muted-foreground">{ROLE_LABEL[m.role] || m.role}</span>
              </span>
              {m.org_id === current.org_id && <Check className="h-4 w-4 text-brand" />}
            </DropdownMenuItem>
          ))}
          {invites.length > 0 && onShowInvites && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onShowInvites} className="cursor-pointer">
                <MailOpen className="h-4 w-4 text-brand" />
                <span className="flex-1">{invites.length} new invite{invites.length > 1 ? 's' : ''}</span>
                <span className="rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{invites.length}</span>
              </DropdownMenuItem>
            </>
          )}
          {onCreate && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onCreate} className="cursor-pointer">
                <Plus className="h-4 w-4" /> New business
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Signed in as</DropdownMenuLabel>
          <div className="px-2 pb-1.5 pt-0.5">
            <AccountRow user={user} avatarUrl={avatarUrl} muted="text-muted-foreground" />
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
