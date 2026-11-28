// "Continue with Google". Supabase only shows it once the Google provider is switched on,
// so these tests simulate that by answering the public /auth/v1/settings call, and stop the
// redirect at Supabase's /authorize URL (no real Google login happens).
import { expect, test } from '@playwright/test'
import { adminSession, testEmail } from '../helpers/env.js'
import { ADMIN_EMAIL } from './helpers.js'

const googleButton = (page) => page.getByRole('button', { name: 'Continue with Google' })

async function pretendGoogleIsOn(page) {
  await page.route('**/auth/v1/settings', (route) =>
    route.fulfill({ json: { external: { email: true, google: true }, mailer_autoconfirm: false } })
  )
}

// capture the redirect to Supabase /authorize and stop there
async function captureAuthorize(page) {
  let url = null
  await page.route('**/auth/v1/authorize**', (route) => {
    url = route.request().url()
    return route.fulfill({ status: 200, body: 'stopped by test' })
  })
  return () => url
}

test('hidden until Google is switched on in Supabase', async ({ page, request }) => {
  const settings = await (await request.get(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
  })).json()
  await page.goto('/?auth=login')
  await expect(page.locator('input#email')).toBeVisible()
  if (settings.external?.google) await expect(googleButton(page)).toBeVisible()
  else await expect(googleButton(page)).toHaveCount(0)
})

test('shows on the email step and Sign Up, not on the password step', async ({ page }) => {
  await pretendGoogleIsOn(page)
  await page.goto('/?auth=login')
  await expect(googleButton(page)).toBeVisible()
  await page.locator('input#email').fill(ADMIN_EMAIL)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.locator('input#password')).toBeVisible()
  await expect(googleButton(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Sign Up', exact: true }).click()
  await expect(googleButton(page)).toBeVisible()
})

test('clicking it goes to Google via Supabase and comes back to the app', async ({ page, baseURL }) => {
  await pretendGoogleIsOn(page)
  const authorizeUrl = await captureAuthorize(page)
  await page.goto('/?auth=login')
  await googleButton(page).click()
  await expect.poll(authorizeUrl).not.toBeNull()
  const u = new URL(authorizeUrl())
  expect(u.searchParams.get('provider')).toBe('google')
  expect(u.searchParams.get('redirect_to')).toBe(`${baseURL}/`)
  expect(u.searchParams.get('prompt')).toBe('select_account')
})

test.describe('from an invite link', () => {
  const email = testEmail('google-invite')
  let token

  test.beforeAll(async () => {
    const s = await adminSession()
    const { data, error } = await s.db.rpc('invite_member', { p_email: email, p_role: 'team_leader' })
    if (error) throw new Error(error.message)
    token = (Array.isArray(data) ? data[0] : data).token
  })
  test.afterAll(async () => {
    const s = await adminSession()
    await s.db.from('invitations').delete().eq('email', email).is('accepted_at', null)
  })

  test('tells you which Google account to use and returns to the same invite', async ({ page, baseURL }) => {
    await pretendGoogleIsOn(page)
    const authorizeUrl = await captureAuthorize(page)
    await page.goto(`/invite/${token}`)
    await expect(googleButton(page)).toBeVisible()
    await expect(page.getByText(`Use the Google account for ${email}`)).toBeVisible()
    await googleButton(page).click()
    await expect.poll(authorizeUrl).not.toBeNull()
    expect(new URL(authorizeUrl()).searchParams.get('redirect_to')).toBe(`${baseURL}/invite/${token}`)
  })
})
