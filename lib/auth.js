'use client'

import { getSupabaseClient } from './supabase'

const friendly = (error) => {
  const msg = error?.message || String(error || '')
  if (/invalid login credentials/i.test(msg)) return 'Incorrect email or password.'
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email address first (check your inbox).'
  if (/user already registered/i.test(msg)) return 'An account with this email already exists. Log in instead.'
  if (/password should be at least/i.test(msg)) return 'Password must be at least 6 characters.'
  if (/rate limit/i.test(msg)) return 'Too many attempts. Please wait a minute and try again.'
  if (/token has expired or is invalid|otp.*(expired|invalid)/i.test(msg)) return 'That code is wrong or has expired. Check the newest email, or tap Resend code.'
  const wait = /only request this after (\d+) seconds?/i.exec(msg)
  if (wait) return `Please wait ${wait[1]} seconds before asking for another code.`
  return msg.replace(/^.*?exception:\s*/i, '') || 'Something went wrong. Please try again.'
}
export const authErrorMessage = friendly

// Log in. Accounts created before Supabase Auth existed are moved over on their
// first login: the old password is verified in the database, a Supabase Auth
// account is created with the same password, and the two are linked.
export async function signIn(email, password) {
  const supabase = getSupabaseClient()
  const cleanEmail = email.trim().toLowerCase()
  const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
  if (!error) {
    // Finish a move-over that was interrupted (e.g. auth account created but not yet linked).
    const { data: profile } = await supabase.rpc('my_profile')
    if (!profile || (Array.isArray(profile) && profile.length === 0)) {
      await supabase.rpc('link_legacy_user', { p_password: password })
    }
    return { session: data.session }
  }

  if (/email not confirmed/i.test(error.message || '')) {
    // password was right but the email was never confirmed: send a fresh code
    const resent = await resendEmailCode(cleanEmail)
    return { needsCode: true, email: cleanEmail, notice: resent.error || null }
  }
  if (!/invalid login credentials/i.test(error.message || '')) return { error: friendly(error) }

  const { data: isLegacy } = await supabase.rpc('legacy_credentials_valid', { p_email: cleanEmail, p_password: password })
  if (!isLegacy) return { error: friendly(error) }

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({ email: cleanEmail, password })
  if (signUpError) {
    // Auth account already exists from an earlier attempt: just sign in and link.
    if (/already registered/i.test(signUpError.message || '')) {
      const retry = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
      if (retry.error) return { error: friendly(retry.error) }
      await supabase.rpc('link_legacy_user', { p_password: password })
      return { session: retry.data.session }
    }
    return { error: friendly(signUpError) }
  }
  if (!signUpData.session) return { needsCode: true, email: cleanEmail, afterVerify: 'link-legacy', password }
  const { error: linkError } = await supabase.rpc('link_legacy_user', { p_password: password })
  if (linkError) return { error: friendly(linkError) }
  return { session: signUpData.session }
}

// New account (owner of a new business, or someone accepting an invite).
export async function signUp(email, password, fullName) {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      // kept on the account so it survives the confirmation-email round trip
      data: fullName ? { full_name: fullName.trim() } : undefined,
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  })
  if (error) return { error: friendly(error) }
  // "Confirm email" is on: Supabase emailed a code. The form asks for it next.
  if (!data.session) return { needsCode: true, email: email.trim().toLowerCase() }
  return { session: data.session }
}

// Number of digits in the email code (Supabase → Authentication → Email → "Email OTP length").
export const EMAIL_CODE_LENGTH = Number(process.env.NEXT_PUBLIC_EMAIL_CODE_LENGTH) || 6

// Confirm the email with the code from the confirmation email. Signs the person in.
export async function verifyEmailCode(email, code) {
  const supabase = getSupabaseClient()
  const token = String(code).replace(/\D/g, '')
  const clean = email.trim().toLowerCase()
  let { data, error } = await supabase.auth.verifyOtp({ email: clean, token, type: 'signup' })
  // codes from a resent or login email use the generic 'email' type
  if (error && /expired or is invalid/i.test(error.message || '')) {
    const retry = await supabase.auth.verifyOtp({ email: clean, token, type: 'email' })
    if (!retry.error) ({ data, error } = retry)
  }
  if (error) return { error: friendly(error) }
  return { session: data.session }
}

// Old-system accounts: finish moving the account over once the email is confirmed.
export async function linkLegacyUser(password) {
  const { error } = await getSupabaseClient().rpc('link_legacy_user', { p_password: password })
  return error ? { error: friendly(error) } : {}
}

// Send a fresh confirmation code.
export async function resendEmailCode(email) {
  const { error } = await getSupabaseClient().auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined },
  })
  return error ? { error: friendly(error) } : {}
}

