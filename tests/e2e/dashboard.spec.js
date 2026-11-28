import { expect, test } from '@playwright/test'
import { ADMIN_EMAIL, header, loginAsAdmin, openTab, sidebar } from './helpers.js'

test.beforeEach(async ({ page }) => {
  await loginAsAdmin(page)
})

test('sidebar has every section, including Calendar and Integrations', async ({ page }) => {
  for (const label of ['Dashboard', 'Events', 'Calendar', 'Assignments', 'Time Management', 'Team', 'Chat', 'Integrations', 'Settings']) {
    await expect(sidebar(page).getByRole('button', { name: label, exact: true })).toBeVisible()
  }
})

test('header title reads "Admin Dashboard" on the home tab only', async ({ page }) => {
  await expect(header(page)).toContainText('Admin Dashboard')
  await openTab(page, 'Events')
  await expect(header(page).getByRole('heading').first()).toHaveText('Events')
})

test('business switcher is at the bottom of the sidebar, with Log out under it', async ({ page }) => {
  const box = async (loc) => (await loc.boundingBox()).y
  const lastNav = sidebar(page).getByRole('button', { name: 'Settings', exact: true })
  const switcher = sidebar(page).locator('button:has(svg.lucide-chevrons-up-down)')
  const logout = sidebar(page).getByRole('button', { name: 'Log out' })
  expect(await box(switcher)).toBeGreaterThan(await box(lastNav))
  expect(await box(logout)).toBeGreaterThan(await box(switcher))
})

test('switcher menu lists businesses, New business and who is signed in', async ({ page }) => {
  await sidebar(page).locator('button:has(svg.lucide-chevrons-up-down)').click()
  const menu = page.getByRole('menu')
  await expect(menu).toContainText('Your businesses')
  await expect(menu).toContainText('New business')
  await expect(menu).toContainText('Signed in as')
  await expect(menu).toContainText(ADMIN_EMAIL)
  // Log out is NOT inside the menu
  await expect(menu.getByText('Log out')).toHaveCount(0)
})

test('name and email are no longer shown at the bottom of the sidebar', async ({ page }) => {
  await expect(sidebar(page)).not.toContainText(ADMIN_EMAIL)
})

test('light/dark toggle in the top bar switches the theme', async ({ page }) => {
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'))
  const toggle = () => header(page).getByRole('button', { name: /Switch to (light|dark) mode/ })
  const before = await isDark()
  await toggle().click()
  await expect.poll(isDark).toBe(!before)
  // put it back
  await toggle().click()
  await expect.poll(isDark).toBe(before)
})

test('Log out returns to the signed-out page', async ({ page }) => {
  await sidebar(page).getByRole('button', { name: 'Log out' }).click()
  await expect(sidebar(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sign in' }).first()).toBeVisible()
})

test('Calendar page shows a month grid, Today, Upcoming and the Integrations link', async ({ page }) => {
  await openTab(page, 'Calendar')
  const month = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  await expect(page.getByText(month, { exact: true })).toBeVisible()
  await expect(page.getByText('Happening today')).toBeVisible()
  await expect(page.getByText('Upcoming', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next month' }).click()
  const next = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  await expect(page.getByText(next, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Google, Apple or Outlook Calendar/ }).click()
  await expect(header(page)).toContainText('Integrations')
})
