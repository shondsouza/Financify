'use client'

// Plans:
// - PlanProvider / usePlan: the active business's plan, shared with every screen
// - ProBadge, requirePro(): lock Pro features
// - BillingPage: current plan and usage. There is no subscription checkout.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AlertTriangle, CalendarClock, Crown, Lock, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fetchBilling } from '@/lib/billingClient'
import { BILLING_ENABLED, planById } from '@/lib/plans'
import { SectionCard } from './tl-kit'
import { cn } from '@/lib/utils'

const PlanContext = createContext({ billing: null, plan: 'pro', isPro: true, loading: true, refresh: () => {}, openBilling: () => {}, requirePro: (fn) => fn?.() })
export const usePlan = () => useContext(PlanContext)

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const daysLeft = (d) => Math.max(0, Math.ceil((new Date(d) - Date.now()) / 86400000))

export function PlanProvider({ children, onOpenBilling, canManage = true }) {
  const [billing, setBilling] = useState(null)
  const [loading, setLoading] = useState(true)
  const [upsell, setUpsell] = useState(null) // feature name for the upgrade dialog

  const refresh = useCallback(async () => {
    if (!BILLING_ENABLED) { setLoading(false); return } // free for everyone: nothing to load
    try {
      setBilling(await fetchBilling())
    } catch (e) {
      // billing unavailable: don't lock anything in the UI (the server still enforces limits)
      setBilling(null)
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { refresh() }, [refresh])

  const plan = BILLING_ENABLED ? (billing?.effective_plan || 'pro') : 'business'
  const isPro = !BILLING_ENABLED || plan !== 'free'
  const openBilling = useCallback(() => { setUpsell(null); onOpenBilling?.() }, [onOpenBilling])
  const requirePro = useCallback((fn, feature) => (isPro ? fn?.() : setUpsell(feature || 'This feature')), [isPro])

  return (
    <PlanContext.Provider value={{ billing, plan, isPro, loading, refresh, openBilling, requirePro, canManage }}>
      {children}
      <Dialog open={!!upsell} onOpenChange={(o) => !o && setUpsell(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <span className="tile-3d mb-2 grid h-12 w-12 place-items-center rounded-2xl">
              <span className="badge-3d grid h-8 w-8 place-items-center rounded-xl"><Crown className="relative h-4 w-4" /></span>
            </span>
            <DialogTitle className="text-xl">{upsell} is a Pro feature</DialogTitle>
            <DialogDescription>
              Financify Pro adds Google Calendar sync, Sheets export, PDF wage slips, UPI wage payments, the monthly report and up to 25 team leaders.
              The app does not take subscription payments, so this stays on the free trial and then the Free plan.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setUpsell(null)}>Not now</Button>
            {canManage ? (
              <Button onClick={openBilling}>See your plan</Button>
            ) : (
              <p className="self-center text-sm text-muted-foreground">Ask your admin about the plan.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </PlanContext.Provider>
  )
}

export function ProBadge({ className }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300', className)}>
      <Lock className="h-2.5 w-2.5" /> Pro
    </span>
  )
}

function Usage({ icon: Icon, label, used, limit }) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0
  const full = limit != null && used >= limit
  return (
    <div className="rounded-2xl border border-border p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 font-medium"><Icon className="h-4 w-4 text-muted-foreground" />{label}</span>
        <span className={cn('font-semibold tabular-nums', full && 'text-rose-600 dark:text-rose-400')}>
          {used}{limit != null ? ` / ${limit}` : ''}
          {limit == null && <span className="ml-1 text-xs font-normal text-muted-foreground">· unlimited</span>}
        </span>
      </div>
      {limit != null && (
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted">
          <div className={cn('h-full rounded-full transition-all', full ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-brand')} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  )
}

export function BillingPage() {
  const { billing, loading } = usePlan()

  if (loading) return <div className="lg-card h-64 animate-pulse rounded-3xl" />
  if (!billing) return <SectionCard icon={AlertTriangle} title="Plan details are unavailable" description="Refresh the page and try again." />

  const paid = billing.plan !== 'free' && ['active', 'authenticated', 'pending'].includes(billing.status)
  const onTrial = !paid && billing.trial_ends_at && new Date(billing.trial_ends_at) > new Date()
  const current = planById(billing.effective_plan)

  return (
    <div className="space-y-5">
      <section className="lg-card lg-rise landing-dots rounded-3xl p-6">
        <div className="flex items-center gap-4">
          <span className="tile-3d grid h-14 w-14 shrink-0 place-items-center rounded-2xl">
            <span className="badge-3d grid h-9 w-9 place-items-center rounded-xl"><Crown className="relative h-[18px] w-[18px]" /></span>
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Current plan</p>
            <h2 className="text-2xl font-bold tracking-tight">
              {current.name}
              {onTrial && <span className="ml-2 align-middle text-sm font-semibold text-brand">trial</span>}
            </h2>
            <p className="text-sm text-muted-foreground">
              {onTrial
                ? `${daysLeft(billing.trial_ends_at)} day${daysLeft(billing.trial_ends_at) === 1 ? '' : 's'} of the free Pro trial left (ends ${fmtDate(billing.trial_ends_at)}). Then this business moves to Free. Nothing is deleted.`
                : billing.effective_plan === 'free'
                  ? 'Free. Financify does not take a subscription payment.'
                  : `Active until ${fmtDate(billing.current_period_end)}.`}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-3">
        <Usage icon={Users} label="Team leaders" used={billing.team_leaders} limit={billing.limit_team_leaders} />
        <Usage icon={Crown} label="Admins" used={billing.admins} limit={billing.limit_admins} />
        <Usage icon={CalendarClock} label="New events this month" used={billing.events_this_month} limit={billing.limit_events} />
      </div>
    </div>
  )
}
