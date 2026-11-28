import { chatSupabase } from '../storage/supabaseClient'

// Simple chat storage - no encryption. Row-level security limits everything to the
// signed-in user's own conversations in the active business.
export async function getOrCreateConversation(userId1, userId2) {
  // Deterministic order so both people land on the same row
  const [a, b] = userId1 < userId2 ? [userId1, userId2] : [userId2, userId1]

  const { data: existing } = await chatSupabase
    .from('simple_chat_conversations')
    .select('*')
    .eq('user_a', a)
    .eq('user_b', b)
    .maybeSingle()
  if (existing) return { data: existing }

  const { data, error } = await chatSupabase
    .from('simple_chat_conversations')
    .upsert({ user_a: a, user_b: b }, { onConflict: 'user_a,user_b' })
    .select()
    .single()
  return { data, error }
}

export async function getMessages(conversationId, limit = 100) {
  // Newest N, returned oldest-first for display
  const { data, error } = await chatSupabase
    .from('simple_chat_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(limit)
  return { data: (data || []).reverse(), error }
}

// Messages newer than `sinceIso` (catch-up when realtime events are missed).
export async function getMessagesSince(conversationId, sinceIso) {
  let query = chatSupabase
    .from('simple_chat_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(200)
  if (sinceIso) query = query.gt('created_at', sinceIso)
  const { data, error } = await query
  return { data: data || [], error }
}

export async function sendMessage(conversationId, senderId, message) {
  const { data, error } = await chatSupabase
    .from('simple_chat_messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, message })
    .select()
    .single()
  return { data, error }
}

export async function deleteMessage(messageId) {
  const { error } = await chatSupabase
    .from('simple_chat_messages')
    .delete()
    .eq('id', messageId)
  return { error }
}
