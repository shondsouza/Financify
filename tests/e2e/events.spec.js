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

test('the pencil opens the created event and saves the edit', async ({ page }) => {
  const s = await adminSession()
  const at = new Date(Date.now() + 21 * 86400000)
  at.setHours(10, 0, 0, 0)
  const title = `${TITLE} edit`
  const { error } = await s.db.from('events').insert({
    title, client: 'Test Client', eventType: 'Wedding', eventDate: at.toISOString(),
    endDate: new Date(at.getTime() + 8.5 * 3600000).toISOString(),
    location: LOCATION, staffNeeded: 5, createdBy: 'admin-1', org_id: s.orgId, status: 'open',
  })
  if (error) throw new Error(error.message)

  await loginAsAdmin(page)
  await openTab(page, 'Events')
  const card = page.locator('.lg-rise').filter({ hasText: title }).first()
  await card.getByRole('button', { name: `Edit ${title}` }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Edit event' })).toBeVisible()
  await expect(page.locator('#title')).toHaveValue(title)
  await expect(page.locator('#client')).toHaveValue('Test Client')
  await expect(page.locator('#location')).toHaveValue(LOCATION)
  await expect(page.locator('#staffNeeded')).toHaveValue('5')
  await expect(page.locator('#eventDate')).not.toContainText('Pick event date')
  await expect(page.locator('#endDate')).not.toContainText('Pick end time')

  const next = `${title} updated`
  await page.locator('#title').fill(next)
  await page.locator('#location').fill('City Hall, Mangalore')
  await page.locator('#staffNeeded').fill('8')
  await dialog.locator('button[type=submit]').click()
  await expect(page.locator('#title')).toHaveCount(0)

  const updated = page.locator('.lg-rise').filter({ hasText: next }).first()
  await expect(updated).toBeVisible()
  await expect(updated).toContainText('City Hall, Mangalore')
  await expect(updated).toContainText('0 / 8')

  const { data: ev } = await s.db.from('events').select('title, location, staffNeeded, eventType, client, eventDate, endDate').eq('title', next).single()
  expect(ev).toMatchObject({ title: next, location: 'City Hall, Mangalore', staffNeeded: 8, eventType: 'Wedding', client: 'Test Client' })
  expect(new Date(ev.endDate) - new Date(ev.eventDate)).toBe(8.5 * 3600000)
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
