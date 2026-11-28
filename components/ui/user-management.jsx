'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Crown, Hourglass, Loader2, Mail, MailPlus, RefreshCw, Trash2, UserCheck, Users, UserX, UserPlus } from 'lucide-react'
import { EmptyState, FieldBox, Segmented, SectionCard, StatTile, StatusPill } from './tl-kit'
import { usePlan } from './billing'
import { cleanPlanError, isPlanLimitError } from '@/lib/plans'
import { dbOperations } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'

const ROLE_LABEL = { owner: 'Owner', admin: 'Admin', team_leader: 'Team leader' }
const inviteUrl = (token) => `${typeof window !== 'undefined' ? window.location.origin : ''}/invite/${token}`
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

function CopyButton({ text, label = 'Copy link', size = 'sm', variant = 'outline' }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        } catch (e) {
          window.prompt('Copy this link:', text)
        }
      }}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </Button>
  )
}

// Team page for admins: invite people by email (one-time link), see pending
// invites, and activate/deactivate members of the current business.
export default function UserManagement() {
  const { openBilling } = usePlan()
  const [members, setMembers] = useState([])
  const [invites, setInvites] = useState([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('team_leader')
  const [inviting, setInviting] = useState(false)
  const [inviteError, setInviteError] = useState('')
  const [newLink, setNewLink] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const me = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('currentUser') || '{}') : {}

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: users }, { data: pending }] = await Promise.all([
      dbOperations.getUsers(),
      dbOperations.getPendingInvitations(),
    ])
    setMembers(users || [])
    setInvites(pending || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const sendInvite = async (e) => {
    e.preventDefault()
    setInviteError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setInviteError('Enter a valid email address')
    setInviting(true)
    const { data, error } = await dbOperations.inviteMember(email.trim(), role)
    setInviting(false)
    if (error) return setInviteError(cleanPlanError(error.message?.replace(/^.*exception:\s*/i, '')) || 'Could not add this person')
    setNewLink({ email: email.trim().toLowerCase(), url: inviteUrl(data.token) })
    setEmail('')
    load()
  }

  const toggleActive = async (member) => {
    setBusyId(member.id)
    const { error } = await dbOperations.updateUser(member.id, { isActive: !member.isActive })
    setBusyId(null)
    if (error) {
      toast({ title: 'Could not update member', description: error.message, variant: 'destructive' })
      return
    }
    toast({ title: member.isActive ? 'Member deactivated' : 'Member reactivated', description: member.name })
    load()
  }

  const reinvite = async (invite) => {
    setBusyId(invite.id)
    const { data, error } = await dbOperations.inviteMember(invite.email, invite.role)
    setBusyId(null)
    if (error) return toast({ title: 'Could not invite again', description: error.message?.replace(/^.*exception:\s*/i, ''), variant: 'destructive' })
    setNewLink({ email: invite.email, url: inviteUrl(data.token) })
    load()
  }

  const revoke = async (invite) => {
    setBusyId(invite.id)
    await dbOperations.revokeInvitation(invite.id)
    setBusyId(null)
    load()
  }

  const shareText = (url) => `You've been added to our team on Financify. Open this link (or go to ${typeof window !== 'undefined' ? window.location.origin : ''} and enter your email) to create your password: ${url}`

  const active = members.filter((m) => m.isActive).length
  const leaders = members.filter((m) => m.orgRole === 'team_leader').length

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile icon={Users} label="Members" value={members.length} />
        <StatTile icon={UserCheck} label="Active" value={active} />
        <StatTile icon={Crown} label="Team leaders" value={leaders} />
        <StatTile icon={Hourglass} label="Waiting for login" value={invites.length} />
      </div>

      {/* Invite */}
      <SectionCard
        icon={MailPlus}
        title="Add someone"
        description="They open Financify within 7 days, enter this email and create their own password. You can also send them a direct link."
      >
        <form onSubmit={sendInvite} className="flex flex-col gap-3 md:flex-row md:items-start">
          <FieldBox
            id="invite-email"
            className="flex-1"
            label="Email address"
            icon={Mail}
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setInviteError('') }}
            placeholder="teamleader@gmail.com"
            aria-invalid={!!inviteError}
            error={inviteError}
          />
          <Segmented
            className="h-[60px] items-center"
            value={role}
            onChange={setRole}
            options={[{ id: 'team_leader', label: 'Team leader' }, { id: 'admin', label: 'Admin' }]}
          />
          <Button type="submit" disabled={inviting} className="h-[60px] rounded-2xl px-6">
            {inviting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Add
          </Button>
        </form>

        {newLink && (
          <div className="mt-4 rounded-2xl border border-brand/30 bg-brand/5 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold"><Check className="h-4 w-4 text-brand" />{newLink.email} added</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Tell them to open <span className="font-medium text-foreground">{typeof window !== 'undefined' ? window.location.origin : ''}</span>, enter this email and create a password. Or send this direct link:
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <code className="flex-1 truncate rounded-xl border border-border bg-card px-3 py-2 text-xs">{newLink.url}</code>
              <div className="flex gap-2">
                <CopyButton text={newLink.url} variant="default" />
                <Button asChild size="sm" variant="outline">
                  <a href={`https://wa.me/?text=${encodeURIComponent(shareText(newLink.url))}`} target="_blank" rel="noreferrer">WhatsApp</a>
                </Button>
              </div>
            </div>
          </div>
        )}
        {inviteError && /upgrade in billing/i.test(inviteError) && (
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={openBilling}>See plans</Button>
          </div>
        )}
      </SectionCard>

      {/* Pending invites */}
      {invites.length > 0 && (
        <SectionCard icon={Hourglass} title="Waiting for first login" description="Each person chooses whether to join. Invites expire after 7 days.">
          <ul className="space-y-2.5">
            {invites.map((inv) => {
              const expired = new Date(inv.expires_at) < new Date()
              const declined = !!inv.declined_at
              return (
                <li key={inv.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border p-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><Mail className="h-4 w-4" /></span>
                  <div className="min-w-[12rem] flex-1">
                    <p className="truncate font-medium">{inv.email}</p>
                    <p className={`text-xs ${expired || declined ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted-foreground'}`}>
                      {ROLE_LABEL[inv.role]} · {declined ? `Declined ${fmt(inv.declined_at)}` : expired ? 'Expired' : `Waiting · expires ${fmt(inv.expires_at)}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {!expired && !declined && <CopyButton text={inviteUrl(inv.token)} />}
                    {(expired || declined) && (
                      <Button size="sm" variant="outline" disabled={busyId === inv.id} onClick={() => reinvite(inv)}>
                        <RefreshCw className="h-3.5 w-3.5" /> Re-invite
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" disabled={busyId === inv.id} onClick={() => revoke(inv)}
                      className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" /> Revoke
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </SectionCard>
      )}

      {/* Members */}
      <SectionCard
        icon={Users}
        title="Members"
        description={`${members.length} people in this business`}
        action={
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        }
      >
        {loading && members.length === 0 ? (
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />)}
          </div>
        ) : members.length === 0 ? (
          <EmptyState icon={Users} title="No members yet" text="Add someone above to get started." />
        ) : (
          <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {members.map((m) => {
              const isSelf = m.id === me.id
              const isOwner = m.orgRole === 'owner'
              return (
                <li key={m.id} className={`flex min-w-0 items-center gap-3 rounded-2xl border border-border p-3 ${m.isActive ? '' : 'opacity-70'}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-sm font-semibold text-blue-200">
                    {m.name?.charAt(0)?.toUpperCase() || '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-semibold">{m.name}</p>
                      {isSelf && <span className="text-xs text-muted-foreground">(you)</span>}
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${m.orgRole === 'team_leader' ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300' : 'bg-blue-500/10 text-blue-700 dark:text-blue-300'}`}>
                        {ROLE_LABEL[m.orgRole] || m.orgRole}
                      </span>
                      {!m.isActive && <StatusPill status="inactive" />}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{m.email}{m.phone ? ` · ${m.phone}` : ''}</p>
                  </div>
                  {!isSelf && !isOwner && (
                    <Button size="sm" variant="ghost" disabled={busyId === m.id} onClick={() => toggleActive(m)}
                      className={m.isActive ? 'text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400' : ''}>
                      {busyId === m.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : m.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                      {m.isActive ? 'Deactivate' : 'Reactivate'}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  )
}
