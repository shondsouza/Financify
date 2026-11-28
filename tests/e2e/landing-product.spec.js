// The public landing page matches the product: no pricing cards, no Razorpay,
// and the hero side cards sit in the corners on a phone.
import { expect, test } from '@playwright/test'

test('nav and page have no pricing section', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Pricing' })).toHaveCount(0)
  await expect(page.locator('#pricing')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Simple pricing plans' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Questions, answered' })).toBeVisible()
})

test('does not advertise Razorpay', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('img[alt="Razorpay"]')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(/razorpay/i)
})

test('hero side cards sit in the corners on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  // Compact copies of the desktop side cards, one per corner of the hero (hidden on large screens).
  const corners = page.locator('section').first().locator('[data-hero-corners]')
  for (const label of ["Today's shifts", 'Reminders', 'Works with your tools', 'Log hours, approve shifts']) {
    await expect(corners.getByText(label).first()).toBeVisible()
  }
  for (const name of ['Gmail', 'WhatsApp', 'Google Calendar']) {
    await expect(corners.locator(`img[alt="${name}"]`)).toBeVisible()
  }
  // all four are on the first screen and none covers the headline or buttons
  const layout = await page.evaluate(() => {
    const sec = document.querySelector('section')
    const copy = [...sec.querySelectorAll('h1, h1 + p, button, a[href="#platform"]')].map((e) => e.getBoundingClientRect())
    const cards = [...sec.querySelectorAll('[data-hero-corners] > div')].map((e) => e.getBoundingClientRect())
    return {
      count: cards.length,
      onFirstScreen: cards.every((c) => c.top >= 0 && c.bottom <= innerHeight),
      overlap: cards.some((c) => copy.some((t) => c.left < t.right && c.right > t.left && c.top < t.bottom && c.bottom > t.top)),
    }
  })
  expect(layout).toEqual({ count: 4, onFirstScreen: true, overlap: false })
})

test('"See how it works" scrolls to the How it works steps, which match the product', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'See how it works' })).toHaveAttribute('href', '#how')
  const how = page.locator('#how')
  for (const step of ['Create your business', 'Add your team', 'Post events, assign staff', 'Log hours & pay']) {
    await expect(how.getByText(step, { exact: true })).toBeAttached()
  }
  // no live stopwatch: the app records entry and exit times
  await expect(how).not.toContainText(/\d\d:\d\d:\d\d/)
})

test('says it is free and open source, linking to the code', async ({ page }) => {
  await page.goto('/')
  const badge = page.locator('section').first().getByRole('link', { name: /Free & open source/ })
  await expect(badge).toBeVisible()
  await expect(badge).toHaveAttribute('href', 'https://github.com/shondsouza/Financify')
  await expect(page.locator('footer').getByRole('link', { name: 'Source code' })).toHaveAttribute('href', 'https://github.com/shondsouza/Financify')
  await expect(page.locator('body')).not.toContainText(/14-day|free trial|Financify Pro/i)
})
