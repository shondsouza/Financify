// Chat rules in the database (row-level security), checked with real accounts:
// the demo admin and the demo team leader (john@company.com) in the same business.
// Every message here starts with TEST-AUTO and is deleted at the end.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminSession, anon, tlSession } from '../helpers/env.js'

const TAG = `TEST-AUTO chat ${Date.now()}`
let admin, tl, conv

beforeAll(async () => {
  admin = await adminSession()
  tl = await tlSession()
  admin.profileId = admin.profileId || 'admin-1'
  // the app keeps one conversation per pair, ids in sorted order
  const [a, b] = [admin.profileId, tl.profileId].sort()
  const found = await admin.db.from('simple_chat_conversations').select('*').eq('user_a', a).eq('user_b', b).maybeSingle()
  conv = found.data
  if (!conv) {
    const created = await admin.db.from('simple_chat_conversations').upsert({ user_a: a, user_b: b }, { onConflict: 'user_a,user_b' }).select().single()
    conv = created.data
  }
})

afterAll(async () => {
  await admin?.db.from('simple_chat_messages').delete().like('message', 'TEST-AUTO chat%')
  await tl?.db.from('simple_chat_messages').delete().like('message', 'TEST-AUTO chat%')
})

describe('chat between admin and team leader', () => {
  it('both people can open their shared conversation', async () => {
    expect(conv?.id).toBeTruthy()
    const { data, error } = await tl.db.from('simple_chat_conversations').select('id').eq('id', conv.id)
    expect(error).toBeNull()
    expect(data).toHaveLength(1)
  })

  it('a message from the admin is readable by the team leader', async () => {
    const sent = await admin.db.from('simple_chat_messages')
      .insert({ conversation_id: conv.id, sender_id: admin.profileId, message: `${TAG} hello` }).select().single()
    expect(sent.error).toBeNull()
    const { data, error } = await tl.db.from('simple_chat_messages').select('id, message').eq('id', sent.data.id)
    expect(error).toBeNull()
    expect(data[0]?.message).toBe(`${TAG} hello`)
  })

  it('nobody can send a message pretending to be someone else', async () => {
    const { error } = await tl.db.from('simple_chat_messages')
      .insert({ conversation_id: conv.id, sender_id: admin.profileId, message: `${TAG} spoof` })
    expect(error).toBeTruthy()
  })

  it("the team leader cannot delete the admin's message", async () => {
    const { data: msg } = await admin.db.from('simple_chat_messages')
      .insert({ conversation_id: conv.id, sender_id: admin.profileId, message: `${TAG} keep` }).select().single()
    await tl.db.from('simple_chat_messages').delete().eq('id', msg.id)
    const { data } = await admin.db.from('simple_chat_messages').select('id').eq('id', msg.id)
    expect(data).toHaveLength(1)
  })

  it('people can delete their own messages', async () => {
    const { data: msg } = await tl.db.from('simple_chat_messages')
      .insert({ conversation_id: conv.id, sender_id: tl.profileId, message: `${TAG} mine` }).select().single()
    const { error } = await tl.db.from('simple_chat_messages').delete().eq('id', msg.id)
    expect(error).toBeNull()
    const { data } = await admin.db.from('simple_chat_messages').select('id').eq('id', msg.id)
    expect(data).toHaveLength(0)
  })

  it('signed-out visitors see no conversations or messages', async () => {
    const c = anon()
    const convs = await c.from('simple_chat_conversations').select('id').limit(5)
    const msgs = await c.from('simple_chat_messages').select('id').limit(5)
    expect(convs.data || []).toHaveLength(0)
    expect(msgs.data || []).toHaveLength(0)
  })
})
