// Signed-in admin: business switching data, invites (add / email-first lookup / revoke),
// and UPI ID validation. Everything created here is removed at the end.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ADMIN_EMAIL, adminSession, anon, testEmail } from '../helpers/env.js'

let s
const created = []

beforeAll(async () => {
  s = await adminSession()
})

afterAll(async () => {
  for (const email of created) {
    await s.db.from('invitations').delete().eq('email', email).is('accepted_at', null)
  }
})

describe('admin account', () => {
  it('belongs to at least one business as owner/admin', () => {
    expect(s.memberships.length).toBeGreaterThan(0)
    expect(['owner', 'admin']).toContain(s.memberships[0].role)
  })
  it('sees events of the active business', async () => {
    const { data, error } = await s.db.from('events').select('id, org_id').limit(50)
    expect(error).toBeNull()
    for (const e of data) expect(e.org_id).toBe(s.orgId)
  })
  it('loads events with team leader phone + UPI (the dashboard query)', async () => {
    const { error } = await s.db
      .from('events')
      .select('*, assignments:staff_assignments(*, teamLeader:users(name, email, phone, upi_id))')
      .limit(1)
    expect(error).toBeNull()
  })
  it('cannot read password hashes', async () => {
    const { error } = await s.db.from('users').select('password').limit(1)
    expect(error).toBeTruthy()
  })
  it('my_integrations never exposes secrets', async () => {
    const { data, error } = await s.db.rpc('my_integrations')
    expect(error).toBeNull()
    for (const row of data) expect(Object.keys(row)).not.toContain('secret')
  })
  it('link_my_profile returns the already-linked profile and changes nothing', async () => {
    const { data, error } = await s.db.rpc('link_my_profile')
    expect(error).toBeNull()
    expect(data).toBe('admin-1')
  })
  it('accept_my_invitations is a no-op when nothing is pending', async () => {
    const { data, error } = await s.db.rpc('accept_my_invitations', { p_name: null })
    expect(error).toBeNull()
    expect(data).toBeNull()
  })
})

describe('adding a team leader by email', () => {
  const email = testEmail('invite')

  it('admin can add an email', async () => {
    const { data, error } = await s.db.rpc('invite_member', { p_email: email, p_role: 'team_leader' })
    expect(error).toBeNull()
    created.push(email)
    const row = Array.isArray(data) ? data[0] : data
    expect(row.token).toMatch(/^[a-f0-9]{48}$/)
  })
  it('sign-in page now offers "create password" for that email', async () => {
    const { data } = await anon().rpc('login_method', { p_email: email })
    expect(data).toBe('create')
  })
  it('the invite link shows business, email and role', async () => {
    const { data: inv } = await s.db.from('invitations').select('token').eq('email', email).single()
    const { data } = await anon().rpc('get_invitation', { p_token: inv.token })
    const row = Array.isArray(data) ? data[0] : data
    expect(row).toMatchObject({ email, role: 'team_leader', status: 'valid' })
  })
  it('rejects an invalid email', async () => {
    const { error } = await s.db.rpc('invite_member', { p_email: 'not-an-email', p_role: 'team_leader' })
    expect(error?.message).toMatch(/valid email/i)
  })
  it('rejects an unknown role', async () => {
    const { error } = await s.db.rpc('invite_member', { p_email: testEmail('role'), p_role: 'owner' })
    expect(error?.message).toMatch(/invalid role/i)
  })
  it('revoking the invite makes the email unknown again', async () => {
    const { error } = await s.db.from('invitations').delete().eq('email', email).is('accepted_at', null)
    expect(error).toBeNull()
    const { data } = await anon().rpc('login_method', { p_email: email })
    expect(data).toBe('unknown')
  })
})

