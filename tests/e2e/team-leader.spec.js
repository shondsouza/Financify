// Team leader screens: each tab renders, charts draw, settings controls work.
// Uses the demo team leader john@company.com (read-only, nothing is saved).
import { expect, test } from '@playwright/test'
import { header, openTab, sidebar } from './helpers.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/?auth=login')
  await page.locator('input#email').fill(process.env.TL_EMAIL || 'john@company.com')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.locator('input#password').fill(process.env.TL_PASSWORD || 'demo123')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(sidebar(page)).toBeVisible({ timeout: 30_000 })
})

test('dashboard greets the leader and shows the next shift card', async ({ page }) => {
  await expect(page.locator('main h2').first()).toHaveText(/^Good (morning|afternoon|evening), /)
  await expect(page.getByText('Next shift', { exact: true })).toBeVisible()
  await expect(page.getByText('Awaiting your reply', { exact: true })).toBeVisible()
})

test('available events filter tabs and search', async ({ page }) => {
  await openTab(page, 'Available Events')
  await page.getByRole('tab', { name: /^All/ }).click()
  await expect(page.getByRole('tab', { name: /^All/ })).toHaveAttribute('aria-selected', 'true')
  await page.locator('#event-search').fill('zzz-no-such-event')
  await expect(page.getByText('No events match your search')).toBeVisible()
})

test('earnings charts actually draw bars and lines', async ({ page }) => {
  await openTab(page, 'Earnings')
  await expect(header(page)).toContainText('Earnings')
  const empty = page.getByText('No earnings yet', { exact: true })
  if (await empty.isVisible()) return
  await expect.poll(() => page.locator('main .recharts-bar-rectangle path').count()).toBeGreaterThan(0)
  await expect.poll(() => page.locator('main .recharts-line-curve').count()).toBe(2)
})

test('settings: theme switch and email field is locked', async ({ page }) => {
  await openTab(page, 'Settings')
  await expect(page.locator('#profile-email')).toBeDisabled()
  // theme lives under Settings → Appearance
  await page.locator('main').getByRole('button', { name: /^Appearance/ }).click()
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'))
  const before = await isDark()
  await page.getByRole('tab', { name: before ? 'Light' : 'Dark' }).click()
  await expect.poll(isDark).toBe(!before)
  await page.getByRole('tab', { name: before ? 'Dark' : 'Light' }).click()
  await expect.poll(isDark).toBe(before)
})
