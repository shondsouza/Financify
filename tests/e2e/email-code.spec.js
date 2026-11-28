// Sign-up with "Confirm email" on: the form asks for the emailed code.
// Supabase's auth endpoints are stubbed, so no account is created and no email is sent.
import { expect, test } from '@playwright/test'

const EMAIL = 'financify.code-test@example.com'

test.beforeEach(async ({ page }) => {
  const calls = { verify: [], resend: 0 }
  page.calls = calls
  await page.route('**/auth/v1/signup**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      // what Supabase returns when the email still has to be confirmed: a user, no session
      body: JSON.stringify({
        id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: EMAIL,
        identities: [{ id: '1', provider: 'email' }], user_metadata: {}, app_metadata: {}, created_at: new Date().toISOString(),
      }),
    })
  )
  await page.route('**/auth/v1/verify**', async (route) => {
    calls.verify.push(JSON.parse(route.request().postData() || '{}'))
    await route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ code: 'otp_expired', msg: 'Token has expired or is invalid' }) })
  })
  await page.route('**/auth/v1/resend**', async (route) => {
    calls.resend++
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
  })
})

test('sign up shows the code screen; wrong code and change email work', async ({ page }) => {
  await page.goto('/?auth=signup')
  await page.locator('input#name').fill('Code Tester')
  await page.locator('input#business').fill('Code Test Co')
  await page.locator('input#email').fill(EMAIL)
  await page.locator('input#password').fill('secret123')
  await page.getByRole('button', { name: 'Create business' }).click()

  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  await expect(page.getByText(EMAIL)).toBeVisible()
  await expect(page.getByRole('button', { name: /Resend code in \d+s/ })).toBeDisabled()

  // typing all digits submits on its own; a wrong code is explained and cleared
  await page.locator('#email-code').pressSequentially('123456')
  await expect(page.locator('main [role=alert]')).toContainText('wrong or has expired')
  expect(page.calls.verify[0]).toMatchObject({ email: EMAIL, token: '123456', type: 'signup' })
  await expect(page.locator('#email-code')).toHaveValue('')

  await page.getByRole('button', { name: 'Use a different email' }).click()
  await expect(page.getByRole('heading', { name: 'Create your business' })).toBeVisible()
  await expect(page.locator('input#email')).toHaveValue(EMAIL)
})
