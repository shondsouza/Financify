'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, Building2, CheckCircle, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, ShieldCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldBox, SettingRow } from './tl-kit'
import {
  changeEmail, confirmEmailChange, confirmPasswordChange, deleteMyAccount, getSignInMethods, hasPasswordLogin,
  resendEmailChangeCode, resendPasswordCode, startPasswordChange,
} from '@/lib/auth'
import { cn } from '@/lib/utils'

function Notice({ kind, children }) {
  if (!children) return null
  if (kind === 'error') {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>{children}</AlertDescription>
      </Alert>
    )
  }
  return (
    <Alert className="rounded-2xl border-emerald-500/30 bg-emerald-500/10">
      <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
      <AlertDescription className="text-emerald-800 dark:text-emerald-300">{children}</AlertDescription>
    </Alert>
  )
}

function PasswordField({ id, label, value, onChange, autoComplete, autoFocus }) {
  const [show, setShow] = useState(false)
  return (
    <FieldBox
      id={id}
      label={label}
      icon={Lock}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      required
      right={
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); setShow((s) => !s) }}
          className="ml-2 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  )
}

// 6-digit code from a confirmation email.
function CodeField({ id, value, onChange, label = 'Confirmation code' }) {
  return (
    <FieldBox
      id={id}
      label={label}
      icon={ShieldCheck}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoFocus
      required
      maxLength={6}
      placeholder="123456"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      className="[&_input]:tracking-[0.4em]"
    />
  )
}

function ResendLink({ onResend }) {
  const [state, setState] = useState('idle') // idle | sending | sent | error
  const [msg, setMsg] = useState('')
  return (
    <p className="text-xs text-muted-foreground">
      Didn't get it? Check spam, or{' '}
      <button
        type="button"
        disabled={state === 'sending'}
        onClick={async () => {
          setState('sending')
          const res = await onResend()
          setState(res.error ? 'error' : 'sent')
          setMsg(res.error || 'Sent again.')
        }}
        className="font-medium text-brand underline-offset-2 hover:underline disabled:opacity-60"
      >
        {state === 'sending' ? 'sending…' : 'resend the code'}
      </button>
      {state === 'sent' || state === 'error' ? <span className={cn('ml-1', state === 'error' && 'text-rose-600 dark:text-rose-400')}>{msg}</span> : null}
    </p>
  )
}

