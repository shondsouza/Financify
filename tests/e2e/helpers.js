import { expect } from '@playwright/test'
import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../helpers/env.js'

export { ADMIN_EMAIL, ADMIN_PASSWORD }

// Log in through the real email → password steps.
export async function loginAsAdmin(page) {
  await page.goto('/?auth=login')
  await page.locator('input#email').fill(ADMIN_EMAIL)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.locator('input#password').fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(sidebar(page)).toBeVisible({ timeout: 30_000 })
}

// the app sidebar (the landing page has an <aside> in its mock-up too, so match on Log out)
export const sidebar = (page) => page.locator('aside').filter({ has: page.getByRole('button', { name: 'Log out' }) })
export const formAlert = (page) => page.locator('form [role=alert]')
export const openTab = (page, label) => sidebar(page).getByRole('button', { name: label, exact: true }).click()
export const header = (page) => page.locator('header').first()

// Set a <DateTimePicker id=...> (the custom date & time popover) to a local date and time.
export async function pickDateTime(page, id, date, hour24, minute) {
  await page.locator(`#${id}`).click()
  const pop = page.locator('[data-radix-popper-content-wrapper]').last()
  const want = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  for (let i = 0; i < 24 && !(await pop.getByText(want, { exact: true }).isVisible()); i++) {
    await pop.getByRole('button', { name: 'Next month' }).click()
  }
  // the grid also shows the tail of last month (big numbers) and the start of next month (small ones)
  const days = pop.getByRole('button', { name: String(date.getDate()), exact: true })
  await (date.getDate() < 15 ? days.first() : days.last()).click()
  const column = (label) => pop.locator('div.flex.flex-col').filter({ has: page.getByText(label, { exact: true }) }).last()
  await column('Hour').getByRole('button', { name: String(((hour24 + 11) % 12) + 1), exact: true }).click()
  await column('Min').getByRole('button', { name: String(minute).padStart(2, '0'), exact: true }).click()
  await column('AM/PM').getByRole('button', { name: hour24 >= 12 ? 'PM' : 'AM', exact: true }).click()
  await pop.getByRole('button', { name: 'Done' }).click()
  await expect(pop).toHaveCount(0)
}

// Log in as the demo team leader through the real email → password steps.
export async function loginAsTeamLeader(page) {
  await page.goto('/?auth=login')
  await page.locator('input#email').fill(process.env.TL_EMAIL || 'john@company.com')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.locator('input#password').fill(process.env.TL_PASSWORD || 'demo123')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(sidebar(page)).toBeVisible({ timeout: 30_000 })
}

// true when the page can be scrolled sideways (something is wider than the screen)
export const hasHorizontalOverflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
