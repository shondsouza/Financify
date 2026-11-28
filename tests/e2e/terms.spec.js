// Terms of Use page: loads on its own URL, has every section, the contents links jump
// to them, it's linked from the landing footer and the sign-up form, and fits phones.
import { expect, test } from '@playwright/test'
import { hasHorizontalOverflow } from './helpers.js'

const SECTIONS = [
  'Accepting these terms', 'What Financify includes', 'Who can use Financify', 'Your account and its security',
  'Businesses, roles and invitations', 'Your data and content', 'Hours, wages and payments',
  'Price and source code', 'Connected apps', 'Chat and acceptable use', 'Privacy and security',
  'Leaving a business and deleting your account', 'Changes and availability', 'Disclaimers',
  'Limitation of liability', 'Suspension and termination', 'Changes to these terms', 'Governing law', 'Contact us',
]

test('terms page has its title, date and every section', async ({ page }) => {
  await page.goto('/terms')
  await expect(page).toHaveTitle('Terms of Use | Financify')
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeVisible()
  await expect(page.getByText(/^Last updated: /)).toBeVisible()
  for (const title of SECTIONS) {
    await expect(page.getByRole('heading', { level: 2, name: new RegExp(title.replace(/[()]/g, '\\$&')) })).toBeVisible()
  }
  // matches what the product does
  await expect(page.locator('#includes')).toContainText('whole service')
  // Financify is free for now: no plans, trial or limits
  await expect(page.locator('#billing')).toContainText('free and open source')
  await expect(page.locator('#billing')).toContainText('MIT License')
  await expect(page.locator('#billing')).toContainText('does not take any payment')
  await expect(page.locator('main')).not.toContainText(/free trial|14-day|Financify Pro|Free plan/i)
  await expect(page.locator('#wages')).toContainText('never holds or moves your money')
  await expect(page.locator('#deletion')).toContainText('Settings → Account → Danger zone')
})

test('contents links jump to their section', async ({ page }) => {
  await page.goto('/terms')
  await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: /Price and source code/ }).click()
  await expect(page).toHaveURL(/#billing$/)
  await expect(page.locator('#billing')).toBeInViewport()
})

test('linked from the landing footer and the sign-up form', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('footer').getByRole('link', { name: 'Terms of use', exact: true })).toHaveAttribute('href', '/terms')
  // only in the link column, not next to the copyright line
  await expect(page.locator('footer').getByText(/All rights reserved\.$/)).toBeVisible()

  await page.goto('/?auth=signup')
  await expect(page.getByText('By continuing you agree to the')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute('href', '/terms')
})

test('fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/terms')
  await page.waitForLoadState('networkidle')
  expect(await hasHorizontalOverflow(page)).toBe(false)
})