// Pop-up, step 1: new email + current password. Step 2: code(s) from the confirmation email(s).
function ChangeEmailDialog({ open, onOpenChange, currentEmail, onDone }) {
  const [step, setStep] = useState('form') // form | code-new | code-current
  const [newEmail, setNewEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) { setStep('form'); setNewEmail(''); setPassword(''); setCode(''); setError('') }
  }, [open])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    const res = await changeEmail(newEmail, password)
    setBusy(false)
    if (res.error) return setError(res.error)
    setPassword('')
    if (!res.pending) {
      onDone(`Your email is now ${res.email}.`, res.email)
      return onOpenChange(false)
    }
    setNewEmail(res.email)
    setStep('code-new')
  }

  const verify = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    const sentTo = step === 'code-new' ? newEmail : currentEmail
    const res = await confirmEmailChange(sentTo, code, newEmail)
    setBusy(false)
    if (res.error) return setError(res.error)
    if (res.done) {
      onDone(`Email changed. You now sign in with ${newEmail}.`, newEmail)
      return onOpenChange(false)
    }
    // Secure email change: the current address also has to confirm.
    setCode('')
    setStep(step === 'code-new' ? 'code-current' : 'code-new')
  }

  // Closing mid-way leaves the change pending; the emailed link still finishes it.
  const close = (o) => {
    if (busy) return
    if (!o && step !== 'form') onDone(`Email change to ${newEmail} is waiting for confirmation. Use the code or the link in the email to finish it.`)
    onOpenChange(o)
  }

  if (step !== 'form') {
    const sentTo = step === 'code-new' ? newEmail : currentEmail
    return (
      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm from your email</DialogTitle>
            <DialogDescription>
              {step === 'code-current' ? 'One more step: we also sent a code to your current address ' : 'We sent a 6-digit code to '}
              <span className="font-medium text-foreground">{sentTo}</span>. Enter it below, or click the link in that email.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={verify} className="space-y-3">
            <Notice kind="error">{error}</Notice>
            <CodeField id="account-email-code" value={code} onChange={(v) => { setCode(v); setError('') }} />
            <ResendLink onResend={() => resendEmailChangeCode(newEmail)} />
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" disabled={busy} onClick={() => close(false)}>Later</Button>
              <Button type="submit" disabled={busy || code.length !== 6}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                {busy ? 'Checking…' : 'Confirm'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Change email</DialogTitle>
          <DialogDescription>
            Current email: <span className="font-medium text-foreground">{currentEmail || '—'}</span>. Enter your password, then confirm with the code we email you.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <Notice kind="error">{error}</Notice>
          <FieldBox
            id="account-new-email"
            label="New email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            autoFocus
            required
            value={newEmail}
            onChange={(e) => { setNewEmail(e.target.value); setError('') }}
            placeholder="new.email@example.com"
          />
          <PasswordField
            id="account-email-password"
            label="Current password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError('') }}
          />
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy || !newEmail || !password}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              {busy ? 'Sending code…' : 'Continue'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// Pop-up: current password + new password + confirm (no current password for Google-only accounts).
function ChangePasswordDialog({ open, onOpenChange, hasPassword, onDone }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [step, setStep] = useState('form') // form | code
  const [code, setCode] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) { setStep('form'); setCurrent(''); setNext(''); setConfirm(''); setCode(''); setError('') }
  }, [open])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (next !== confirm) return setError('New passwords do not match.')
    setBusy(true)
    const res = await startPasswordChange(hasPassword ? current : null, next)
    setBusy(false)
    if (res.error) return setError(res.error)
    setSentTo(res.sentTo || '')
    setStep('code')
  }

  const verify = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    const res = await confirmPasswordChange(next, code)
    setBusy(false)
    if (res.error) return setError(res.error)
    onDone(hasPassword ? 'Password changed.' : 'Password set. You can now also sign in with your email and password.')
    onOpenChange(false)
  }

  if (step === 'code') {
    return (
      <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm from your email</DialogTitle>
            <DialogDescription>
              We sent a 6-digit code to <span className="font-medium text-foreground">{sentTo || 'your email'}</span>. Enter it to {hasPassword ? 'change' : 'set'} your password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={verify} className="space-y-3">
            <Notice kind="error">{error}</Notice>
            <CodeField id="account-password-code" value={code} onChange={(v) => { setCode(v); setError('') }} />
            <ResendLink onResend={resendPasswordCode} />
            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" disabled={busy} onClick={() => { setStep('form'); setCode(''); setError('') }}>Back</Button>
              <Button type="submit" disabled={busy || code.length !== 6}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                {busy ? 'Saving…' : hasPassword ? 'Change password' : 'Set password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{hasPassword ? 'Change password' : 'Set a password'}</DialogTitle>
          <DialogDescription>
            {hasPassword ? 'Confirm your current password, then choose a new one (at least 8 characters).' : 'You sign in with Google. Add a password (at least 8 characters) to also sign in with email.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <Notice kind="error">{error}</Notice>
          {hasPassword && (
            <PasswordField
              id="account-current-password"
              label="Current password"
              autoComplete="current-password"
              autoFocus
              value={current}
              onChange={(e) => { setCurrent(e.target.value); setError('') }}
            />
          )}
          <PasswordField
            id="account-new-password"
            label="New password"
            autoComplete="new-password"
            autoFocus={!hasPassword}
            value={next}
            onChange={(e) => { setNext(e.target.value); setError('') }}
          />
          <PasswordField
            id="account-confirm-password"
            label="Confirm new password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => { setConfirm(e.target.value); setError('') }}
          />
          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy || !next || !confirm || (hasPassword && !current)}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              {busy ? 'Sending code…' : 'Continue'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const METHOD_LABEL = { email: 'Email & password', google: 'Google' }

// Danger zone → Delete account pop-up: explains what happens, re-checks the password
// (or the typed email for Google-only accounts) and asks to type DELETE.
function DeleteAccountDialog({ open, onOpenChange, email, hasPassword }) {
  const [password, setPassword] = useState('')
  const [typedEmail, setTypedEmail] = useState('')
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) { setPassword(''); setTypedEmail(''); setWord(''); setError('') }
  }, [open])

  const ready = word.trim().toUpperCase() === 'DELETE' && (hasPassword ? !!password : !!typedEmail)

  const submit = async (e) => {
    e.preventDefault()
    if (!ready) return
    setBusy(true); setError('')
    const res = await deleteMyAccount({ password, typedEmail })
    if (res.error) { setBusy(false); return setError(res.error) }
    try { localStorage.removeItem('currentUser') } catch {}
    window.location.href = '/?deleted=1'
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400"><Trash2 className="h-5 w-5" /> Delete your account?</DialogTitle>
          <DialogDescription>This can't be undone.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <ul className="space-y-1.5 rounded-2xl bg-muted/60 p-4 text-[13px] text-muted-foreground">
            <li>• You'll be signed out and can't sign in with <span className="font-medium text-foreground">{email}</span> again.</li>
            <li>• You leave every business, and your Google Calendar and Telegram connections are removed.</li>
            <li>• Businesses where you're the only member are deleted with their events.</li>
            <li>• Past shifts and pay stay with the businesses, shown as "Deleted account".</li>
          </ul>
          <Notice kind="error">{error}</Notice>
          {hasPassword ? (
            <PasswordField
              id="delete-account-password"
              label="Current password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError('') }}
            />
          ) : (
            <FieldBox
              id="delete-account-email"
              label={`Type your email (${email}) to confirm`}
              icon={Mail}
              type="email"
              autoFocus
              required
              value={typedEmail}
              onChange={(e) => { setTypedEmail(e.target.value); setError('') }}
            />
          )}
          <FieldBox
            id="delete-account-word"
            label='Type DELETE to confirm'
            icon={AlertTriangle}
            autoComplete="off"
            required
            value={word}
            onChange={(e) => { setWord(e.target.value); setError('') }}
            placeholder="DELETE"
          />
          <DialogFooter className="gap-2 pt-1">
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="destructive" disabled={busy || !ready}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {busy ? 'Deleting…' : 'Delete my account'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Group({ title, description, children, tone }) {
  return (
    <section className={cn('rounded-3xl border bg-card p-5 sm:p-6', tone === 'danger' ? 'border-rose-500/30' : 'border-border')}>
      <h3 className={cn('text-[15px] font-semibold', tone === 'danger' && 'text-rose-600 dark:text-rose-400')}>{title}</h3>
      {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  )
}

// Settings → Account: sign-in details first, then the business membership, and the
// Danger zone (Delete account) last, like WhatsApp/GitHub.
export function AccountSection({ email: profileEmail, workspace, businessSlot }) {
  const [changedEmail, setChangedEmail] = useState('')
  const email = changedEmail || profileEmail
  const [hasPassword, setHasPassword] = useState(true)
  const [methods, setMethods] = useState([])
  const [dialog, setDialog] = useState(null) // 'email' | 'password' | 'delete' | null
  const [success, setSuccess] = useState('')
  const membership = workspace?.memberships?.find((m) => m.org_id === workspace.activeOrgId)

  useEffect(() => {
    hasPasswordLogin().then(setHasPassword).catch(() => {})
    getSignInMethods().then((r) => setMethods(r.methods)).catch(() => {})
  }, [])

  const openDialog = (which) => { setSuccess(''); setDialog(which) }

  return (
    <div className="space-y-5">
      <Group title="Sign-in & security" description="How you sign in to Financify">
        <Notice kind="success">{success}</Notice>
        <SettingRow icon={Mail} title="Email address" text={hasPassword ? (email || '—') : `${email || '—'} · set a password first to change it`}>
          <Button variant="outline" size="sm" disabled={!hasPassword} onClick={() => openDialog('email')}>Change</Button>
        </SettingRow>
        <SettingRow icon={KeyRound} title="Password" text={hasPassword ? '••••••••' : 'Not set — you sign in with Google'}>
          <Button variant="outline" size="sm" onClick={() => openDialog('password')}>{hasPassword ? 'Change' : 'Set'}</Button>
        </SettingRow>
        <SettingRow icon={ShieldCheck} title="Sign-in methods" text="Ways you can log in to this account">
          <div className="flex flex-wrap gap-1.5">
            {(methods.length ? methods : ['email']).map((m) => (
              <span key={m} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{METHOD_LABEL[m] || m}</span>
            ))}
          </div>
        </SettingRow>
      </Group>

      {membership && (
        <Group title="Business" description="The business you're working in right now">
          <SettingRow
            icon={Building2}
            title={membership.org_name}
            text={membership.role === 'owner' ? 'Owner' : membership.role === 'team_leader' ? 'Team leader' : 'Admin'}
          />
          {businessSlot}
        </Group>
      )}

      <Group title="Danger zone" description="Permanent actions. Take care." tone="danger">
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/[0.04] p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Delete account</p>
            <p className="text-xs text-muted-foreground">Permanently delete your login and leave all businesses. This can't be undone.</p>
          </div>
          <Button variant="outline" onClick={() => openDialog('delete')} className="shrink-0 border-rose-500/40 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400">
            <Trash2 className="h-4 w-4" /> Delete account
          </Button>
        </div>
      </Group>

      <ChangeEmailDialog open={dialog === 'email'} onOpenChange={(o) => setDialog(o ? 'email' : null)} currentEmail={email} onDone={(msg, newEmail) => { setSuccess(msg); if (newEmail) setChangedEmail(newEmail) }} />
      <ChangePasswordDialog
        open={dialog === 'password'}
        onOpenChange={(o) => setDialog(o ? 'password' : null)}
        hasPassword={hasPassword}
        onDone={(msg) => { setSuccess(msg); setHasPassword(true); getSignInMethods().then((r) => setMethods(r.methods)).catch(() => {}) }}
      />
      <DeleteAccountDialog open={dialog === 'delete'} onOpenChange={(o) => setDialog(o ? 'delete' : null)} email={email} hasPassword={hasPassword} />
    </div>
  )
}
