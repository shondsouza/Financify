import { expect, test } from '@playwright/test'

test.describe('Landing page integrations section', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.locator('#integrations').scrollIntoViewIfNeeded()
  })

  test('hub logo sits on the connector line, centred over the first row', async ({ page }) => {
    const section = page.locator('#integrations')
    const hub = section.locator('img[alt="Financify"]')
    await expect(hub).toBeVisible()
    const firstRow = section.locator('div.w-max').first()
    const bus = firstRow.locator(':scope > span[aria-hidden="true"]')
    const [h, b, r] = await Promise.all([hub.boundingBox(), bus.boundingBox(), firstRow.boundingBox()])
    // hub centre lies on the bus line
    expect(Math.abs(h.y + h.height / 2 - b.y)).toBeLessThanOrEqual(12)
    // hub is centred over the row
    expect(Math.abs(h.x + h.width / 2 - (r.x + r.width / 2))).toBeLessThanOrEqual(2)
  })

  test('every top-row tile has a drop line that reaches the bus', async ({ page }) => {
    const firstRow = page.locator('#integrations div.w-max').first()
    const bus = await firstRow.locator(':scope > span[aria-hidden="true"]').boundingBox()
    const drops = firstRow.locator('span.bottom-full')
    const count = await drops.count()
    expect(count).toBe(7)
    for (let i = 0; i < count; i++) {
      const d = await drops.nth(i).boundingBox()
      expect(Math.abs(d.y - bus.y)).toBeLessThanOrEqual(2) // top of drop meets the bus
      expect(d.x).toBeGreaterThanOrEqual(bus.x - 4) // within the bus span
      expect(d.x).toBeLessThanOrEqual(bus.x + bus.width + 4)
    }
  })

  test('uses the current Google Pay logo', async ({ page }) => {
    await expect(page.locator('#integrations img[alt="Google Pay"]')).toHaveAttribute('src', /icons8\.com\/color\/96\/google-pay\.png$/)
  })

  test('rows fill most of the width', async ({ page }) => {
    const row = await page.locator('#integrations div.w-max').first().boundingBox()
    const vw = page.viewportSize().width
    expect(row.width / vw).toBeGreaterThan(0.75)
  })
})
