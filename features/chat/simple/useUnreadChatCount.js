"use client"
import { useCallback, useEffect, useState } from 'react'
import { chatSupabase } from '../storage/supabaseClient'
import { READ_EVENT, readMarks } from './readMarks'

const POLL_MS = 8000

// "(3) Financify" in the browser tab while there are unread messages, like WhatsApp Web.
export function useUnreadTitle(count) {
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\+?\)\s*/, '')
    document.title = count > 0 ? `(${count > 99 ? '99+' : count}) ${base}` : base
  }, [count])
}

// Total unread chat messages for the signed-in user, for the sidebar badge.
// Works on every screen (not only the chat tab): realtime + a light poll + focus refresh.
export default function useUnreadChatCount(currentUserId) {
  const [count, setCount] = useState(0)

  const refresh = useCallback(async () => {
    if (!currentUserId || !chatSupabase) return
    const { data: convs, error } = await chatSupabase.from('simple_chat_conversations').select('id')
    if (error || !convs?.length) { setCount(0); return }
    const marks = readMarks()
    const { data: msgs } = await chatSupabase
      .from('simple_chat_messages')
      .select('conversation_id, created_at')
      .in('conversation_id', convs.map((c) => c.id))
      .neq('sender_id', currentUserId)
      .order('created_at', { ascending: false })
      .limit(500)
    setCount((msgs || []).filter((m) => !marks[m.conversation_id] || m.created_at > marks[m.conversation_id]).length)
  }, [currentUserId])

  useEffect(() => {
    if (!currentUserId || !chatSupabase) return
    refresh()
    const tick = () => { if (document.visibilityState === 'visible') refresh() }
    const id = setInterval(tick, POLL_MS)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener(READ_EVENT, refresh) // chat opened / read in this tab
    const onStorage = (e) => { if (e.key && e.key.includes('chat.lastRead')) refresh() } // other tabs
    window.addEventListener('storage', onStorage)
    const channel = chatSupabase
      .channel(`chat-unread-${currentUserId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'simple_chat_messages' }, () => refresh())
      .subscribe()
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener(READ_EVENT, refresh)
      window.removeEventListener('storage', onStorage)
      chatSupabase.removeChannel(channel)
    }
  }, [currentUserId, refresh])

  return count
}
