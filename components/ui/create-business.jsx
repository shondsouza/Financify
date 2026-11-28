'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, Building2, Info, Loader2, LogOut } from 'lucide-react'
import { createBusiness } from '@/lib/auth'
import { getSupabaseClient } from '@/lib/supabase'

// Shown when a signed-in user has no business yet, or chooses "New business".
export function CreateBusinessScreen({ profile, onCreated, onCancel, onLogout, canCancel = false }) {
  const [name, setName] = useState('')
  const [fullName, setFullName] = useState(profile?.name || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState(profile?.email || '')

  // the signed-in email (and Google name, if any) — shown so a mismatched invite is obvious
  useEffect(() => {
    getSupabaseClient().auth.getSession().then(({ data }) => {
      const u = data?.session?.user
      if (!u) return
      setEmail((e) => e || u.email || '')
      const metaName = u.user_metadata?.full_name || u.user_metadata?.name
      if (metaName) setFullName((n) => n || metaName)
    })
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setError('Business name is required')
    setLoading(true)
    setError('')
    const res = await createBusiness(name, fullName)
    setLoading(false)
    if (res.error) return setError(res.error)
    onCreated(res.orgId)
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="lg-card w-full max-w-md rounded-2xl p-7">
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-forest text-blue-200">
          <Building2 className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">{canCancel ? 'Add another business' : 'Create your business'}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {canCancel
            ? 'Each business has its own events, team leaders and wage settings.'
            : "You're not part of any business yet. Create one, or ask an admin to send you an invite link."}
        </p>

        {!canCancel && email && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-brand/25 bg-brand/5 px-3.5 py-3 text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <p className="text-muted-foreground">
              Expecting to join a team? Ask your admin to add exactly{' '}
              <span className="font-semibold text-foreground">{email}</span>, then log in again.
            </p>
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </div>
          )}
          {!profile && (
            <div className="space-y-1.5">
              <label htmlFor="cb-full" className="text-sm font-medium">Your name</label>
              <input id="cb-full" value={fullName} onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30" />
            </div>
          )}
          <div className="space-y-1.5">
            <label htmlFor="cb-name" className="text-sm font-medium">Business name</label>
            <input id="cb-name" autoFocus value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="e.g. Coastal Catering"
              className="h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30" />
          </div>
          <button type="submit" disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create business {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-sm">
          {canCancel ? (
            <button onClick={onCancel} className="font-medium text-muted-foreground hover:text-foreground">← Back to dashboard</button>
          ) : <span />}
          <button onClick={onLogout} className="flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      </div>
    </main>
  )
}
