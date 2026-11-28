// Financify is free and open source: admins see no Billing tab, no Pro badges and no upgrade prompts.
import { expect, test } from '@playwright/test'
import { loginAsAdmin, sidebar } from './helpers.js'

test('admin sees no Billing tab, Pro badges or upgrade prompts', async ({ page }) => {
  await loginAsAdmin(page)
  await expect(sidebar(page).getByRole('button', { name: 'Billing', exact: true })).toHaveCount(0)
  await expect(sidebar(page)).not.toContainText(/Unlock with Pro/)
  for (const tab of ['overview', 'assignments', 'user-management', 'settings']) {
    await page.goto(`/?tab=${tab}`)
    await page.waitForLoadState('networkidle')
    await expect(page.locator('main')).not.toContainText(/Financify Pro|See plans|Upgrade in Billing|Pro feature/)
  }
  // an old billing link goes to the dashboard instead of a blank page
  await page.goto('/?tab=billing')
  await expect(page).not.toHaveURL(/tab=billing/, { timeout: 15_000 })
})

test('clicking the Financify logo opens the dashboard', async ({ page }) => {
  await loginAsAdmin(page)
  await page.goto('/?tab=settings')
  await sidebar(page).getByRole('button', { name: /go to dashboard/i }).click()
  await expect(page).not.toHaveURL(/tab=/)
  await expect(page.locator('main')).toContainText(/Admin Dashboard|Net Profit/)
})
