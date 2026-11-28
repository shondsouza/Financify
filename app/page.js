'use client'

import '@/lib/apiAuth'
import { useCallback, useEffect, useState } from 'react'
import { AuthForm } from '@/components/ui/auth-form'
import AdminDashboard from '@/components/ui/admin-dashboard'
import TeamLeaderDashboard from '@/components/ui/team-leader-dashboard'
import { CreateBusinessScreen } from '@/components/ui/create-business'
import { InvitesDialog, InvitesScreen } from '@/components/ui/business-access'
import LandingPage, { LandingStyles, Tile } from '@/components/ui/landing-page'
import { getSupabaseClient, setActiveOrgId, getActiveOrgId } from '@/lib/supabase'
import { loadAccount, signOut } from '@/lib/auth'

function FullScreenLoader({ label = 'Getting your workspace ready…' }) {
  return (
    <div className="min-h-screen bg-white p-2 dark:bg-background sm:p-3">
      <LandingStyles />
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes loader-bar { 0% { transform: translateX(-100%) } 100% { transform: translateX(250%) } }
        .loader-bar { animation: loader-bar 1.3s cubic-bezier(0.65, 0, 0.35, 1) infinite; }
        @keyframes loader-ring { 0% { transform: scale(0.9); opacity: 0.55 } 100% { transform: scale(1.6); opacity: 0 } }
        .loader-ring { animation: loader-ring 1.8s ease-out infinite; }
        @media (prefers-reduced-motion: reduce) { .loader-bar, .loader-ring { animation: none } }
      ` }} />
      <div
        role="status"
        aria-live="polite"
        className="landing-dots flex min-h-[calc(100svh-1rem)] flex-col items-center justify-center rounded-[32px] border border-black/5 bg-slate-100/70 dark:border-white/10 dark:bg-slate-900/60 sm:min-h-[calc(100svh-1.5rem)]"
      >
        <div className="relative landing-float">
          <span className="loader-ring absolute inset-0 rounded-[22px] ring-2 ring-brand/40" aria-hidden="true" />
          <span className="loader-ring absolute inset-0 rounded-[22px] ring-2 ring-brand/30" style={{ animationDelay: '0.9s' }} aria-hidden="true" />
          <Tile className="relative h-20 w-20">
            <img src="/logo/logo.png" alt="" className="h-11 w-11 object-contain" />
          </Tile>
        </div>
        <p className="mt-8 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">Financify</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{label}</p>
        <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true">
          <div className="loader-bar h-full w-2/5 rounded-full bg-gradient-to-r from-sky-400 to-blue-600" />
        </div>
      </div>
    </div>
  )
}

// `?auth=login|signup` keeps the sign-in/sign-up screen in browser history, so
// the browser Back button returns to the landing page instead of leaving the site.
function authModeFromUrl() {
  if (typeof window === 'undefined') return null
  const m = new URLSearchParams(window.location.search).get('auth')
  return m === 'login' || m === 'signup' ? m : null
}

const signedOutState = () => {
  const authMode = authModeFromUrl()
  return { status: 'signed-out', showAuth: !!authMode, authMode }
}

export default function App() {
  // 'boot' renders the landing page in the server HTML so search engines and link
  // previews see real content. An inline script in the root layout marks <html>
  // with data-boot="app" before first paint when a session exists (or ?auth= is set),
  // so signed-in users see the loader instead of a flash of the landing page.
  const [state, setState] = useState({ status: 'boot' })

  const bootstrap = useCallback(async (preferredOrgId) => {
    const account = await loadAccount()
    if (!account.session) {
      localStorage.removeItem('currentUser')
      return setState(signedOutState())
    }
    if (account.error) return setState({ status: 'error', error: account.error })

    const { profile, memberships, invites = [] } = account
    if (memberships.length === 0 && invites.length > 0) {
      // added by one or more businesses: let them choose which to join
      const { data } = await getSupabaseClient().auth.getSession()
      return setState({ status: 'invites', profile, invites, email: data?.session?.user?.email })
    }
    if (!profile || memberships.length === 0) {
      return setState({ status: 'no-business', profile })
    }

    const wanted = preferredOrgId || getActiveOrgId()
    const membership = memberships.find((m) => m.org_id === wanted) || memberships[0]
    setActiveOrgId(membership.org_id)

    const currentUser = {
      ...profile,
      role: membership.role === 'team_leader' ? 'team_leader' : 'admin',
      orgRole: membership.role,
      orgId: membership.org_id,
      orgName: membership.org_name,
    }
    // Older components still read the signed-in user from here (display only —
    // permissions are enforced by the database session, not this value).
    localStorage.setItem('currentUser', JSON.stringify(currentUser))
    // Signed in: drop a leftover ?auth=login|signup but keep ?tab= so a refresh stays put.
    const url = new URL(window.location.href)
    if (url.searchParams.has('auth')) {
      url.searchParams.delete('auth')
      window.history.replaceState(null, '', url)
    }
    setState((prev) => ({
      status: 'ready',
      user: currentUser,
      memberships,
      invites,
      // show new invites once per page load; "Later" hides them until the next login
      showInvites: invites.length > 0 && !(prev.status === 'ready' && prev.invitesSeen),
      invitesSeen: prev.status === 'ready' && prev.invitesSeen,
    }))
  }, [])

  // after Join / Decline inside the dashboard: refresh the business list without a loading screen
  const refreshAccount = useCallback(async () => {
    const account = await loadAccount()
    if (!account.session || account.error) return
    setState((s) => (s.status === 'ready' ? { ...s, memberships: account.memberships, invites: account.invites || [] } : s))
  }, [])

  useEffect(() => {
    const onPop = () => setState((s) => (s.status === 'signed-out' ? signedOutState() : s))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    bootstrap()
    const { data: sub } = getSupabaseClient().auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem('currentUser')
        setState(signedOutState())
      }
    })
    return () => sub?.subscription?.unsubscribe()
  }, [bootstrap])

  const handleLogout = async () => {
    await signOut()
    localStorage.removeItem('currentUser')
    setActiveOrgId(null)
    setState({ status: 'signed-out' })
  }

  const switchOrg = (orgId) => {
    setActiveOrgId(orgId)
    // Full reload so every screen refetches data for the new business.
    window.location.reload()
  }

  const workspace = {
    memberships: state.memberships || [],
    activeOrgId: state.user?.orgId,
    onSwitch: switchOrg,
    onCreate: () => setState((s) => ({ ...s, status: 'no-business', creatingAnother: true })),
    onLogout: handleLogout,
    invites: state.invites || [],
    onShowInvites: () => setState((s) => ({ ...s, showInvites: true })),
  }

  const openAuth = (authMode) => {
    window.history.pushState({ auth: authMode }, '', `?auth=${authMode}`)
    setState({ status: 'signed-out', showAuth: true, authMode })
    window.scrollTo(0, 0)
  }

  // Signed out: drop the "probably signed in" boot hint so the landing page is never hidden.
  useEffect(() => {
    if (state.status === 'signed-out') delete document.documentElement.dataset.boot
  }, [state.status])

  switch (state.status) {
    case 'boot':
      return (
        <>
          <div className="boot-landing">
            <LandingPage onGetStarted={() => openAuth('signup')} onSignIn={() => openAuth('login')} />
          </div>
          <div className="boot-loader">
            <FullScreenLoader />
          </div>
        </>
      )
    case 'loading':
      return <FullScreenLoader />
    case 'signed-out':
      if (!state.showAuth) {
        // Same wrapper and position as during boot, so React keeps the landing page that
        // was already on screen instead of rebuilding it (no flicker, open FAQs stay open).
        return (
          <>
            <div className="boot-landing">
              <LandingPage onGetStarted={() => openAuth('signup')} onSignIn={() => openAuth('login')} />
            </div>
          </>
        )
      }
      return (
        <>
          <AuthForm
            key={state.authMode}
            initialMode={state.authMode}
            onBack={() => {
              if (window.history.state?.auth) window.history.back()
              else { window.history.replaceState(null, '', window.location.pathname); setState({ status: 'signed-out' }) }
            }}
            onAuthenticated={(orgId) => { window.history.replaceState(null, '', window.location.pathname); setState({ status: 'loading' }); bootstrap(orgId) }} />
        </>
      )
    case 'error':
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-center">
          <p className="font-semibold">Couldn't load your account</p>
          <p className="max-w-sm text-sm text-muted-foreground">{state.error}</p>
          <button onClick={handleLogout} className="mt-2 rounded-xl border border-border px-4 py-2 text-sm font-medium">Log out</button>
        </div>
      )
    case 'invites':
      return (
        <InvitesScreen
          invites={state.invites}
          email={state.email}
          onJoined={(inv) => { setState({ status: 'loading' }); setActiveOrgId(inv.org_id); bootstrap(inv.org_id) }}
          onDeclined={(inv) => {
            const rest = state.invites.filter((i) => i.token !== inv.token)
            if (rest.length) setState((s) => ({ ...s, invites: rest }))
            else bootstrap()
          }}
          onCreateOwn={() => setState({ status: 'no-business', profile: state.profile, creatingAnother: true })}
          onLogout={handleLogout}
        />
      )
    case 'no-business':
      return (
        <CreateBusinessScreen
          profile={state.profile}
          canCancel={!!state.creatingAnother}
          onCancel={() => bootstrap()}
          onCreated={(orgId) => { setState({ status: 'loading' }); setActiveOrgId(orgId); bootstrap(orgId) }}
          onLogout={handleLogout}
        />
      )
    case 'ready':
      return (
        <>
          {state.user.role === 'admin'
            ? <AdminDashboard user={state.user} onLogout={handleLogout} workspace={workspace} />
            : <TeamLeaderDashboard user={state.user} onLogout={handleLogout} workspace={workspace} />}
          <InvitesDialog
            open={!!state.showInvites}
            invites={state.invites || []}
            onOpenChange={(o) => setState((s) => ({ ...s, showInvites: o, invitesSeen: true }))}
            onJoined={refreshAccount}
            onDeclined={refreshAccount}
            onOpenBusiness={switchOrg}
          />
        </>
      )
    default:
      return <FullScreenLoader />
  }
}
