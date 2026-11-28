import './load-env.js'
import { createClient } from '@supabase/supabase-js'

export const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
export const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
export const SECRET = process.env.INTEGRATIONS_SECRET

// Existing demo admin (see README / earlier setup). Override with env if it changes.
export const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'admin@financify.com'
export const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'demo123'

// Everything a test creates is tagged so it can be found and cleaned up.
export const TEST_TAG = 'TEST-AUTO'
export const testEmail = (label) => `financify.${label}.${Date.now()}@example.com`

export const anon = () => createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

// Signed-in admin client with the active business header set, like the app does.
export async function adminSession() {
  const client = anon()
  const { data, error } = await client.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
  if (error) throw new Error(`Admin login failed: ${error.message}`)
  const token = data.session.access_token
  const { data: memberships, error: mErr } = await client.rpc('my_memberships')
  if (mErr) throw new Error(mErr.message)
  const orgId = memberships?.[0]?.org_id
  const db = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}`, 'x-org-id': orgId } },
  })
  return { db, token, orgId, user: data.user, memberships }
}

// fetch against the running Next.js app with the admin's auth headers
export const api = (path, { token, orgId, method = 'GET', body, redirect = 'follow' } = {}) =>
  fetch(`${BASE_URL}${path}`, {
    method,
    redirect,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(orgId ? { 'x-org-id': orgId } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

// Demo team leader (same business as the demo admin).
export const TL_EMAIL = process.env.TL_EMAIL || 'john@company.com'
export const TL_PASSWORD = process.env.TL_PASSWORD || 'demo123'

// Signed-in client for any account, with its first business as the active one.
export async function sessionFor(email, password) {
  const client = anon()
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`Login failed for ${email}: ${error.message}`)
  const token = data.session.access_token
  const { data: memberships, error: mErr } = await client.rpc('my_memberships')
  if (mErr) throw new Error(mErr.message)
  const orgId = memberships?.[0]?.org_id
  const db = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}`, 'x-org-id': orgId } },
  })
  const { data: profile } = await db.rpc('my_profile')
  const me = Array.isArray(profile) ? profile[0] : profile
  return { db, token, orgId, user: data.user, memberships, profileId: me?.id }
}
export const tlSession = () => sessionFor(TL_EMAIL, TL_PASSWORD)
