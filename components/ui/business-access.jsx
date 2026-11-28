'use client'

// Joining and leaving businesses.
// - InviteList: cards for each business that added this email, with Join / Decline.
// - InvitesScreen: full page after login when the person belongs to no business yet.
// - InvitesDialog: pops up over the dashboard when new invites arrive.
// - LeaveBusinessCard: Settings section to leave the current business.
import { useState } from 'react'
import { ArrowRight, Building2, Check, Loader2, LogOut, MailOpen, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { acceptInvite, declineInvite, leaveBusiness } from '@/lib/auth'
import { setActiveOrgId } from '@/lib/supabase'
import { SectionCard } from './tl-kit'

const ROLE = { admin: 'an admin', team_leader: 'a team leader', owner: 'an owner' }
const daysLeft = (d) => Math.max(0, Math.ceil((new Date(d) - Date.now()) / 86400000))

export function InviteList({ invites, onJoined, onDeclined }) {
  const [busy, setBusy] = useState('')
  const [errors, setErrors] = useState({})

  const act = async (inv, kind) => {
    setBusy(`${kind}:${inv.token}`)
    setErrors((e) => ({ ...e, [inv.token]: '' }))
    const res = kind === 'join' ? await acceptInvite(inv.token) : await declineInvite(inv.token)
    setBusy('')
    if (res.error) return setErrors((e) => ({ ...e, [inv.token]: res.error }))
    if (kind === 'join') onJoined?.(inv)
    else onDeclined?.(inv)
  }

  return (
    <ul className="space-y-3">
      {invites.map((inv) => (
        <li key={inv.token} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="badge-3d grid h-11 w-11 shrink-0 place-items-center rounded-xl text-base font-bold">
              <span className="relative">{inv.org_name?.charAt(0)?.toUpperCase() || '?'}</span>
            </span>
            <div className="min-w-[11rem] flex-1">
              <p className="truncate font-semibold">{inv.org_name}</p>
              <p className="text-xs text-muted-foreground">
                Added you as {ROLE[inv.role] || inv.role}
                {inv.invited_by_name ? ` · by ${inv.invited_by_name}` : ''} · expires in {daysLeft(inv.expires_at)} day{daysLeft(inv.expires_at) === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => act(inv, 'decline')}
                className="text-muted-foreground hover:text-foreground" aria-label={`Decline ${inv.org_name}`}>
                {busy === `decline:${inv.token}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />} Decline
              </Button>
              <Button size="sm" disabled={!!busy} onClick={() => act(inv, 'join')} aria-label={`Join ${inv.org_name}`}>
                {busy === `join:${inv.token}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Join
              </Button>
            </div>
          </div>
          {errors[inv.token] && <p role="alert" className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">{errors[inv.token]}</p>}
        </li>
      ))}
    </ul>
  )
}

export function InvitesScreen({ invites, email, onJoined, onDeclined, onCreateOwn, onLogout }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 sm:p-6">
      <div className="lg-card landing-dots w-full max-w-xl rounded-3xl p-6 sm:p-8">
        <span className="tile-3d grid h-14 w-14 place-items-center rounded-2xl">
          <span className="badge-3d grid h-9 w-9 place-items-center rounded-xl"><MailOpen className="relative h-[18px] w-[18px]" /></span>
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">You've been invited</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {invites.length === 1 ? 'A business added' : `${invites.length} businesses added`}{' '}
          {email ? <span className="font-medium text-foreground">{email}</span> : 'your email'}. Join the ones you work with. Each business has its own
          events and pay, and you can switch between them any time.
        </p>
        <div className="mt-6">
          <InviteList invites={invites} onJoined={onJoined} onDeclined={onDeclined} />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
          <button onClick={onCreateOwn} className="flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground">
            <Plus className="h-4 w-4" /> Create my own business instead
          </button>
          <button onClick={onLogout} className="flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </main>
  )
}

export function InvitesDialog({ open, invites, onOpenChange, onJoined, onDeclined, onOpenBusiness }) {
  const [joined, setJoined] = useState([])
  const close = (o) => {
    if (!o) setJoined([])
    onOpenChange(o)
  }
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="lg-scroll max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">{invites.length ? 'New business invites' : 'All done'}</DialogTitle>
          <DialogDescription>
            Businesses that added your email. Nothing changes until you press Join. If you leave this for later, the invites stay in your business menu.
          </DialogDescription>
        </DialogHeader>

        {joined.map((inv) => (
          <div key={inv.token} className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <p className="flex-1 text-sm font-medium">You joined {inv.org_name}</p>
            <Button size="sm" variant="outline" onClick={() => onOpenBusiness(inv.org_id)}>
              Open it <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}

        {invites.length > 0 && (
          <InviteList
            invites={invites}
            onJoined={(inv) => { setJoined((j) => [...j, inv]); onJoined?.(inv) }}
            onDeclined={onDeclined}
          />
        )}

        <div className="flex justify-end border-t border-border pt-4">
          <Button variant="outline" onClick={() => close(false)}>{invites.length ? 'Later' : 'Close'}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// compact: just the leave row/confirmation, without its own card (used inside Settings → Account).
export function LeaveBusinessCard({ workspace, compact = false }) {
  const current = workspace?.memberships?.find((m) => m.org_id === workspace.activeOrgId)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!current || current.role === 'owner') return null

  const leave = async () => {
    setBusy(true)
    setError('')
    const res = await leaveBusiness(current.org_id)
    if (res.error) {
      setBusy(false)
      return setError(res.error)
    }
    setActiveOrgId(null)
    window.location.reload()
  }

  const body = (
    <>
      {!confirming ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-border p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-muted-foreground">
            Stop working with {current.org_name}. You lose access to its events, assignments and chat. Your past pay records stay with the business.
          </p>
          <Button variant="outline" onClick={() => setConfirming(true)} className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400">
            <LogOut className="h-4 w-4" /> Leave business
          </Button>
        </div>
      ) : (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
          <p className="text-sm font-semibold">Leave {current.org_name}?</p>
          <p className="mt-1 text-sm text-muted-foreground">To come back, an admin of {current.org_name} has to add you again.</p>
          {error && <p role="alert" className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirming(false)} disabled={busy}>Cancel</Button>
            <Button onClick={leave} disabled={busy} className="bg-rose-600 text-white hover:bg-rose-700">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />} Leave {current.org_name}
            </Button>
          </div>
        </div>
      )}
    </>
  )
  if (compact) return body
  return (
    <SectionCard icon={Building2} title="Business" description={`You are a member of ${current.org_name}`}>
      {body}
    </SectionCard>
  )
}
