// Privacy Policy: every section, links from the landing page and sign-up, no payment processor.
import { expect, test } from '@playwright/test'
import { hasHorizontalOverflow } from './helpers.js'

const SECTIONS = [
  'Who this policy covers', 'What we collect', 'How we use it', 'Data you add about your team',
  'Who we share it with', 'Google user data', 'Where your data is stored', 'How long we keep it',
  'How we protect it', 'Cookies and browser storage', 'Your rights and choices', 'Children',
  'Changes to this policy', 'Contact and grievances',
]

test('privacy page has its title, date and every section', async ({ page }) => {
  await page.goto('/privacy')
  await expect(page).toHaveTitle('Privacy Policy | Financify')
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible()
  await expect(page.getByText(/^Last updated: /)).toBeVisible()
  for (const title of SECTIONS) {
    await expect(page.getByRole('heading', { level: 2, name: new RegExp(title.replace(/[()]/g, '\\$&')) })).toBeVisible()
  }
  const body = page.locator('main')
  await expect(body).toContainText('Digital Personal Data Protection Act, 2023')
  await expect(body).not.toContainText(/razorpay/i)
  await expect(page.locator('#sharing')).not.toContainText('Razorpay')
  await expect(page.locator('#collect')).toContainText("don't collect card")
})

test('contents link jumps to the section', async ({ page }) => {
  await page.goto('/privacy')
  await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: /Who we share it with/ }).click()
  await expect(page).toHaveURL(/#sharing$/)
  await expect(page.locator('#sharing')).toBeInViewport()
})

test('linked from the landing footer, the FAQ and the sign-up form', async ({ page }) => {
  await page.goto('/')
  const privacyLinks = page.locator('footer').getByRole('link', { name: 'Privacy policy', exact: true })
  await expect(privacyLinks).toHaveCount(1)
  await expect(privacyLinks).toHaveAttribute('href', '/privacy')
  await expect(page.locator('footer').getByRole('link', { name: 'Privacy Policy', exact: true })).toHaveAttribute('href', '/privacy')

  const safe = page.locator('#faq summary').filter({ hasText: 'Is my data safe?' })
  await safe.scrollIntoViewIfNeeded()
  await safe.click()
  await expect(page.locator('#faq').getByRole('link', { name: 'Read our privacy policy' })).toHaveAttribute('href', '/privacy')

  await page.goto('/?auth=signup')
  await expect(page.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy')
})

test('fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/privacy')
  await page.waitForLoadState('networkidle')
  expect(await hasHorizontalOverflow(page)).toBe(false)
})