describe('choosing which business to join', () => {
  const email = testEmail('consent')

  it('nothing is joined automatically: the admin has no pending invites of their own', async () => {
    const { data, error } = await s.db.rpc('my_pending_invitations')
    expect(error).toBeNull()
    expect(data).toEqual([])
  })
  it('signed-out visitors cannot list invites', async () => {
    const { error } = await anon().rpc('my_pending_invitations')
    expect(error).toBeTruthy()
  })
  it('only the invited person can decline an invite', async () => {
    const { data } = await s.db.rpc('invite_member', { p_email: email, p_role: 'team_leader' })
    created.push(email)
    const row = Array.isArray(data) ? data[0] : data
    const { error } = await s.db.rpc('decline_invitation', { p_token: row.token })
    expect(error?.message).toMatch(/for someone else/i)
    const { data: inv } = await s.db.from('invitations').select('declined_at').eq('token', row.token).single()
    expect(inv.declined_at).toBeNull()
  })
  it('the admin sees declined_at on their pending invites', async () => {
    const { error } = await s.db.from('invitations').select('id, declined_at').eq('email', email)
    expect(error).toBeNull()
  })
  it('the owner cannot leave their own business', async () => {
    const { error } = await s.db.rpc('leave_business', { p_org: s.orgId })
    expect(error?.message).toMatch(/owner cannot leave/i)
  })
  it('leaving a business you are not in is refused', async () => {
    const { error } = await s.db.rpc('leave_business', { p_org: '00000000-0000-0000-0000-000000000000' })
    expect(error?.message).toMatch(/not a member/i)
  })
})

describe('UPI ID', () => {
  it('rejects malformed UPI IDs', async () => {
    const { error } = await s.db.rpc('set_my_upi', { p_upi: 'not a upi' })
    expect(error?.message).toMatch(/valid UPI ID/)
  })
  it('accepts a valid UPI ID and clears it again', async () => {
    const TEST_UPI = 'financify.test@okaxis'
    const current = (await s.db.from('users').select('upi_id').eq('email', ADMIN_EMAIL).single()).data?.upi_id ?? null
    const before = current === TEST_UPI ? null : current // never "restore" a leftover test value
    try {
      expect((await s.db.rpc('set_my_upi', { p_upi: TEST_UPI })).error).toBeNull()
      const { data } = await s.db.from('users').select('upi_id').eq('email', ADMIN_EMAIL).single()
      expect(data.upi_id).toBe(TEST_UPI)
    } finally {
      await s.db.rpc('set_my_upi', { p_upi: before || '' })
    }
  })
})

describe('plans and billing', () => {
  it('the admin can read plan, usage and limits of the active business', async () => {
    const { data, error } = await s.db.rpc('my_billing')
    expect(error).toBeNull()
    const row = Array.isArray(data) ? data[0] : data
    expect(['free', 'pro', 'business']).toContain(row.effective_plan)
    expect(row.is_admin).toBe(true)
    expect(row.team_leaders).toBeGreaterThanOrEqual(0)
    expect(row.events_this_month).toBeGreaterThanOrEqual(0)
  })
  it('plan limits match the pricing page', async () => {
    const free = (await s.db.rpc('plan_limits', { p_plan: 'free' })).data[0]
    expect(free).toEqual({ team_leaders: 3, admins: 1, events_per_month: 10 })
    const pro = (await s.db.rpc('plan_limits', { p_plan: 'pro' })).data[0]
    expect(pro).toEqual({ team_leaders: 25, admins: 3, events_per_month: null })
  })
  it('signed-out visitors cannot read billing', async () => {
    const { error } = await anon().rpc('my_billing')
    expect(error).toBeTruthy()
  })
  it('an admin cannot change the plan directly', async () => {
    const { data } = await s.db.from('org_billing').update({ plan: 'business', status: 'active' }).eq('org_id', s.orgId).select()
    expect(data ?? []).toHaveLength(0)
    const { error } = await s.db.rpc('srv_billing_update', { p_secret: 'guess', p_subscription_id: 'sub_x', p_status: 'active', p_period_end: null })
    expect(error?.message).toMatch(/forbidden/)
  })
})
