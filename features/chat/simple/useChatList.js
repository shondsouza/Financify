"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { chatSupabase } from '../storage/supabaseClient'
import { readMarks, writeMarks } from './readMarks'

// Chat list for the sidebar: team members, their conversation with me, the last message and unread count.
export default function useChatList(currentUserId) {
  const [users, setUsers] = useState([])
  const [conversations, setConversations] = useState([]) // [{ id, user_a, user_b }]
  const [recent, setRecent] = useState([]) // recent messages across my conversations, newest first
  const [marks, setMarks] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const convIds = useRef(new Set())

  const load = useCallback(async () => {
    if (!currentUserId || !chatSupabase) return
    setError(null)
    try {
      const [usersRes, convRes] = await Promise.all([
        fetch('/api/users').then((r) => (r.ok ? r.json() : Promise.reject(new Error('Could not load team members')))),
        chatSupabase.from('simple_chat_conversations').select('id, user_a, user_b'),
      ])
      if (convRes.error) throw convRes.error
      const convs = convRes.data || []
      convIds.current = new Set(convs.map((c) => c.id))
      let msgs = []
      if (convs.length) {
        const { data, error: mErr } = await chatSupabase
          .from('simple_chat_messages')
          .select('id, conversation_id, sender_id, message, created_at')
          .in('conversation_id', convs.map((c) => c.id))
          .order('created_at', { ascending: false })
          .limit(1000)
        if (mErr) throw mErr
        msgs = data || []
      }
      setUsers((Array.isArray(usersRes) ? usersRes : []).filter((u) => u.isActive !== false))
      setConversations(convs)
      setRecent(msgs)
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [currentUserId])

  useEffect(() => {
    setMarks(readMarks())
    load()
  }, [load])

  // Live updates for the list (RLS only delivers messages from my own conversations).
  useEffect(() => {
    if (!currentUserId || !chatSupabase) return
    const channel = chatSupabase
      .channel(`chat-list-${currentUserId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'simple_chat_messages' }, (payload) => {
        const m = payload.new
        if (!convIds.current.has(m.conversation_id)) { load(); return } // someone started a new chat with me
        setRecent((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev]))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'simple_chat_messages' }, (payload) => {
        const id = payload.old?.id
        if (id) setRecent((prev) => prev.filter((x) => x.id !== id))
      })
      .subscribe()
    return () => { chatSupabase.removeChannel(channel) }
  }, [currentUserId, load])

  // Catch-up for the list (previews, unread counts, new chats) when realtime events are missed.
  const recentRef = useRef(recent)
  recentRef.current = recent
  useEffect(() => {
    if (!currentUserId || !chatSupabase) return
    const tick = async () => {
      if (document.visibilityState !== 'visible') return
      const { data: convs } = await chatSupabase.from('simple_chat_conversations').select('id')
      if (convs && convs.some((c) => !convIds.current.has(c.id))) { load(); return }
      const ids = [...convIds.current]
      if (!ids.length) return
      const newest = recentRef.current[0]?.created_at
      let q = chatSupabase
        .from('simple_chat_messages')
        .select('id, conversation_id, sender_id, message, created_at')
        .in('conversation_id', ids)
        .order('created_at', { ascending: false })
        .limit(200)
      if (newest) q = q.gt('created_at', newest)
      const { data } = await q
      if (data?.length) {
        setRecent((prev) => {
          const have = new Set(prev.map((m) => m.id))
          const fresh = data.filter((m) => !have.has(m.id))
          return fresh.length ? [...fresh, ...prev] : prev
        })
      }
    }
    const id = setInterval(tick, 8000)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [currentUserId, load])

  // Called by the open conversation so the list reflects my own sends/deletes instantly.
  const noteMessage = useCallback((m) => {
    if (!convIds.current.has(m.conversation_id)) {
      convIds.current.add(m.conversation_id)
      load()
    }
    setRecent((prev) => (prev.some((x) => x.id === m.id) ? prev : [m, ...prev]))
  }, [load])
  const noteDeleted = useCallback((id) => setRecent((prev) => prev.filter((x) => x.id !== id)), [])

  const markRead = useCallback((conversationId, at) => {
    if (!conversationId || !at) return
    const stored = readMarks()
    if (stored[conversationId] && stored[conversationId] >= at) return
    const next = { ...stored, [conversationId]: at }
    writeMarks(next)
    setMarks(next)
  }, [])

  const chats = useMemo(() => {
    const convByPeer = new Map()
    for (const c of conversations) convByPeer.set(c.user_a === currentUserId ? c.user_b : c.user_a, c)
    const byConv = new Map()
    for (const m of recent) {
      const entry = byConv.get(m.conversation_id) || { last: null, unread: 0 }
      if (!entry.last) entry.last = m // recent is newest first
      if (m.sender_id !== currentUserId && (!marks[m.conversation_id] || m.created_at > marks[m.conversation_id])) entry.unread += 1
      byConv.set(m.conversation_id, entry)
    }
    return users
      .filter((u) => u.id !== currentUserId)
      .map((u) => {
        const conv = convByPeer.get(u.id)
        const info = conv ? byConv.get(conv.id) : null
        return { user: u, conversationId: conv?.id || null, last: info?.last || null, unread: info?.unread || 0 }
      })
      .sort((a, b) => {
        if (a.last && b.last) return b.last.created_at.localeCompare(a.last.created_at)
        if (a.last) return -1
        if (b.last) return 1
        return (a.user.name || '').localeCompare(b.user.name || '')
      })
  }, [users, conversations, recent, marks, currentUserId])

  const me = useMemo(() => users.find((u) => u.id === currentUserId) || null, [users, currentUserId])

  return { chats, me, marks, loading, error, reload: load, markRead, noteMessage, noteDeleted }
}
