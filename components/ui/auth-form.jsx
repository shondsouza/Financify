'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, Clock3, Eye, EyeOff, Loader2, Lock, Mail, MailCheck, RotateCw, Timer, User } from 'lucide-react'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { LandingStyles, Tile } from '@/components/ui/landing-page'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { signIn, signUp, createBusiness, acceptInvite, getLoginMethod, createPasswordForInvitedEmail, getAuthProviders, signInWithGoogle, verifyEmailCode, resendEmailCode, linkLegacyUser, EMAIL_CODE_LENGTH } from '@/lib/auth'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/


// Team planning at a whiteboard — Unsplash (photo-1552664730-d307ca884978)
const SHOWCASE_IMAGE = 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1600&q=80'

/** Right-hand showcase: Unsplash photo in the landing page's rounded panel, with landing-style white cards. */
function Showcase({ mode }) {
  const headline = mode === 'signup'
    ? ['Your whole team,', 'on one page']
    : mode === 'invite-signup' || mode === 'invite-login'
      ? ['Welcome to the team,', 'let\u2019s get you in']
      : ['Welcome back to', 'calmer payroll']
  return (
    <div className="relative h-full overflow-hidden rounded-[32px] border border-black/5 dark:border-white/10">
      <img src={SHOWCASE_IMAGE} alt="Team planning shifts on a whiteboard" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-slate-900/0 to-slate-900/10" />

      {/* top-right: reminder card + stopwatch tile */}
      <div className="pointer-events-none absolute right-8 top-8 landing-float" style={{ '--d': '-2s' }}>
        <div className="w-60 rotate-[3deg] rounded-2xl bg-white/90 p-4 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.45)] ring-1 ring-black/5 backdrop-blur-md dark:bg-slate-800/90 dark:ring-white/10">
          <p className="text-sm font-semibold">Reminders</p>
          <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">
            <p className="text-[13px] font-semibold">Payroll run</p>
            <p className="text-[11px] text-muted-foreground">42 shifts ready to approve</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
              <Clock3 className="h-3 w-3" /> 16:00 – 16:30
            </span>
          </div>
        </div>
        <Tile className="absolute -left-12 top-12 h-16 w-16 rotate-[-6deg]">
          <Timer className="h-8 w-8 text-slate-700 dark:text-slate-200" strokeWidth={1.6} />
        </Tile>
      </div>

      {/* bottom: headline card */}
      <div className="absolute inset-x-8 bottom-8 rounded-3xl bg-white/90 p-7 shadow-[0_30px_70px_-25px_rgba(15,23,42,0.55)] ring-1 ring-black/5 backdrop-blur-xl dark:bg-slate-900/85 dark:ring-white/10">
        <div className="flex items-start gap-5">
          <Tile className="h-14 w-14 shrink-0">
            <img src="/logo/logo.png" alt="" className="h-8 w-8 object-contain" />
          </Tile>
          <p className="text-3xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white">
            {headline[0]}
            <span className="block text-slate-400 dark:text-slate-500">{headline[1]}</span>
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {['Time tracking', 'Automatic wages', 'UPI payouts'].map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Check className="h-3.5 w-3.5 text-brand" strokeWidth={3} /> {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

// Bordered box: icon | divider | small label above the value (as in the reference design).
function Field({ id, label, icon: Icon, error, valid, right, ...props }) {
  return (
    <div>
      <label
        htmlFor={id}
        className={`flex h-[60px] items-center rounded-2xl border bg-card px-4 transition focus-within:ring-4 ${
          error
            ? 'border-rose-400 focus-within:ring-rose-500/15'
            : 'border-border focus-within:border-brand focus-within:ring-brand/15'
        } ${props.disabled ? 'opacity-70' : ''}`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0 text-foreground/70" />
        <span className="mx-3.5 h-7 w-px shrink-0 bg-border" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[11px] font-medium leading-none text-muted-foreground">{label}</span>
          <input
            id={id}
            className="mt-1.5 w-full bg-transparent text-[15px] font-medium leading-none text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground/60 disabled:cursor-not-allowed"
            aria-invalid={!!error}
            {...props}
          />
        </span>
        {right}
        {!right && valid && <CheckCircle2 className="ml-2 h-5 w-5 shrink-0 fill-emerald-500 text-white dark:text-card" />}
      </label>
      {error && (
        <p className="mt-1.5 flex items-center gap-1 pl-1 text-xs font-medium text-rose-600 dark:text-rose-400">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}
    </div>
  )
}

// "Enter the code we emailed you" — shown after sign-up while the email is unconfirmed.
function CodeStep({ email, onVerified, onChangeEmail, initialNotice }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(initialNotice || '')
  const [busy, setBusy] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(60)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const verify = async (value = code) => {
    if (value.length !== EMAIL_CODE_LENGTH || busy) return
    setBusy(true)
    setError('')
    const res = await verifyEmailCode(email, value)
    if (res.error) {
      setBusy(false)
      setError(res.error)
      setCode('')
      return
    }
    await onVerified() // keeps the spinner while the account is finished
  }

  const resend = async () => {
    setResending(true)
    setError('')
    setNotice('')
    const res = await resendEmailCode(email)
    setResending(false)
    if (res.error) return setError(res.error)
    setNotice(`A new code is on its way to ${email}.`)
    setCode('')
    setCooldown(60)
  }

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); verify() }}
      noValidate
      className="mt-6 space-y-5"
      aria-label="Confirm your email"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/40 px-4 py-3">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p className="text-sm text-muted-foreground">
          We sent a {EMAIL_CODE_LENGTH}-digit code to <span className="break-all font-semibold text-foreground">{email}</span>. It can take a minute; check Spam too.
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      <div className="flex justify-center">
        <InputOTP
          id="email-code"
          aria-label="Confirmation code"
          maxLength={EMAIL_CODE_LENGTH}
          inputMode="numeric"
          pattern="^[0-9]*$"
          autoComplete="one-time-code"
          autoFocus
          value={code}
          disabled={busy}
          onChange={(v) => { setCode(v); setError('') }}
          onComplete={(v) => verify(v)}
          containerClassName="gap-2"
        >
          <InputOTPGroup className="gap-1.5 sm:gap-2">
            {Array.from({ length: EMAIL_CODE_LENGTH }).map((_, i) => (
              <InputOTPSlot
                key={i}
                index={i}
                className={`h-14 w-11 rounded-xl border bg-card text-xl font-semibold shadow-sm first:rounded-xl first:border-l last:rounded-xl sm:w-12 ${
                  error ? 'border-rose-400' : 'border-border'
                } data-[active=true]:border-brand`}
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
      </div>

      <button
        type="submit"
        disabled={busy || code.length !== EMAIL_CODE_LENGTH}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand text-[15px] font-semibold text-brand-foreground shadow-lg shadow-brand/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {busy ? 'Confirming…' : 'Confirm email'}
        {!busy && <ArrowRight className="h-4 w-4" />}
      </button>

      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={onChangeEmail} className="font-medium text-muted-foreground hover:text-foreground">
          Use a different email
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={resending || cooldown > 0}
          className="flex items-center gap-1.5 font-semibold text-brand disabled:font-medium disabled:text-muted-foreground"
        >
          {resending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
          {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        </button>
      </div>
    </form>
  )
}

/**
 * One screen for: logging in, creating a new business (owner signup) and
 * accepting a team invite.
 *
 * props:
 *  - onAuthenticated(orgId?)  called once the user is signed in (and joined/created a business)
 *  - invite                   { token, email, org_name, role } when opened from an invite link
 *  - initialMode              'login' (default) or 'signup' — which tab to open on
 *  - onBack                   optional; shows a "Back to home" link in the header
 */
export function AuthForm({ onAuthenticated, invite = null, initialMode = 'login', onBack }) {
  const [mode, setMode] = useState(invite ? 'invite-signup' : initialMode === 'signup' ? 'signup' : 'login')
  const [form, setForm] = useState({ name: '', business: '', email: invite?.email || '', password: '', confirm: '' })
  // Sign In tab goes email first: 'email' -> 'password' (has an account) or 'create' (admin added them, first login)
  const [step, setStep] = useState('email')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [googleOn, setGoogleOn] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  // waiting for the emailed code: { email, then: 'business' | 'invite' | 'done' | 'link-legacy', notice }
  const [codeStep, setCodeStep] = useState(null)

  // only offer Google once it's switched on in Supabase
  useEffect(() => {
    let alive = true
    getAuthProviders().then((p) => alive && setGoogleOn(p.google))
    return () => {
      alive = false
    }
  }, [])

  const continueWithGoogle = async () => {
    setGoogleBusy(true)
    setFormError('')
    const res = await signInWithGoogle() // navigates away on success
    if (res.error) {
      setFormError(res.error)
      setGoogleBusy(false)
    }
  }

  const creating = mode === 'login' && step === 'create'
  const isSignup = mode === 'signup' || mode === 'invite-signup' || creating
  const emailOnly = mode === 'login' && step === 'email'
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((x) => ({ ...x, [k]: '' }))
    setFormError('')
  }
  const switchMode = (m) => {
    setMode(m)
    setStep('email')
    setFormError('')
    setNotice('')
    setErrors({})
  }

  const validate = () => {
    const e = {}
    if (!EMAIL_REGEX.test(form.email.trim())) e.email = 'Enter a valid email address'
    if (emailOnly) {
      setErrors(e)
      return Object.keys(e).length === 0
    }
    if (!form.password) e.password = 'Password is required'
    else if (isSignup && form.password.length < 6) e.password = 'Use at least 6 characters'
    if (isSignup && !form.name.trim()) e.name = 'Your name is required'
    if (mode === 'signup' && !form.business.trim()) e.business = 'Business name is required'
    if (creating && !e.password && form.confirm !== form.password) e.confirm = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // everything that happens once the account has a session (right away, or after the code)
  const finishSignedIn = async (then) => {
    setFormError('')
    if (then === 'link-legacy') {
      const link = await linkLegacyUser(form.password)
      if (link.error) return setFormError(link.error)
      return onAuthenticated?.()
    }
    if (then === 'business') {
      const biz = await createBusiness(form.business, form.name)
      if (biz.error) { setCodeStep(null); return setFormError(biz.error) }
      return onAuthenticated?.(biz.orgId)
    }
    if (then === 'invite') {
      const acc = await acceptInvite(invite.token, form.name)
      if (acc.error) { setCodeStep(null); return setFormError(acc.error) }
      return onAuthenticated?.(acc.orgId)
    }
    return onAuthenticated?.()
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    setFormError('')
    setNotice('')
    try {
      if (emailOnly) {
        const { method, error } = await getLoginMethod(form.email)
        if (error) return setFormError(error)
        if (method === 'unknown') {
          return setFormError("We couldn't find this email. Team leaders: ask your admin to add your email first. Running a business? Use Sign Up.")
        }
        setForm((f) => ({ ...f, password: '', confirm: '' }))
        return setStep(method === 'create' ? 'create' : 'password')
      }
      if (creating) {
        const res = await createPasswordForInvitedEmail(form.email, form.password, form.name)
        if (res.needsCode) return setCodeStep({ email: res.email, then: 'done' })
        if (res.error) return setFormError(res.error)
        return onAuthenticated?.()
      }

      const res = isSignup ? await signUp(form.email, form.password, form.name) : await signIn(form.email, form.password)
      const then = res.afterVerify || (mode === 'signup' ? 'business' : invite ? 'invite' : 'done')
      if (res.needsCode) return setCodeStep({ email: res.email, then, notice: res.notice })
      if (res.error) return setFormError(res.error)
      return finishSignedIn(then)
    } finally {
      setLoading(false)
    }
  }

  const roleLabel = invite?.role === 'admin' ? 'an admin' : 'a team leader'
  const title = codeStep ? 'Check your email' : invite
    ? `Join ${invite.org_name}`
    : mode === 'signup' ? 'Create your business' : creating ? 'Create your password' : 'Welcome back'
  const subtitle = codeStep ? 'Enter the code to confirm your email address.' : invite
    ? `You've been invited as ${roleLabel}.`
    : mode === 'signup'
      ? 'Set up a workspace, then invite your team leaders.'
      : creating
        ? "Your admin added you. Set a password — you'll use it with this email every time you log in."
        : 'Enter your details to continue to your workspace.'
  const submitLabel = invite
    ? 'Join business'
    : mode === 'signup' ? 'Create business'
    : emailOnly ? 'Continue'
    : creating ? 'Create password & continue'
    : 'Log in'

  const tabs = invite
    ? [['invite-signup', 'New account'], ['invite-login', 'I have an account']]
    : [['login', 'Sign In'], ['signup', 'Sign Up']]

  return (
    <main className="flex min-h-screen bg-white dark:bg-background">
      <LandingStyles />
      {/* Form side */}
      <section className="flex min-h-screen w-full flex-col px-6 py-6 sm:px-10 lg:w-1/2">
        <div className="flex items-center justify-between">
          <a href="/" onClick={onBack ? (e) => { e.preventDefault(); onBack() } : undefined} className="flex items-center gap-2.5">
            <img src="/logo/logo.png" alt="" className="h-8 w-8 rounded-lg object-contain" />
            <span className="text-lg font-bold tracking-tight">Financify</span>
          </a>
          <div className="flex items-center gap-3">
          <ThemeToggle variant="landing" />
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-medium shadow-sm transition hover:border-slate-400 hover:bg-slate-50 dark:border-white/20 dark:hover:bg-white/5"
            >
              <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Back to home</span><span className="sm:hidden">Back</span>
            </button>
          )}
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[380px] animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
            <div className="text-center">
              <span className="inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
                {invite ? 'Invitation' : mode === 'signup' ? 'Get started free' : 'Sign in'}
              </span>
              <h1 className="mt-4 text-[32px] font-semibold leading-tight tracking-tight">{title}</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
            </div>

            {codeStep ? (
              <CodeStep
                key={codeStep.email}
                email={codeStep.email}
                initialNotice={codeStep.notice}
                onVerified={() => finishSignedIn(codeStep.then)}
                onChangeEmail={() => { setCodeStep(null); if (mode === 'login') setStep('email'); setFormError(''); setNotice('') }}
              />
            ) : (
            <>
            <div className="mt-7 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1.5">
              {tabs.map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`rounded-xl py-2.5 text-sm transition-all ${
                    mode === m
                      ? 'bg-card font-semibold text-foreground shadow-sm'
                      : 'font-medium text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={submit} noValidate className="mt-5 space-y-3">
              {formError && (
                <div role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
                </div>
              )}
              {notice && (
                <div role="status" className="flex items-start gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {notice}
                </div>
              )}

              {isSignup && !creating && (
                <Field id="name" label="Your Name" icon={User} value={form.name} onChange={set('name')} error={errors.name} placeholder="e.g. Priya Shetty" autoComplete="name" />
              )}
              {mode === 'signup' && (
                <Field id="business" label="Business Name" icon={Building2} value={form.business} onChange={set('business')} error={errors.business} placeholder="e.g. Coastal Catering" autoComplete="organization" />
              )}
              <Field
                id="email"
                type="email"
                label="Email Address"
                icon={Mail}
                value={form.email}
                onChange={set('email')}
                error={errors.email}
                valid={EMAIL_REGEX.test(form.email.trim())}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={!!invite || (mode === 'login' && !emailOnly)}
                autoFocus={emailOnly}
                right={mode === 'login' && !emailOnly ? (
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setStep('email'); setFormError(''); setNotice(''); setErrors({}) }}
                    className="ml-2 shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-brand transition hover:bg-brand/10"
                  >
                    Change
                  </button>
                ) : undefined}
              />
              {!emailOnly && (
              <>
              {creating && (
                <Field id="name" label="Your Name" icon={User} value={form.name} onChange={set('name')} error={errors.name} placeholder="e.g. Priya Shetty" autoComplete="name" autoFocus />
              )}
              <Field
                id="password"
                type={showPassword ? 'text' : 'password'}
                label="Password"
                icon={Lock}
                value={form.password}
                onChange={set('password')}
                error={errors.password}
                placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                right={
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setShowPassword((v) => !v) }}
                    className="ml-2 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                autoFocus={mode === 'login' && step === 'password'}
              />
              {creating && (
                <Field
                  id="confirm"
                  type={showPassword ? 'text' : 'password'}
                  label="Confirm Password"
                  icon={Lock}
                  value={form.confirm}
                  onChange={set('confirm')}
                  error={errors.confirm}
                  valid={!!form.confirm && form.confirm === form.password}
                  placeholder="Type it again"
                  autoComplete="new-password"
                />
              )}
              </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="!mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand text-[15px] font-semibold text-brand-foreground shadow-lg shadow-brand/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitLabel}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
              {isSignup && (
                <p className="!mt-3 text-center text-xs text-muted-foreground">
                  By continuing you agree to the{' '}
                  <a href="/terms" target="_blank" rel="noopener" className="font-medium text-foreground underline underline-offset-2 hover:text-brand">Terms of Use</a> and{' '}
                  <a href="/privacy" target="_blank" rel="noopener" className="font-medium text-foreground underline underline-offset-2 hover:text-brand">Privacy Policy</a>.
                </p>
              )}
            </form>

            {googleOn && (mode !== 'login' || step === 'email') && (
              <>
                <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
                </div>
                <button
                  type="button"
                  onClick={continueWithGoogle}
                  disabled={googleBusy || loading}
                  className="flex h-[52px] w-full items-center justify-center gap-3 rounded-2xl border border-border bg-card text-[15px] font-semibold text-foreground shadow-sm transition hover:bg-muted/60 active:scale-[0.99] disabled:opacity-60"
                >
                  {googleBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
                  Continue with Google
                </button>
                {invite && (
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    Use the Google account for <span className="font-medium text-foreground">{invite.email}</span>
                  </p>
                )}
              </>
            )}

            </>
            )}

            {codeStep && formError && (
              <div role="alert" className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
              </div>
            )}

            {!codeStep && !invite && mode === 'login' && step === 'email' && (
              <>
                <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> Team leader? <span className="h-px flex-1 bg-border" />
                </div>
                <p className="text-center text-sm text-muted-foreground">
                  Enter the email your admin added. The first time, you'll create your password.
                </p>
              </>
            )}
          </div>
        </div>

        <p className="mx-auto max-w-md text-center text-xs leading-relaxed text-muted-foreground">
          Track time, plan shifts and pay wages — for one business or many — from a single login.
        </p>
      </section>

      {/* Showcase side — same look as the landing hero */}
      <section className="hidden p-3 lg:block lg:w-1/2">
        <Showcase mode={mode} />
      </section>
    </main>
  )
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
