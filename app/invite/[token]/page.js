'use client'

import '@/lib/apiAuth'
import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, Loader2, LogOut } from 'lucide-react'
import { AuthForm } from '@/components/ui/auth-form'
import { getSupabaseClient, setActiveOrgId } from '@/lib/supabase'
import { getInvite, acceptInvite, signOut } from '@/lib/auth'

export default function InvitePage({ params }) {
  const token = params.token
  const [state, setState] = useState({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    ;(async () => {
      const { invite, error: invErr } = await getInvite(token)
      if (invErr || !invite) return setState({ status: 'invalid', message: 'This invite link is not valid.' })
      if (invite.status === 'accepted') return setState({ status: 'invalid', message: 'This invite has already been used. Log in to continue.' })
      if (invite.status === 'expired') return setState({ status: 'invalid', message: 'This invite has expired. Ask your admin to send a new link.' })
      const { data: { session } } = await getSupabaseClient().auth.getSession()
      setState({ status: 'ready', invite: { ...invite, token }, sessionEmail: session?.user?.email?.toLowerCase() || null })
    })()
  }, [token])

  const goHome = (orgId) => {
    if (orgId) setActiveOrgId(orgId)
    window.location.href = '/'
  }

  const acceptAsCurrent = async () => {
    setBusy(true)
    setError('')
    const res = await acceptInvite(token)
    setBusy(false)
    if (res.error) return setError(res.error)
    goHome(res.orgId)
  }

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    )
  }

  if (state.status === 'invalid') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="lg-card w-full max-w-sm rounded-2xl p-7 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-amber-500" />
          <p className="mt-3 font-semibold">Invite unavailable</p>
          <p className="mt-1 text-sm text-muted-foreground">{state.message}</p>
          <a href="/" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline">Go to login <ArrowRight className="h-4 w-4" /></a>
        </div>
      </main>
    )
  }

  const { invite, sessionEmail } = state

  // Already signed in: accept directly, or switch account if it's a different email.
  if (sessionEmail) {
    const matches = sessionEmail === invite.email.toLowerCase()
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="lg-card w-full max-w-sm rounded-2xl p-7">
          <img src="/logo/logo.png" alt="" className="h-10 w-10 object-contain" />
          <h1 className="mt-4 text-xl font-bold tracking-tight">Join {invite.org_name}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Invited as {invite.role === 'admin' ? 'an admin' : 'a team leader'} · {invite.email}
          </p>
          {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
          {matches ? (
            <button onClick={acceptAsCurrent} disabled={busy}
              className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Accept invite
            </button>
          ) : (
            <>
              <p className="mt-5 rounded-xl bg-amber-500/10 px-3 py-2.5 text-sm text-amber-800 dark:text-amber-200">
                You're logged in as {sessionEmail}. This invite is for {invite.email}.
              </p>
              <button onClick={async () => { await signOut(); setState({ ...state, sessionEmail: null }) }}
                className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border text-sm font-semibold hover:bg-surface">
                <LogOut className="h-4 w-4" /> Log out and continue
              </button>
            </>
          )}
        </div>
      </main>
    )
  }

  return <AuthForm invite={invite} onAuthenticated={goHome} />
}
