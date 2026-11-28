// Chat, as the demo team leader: the list, a live message from the admin with the
// unread badge, sending and deleting your own message, and staying on Chat after a refresh.
// Messages start with TEST-AUTO and are removed at the end.
import { expect, test } from '@playwright/test'
import { adminSession, tlSession } from '../helpers/env.js'
import { loginAsTeamLeader, openTab, sidebar } from './helpers.js'

// the sidebar Chat button is named "Chat" or "Chat 3 unread" while messages are waiting
const openChat = (page) => sidebar(page).getByRole('button', { name: /^Chat( \d+\+? unread)?$/ }).click()

const TAG = `TEST-AUTO chat e2e ${Date.now()}`

test.describe.configure({ mode: 'serial' })

test.afterAll(async () => {
  const [a, t] = await Promise.all([adminSession(), tlSession()])
  await a.db.from('simple_chat_messages').delete().like('message', 'TEST-AUTO chat e2e%')
  await t.db.from('simple_chat_messages').delete().like('message', 'TEST-AUTO chat e2e%')
})

const chatList = (page) => page.locator('aside[aria-label="Chats"]')
const openChatWith = (page, name) => chatList(page).getByRole('button').filter({ hasText: name }).first().click()
const composer = (page) => page.getByRole('textbox', { name: /^Message / })

test('chat opens straight into the list, and a conversation has a composer', async ({ page }) => {
  await loginAsTeamLeader(page)
  await openChat(page)
  await expect(page.getByRole('heading', { name: 'Chats' })).toBeVisible()
  await expect(page.getByRole('tab', { name: /^All/ })).toBeVisible()
  await openChatWith(page, 'Admin')
  await expect(composer(page)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send message' })).toBeDisabled()
})

test('a message from the admin arrives without a refresh and shows the unread badge', async ({ page }) => {
  await loginAsTeamLeader(page)
  await openTab(page, 'Dashboard')

  const admin = await adminSession()
  const tl = await tlSession()
  const [a, b] = ['admin-1', tl.profileId].sort()
  const { data: conv } = await admin.db.from('simple_chat_conversations').select('id').eq('user_a', a).eq('user_b', b).single()
  const text = `${TAG} from admin`
  const { error } = await admin.db.from('simple_chat_messages').insert({ conversation_id: conv.id, sender_id: 'admin-1', message: text })
  expect(error).toBeNull()

  // badge on the sidebar Chat item and the count in the browser tab title
  const badge = sidebar(page).getByLabel(/\d+ unread/)
  await expect(badge).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => page.title()).toMatch(/^\(\d+\+?\) /)

  // open it: the message is there and the badge clears
  await openChat(page)
  await openChatWith(page, 'Admin')
  await expect(page.getByRole('log').getByText(text)).toBeVisible()
  await expect(badge).toHaveCount(0, { timeout: 15_000 })
})

test('send a message, then delete it from the message menu', async ({ page }) => {
  await loginAsTeamLeader(page)
  await openChat(page)
  await openChatWith(page, 'Admin')

  const text = `${TAG} from leader`
  await composer(page).fill(text)
  await composer(page).press('Enter')
  const bubble = page.getByRole('log').locator('.group').filter({ hasText: text })
  await expect(bubble).toBeVisible()
  await expect(bubble.getByLabel('Sent')).toBeVisible({ timeout: 15_000 })
  await expect(composer(page)).toHaveValue('')

  // saved in the database
  const tl = await tlSession()
  await expect.poll(async () => (await tl.db.from('simple_chat_messages').select('id').eq('message', text)).data?.length).toBe(1)

  // right-click → Delete → confirm
  await bubble.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await expect(page.getByRole('dialog')).toContainText('Delete message?')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(bubble).toHaveCount(0)
  await expect.poll(async () => (await tl.db.from('simple_chat_messages').select('id').eq('message', text)).data?.length).toBe(0)
})

test('refreshing the page stays on Chat', async ({ page }) => {
  await loginAsTeamLeader(page)
  await openChat(page)
  await expect(page).toHaveURL(/[?&]tab=chat/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Chats' })).toBeVisible({ timeout: 30_000 })
})
