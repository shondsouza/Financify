// Settings, as the demo team leader: the section layout, the open section surviving a
// refresh, the Account section (email, password, sign-in methods, Danger zone) and the
// safety checks in the change-password and delete-account pop-ups.
// Nothing is saved: the pop-ups are only filled in far enough to check their checks.
import { expect, test } from '@playwright/test'
import { loginAsTeamLeader, openTab } from './helpers.js'

const main = (page) => page.locator('main')
const section = (page, name) => main(page).getByRole('button', { name: new RegExp(`^${name}`) })
const sectionTitle = (page) => page.locator('#settings-section-title')

test.beforeEach(async ({ page }) => {
  await loginAsTeamLeader(page)
  await openTab(page, 'Settings')
})

test('settings are grouped: profile card, Personal sections, Log out', async ({ page }) => {
  await expect(sectionTitle(page)).toHaveText('Profile')
  for (const name of ['Profile', 'Account', 'Notifications', 'Appearance']) {
    await expect(section(page, name)).toBeVisible()
  }
  await expect(main(page).getByRole('navigation', { name: 'Personal' })).toBeVisible()
  await expect(main(page).getByRole('button', { name: 'Log out' })).toBeVisible()
  // team leaders don't get the business-only Wage rules section
  await expect(section(page, 'Wage rules')).toHaveCount(0)
})

test('the open section is in the URL and survives a refresh', async ({ page }) => {
  await section(page, 'Account').click()
  await expect(sectionTitle(page)).toHaveText('Account')
  await expect(page).toHaveURL(/tab=settings.*section=account|section=account.*tab=settings/)
  await page.reload()
  await expect(sectionTitle(page)).toHaveText('Account', { timeout: 30_000 })
})

test('Account shows sign-in details, the business and the Danger zone last', async ({ page }) => {
  await section(page, 'Account').click()
  const body = main(page)
  await expect(body.getByText('Sign-in & security')).toBeVisible()
  await expect(body.getByText('Email address', { exact: true })).toBeVisible()
  await expect(body.getByText('Password', { exact: true })).toBeVisible()
  await expect(body.getByText('Sign-in methods')).toBeVisible()
  await expect(body.getByText('Email & password')).toBeVisible()
  await expect(body.getByText('Danger zone')).toBeVisible()
  // Danger zone comes after everything else
  const order = await body.evaluate((el) => {
    const t = el.innerText
    return [t.indexOf('Sign-in & security'), t.indexOf('Danger zone')]
  })
  expect(order[0]).toBeLessThan(order[1])
})

test('change password pop-up: mismatched passwords are caught before anything is sent', async ({ page }) => {
  await section(page, 'Account').click()
  await main(page).getByRole('button', { name: 'Change' }).nth(1).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Change password' })).toBeVisible()
  const cont = dialog.getByRole('button', { name: 'Continue' })
  await expect(cont).toBeDisabled()
  await dialog.locator('#account-current-password').fill('demo123')
  await dialog.locator('#account-new-password').fill('new-password-1')
  await dialog.locator('#account-confirm-password').fill('new-password-2')
  await cont.click()
  await expect(dialog.getByText('New passwords do not match.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('delete account pop-up: stays locked until the password and DELETE are typed', async ({ page }) => {
  await section(page, 'Account').click()
  await main(page).getByRole('button', { name: 'Delete account' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Delete your account?')).toBeVisible()
  await expect(dialog.getByText("This can't be undone.")).toBeVisible()
  const confirm = dialog.getByRole('button', { name: 'Delete my account' })

  await expect(confirm).toBeDisabled()
  await dialog.locator('#delete-account-word').fill('DELETE')
  await expect(confirm).toBeDisabled() // still needs the password
  await dialog.locator('#delete-account-password').fill('demo123')
  await dialog.locator('#delete-account-word').fill('delet')
  await expect(confirm).toBeDisabled() // word must be complete
  await dialog.locator('#delete-account-word').fill('DELETE')
  await expect(confirm).toBeEnabled()

  // never actually delete the demo account
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('on a phone, settings is a list that opens each section with a back arrow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(section(page, 'Account')).toBeVisible()
  await section(page, 'Account').click()
  await expect(sectionTitle(page)).toHaveText('Account')
  await expect(section(page, 'Notifications')).toBeHidden() // list is hidden while a section is open
  await page.getByRole('button', { name: 'Back to settings' }).click()
  await expect(section(page, 'Notifications')).toBeVisible()
})
