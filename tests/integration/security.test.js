// Database lockdown, checked from outside with only the public (anon) key —
// exactly what anyone who opens the site can see.
import { describe, expect, it } from 'vitest'
import { ANON_KEY, SECRET, SUPABASE_URL, anon } from '../helpers/env.js'

const rest = (path, init = {}) =>
  fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  })

const TABLES = ['events', 'users', 'event_responses', 'staff_assignments', 'memberships', 'invitations', 'organizations', 'wage_settings', 'simple_chat_messages', 'user_integrations', 'app_secrets']

describe('anonymous visitors cannot read data', () => {
  it.each(TABLES)('%s is not readable', async (table) => {
    const res = await rest(`${table}?select=*&limit=1`)
    const body = await res.json()
    // either permission denied, or (for RLS-only tables) an empty list
    if (res.ok) expect(body).toEqual([])
    else expect(['42501', 'PGRST301', '42P01']).toContain(body.code)
  })
})

describe('anonymous visitors cannot write data', () => {
  it('cannot change a user role', async () => {
    const res = await rest('users?id=eq.admin-1', { method: 'PATCH', body: JSON.stringify({ role: 'x' }) })
    expect(res.ok).toBe(false)
  })
  it('cannot create an event', async () => {
    const res = await rest('events', { method: 'POST', body: JSON.stringify({ id: 'TEST-AUTO-x', title: 'x' }) })
    expect(res.ok).toBe(false)
  })
  it('cannot invite people', async () => {
    const { error } = await anon().rpc('invite_member', { p_email: 'a@b.co', p_role: 'team_leader' })
    expect(error).toBeTruthy()
  })
})

describe('server-only functions need the server secret', () => {
  it('srv_* functions refuse a wrong secret', async () => {
    for (const [fn, args] of [
      ['srv_user_events', { p_uid: '00000000-0000-0000-0000-000000000000', p_since: '2020-01-01' }],
      ['srv_event', { p_event_id: 'x' }],
      ['srv_get_integration', { p_uid: '00000000-0000-0000-0000-000000000000', p_provider: 'google' }],
      ['srv_feed_owner', { p_token: 'x' }],
    ]) {
      const { error } = await anon().rpc(fn, { p_secret: 'wrong', ...args })
      expect(error?.message, fn).toMatch(/forbidden/)
    }
  })
  it('the secret checker itself cannot be called', async () => {
    const { error } = await anon().rpc('_srv_check', { p_secret: 'x' })
    expect(error?.message).toMatch(/permission denied/)
  })
  it.runIf(!!SECRET)('srv functions work with the real secret', async () => {
    const { data, error } = await anon().rpc('srv_feed_owner', { p_secret: SECRET, p_token: 'not-a-real-token' })
    expect(error).toBeNull()
    expect(data).toBeNull()
  })
})

describe('sign-in helpers that are public on purpose', () => {
  it('login_method says "password" for an existing account', async () => {
    const { data } = await anon().rpc('login_method', { p_email: 'admin@financify.com' })
    expect(data).toBe('password')
  })
  it('login_method is case- and space-insensitive', async () => {
    const { data } = await anon().rpc('login_method', { p_email: '  ADMIN@Financify.com ' })
    expect(data).toBe('password')
  })
  it('login_method says "unknown" for an email nobody added', async () => {
    const { data } = await anon().rpc('login_method', { p_email: `nobody.${Date.now()}@example.com` })
    expect(data).toBe('unknown')
  })
  it('old-password check is closed for accounts already moved to Supabase Auth', async () => {
    const { data } = await anon().rpc('legacy_credentials_valid', { p_email: 'admin@financify.com', p_password: 'demo123' })
    expect(data).toBe(false)
  })
  it('profile linking is not available to anonymous visitors', async () => {
    const { error } = await anon().rpc('link_my_profile')
    expect(error?.message).toMatch(/permission denied/)
  })
  it('a fake invite token is rejected', async () => {
    const { data } = await anon().rpc('get_invitation', { p_token: 'not-a-real-token' })
    expect(data ?? []).toEqual([])
  })
})
