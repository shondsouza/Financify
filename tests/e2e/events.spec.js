// Creates one TEST-AUTO event through the real form, checks Map / WhatsApp / Calendar /
// calendar sync hook, then deletes it through the UI. A safety cleanup runs at the end.
import { expect, test } from '@playwright/test'
import { adminSession } from '../helpers/env.js'
import { loginAsAdmin, openTab, pickDateTime } from './helpers.js'

const TITLE = `TEST-AUTO event ${Date.now()}`
const LOCATION = 'TMA Pai Convention Centre, Mangalore'
// a date ~3 weeks ahead at 10:00 → 18:30 local time
const day = new Date(Date.now() + 21 * 86400000)

test.describe.configure({ mode: 'serial' })

test.afterAll(async () => {
  const s = await adminSession()
  await s.db.from('events').delete().like('title', 'TEST-AUTO event%')
})

test('create an event with an end time, then Map, Share, Calendar and delete', async ({ page }) => {
  await loginAsAdmin(page)

  // record calls to the calendar-sync hook
  const hookCalls = []
  page.on('request', (r) => {
    if (r.url().includes('/api/integrations/events/changed')) hookCalls.push(JSON.parse(r.postData() || '{}'))
  })

  // --- create ---
  await page.getByRole('button', { name: 'Add New' }).click()
  await page.locator('#title').fill(TITLE)
  await page.locator('#client').fill('Test Client')
  await pickDateTime(page, 'eventDate', day, 10, 0)
  await pickDateTime(page, 'endDate', day, 18, 30)
  await page.locator('#location').fill(LOCATION)
  await page.locator('#staffNeeded').fill('5')
  await page.getByRole('dialog').getByRole('combobox').first().click()
  await page.getByRole('option', { name: 'Wedding', exact: true }).click()
  await page.getByRole('dialog').locator('button[type=submit]').click()
  await expect(page.locator('#title')).toHaveCount(0)

  await expect.poll(() => hookCalls.find((c) => c.notify === 'new-event')).toBeTruthy()

  // --- stored with the end time ---
  const s = await adminSession()
  const { data: ev } = await s.db.from('events').select('id, eventDate, endDate').eq('title', TITLE).single()
  expect(new Date(ev.endDate) - new Date(ev.eventDate)).toBe(8.5 * 3600000)

  // --- card: Map + WhatsApp share ---
  await openTab(page, 'Events')
  const card = page.locator('.lg-rise').filter({ hasText: TITLE }).first()
  await expect(card).toBeVisible()
  const share = card.locator('a[title="Share on WhatsApp"]')
  const href = decodeURIComponent(await share.getAttribute('href'))
  expect(href).toMatch(/^https:\/\/wa\.me\/\?text=/)
  expect(href).toContain(TITLE)
  expect(href).toContain(LOCATION)

  await card.getByTitle('Show on map').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('iframe')).toHaveAttribute('src', /google\.com\/maps\?q=TMA%20Pai.*output=embed/)
  await expect(dialog.getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', /maps\/dir\/\?api=1&destination=/)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // --- calendar page shows it on its day ---
  await openTab(page, 'Calendar')
  const target = day.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  for (let i = 0; i < 3 && !(await page.getByText(target, { exact: true }).isVisible()); i++) {
    await page.getByRole('button', { name: 'Next month' }).click()
  }
  await expect(page.getByText(target, { exact: true })).toBeVisible()
  await page.locator('main button').filter({ hasText: TITLE }).first().click()
  await expect(page.locator('main li').filter({ hasText: TITLE }).first()).toContainText('10:00 am – 6:30 pm')
  await expect(page.getByText('Upcoming', { exact: true })).toBeVisible()

  // --- delete through the UI (accept the confirm dialog) ---
  await openTab(page, 'Events')
  page.once('dialog', (d) => d.accept())
  await page.locator('.lg-rise').filter({ hasText: TITLE }).first().getByRole('button', { name: /Delete/ }).click()
  await expect(page.locator('.lg-rise').filter({ hasText: TITLE })).toHaveCount(0)
  await expect.poll(() => hookCalls.find((c) => c.action === 'delete' && c.eventId === ev.id)).toBeTruthy()
})

test('end time before start is rejected', async ({ page }) => {
  await loginAsAdmin(page)
  await page.getByRole('button', { name: 'Add New' }).click()
  await page.locator('#title').fill(TITLE + ' bad')
  await page.locator('#client').fill('x')
  await pickDateTime(page, 'eventDate', day, 10, 0)
  await pickDateTime(page, 'endDate', day, 9, 0)
  await page.locator('#location').fill('x')
  await page.locator('#staffNeeded').fill('1')
  await page.getByRole('dialog').getByRole('combobox').first().click()
  await page.getByRole('option', { name: 'Wedding', exact: true }).click()
  await page.getByRole('dialog').locator('button[type=submit]').click()
  await expect(page.getByText('End time must be after the start')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeVisible() // form stays open, nothing saved
  const s = await adminSession()
  const { data } = await s.db.from('events').select('id').eq('title', TITLE + ' bad')
  expect(data).toHaveLength(0)
})
