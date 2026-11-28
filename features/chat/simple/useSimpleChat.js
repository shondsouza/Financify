import { useCallback, useEffect, useRef, useState } from 'react'
import { getOrCreateConversation, getMessages, getMessagesSince, sendMessage, deleteMessage } from './simpleChatStorage'

const POLL_MS = 3000
import { chatSupabase } from '../storage/supabaseClient'

// One open conversation. Own messages show instantly ("pending"), then switch to the saved row.
export default function useSimpleChat(currentUserId, peerUserId, { onMessage, onDeleted } = {}) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [live, setLive] = useState('CONNECTING')
  const cbs = useRef({ onMessage, onDeleted })
  cbs.current = { onMessage, onDeleted }

  const init = useCallback(async () => {
    setMessages([])
    setConversation(null)
    setError(null)
    if (!currentUserId || !peerUserId) return
    setLoading(true)
    try {
      const { data: conv, error: convError } = await getOrCreateConversation(currentUserId, peerUserId)
      if (convError) throw convError
      setConversation(conv)
      const { data: msgs, error: msgError } = await getMessages(conv.id, 500)
      if (msgError) throw msgError
      setMessages(msgs)
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [currentUserId, peerUserId])

  useEffect(() => { init() }, [init])

  useEffect(() => {
    if (!conversation?.id || !chatSupabase) return
    const channel = chatSupabase
      .channel(`conversation-${conversation.id}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'simple_chat_messages', filter: `conversation_id=eq.${conversation.id}`,
      }, (payload) => {
        const m = payload.new
        setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'simple_chat_messages' }, (payload) => {
        const id = payload.old?.id
        if (id) setMessages((prev) => prev.filter((x) => x.id !== id))
      })
      .subscribe((status, err) => {
        setLive(status)
        if (err) console.warn('[chat] realtime', status, err.message)
      })
    return () => { chatSupabase.removeChannel(channel) }
  }, [conversation?.id])

  // Catch-up: pull anything newer than the last saved message. Runs on an interval while
  // the tab is visible and right away when the tab/window regains focus, so new messages
  // show up even if a realtime event is missed (or realtime is unavailable).
  const messagesRef = useRef(messages)
  messagesRef.current = messages
  const catchUp = useCallback(async () => {
    if (!conversation?.id) return
    const saved = messagesRef.current.filter((m) => !m.status)
    const since = saved.length ? saved[saved.length - 1].created_at : null
    const { data, error: e } = await getMessagesSince(conversation.id, since)
    if (e || !data.length) return
    setMessages((prev) => {
      const have = new Set(prev.map((m) => m.id))
      const fresh = data.filter((m) => !have.has(m.id))
      return fresh.length ? [...prev, ...fresh] : prev
    })
  }, [conversation?.id])

  useEffect(() => {
    if (!conversation?.id) return
    const tick = () => { if (document.visibilityState === 'visible') catchUp() }
    const id = setInterval(tick, POLL_MS)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('online', tick)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('online', tick)
    }
  }, [conversation?.id, catchUp])

  const send = useCallback(async (text, retryOf) => {
    const body = (text || '').trim()
    if (!body || !conversation?.id) return
    const tempId = retryOf || `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const temp = { id: tempId, conversation_id: conversation.id, sender_id: currentUserId, message: body, created_at: new Date().toISOString(), status: 'pending' }
    setMessages((prev) => (retryOf ? prev.map((m) => (m.id === retryOf ? temp : m)) : [...prev, temp]))
    const { data, error: sendError } = await sendMessage(conversation.id, currentUserId, body)
    if (sendError || !data) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m)))
      return
    }
    // Replace the placeholder; drop it if realtime already delivered the saved row.
    setMessages((prev) => (prev.some((m) => m.id === data.id)
      ? prev.filter((m) => m.id !== tempId)
      : prev.map((m) => (m.id === tempId ? data : m))))
    cbs.current.onMessage?.(data)
  }, [conversation, currentUserId])

  const retry = useCallback((msg) => send(msg.message, msg.id), [send])

  const discard = useCallback((id) => setMessages((prev) => prev.filter((m) => m.id !== id)), [])

  const remove = useCallback(async (messageId) => {
    const { error: delError } = await deleteMessage(messageId)
    if (delError) { setError(delError); return false }
    setMessages((prev) => prev.filter((m) => m.id !== messageId))
    cbs.current.onDeleted?.(messageId)
    return true
  }, [])

  return { live, loading, error, conversation, messages, sendMessage: send, retry, discard, deleteMessage: remove, refresh: init }
}
