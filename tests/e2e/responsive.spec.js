// Layout on phones, tablets and laptops: nothing may be wider than the screen
// (no sideways scrolling), plus a few phone-specific layouts. Read-only.
import { expect, test } from '@playwright/test'
import { hasHorizontalOverflow, loginAsTeamLeader } from './helpers.js'

const WIDTHS = [
  { name: 'small phone', width: 360, height: 740 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'small laptop', width: 1024, height: 768 },
  { name: 'desktop', width: 1280, height: 800 },
]

const TL_TABS = ['overview', 'available', 'assignments', 'calendar', 'earnings', 'chat', 'integrations', 'settings']

test.describe('signed-out pages fit every screen', () => {
  for (const vp of WIDTHS) {
    test(`landing, login and sign-up at ${vp.width}px (${vp.name})`, async ({ page }) => {
      await page.setViewportSize(vp)
      for (const url of ['/', '/?auth=login', '/?auth=signup']) {
        await page.goto(url)
        await page.waitForLoadState('networkidle')
        expect(await hasHorizontalOverflow(page), `${url} scrolls sideways at ${vp.width}px`).toBe(false)
      }
    })
  }
})

test.describe('team leader screens fit every screen', () => {
  for (const vp of WIDTHS.filter((w) => [360, 768, 1280].includes(w.width))) {
    test(`all tabs at ${vp.width}px (${vp.name})`, async ({ page }) => {
      test.setTimeout(120_000)
      await loginAsTeamLeader(page)
      await page.setViewportSize(vp)
      for (const tab of TL_TABS) {
        await page.goto(`/?tab=${tab}`)
        await page.waitForLoadState('networkidle')
        await page.waitForTimeout(500)
        expect(await hasHorizontalOverflow(page), `${tab} scrolls sideways at ${vp.width}px`).toBe(false)
      }
    })
  }
})

test('on a phone the dashboard shows stat cards two per row', async ({ page }) => {
  await loginAsTeamLeader(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?tab=earnings')
  const cards = page.locator('main .lg-rise').filter({ hasText: /Total Earned|Avg per Hour/ })
  await expect(cards.first()).toBeVisible()
  const [a, b] = await Promise.all([cards.nth(0).boundingBox(), cards.nth(1).boundingBox()])
  expect(Math.abs(a.y - b.y)).toBeLessThan(4) // same row
})

test('on a phone the filter tabs all fit without scrolling', async ({ page }) => {
  await loginAsTeamLeader(page)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?tab=available')
  const tabs = page.getByRole('tablist').filter({ hasText: 'Needs reply' })
  await expect(tabs).toBeVisible()
  const fits = await tabs.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
  expect(fits).toBe(true)
})

test('tablet header uses the menu so links do not crush the logo', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Toggle menu' })).toBeVisible()
  await expect(page.locator('header nav')).toBeHidden()
  await page.getByRole('button', { name: 'Toggle menu' }).click()
  await expect(page.locator('header').getByRole('link', { name: 'How it works' })).toBeVisible()

  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(page.locator('header nav').getByRole('link', { name: 'How it works' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Toggle menu' })).toBeHidden()
})

test('landing footer shows the Financify brand, new tagline and 3D icons', async ({ page }) => {
  await page.goto('/')
  // no scrolling needed: these checks read the page, and the landing page may re-render once after load
  const footer = page.locator('footer')
  await expect(footer.locator('.footer-wordmark')).toHaveText('Financify')
  await expect(footer).toContainText('Every shift counted.')
  await expect(footer).not.toContainText('Spendwise')
  // icon tiles are drawn in the page (no external emoji images)
  await expect(footer.locator('img[src*="fluentui-emoji"]')).toHaveCount(0)
  expect(await footer.locator('.landing-float svg').count()).toBeGreaterThanOrEqual(7)
})
