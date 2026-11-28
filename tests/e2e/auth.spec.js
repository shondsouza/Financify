import { expect, test } from '@playwright/test'
import { ADMIN_EMAIL, formAlert, header, loginAsAdmin } from './helpers.js'

test.describe('Sign-in page', () => {
  test('landing page links to sign in', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Sign in' }).first().click()
    await expect(page).toHaveURL(/\?auth=login/)
    await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible()
  })

  test('asks for the email first, then the password', async ({ page }) => {
    await page.goto('/?auth=login')
    await expect(page.getByRole('button', { name: 'Sign In', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign Up', exact: true })).toBeVisible()
    await expect(page.locator('form input')).toHaveCount(1)
    await page.locator('input#email').fill(ADMIN_EMAIL)
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page.locator('input#password')).toBeVisible()
    await expect(page.locator('input#email')).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Change' })).toBeVisible()
  })

  test('"Change" goes back to the email step', async ({ page }) => {
    await page.goto('/?auth=login')
    await page.locator('input#email').fill(ADMIN_EMAIL)
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.getByRole('button', { name: 'Change' }).click()
    await expect(page.locator('input#email')).toBeEnabled()
    await expect(page.locator('input#password')).toHaveCount(0)
  })

  test('an email nobody added is rejected with guidance', async ({ page }) => {
    await page.goto('/?auth=login')
    await page.locator('input#email').fill(`nobody.${Date.now()}@example.com`)
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(formAlert(page)).toContainText("We couldn't find this email")
  })

  test('an invalid email shows a field error', async ({ page }) => {
    await page.goto('/?auth=login')
    await page.locator('input#email').fill('not-an-email')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page.getByText('Enter a valid email address')).toBeVisible()
  })

  test('a wrong password is rejected', async ({ page }) => {
    await page.goto('/?auth=login')
    await page.locator('input#email').fill(ADMIN_EMAIL)
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.locator('input#password').fill('definitely-wrong')
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(formAlert(page)).toContainText('Incorrect email or password')
  })

  test('the right password opens the Admin Dashboard', async ({ page }) => {
    await loginAsAdmin(page)
    await expect(header(page)).toContainText('Admin Dashboard')
  })

  test('Sign Up asks for name, business, email and password', async ({ page }) => {
    await page.goto('/?auth=login')
    await page.getByRole('button', { name: 'Sign Up', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Create your business' })).toBeVisible()
    for (const id of ['name', 'business', 'email', 'password']) await expect(page.locator(`input#${id}`)).toBeVisible()
    await page.getByRole('button', { name: 'Create business' }).click()
    await expect(page.getByText('Your name is required')).toBeVisible()
    await expect(page.getByText('Business name is required')).toBeVisible()
  })

  test('shows the Unsplash photo on desktop', async ({ page }) => {
    await page.goto('/?auth=login')
    const imgs = page.locator('img[src*="images.unsplash.com"]')
    await expect(imgs.first()).toBeVisible()
    // every photo actually loaded (none broken)
    await expect.poll(() => imgs.evaluateAll((els) => els.every((el) => el.complete && el.naturalWidth > 0))).toBe(true)
  })

  test('fits a phone screen with no sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto('/?auth=login')
    await expect(page.locator('input#email')).toBeVisible()
    // the photo side is hidden on phones
    expect(await page.locator('img[src*="images.unsplash.com"]').evaluateAll((els) => els.filter((el) => el.offsetParent !== null).length)).toBe(0)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('a fake invite link is refused', async ({ page }) => {
    await page.goto('/invite/not-a-real-token')
    await expect(page.getByText('Invite unavailable')).toBeVisible()
  })
})