export async function createBusiness(name, fullName) {
  const { data, error } = await getSupabaseClient().rpc('create_organization', { p_name: name, p_full_name: fullName || null })
  if (error) return { error: friendly(error) }
  return { orgId: data }
}

export async function acceptInvite(token, fullName) {
  const { data, error } = await getSupabaseClient().rpc('accept_invitation', { p_token: token, p_name: fullName || null })
  if (error) return { error: friendly(error) }
  return { orgId: data }
}

// 'password' (has an account), 'create' (admin added this email; no password yet) or 'unknown'.
export async function getLoginMethod(email) {
  const { data, error } = await getSupabaseClient().rpc('login_method', { p_email: email.trim().toLowerCase() })
  if (error) return { error: friendly(error) }
  return { method: data }
}

// First login of someone an admin added: create their password. They then choose
// which of the businesses that added them to join (see InvitesPrompt).
export async function createPasswordForInvitedEmail(email, password, fullName) {
  const res = await signUp(email, password, fullName)
  if (res.error) return res
  return { session: res.session }
}

// Invites waiting for the signed-in person: [{ token, org_id, org_name, role, invited_by_name, created_at, expires_at }]
export async function getPendingInvites() {
  const { data, error } = await getSupabaseClient().rpc('my_pending_invitations')
  if (error) return { error: friendly(error), invites: [] }
  return { invites: data || [] }
}

export async function declineInvite(token) {
  const { error } = await getSupabaseClient().rpc('decline_invitation', { p_token: token })
  return error ? { error: friendly(error) } : {}
}

export async function leaveBusiness(orgId) {
  const { error } = await getSupabaseClient().rpc('leave_business', { p_org: orgId })
  return error ? { error: friendly(error) } : {}
}

export async function getInvite(token) {
  const { data, error } = await getSupabaseClient().rpc('get_invitation', { p_token: token })
  if (error) return { error: friendly(error) }
  return { invite: Array.isArray(data) ? data[0] : data }
}

// Which social sign-ins are switched on in Supabase (Authentication → Sign In / Providers).
// Public endpoint; cached for the page's lifetime so the button doesn't flicker.
let providersPromise = null
export function getAuthProviders() {
  if (!providersPromise) {
    providersPromise = fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
    })
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => ({ google: !!d?.external?.google }))
      .catch(() => {
        providersPromise = null
        return { google: false }
      })
  }
  return providersPromise
}

