// Admin adds a team leader by email → that person's first visit asks them to create a
// password. Stops before creating the account (that would send a real email).
import { expect, test } from '@playwright/test'
import { adminSession, testEmail } from '../helpers/env.js'
import { loginAsAdmin, openTab, sidebar } from './helpers.js'

const EMAIL = testEmail('e2e-tl')

test.afterAll(async () => {
  const s = await adminSession()
  await s.db.from('invitations').delete().eq('email', EMAIL).is('accepted_at', null)
})

test('add by email, then first login asks to create a password', async ({ page }) => {
  await loginAsAdmin(page)
  await openTab(page, 'Team')
  await page.locator('main input[type=email]').fill(EMAIL)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText(`${EMAIL} added`)).toBeVisible()
  await expect(page.locator('main').getByText('Waiting for first login')).toBeVisible()
  await expect(page.locator('main code').first()).toContainText('/invite/')

  // the team leader's first visit
  await sidebar(page).getByRole('button', { name: 'Log out' }).click()
  await expect(sidebar(page)).toHaveCount(0)
  await page.goto('/?auth=login')
  await page.locator('input#email').fill(EMAIL)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Create your password' })).toBeVisible()
  for (const id of ['email', 'name', 'password', 'confirm']) await expect(page.locator(`input#${id}`)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create password & continue' })).toBeVisible()

  // validation, without creating the account
  await page.locator('input#name').fill('E2E Leader')
  await page.locator('input#password').fill('secret12')
  await page.locator('input#confirm').fill('secret99')
  await page.getByRole('button', { name: 'Create password & continue' }).click()
  await expect(page.getByText('Passwords do not match')).toBeVisible()
  await page.locator('input#password').fill('123')
  await page.locator('input#confirm').fill('123')
  await page.getByRole('button', { name: 'Create password & continue' }).click()
  await expect(page.getByText('Use at least 6 characters')).toBeVisible()
})
