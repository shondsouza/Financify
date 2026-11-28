import { expect, test } from '@playwright/test'
import { adminSession, api } from '../helpers/env.js'
import { header, loginAsAdmin, openTab } from './helpers.js'

test.afterAll(async () => {
  const s = await adminSession()
  await api('/api/integrations/feed/disconnect', { ...s, method: 'POST' })
})

test.beforeEach(async ({ page }) => {
  await loginAsAdmin(page)
  await openTab(page, 'Integrations')
  await expect(header(page)).toContainText('Integrations')
})

test('shows every integration card with a status', async ({ page }) => {
  for (const name of ['Google Calendar', 'Apple, Outlook & other calendars', 'Telegram', 'Email (Gmail)', 'WhatsApp', 'UPI payments', 'Google Maps & Sheets']) {
    await expect(page.getByText(name, { exact: true })).toBeVisible()
  }
  await expect(page.getByText('Calendars', { exact: true })).toBeVisible()
  await expect(page.getByText('Notifications', { exact: true })).toBeVisible()
  await expect(page.getByText('Payments & tools', { exact: true })).toBeVisible()
})

test('logo tiles are the larger 56px size', async ({ page }) => {
  const tile = page.locator('main span.h-14.w-14').first()
  const box = await tile.boundingBox()
  expect(Math.round(box.width)).toBe(56)
})

test('Google card offers Connect or explains the missing setting', async ({ page }) => {
  const card = page.locator('.lg-rise').filter({ hasText: 'Google Calendar' }).first()
  const connect = card.getByRole('button', { name: /Connect Google|Sync now/ })
  if (await connect.count()) await expect(connect).toBeEnabled()
  else await expect(card).toContainText('GOOGLE_CLIENT_SECRET')
})

test('calendar link: create, use, turn off', async ({ page, request }) => {
  const card = page.locator('.lg-rise').filter({ hasText: 'Apple, Outlook & other calendars' })
  await card.getByRole('button', { name: /Get calendar link|Show my link/ }).click()
  const code = card.locator('code')
  await expect(code).toContainText('/api/calendar-feed/')
  const url = (await code.innerText()).trim()
  const res = await request.get(url)
  expect(res.status()).toBe(200)
  expect(await res.text()).toContain('BEGIN:VCALENDAR')
  await expect(card.getByRole('link', { name: 'Apple Calendar' })).toHaveAttribute('href', /^webcal:\/\//)
  await expect(card.getByRole('link', { name: 'Outlook' })).toHaveAttribute('href', /outlook\.live\.com\/calendar\/0\/addfromweb\?url=/)
  await card.getByRole('button', { name: 'Turn off' }).click()
  await expect(card).toContainText('Calendar link turned off')
  expect((await request.get(url)).status()).toBe(404)
})

test('Calendar page links back to Integrations', async ({ page }) => {
  await openTab(page, 'Calendar')
  await page.getByRole('button', { name: /Google, Apple or Outlook Calendar/ }).click()
  await expect(header(page)).toContainText('Integrations')
})

test('Assignments has CSV and Google Sheets export when there are assignments', async ({ page }) => {
  await openTab(page, 'Assignments')
  const csv = page.getByRole('button', { name: 'CSV' })
  if (!(await csv.count())) test.skip(true, 'no assignments in this business')
  const download = page.waitForEvent('download')
  await csv.click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^financify-wages-\d{4}-\d{2}-\d{2}\.csv$/)
  await expect(page.getByRole('button', { name: 'Google Sheets' })).toBeVisible()
})