// Redirects to Google. Comes back to the same invite link (so its checks still apply),
// otherwise to the app home, where loadAccount() links the profile and joins any business
// that added this email.
export async function signInWithGoogle() {
  const path = window.location.pathname.startsWith('/invite/') ? window.location.pathname : '/'
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}${path}`,
      queryParams: { prompt: 'select_account' }, // let people pick the right Google account
    },
  })
  if (error) return { error: friendly(error) }
  return {}
}

// --- Account: change email / password (both need the current password) ---

// Checks the current password without changing the session in a meaningful way
// (re-signs in as the same user, which just refreshes the tokens).
async function verifyCurrentPassword(supabase, password) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { error: 'Not signed in.' }
  if (!password) return { error: 'Enter your current password.' }
  const { error } = await supabase.auth.signInWithPassword({ email: user.email, password })
  if (error) {
    return { error: /invalid login credentials/i.test(error.message || '') ? 'Current password is incorrect.' : friendly(error) }
  }
  return { user }
}

// True when the account has an email+password login (not only Google).
export async function hasPasswordLogin() {
  const { data: { user } } = await getSupabaseClient().auth.getUser()
  const providers = user?.app_metadata?.providers || (user?.app_metadata?.provider ? [user.app_metadata.provider] : [])
  return providers.includes('email')
}

// How this account can sign in, e.g. ['email', 'google'].
export async function getSignInMethods() {
  const { data: { user } } = await getSupabaseClient().auth.getUser()
  const fromIdentities = (user?.identities || []).map((i) => i.provider)
  const fromMeta = user?.app_metadata?.providers || []
  return { email: user?.email || '', methods: [...new Set([...fromMeta, ...fromIdentities])] }
}

// Settings → Account → Delete account. Re-checks who is asking first: the current
// password, or (Google-only accounts) the account's email typed out. Then the database
// function removes the login, memberships and integrations and anonymises the profile.
export async function deleteMyAccount({ password, typedEmail }) {
  const supabase = getSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not signed in.' }
  const methods = user.app_metadata?.providers || []
  if (methods.includes('email')) {
    const check = await verifyCurrentPassword(supabase, password)
    if (check.error) return check
  } else if ((typedEmail || '').trim().toLowerCase() !== (user.email || '').toLowerCase()) {
    return { error: 'Type your email address exactly to confirm.' }
  }
  const { error } = await supabase.rpc('delete_my_account')
  if (error) {
    if (error.code === 'PGRST202' || /could not find the function/i.test(error.message || '')) {
      console.warn('[settings] delete_my_account() is missing: run db/delete_my_account.sql in Supabase')
      return { error: "Account deletion isn't available yet. Please try again later." }
    }
    return { error: friendly(error) }
  }
  await supabase.auth.signOut().catch(() => {})
  return {}
}

// Supabase emails a confirmation link; the email only changes once it's clicked.
export async function changeEmail(newEmail, currentPassword) {
  const supabase = getSupabaseClient()
  const email = (newEmail || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' }
  const check = await verifyCurrentPassword(supabase, currentPassword)
  if (check.error) return check
  if (check.user.email?.toLowerCase() === email) return { error: 'That is already your email address.' }
  const { data, error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined }
  )
  if (error) return { error: friendly(error) }
  // If email confirmation is off in Supabase, the change applies immediately.
  const applied = data?.user?.email?.toLowerCase() === email
  return { pending: !applied, email }
}

// Step 2 of an email change: the 6-digit code from the confirmation email.
// `email` is the address the code was sent to. With Supabase "Secure email change" on,
// both the new and the current address get a code; `done` is false until both are entered.
export async function confirmEmailChange(email, code, newEmail) {
  const token = (code || '').replace(/\s+/g, '')
  if (!/^\d{6}$/.test(token)) return { error: 'Enter the 6-digit code from the email.' }
  const supabase = getSupabaseClient()
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: 'email_change' })
  if (error) return { error: /expired|invalid/i.test(error.message || '') ? 'That code is wrong or has expired.' : friendly(error) }
  const { data: { user } } = await supabase.auth.getUser()
  return { done: user?.email?.toLowerCase() === newEmail.trim().toLowerCase() }
}

// Step 1 of a password change: check the current password and the new one, then
// email a 6-digit confirmation code. With currentPassword = null (Google-only account
// setting its first password), only the emailed code is required.
export async function startPasswordChange(currentPassword, newPassword) {
  const supabase = getSupabaseClient()
  if (!newPassword || newPassword.length < 8) return { error: 'New password must be at least 8 characters.' }
  if (currentPassword !== null) {
    const check = await verifyCurrentPassword(supabase, currentPassword)
    if (check.error) return check
    if (currentPassword === newPassword) return { error: 'New password must be different from the current one.' }
  }
  const { error } = await supabase.auth.reauthenticate()
  if (error) return { error: friendly(error) }
  const { data: { user } } = await supabase.auth.getUser()
  return { sentTo: user?.email }
}

// Step 2 of a password change: the code from the email confirms it.
export async function confirmPasswordChange(newPassword, code) {
  const nonce = (code || '').replace(/\s+/g, '')
  if (!/^\d{6}$/.test(nonce)) return { error: 'Enter the 6-digit code from the email.' }
  const { error } = await getSupabaseClient().auth.updateUser({ password: newPassword, nonce })
  if (error) {
    return { error: /nonce|expired|invalid|reauthentication/i.test(error.message || '') ? 'That code is wrong or has expired.' : friendly(error) }
  }
  return {}
}

// Resend the password-change code.
export async function resendPasswordCode() {
  const { error } = await getSupabaseClient().auth.reauthenticate()
  return error ? { error: friendly(error) } : {}
}

// Resend the email-change confirmation (to the new address, and the current one if secure change is on).
export async function resendEmailChangeCode(newEmail) {
  const { error } = await getSupabaseClient().auth.resend({ type: 'email_change', email: newEmail.trim().toLowerCase() })
  return error ? { error: friendly(error) } : {}
}

export async function signOut() {
  await getSupabaseClient().auth.signOut()
}

// Profile + businesses for the signed-in user.
export async function loadAccount() {
  const supabase = getSupabaseClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return { session: null }
  // First visit with a verified email (Google, or after confirming it): link an existing
  // profile with that email. Businesses that added this email are NOT joined here —
  // the person sees them as invites and chooses Join or Decline.
  await supabase.rpc('link_my_profile').then(() => {}, () => {})
  const [{ data: profileRows, error: pErr }, { data: memberships, error: mErr }, { data: invites }] = await Promise.all([
    supabase.rpc('my_profile'),
    supabase.rpc('my_memberships'),
    supabase.rpc('my_pending_invitations'),
  ])
  if (pErr || mErr) return { session, error: friendly(pErr || mErr) }
  const profile = Array.isArray(profileRows) ? profileRows[0] : profileRows
  return { session, profile: profile || null, memberships: memberships || [], invites: invites || [] }
}
