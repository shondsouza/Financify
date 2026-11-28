// The "Today" notification: a short card when an event is on today, View opens the
// calendar, and × hides it for the rest of the day. Uses one TEST-AUTO event that is
// removed at the end.
import { expect, test } from '@playwright/test'
import { adminSession } from '../helpers/env.js'
import { loginAsTeamLeader } from './helpers.js'

const TITLE = `TEST-AUTO today ${Date.now()}`

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  const s = await adminSession()
  const at = new Date()
  at.setHours(23, 30, 0, 0) // later today, local time
  const { error } = await s.db.from('events').insert({
    title: TITLE, client: 'Test Client', eventType: 'Wedding', eventDate: at.toISOString(),
    location: 'TMA Pai Convention Centre', staffNeeded: 3, createdBy: 'admin-1', org_id: s.orgId, status: 'open',
  })
  if (error) throw new Error(error.message)
})

test.afterAll(async () => {
  const s = await adminSession()
  await s.db.from('events').delete().like('title', 'TEST-AUTO today%')
})

const notice = (page) => page.getByRole('status').filter({ hasText: /^Today/ })

test('shows a short notification for today, and View opens the calendar', async ({ page }) => {
  await loginAsTeamLeader(page)
  const card = notice(page)
  await expect(card).toBeVisible({ timeout: 20_000 })
  await expect(card).toContainText('11:30 pm')
  await expect(card).toContainText('TMA Pai Convention Centre')
  // short: one card, never the old full-width list
  const box = await card.boundingBox()
  expect(box.height).toBeLessThan(110)
  await page.screenshot({ path: 'test-results/today-notice.png' })
  await card.getByRole('button', { name: 'View', exact: true }).click()
  await expect(page).toHaveURL(/tab=calendar/)
  await expect(notice(page)).toHaveCount(0) // not shown on the calendar itself
})

test('dismissing hides it for the rest of the day', async ({ page }) => {
  await loginAsTeamLeader(page)
  const card = notice(page)
  await expect(card).toBeVisible({ timeout: 20_000 })
  await card.getByRole('button', { name: 'Dismiss for today' }).click()
  await expect(card).toHaveCount(0)
  await page.reload()
  await page.waitForLoadState('networkidle')
  await expect(notice(page)).toHaveCount(0)
})
