"use client"
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle, ArrowDown, ArrowLeft, Check, ChevronDown, Clock, Copy, Loader2, MessageSquare,
  Phone, RotateCw, Search, SendHorizontal, Trash2, X,
} from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import useSimpleChat from './useSimpleChat'
import useChatList from './useChatList'

/* ---------- helpers ---------- */

const AVATAR_COLORS = [
  'from-rose-400 to-rose-600', 'from-orange-400 to-orange-600', 'from-amber-400 to-amber-600',
  'from-emerald-400 to-emerald-600', 'from-teal-400 to-cyan-600', 'from-sky-400 to-blue-600',
  'from-indigo-400 to-indigo-600', 'from-violet-400 to-purple-600', 'from-pink-400 to-fuchsia-600',
]
function colorFor(key = '') {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}
function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] || '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}
const roleLabel = (role) => (role === 'admin' ? 'Admin' : role === 'team_leader' ? 'Team leader' : role ? role.replace(/_/g, ' ') : 'Member')

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
function dayDiff(iso) {
  return Math.round((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86400000)
}
const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
function listTime(iso) {
  const diff = dayDiff(iso)
  if (diff === 0) return timeOf(iso)
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return new Date(iso).toLocaleDateString([], { weekday: 'short' })
  return new Date(iso).toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' })
}
function dayLabel(iso) {
  const diff = dayDiff(iso)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  const d = new Date(iso)
  return d.toLocaleDateString([], { weekday: diff < 7 ? 'long' : undefined, day: 'numeric', month: 'long', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined })
}

// Turn URLs into links and highlight the search term.
const URL_RE = /(https?:\/\/[^\s]+|www\.[^\s]+)/g
function RichText({ text, highlight, own }) {
  const mark = (s, key) => {
    if (!highlight) return <Fragment key={key}>{s}</Fragment>
    const q = highlight.toLowerCase()
    const out = []
    let i = 0
    let idx
    const lower = s.toLowerCase()
    while ((idx = lower.indexOf(q, i)) !== -1) {
      if (idx > i) out.push(s.slice(i, idx))
      out.push(<mark key={`${key}-${idx}`} className="rounded bg-amber-300/80 px-0.5 text-slate-900">{s.slice(idx, idx + q.length)}</mark>)
      i = idx + q.length
    }
    out.push(s.slice(i))
    return <Fragment key={key}>{out}</Fragment>
  }
  // split() with a capture group puts the URLs at odd indexes
  return text.split(URL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a
        key={i}
        href={part.startsWith('http') ? part : `https://${part}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={cn('break-all underline underline-offset-2', own ? 'text-white' : 'text-brand')}
      >
        {mark(part, i)}
      </a>
    ) : mark(part, i)
  )
}

function Avatar({ user, size = 48, className }) {
  return (
    <div
      className={cn('grid shrink-0 select-none place-items-center rounded-full bg-gradient-to-br font-semibold text-white', colorFor(user?.id || user?.name), className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(user?.name)}
    </div>
  )
}

function IconButton({ label, className, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50', className)}
      {...props}
    >
      {children}
    </button>
  )
}

/* ---------- chat list (left pane) ---------- */

function ChatList({ chats, loading, error, onRetry, selectedId, onSelect, currentUserId }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all') // all | unread
  const unreadChats = chats.filter((c) => c.unread > 0).length

  const shown = chats.filter((c) => {
    if (filter === 'unread' && !c.unread) return false
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return (c.user.name || '').toLowerCase().includes(q) || (c.user.email || '').toLowerCase().includes(q) || (c.last?.message || '').toLowerCase().includes(q)
  })
  const active = shown.filter((c) => c.last)
  const others = shown.filter((c) => !c.last)

  const row = (c) => {
    const selected = c.user.id === selectedId
    const mine = c.last?.sender_id === currentUserId
    return (
      <li key={c.user.id}>
        <button
          type="button"
          onClick={() => onSelect(c.user)}
          aria-current={selected ? 'true' : undefined}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50',
            selected ? 'bg-brand text-white' : 'hover:bg-muted/70'
          )}
        >
          <Avatar user={c.user} size={50} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{c.user.name}</span>
              {c.last && (
                <span className={cn('flex shrink-0 items-center gap-0.5 text-xs', selected ? 'text-white/80' : c.unread ? 'font-medium text-brand' : 'text-muted-foreground')}>
                  {mine && <Check className="h-3.5 w-3.5" />}
                  {listTime(c.last.created_at)}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className={cn('min-w-0 flex-1 truncate text-[13.5px]', selected ? 'text-white/85' : 'text-muted-foreground')}>
                {c.last ? (
                  <>
                    {mine && <span className={selected ? 'text-white' : 'text-foreground/80'}>You: </span>}
                    {c.last.message}
                  </>
                ) : (
                  roleLabel(c.user.role)
                )}
              </span>
              {c.unread > 0 && (
                <span className={cn('grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1.5 text-[11px] font-bold', selected ? 'bg-white text-brand' : 'bg-brand text-white')}>
                  {c.unread > 99 ? '99+' : c.unread}
                </span>
              )}
            </div>
          </div>
        </button>
      </li>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 px-4 pb-2 pt-4">
        <h2 className="text-xl font-bold tracking-tight">Chats</h2>
        <label className="flex h-10 items-center gap-2 rounded-full bg-muted px-3.5 text-muted-foreground transition focus-within:bg-card focus-within:ring-2 focus-within:ring-brand/40">
          <Search className="h-4 w-4 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search chats"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="rounded-full p-0.5 hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <div className="flex gap-1.5" role="tablist" aria-label="Filter chats">
          {[{ id: 'all', label: 'All' }, { id: 'unread', label: 'Unread', count: unreadChats }].map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                'flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition',
                filter === f.id ? 'bg-brand/15 text-brand' : 'text-muted-foreground hover:bg-muted'
              )}
            >
              {f.label}
              {!!f.count && <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{f.count}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 lg-scroll">
        {loading ? (
          <ul className="space-y-1 px-1 pt-1" aria-label="Loading chats">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 px-1.5 py-2">
                <div className="h-[50px] w-[50px] animate-pulse rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/5 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
                </div>
              </li>
            ))}
          </ul>
        ) : error ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            <AlertCircle className="mx-auto mb-2 h-6 w-6 text-rose-500" />
            Couldn't load chats.
            <button type="button" onClick={onRetry} className="mt-2 block w-full font-medium text-brand hover:underline">Try again</button>
          </div>
        ) : shown.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-muted-foreground">
            <MessageSquare className="mx-auto mb-2 h-7 w-7 opacity-40" />
            {query ? `No results for “${query}”` : filter === 'unread' ? 'No unread chats' : 'No team members to chat with yet'}
          </div>
        ) : (
          <>
            {active.length > 0 && <ul className="space-y-0.5">{active.map(row)}</ul>}
            {others.length > 0 && (
              <>
                <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {active.length ? 'Start a new chat' : 'Your team'}
                </p>
                <ul className="space-y-0.5">{others.map(row)}</ul>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- message bubble ---------- */

function Bubble({ m, own, groupedWithNext, groupedWithPrev, highlight, onMenu, onRetry, onDiscard }) {
  const press = useRef(null)
  const startPress = (e) => {
    const t = e.touches?.[0]
    if (!t) return
    press.current = setTimeout(() => onMenu(m, { x: t.clientX, y: t.clientY }), 450)
  }
  const cancelPress = () => clearTimeout(press.current)

  return (
    <div className={cn('flex px-2 sm:px-4', own ? 'justify-end' : 'justify-start', groupedWithPrev ? 'mt-0.5' : 'mt-2')}>
      <div className={cn('flex max-w-[85%] flex-col sm:max-w-[min(72%,560px)]', own ? 'items-end' : 'items-start')}>
        <div
          onContextMenu={(e) => { e.preventDefault(); onMenu(m, { x: e.clientX, y: e.clientY }) }}
          onTouchStart={startPress}
          onTouchEnd={cancelPress}
          onTouchMove={cancelPress}
          className={cn(
            'group relative rounded-[18px] px-3 pb-1.5 pt-1.5 shadow-[0_1px_1px_rgba(0,0,0,0.08)]',
            own ? 'bg-brand text-white' : 'bg-card text-foreground dark:bg-secondary',
            !groupedWithNext && (own ? 'rounded-br-[6px]' : 'rounded-bl-[6px]'),
            m.status === 'failed' && 'opacity-80'
          )}
        >
          <p className="whitespace-pre-wrap break-words text-[14.5px] leading-[1.35]">
            <RichText text={m.message} highlight={highlight} own={own} />
            {/* room for the time stamp, like Telegram/WhatsApp */}
            <span className="inline-block w-[62px]" aria-hidden="true" />
          </p>
          <span className={cn('absolute bottom-1 right-2.5 flex select-none items-center gap-0.5 text-[11px] leading-none', own ? 'text-white/75' : 'text-muted-foreground')}>
            {timeOf(m.created_at)}
            {own && (m.status === 'pending' ? <Clock className="h-3 w-3" aria-label="Sending" /> : m.status === 'failed' ? <AlertCircle className="h-3 w-3" aria-label="Not sent" /> : <Check className="h-3.5 w-3.5" aria-label="Sent" />)}
          </span>
          {!m.status && (
            <button
              type="button"
              onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onMenu(m, { x: r.right, y: r.bottom }) }}
              aria-label="Message options"
              className={cn(
                'absolute top-1/2 hidden h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-card text-muted-foreground opacity-0 shadow ring-1 ring-border transition hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100 sm:grid',
                own ? '-left-9' : '-right-9'
              )}
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          )}
        </div>
        {m.status === 'failed' && (
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="font-medium text-rose-600 dark:text-rose-400">Not sent</span>
            <button type="button" onClick={() => onRetry(m)} className="flex items-center gap-1 font-medium text-brand hover:underline"><RotateCw className="h-3 w-3" />Retry</button>
            <button type="button" onClick={() => onDiscard(m.id)} className="text-muted-foreground hover:underline">Remove</button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- context menu ---------- */

function MessageMenu({ menu, own, onClose, onCopy, onDelete }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ left: menu.x, top: menu.y })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    setPos({
      left: Math.max(8, Math.min(menu.x, window.innerWidth - width - 8)),
      top: Math.max(8, Math.min(menu.y, window.innerHeight - height - 8)),
    })
  }, [menu.x, menu.y])
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    window.addEventListener('resize', onClose)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('resize', onClose) }
  }, [onClose])

  const item = 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-muted focus-visible:bg-muted focus-visible:outline-none'
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose() }} />
      <div
        ref={ref}
        role="menu"
        style={pos}
        className="fixed z-50 min-w-[180px] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-xl animate-in fade-in-0 zoom-in-95"
      >
        <button type="button" role="menuitem" autoFocus className={item} onClick={onCopy}><Copy className="h-4 w-4 text-muted-foreground" />Copy text</button>
        {own && (
          <button type="button" role="menuitem" className={cn(item, 'text-rose-600 dark:text-rose-400')} onClick={onDelete}><Trash2 className="h-4 w-4" />Delete</button>
        )}
      </div>
    </>
  )
}

/* ---------- conversation (right pane) ---------- */

function Conversation({ peer, currentUserId, lastReadAt, onBack, list }) {
  const { loading, error, conversation, messages, sendMessage, retry, discard, deleteMessage, refresh } = useSimpleChat(
    currentUserId, peer.id, { onMessage: list.noteMessage, onDeleted: list.noteDeleted }
  )
  const [input, setInput] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [menu, setMenu] = useState(null) // { m, x, y }
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [flash, setFlash] = useState('')
  const [atBottom, setAtBottom] = useState(true)
  const [newBelow, setNewBelow] = useState(0)
  const scroller = useRef(null)
  const textarea = useRef(null)
  const prevCount = useRef(0)
  const unreadFrom = useRef(lastReadAt) // fixed for this visit, so the "Unread" divider doesn't jump

  const q = search.trim()
  const visible = useMemo(
    () => (q ? messages.filter((m) => m.message.toLowerCase().includes(q.toLowerCase())) : messages),
    [messages, q]
  )

  const scrollToBottom = useCallback((smooth) => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
  }, [])

  // Keep pinned to the bottom like a messenger; otherwise count what arrived below.
  useLayoutEffect(() => {
    const added = messages.length - prevCount.current
    const last = messages[messages.length - 1]
    if (prevCount.current === 0 || (added > 0 && (atBottom || last?.sender_id === currentUserId))) {
      scrollToBottom(prevCount.current !== 0)
      setNewBelow(0)
    } else if (added > 0) {
      setNewBelow((n) => n + added)
    }
    prevCount.current = messages.length
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages])

  // Mark as read while the chat is open and scrolled to the newest message.
  const { markRead, noteMessage } = list
  useEffect(() => {
    const last = messages[messages.length - 1]
    if (conversation?.id && last && atBottom && !last.status) markRead(conversation.id, last.created_at)
  }, [messages, atBottom, conversation?.id, markRead])

  // Keep the chat list preview in step with what arrives here.
  useEffect(() => {
    const last = messages[messages.length - 1]
    if (last && !last.status) noteMessage(last)
  }, [messages, noteMessage])

  useEffect(() => {
    if (!searchOpen) textarea.current?.focus({ preventScroll: true })
  }, [peer.id, searchOpen])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(''), 1600)
    return () => clearTimeout(t)
  }, [flash])

  const onScroll = () => {
    const el = scroller.current
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    setAtBottom(bottom)
    if (bottom) setNewBelow(0)
  }

  const autosize = () => {
    const el = textarea.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }

  // Messages sent while the conversation is still opening wait here and go out once it's ready.
  const [queued, setQueued] = useState([])
  useEffect(() => {
    if (!conversation || !queued.length) return
    queued.forEach((t) => sendMessage(t))
    setQueued([])
  }, [conversation, queued, sendMessage])

  const submit = (e) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text) return
    if (conversation) sendMessage(text)
    else setQueued((q) => [...q, text])
    setInput('')
    requestAnimationFrame(() => { autosize(); textarea.current?.focus() })
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() }
    if (e.key === 'Escape' && onBack) onBack()
  }

  const copy = async () => {
    const text = menu?.m.message || ''
    setMenu(null)
    try { await navigator.clipboard.writeText(text); setFlash('Copied') } catch { setFlash('Could not copy') }
  }

  const doDelete = async () => {
    setDeleting(true)
    const ok = await deleteMessage(confirmDelete.id)
    setDeleting(false)
    setConfirmDelete(null)
    if (!ok) setFlash('Could not delete')
  }

  const firstUnreadId = useMemo(() => {
    if (!unreadFrom.current) return null
    return messages.find((m) => m.sender_id !== currentUserId && !m.status && m.created_at > unreadFrom.current)?.id || null
  }, [messages, currentUserId])

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card/95 px-2 backdrop-blur sm:px-3">
        {searchOpen ? (
          <>
            <IconButton label="Close search" onClick={() => { setSearchOpen(false); setSearch('') }}><ArrowLeft className="h-5 w-5" /></IconButton>
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-3.5">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && (setSearchOpen(false), setSearch(''))}
                placeholder={`Search in chat with ${peer.name}`}
                aria-label="Search messages"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </label>
            {q && <span className="shrink-0 px-2 text-xs text-muted-foreground">{visible.length} found</span>}
          </>
        ) : (
          <>
            {onBack && <IconButton label="Back to chats" onClick={onBack} className="md:hidden"><ArrowLeft className="h-5 w-5" /></IconButton>}
            <Avatar user={peer} size={42} className="ml-1" />
            <div className="min-w-0 flex-1 pl-1.5">
              <p className="truncate text-[15px] font-semibold leading-tight">{peer.name}</p>
              <p className="truncate text-[13px] text-muted-foreground">{roleLabel(peer.role)}{peer.email ? ` · ${peer.email}` : ''}</p>
            </div>
            <IconButton label="Search messages" onClick={() => setSearchOpen(true)}><Search className="h-5 w-5" /></IconButton>
            {peer.phone && (
              <a
                href={`tel:${peer.phone.replace(/\s+/g, '')}`}
                aria-label={`Call ${peer.name}`}
                title={`Call ${peer.phone}`}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <Phone className="h-5 w-5" />
              </a>
            )}
          </>
        )}
      </header>

      {/* Messages */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={scroller}
          onScroll={onScroll}
          className="chat-wallpaper h-full overflow-y-auto overscroll-contain pb-3 lg-scroll"
          role="log"
          aria-live="polite"
          aria-label={`Messages with ${peer.name}`}
        >
          {loading ? (
            <div className="grid h-full place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : error && !messages.length ? (
            <div className="grid h-full place-items-center p-6">
              <div className="rounded-2xl bg-card/90 px-6 py-5 text-center text-sm shadow-sm backdrop-blur">
                <AlertCircle className="mx-auto mb-2 h-6 w-6 text-rose-500" />
                Couldn't open this chat.
                <button type="button" onClick={refresh} className="mt-2 block w-full font-medium text-brand hover:underline">Try again</button>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="grid h-full place-items-center p-6">
              <div className="max-w-[260px] rounded-3xl bg-card/90 px-6 py-6 text-center shadow-sm backdrop-blur">
                <p className="font-semibold">No messages here yet</p>
                <p className="mt-1 text-sm text-muted-foreground">Send a message or tap the greeting below.</p>
                <button
                  type="button"
                  onClick={() => sendMessage('Hi! 👋')}
                  disabled={!conversation}
                  className="mt-4 text-5xl transition hover:scale-110 active:scale-95 disabled:opacity-50"
                  aria-label="Send a hello"
                >
                  👋
                </button>
              </div>
            </div>
          ) : q && visible.length === 0 ? (
            <div className="grid h-full place-items-center p-6">
              <span className="rounded-full bg-slate-900/40 px-3 py-1 text-sm text-white backdrop-blur dark:bg-white/10">No messages match “{q}”</span>
            </div>
          ) : (
            visible.map((m, i) => {
              const prev = visible[i - 1]
              const next = visible[i + 1]
              const newDay = !prev || startOfDay(new Date(prev.created_at)) !== startOfDay(new Date(m.created_at))
              const sameAs = (o) => o && o.sender_id === m.sender_id && Math.abs(new Date(o.created_at) - new Date(m.created_at)) < 5 * 60 * 1000
              const nextNewDay = next && startOfDay(new Date(next.created_at)) !== startOfDay(new Date(m.created_at))
              const own = m.sender_id === currentUserId
              return (
                <Fragment key={m.id}>
                  {newDay && (
                    <div className="sticky top-2 z-10 flex justify-center py-2">
                      <span className="rounded-full bg-slate-900/35 px-3 py-1 text-xs font-medium text-white backdrop-blur-md dark:bg-white/10">{dayLabel(m.created_at)}</span>
                    </div>
                  )}
                  {!q && m.id === firstUnreadId && (
                    <div className="my-2 bg-card/70 py-1 text-center text-xs font-medium text-brand backdrop-blur">Unread messages</div>
                  )}
                  <Bubble
                    m={m}
                    own={own}
                    groupedWithPrev={!newDay && sameAs(prev)}
                    groupedWithNext={!nextNewDay && sameAs(next)}
                    highlight={q}
                    onMenu={(msg, at) => setMenu({ m: msg, ...at })}
                    onRetry={retry}
                    onDiscard={discard}
                  />
                </Fragment>
              )
            })
          )}
        </div>

        {flash && (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
            <span className="rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-white shadow-lg">{flash}</span>
          </div>
        )}

        {!atBottom && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            aria-label={newBelow ? `${newBelow} new messages, scroll down` : 'Scroll to newest message'}
            className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-card text-muted-foreground shadow-lg ring-1 ring-border transition hover:text-foreground"
          >
            <ArrowDown className="h-5 w-5" />
            {newBelow > 0 && (
              <span className="absolute -top-1.5 left-1/2 grid h-5 min-w-5 -translate-x-1/2 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">{newBelow}</span>
            )}
          </button>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={submit} className="flex shrink-0 items-end gap-2 border-t border-border bg-card px-2 py-2 sm:px-3">
        <div className="flex min-h-[44px] min-w-0 flex-1 items-center rounded-[22px] bg-muted px-4 transition focus-within:ring-1 focus-within:ring-brand/30">
          <textarea
            ref={textarea}
            rows={1}
            value={input}
            onChange={(e) => { setInput(e.target.value); autosize() }}
            onKeyDown={onKeyDown}
            placeholder="Message"
            aria-label={`Message ${peer.name}`}
            className="max-h-40 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 outline-none placeholder:text-muted-foreground lg-scroll"
          />
        </div>
        <button
          type="submit"
          disabled={!input.trim()}
          aria-label="Send message"
          title="Send (Enter) · New line (Shift+Enter)"
          className={cn(
            'grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-white shadow-md transition',
            'hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none'
          )}
        >
          <SendHorizontal className="h-5 w-5" />
        </button>
      </form>

      {menu && (
        <MessageMenu
          menu={menu}
          own={menu.m.sender_id === currentUserId}
          onClose={() => setMenu(null)}
          onCopy={copy}
          onDelete={() => { setConfirmDelete(menu.m); setMenu(null) }}
        />
      )}

      <Dialog open={!!confirmDelete} onOpenChange={(o) => !o && !deleting && setConfirmDelete(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete message?</DialogTitle>
            <DialogDescription>It will be deleted for everyone in this chat. This can't be undone.</DialogDescription>
          </DialogHeader>
          {confirmDelete && (
            <p className="line-clamp-3 rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">{confirmDelete.message}</p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" disabled={deleting} onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button variant="destructive" disabled={deleting} onClick={doDelete}>
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ---------- page ---------- */

export default function FullPageChat({ currentUserId }) {
  const list = useChatList(currentUserId)
  const [peer, setPeer] = useState(null)

  // Keep the open chat's details fresh after the list reloads.
  const current = peer ? (list.chats.find((c) => c.user.id === peer.id) || { user: peer, conversationId: null }) : null

  if (!currentUserId) {
    return <div className="grid h-full place-items-center text-sm text-muted-foreground">Sign in to use chat.</div>
  }

  return (
    <div className="flex h-full min-h-0 overflow-hidden bg-card">
      <aside
        className={cn(
          'h-full min-h-0 w-full shrink-0 border-r border-border bg-card md:w-[340px] lg:w-[360px]',
          peer ? 'hidden md:block' : 'block'
        )}
        aria-label="Chats"
      >
        <ChatList
          chats={list.chats}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          selectedId={peer?.id}
          onSelect={setPeer}
          currentUserId={currentUserId}
        />
      </aside>

      <section className={cn('min-w-0 flex-1', peer ? 'block' : 'hidden md:block')}>
        {current ? (
          <Conversation
            key={current.user.id}
            peer={current.user}
            currentUserId={currentUserId}
            lastReadAt={current.conversationId ? list.marks[current.conversationId] || null : null}
            onBack={() => setPeer(null)}
            list={list}
          />
        ) : (
          <div className="chat-wallpaper grid h-full place-items-center">
            <span className="rounded-full bg-slate-900/35 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-md dark:bg-white/10">
              Select a chat to start messaging
            </span>
          </div>
        )}
      </section>
    </div>
  )
}
