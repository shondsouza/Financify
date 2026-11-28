'use client'

import { useEffect, useRef, useState } from 'react'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { FAQS } from '@/lib/faqs'
import {
  ArrowRight, Check, Clock3, Timer, Wallet, Users, CalendarDays, MessageSquare,
  BarChart3, ShieldCheck, Menu, X, Star,
  Sparkles, ListChecks, UserCheck, Home, Plus, Search, Bell, Pause, Square, ChevronsRight, ChevronRight, Play, Building2, UserPlus, BadgeIndianRupee, Github,
  Receipt, PiggyBank, Calculator, TrendingUp, ArrowUp,
} from 'lucide-react'

/* ---------------------------------------------------------------------------
 * External images (Unsplash + official product logos). The app's CSP already
 * allows `img-src https:`, so these load without config changes.
 * ------------------------------------------------------------------------- */
const unsplash = (id, w = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`

const IMG = {
  avatars: [
    unsplash('photo-1494790108377-be9c29b29330', 96),
    unsplash('photo-1507003211169-0a1dd7228f2d', 96),
    unsplash('photo-1500648767791-00dcc994a43e', 96),
    unsplash('photo-1438761681033-6461ffad8d80', 96),
  ],
  team: unsplash('photo-1522071820081-009f0129c71c', 1200),
  finance: unsplash('photo-1554224155-6726b3ff858f', 900),
  analytics: unsplash('photo-1551288049-bebda4e38f71', 900),
  gmail: 'https://www.gstatic.com/images/branding/product/2x/gmail_2020q4_48dp.png',
  calendar: 'https://www.gstatic.com/images/branding/product/2x/calendar_2020q4_48dp.png',
  sheets: 'https://www.gstatic.com/images/branding/product/2x/sheets_2020q4_48dp.png',
  google: 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/google/google-original.svg',
  maps: 'https://upload.wikimedia.org/wikipedia/commons/a/aa/Google_Maps_icon_%282020%29.svg',
  whatsapp: 'https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg',
  telegram: 'https://upload.wikimedia.org/wikipedia/commons/8/82/Telegram_logo.svg',
  gpay: 'https://img.icons8.com/color/96/google-pay.png', // current (2020+) Google Pay mark
  phonepe: 'https://img.icons8.com/color/96/phone-pe.png',
  paytm: 'https://img.icons8.com/color/96/paytm.png',
  outlook: 'https://img.icons8.com/color/96/microsoft-outlook-2019--v2.png',
  excel: 'https://img.icons8.com/color/96/microsoft-excel-2019--v1.png',
  apple: 'https://cdn.simpleicons.org/apple/000000',
}

// Public source code (MIT License)
const REPO_URL = 'https://github.com/shondsouza/Financify'

const NAV = [
  { label: 'Solutions', href: '#solutions' },
  { label: 'Features', href: '#platform' },
  { label: 'Integrations', href: '#integrations' },
  { label: 'How it works', href: '#how' },
  { label: 'FAQ', href: '#faq' },
]

/* ----------------------------- small pieces ------------------------------ */

const LANDING_CSS = `
  .landing-dots { background-image: radial-gradient(rgba(15,23,42,0.07) 1px, transparent 1px); background-size: 6px 6px; }
  .dark .landing-dots { background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px); }
  .font-hand { font-family: 'Caveat', cursive; }
  @keyframes landing-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-10px) } }
  .landing-float { animation: landing-float 8s ease-in-out infinite; animation-delay: var(--d, 0s); }
  .flow-dashes { background: repeating-linear-gradient(90deg, hsl(var(--brand) / 0.45) 0 8px, transparent 8px 16px); background-size: 16px 100%; animation: flow-dashes 2s linear infinite; }
  @keyframes flow-dashes { to { background-position: 16px 0 } }
  .flow-arrow { animation: flow-arrow 2.6s ease-in-out infinite; }
  .flow-dot-once { left: 0; opacity: 0; animation: flow-dot-once 3.2s cubic-bezier(0.65, 0, 0.35, 1) 0.3s 1 forwards; }
  @keyframes flow-dot-once { 0% { left: 0; opacity: 0 } 10% { opacity: 1 } 88% { opacity: 1 } 100% { left: 100%; opacity: 0 } }
  @keyframes flow-arrow { 0%,100% { transform: translate(-50%, -50%) } 50% { transform: translate(calc(-50% + 4px), -50%) } }
  @media (prefers-reduced-motion: reduce) { .landing-float, .flow-dashes, .flow-arrow { animation: none } .flow-dot-once { display: none } }
`

/** Shared CSS for the landing look (dotted panels, float animation, handwriting font). */
export function LandingStyles() {
  return (
    <>
      {/* Raw CSS via dangerouslySetInnerHTML so server and client HTML match (React escapes quotes in text children). */}
      <style dangerouslySetInnerHTML={{ __html: LANDING_CSS }} />
      {/* Handwritten font for the sticky note (fonts.googleapis.com is allowed by the CSP). */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&display=swap" />
    </>
  )
}

export function Logo({ className = '', href = '#top' }) {
  return (
    <a href={href} className={`flex items-center gap-2.5 ${className}`}>
      <img src="/logo/logo.png" alt="" className="h-8 w-8 rounded-lg object-contain" />
      <span className="text-lg font-bold tracking-tight">Financify</span>
    </a>
  )
}

/** A soft 3D-looking white tile, used for the icon "chips" around the hero. */
export function Tile({ children, className = '', style }) {
  return (
    <div
      style={style}
      className={`grid place-items-center rounded-[22px] bg-gradient-to-b from-white to-slate-100 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.28),inset_0_-3px_0_rgba(15,23,42,0.06),inset_0_1px_0_#fff] ring-1 ring-black/5 dark:from-slate-700 dark:to-slate-800 dark:ring-white/10 ${className}`}
    >
      {children}
    </div>
  )
}

/** Translucent "folder" card with a tab, like the reference. */
export function Folder({ children, className = '', tab = 'left' }) {
  return (
    <div className={`relative ${className}`}>
      <div
        className={`absolute -top-3 h-6 w-24 rounded-t-xl bg-white/70 ring-1 ring-black/5 backdrop-blur dark:bg-slate-800/70 dark:ring-white/10 ${tab === 'left' ? 'left-0' : 'right-6'}`}
      />
      <div className="relative rounded-2xl rounded-tl-none bg-white/75 p-4 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.25)] ring-1 ring-black/5 backdrop-blur-md dark:bg-slate-800/75 dark:ring-white/10">
        {children}
      </div>
    </div>
  )
}

function ShiftRow({ color, label, date, pct, bar, avatars }) {
  return (
    <div className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13px] font-medium">
          <span className={`grid h-4 w-4 place-items-center rounded ${color} text-[9px] font-bold text-white`}>●</span>
          {label}
        </div>
        <div className="flex -space-x-1.5">
          {avatars.map((a) => (
            <img key={a} src={a} alt="" className="h-5 w-5 rounded-full object-cover ring-2 ring-white dark:ring-slate-900" />
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="w-12 shrink-0">{date}</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
          <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
        <span className="w-8 text-right">{pct}%</span>
      </div>
    </div>
  )
}

/* --------------------------------- hero ---------------------------------- */

function HeroNote() {
  return (
    <div className="relative bg-[#fdf3a1] p-5 shadow-[0_20px_40px_-15px_rgba(120,90,0,0.45)]">
      <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-gradient-to-br from-red-400 to-red-600 shadow" />
      <p className="font-hand text-[19px] leading-snug text-[#1e293b]">
        Log hours, approve shifts, and pay your team on time — every time.
      </p>
    </div>
  )
}

function HeroCheck() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white shadow-inner">
      <Check className="h-5 w-5" strokeWidth={3} />
    </span>
  )
}

function HeroReminders() {
  return (
    <>
      <p className="text-sm font-semibold">Reminders</p>
      <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-semibold">Payroll run</p>
          <span className="text-[10px] text-muted-foreground">Payroll</span>
        </div>
        <p className="text-[11px] text-muted-foreground">Approve this week's timesheets</p>
        <p className="mt-2 text-[10px] text-muted-foreground">Time</p>
        <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
          <Clock3 className="h-3 w-3" /> 16:00 – 16:30
        </span>
      </div>
    </>
  )
}

function HeroShifts() {
  return (
    <>
      <p className="mb-3 text-sm font-semibold">Today's shifts</p>
      <div className="space-y-2.5">
        <ShiftRow color="bg-orange-500" label="Warehouse – Morning" date="Nov 28" pct={60} bar="bg-sky-500" avatars={IMG.avatars.slice(0, 2)} />
        <ShiftRow color="bg-emerald-500" label="Front desk – Evening" date="Nov 28" pct={112} bar="bg-gradient-to-r from-sky-500 to-rose-500" avatars={IMG.avatars.slice(2, 4)} />
      </div>
    </>
  )
}

function HeroTools() {
  return (
    <>
      <p className="text-sm font-semibold">Works with your tools</p>
      <div className="mt-4 flex items-end justify-between gap-2">
        <Tile className="h-16 w-16 rotate-[-6deg] sm:h-20 sm:w-20"><img src={IMG.gmail} alt="Gmail" className="h-8 w-8 sm:h-9 sm:w-9" /></Tile>
        <Tile className="h-16 w-16 rotate-[3deg] sm:h-20 sm:w-20"><img src={IMG.whatsapp} alt="WhatsApp" className="h-8 w-8 sm:h-9 sm:w-9" /></Tile>
        <Tile className="h-16 w-16 rotate-[8deg] sm:h-20 sm:w-20"><img src={IMG.calendar} alt="Google Calendar" className="h-8 w-8 sm:h-9 sm:w-9" /></Tile>
      </div>
    </>
  )
}

function Hero({ onGetStarted }) {
  return (
    <section className="relative px-2 sm:px-3">
      <div className="landing-dots relative flex min-h-[calc(100svh-5.5rem)] items-center justify-center overflow-hidden rounded-[32px] border border-black/[0.08] bg-[#eceff5] px-4 pb-44 pt-40 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:border-white/10 dark:bg-slate-900/60 sm:px-6 sm:pb-56 sm:pt-52 lg:py-20 lg:min-h-[max(700px,calc(100svh-5.5rem))]">
        {/* ── top-left: sticky note (large screens) ───────────── */}
        <div className="pointer-events-none absolute left-2 top-6 hidden lg:block landing-float" style={{ '--d': '0s' }}>
          <Folder className="mt-16 w-72 -rotate-[10deg] opacity-80"><div className="h-52" /></Folder>
          <div className="absolute top-2 left-14 w-52 rotate-[4deg]">
            <HeroNote />
          </div>
          <Tile className="absolute left-20 top-52 h-20 w-20 rotate-[-4deg]">
            <HeroCheck />
          </Tile>
        </div>

        {/* ── top-right: reminders + stopwatch ────────────────── */}
        <div className="pointer-events-none absolute right-6 top-12 hidden lg:block landing-float" style={{ '--d': '-2s' }}>
          <Folder tab="right" className="w-64 rotate-[6deg]">
            <HeroReminders />
          </Folder>
          <div className="absolute -right-2 top-28 -z-10 h-56 w-40 rotate-[14deg] rounded-2xl bg-white/60 ring-1 ring-black/5 backdrop-blur dark:bg-slate-800/60 dark:ring-white/10" />
          <Tile className="absolute -left-20 top-16 h-20 w-20 rotate-[-6deg]">
            <Timer className="h-10 w-10 text-slate-700 dark:text-slate-200" strokeWidth={1.6} />
          </Tile>
        </div>

        {/* ── centre copy ─────────────────────────────────────── */}
        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">
          <Tile className="mb-8 hidden h-20 w-20 sm:grid">
            <img src="/logo/logo.png" alt="Financify" className="h-11 w-11 object-contain" />
          </Tile>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/80 py-1 pl-2.5 pr-3 text-xs font-medium text-slate-700 shadow-sm backdrop-blur transition hover:border-black/20 hover:bg-white dark:border-white/15 dark:bg-slate-900/70 dark:text-slate-200 sm:mb-6"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.18)]" aria-hidden="true" />
            Free &amp; open source
            <span className="h-3.5 w-px bg-black/10 dark:bg-white/15" aria-hidden="true" />
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-slate-500 dark:text-slate-400">GitHub</span>
          </a>
          <h1 className="text-[2.3rem] font-semibold leading-[1.05] tracking-tight text-slate-900 dark:text-white min-[380px]:text-[2.5rem] sm:text-6xl lg:text-[4.5rem]">
            Track time, pay &amp; teams
            <span className="block text-slate-400 dark:text-slate-500">all in one place</span>
          </h1>
          <p className="mt-4 max-w-md text-[15px] text-slate-600 dark:text-slate-300 sm:mt-6 sm:text-base">
            Financify turns hours worked into accurate wages — so you can run your team, not spreadsheets.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:mt-8 sm:gap-3">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_hsl(var(--brand)/0.7)] transition hover:brightness-110 active:scale-[0.98]"
            >
              Get started free <ArrowRight className="h-4 w-4" />
            </button>
            <a href="#how" className="rounded-xl px-5 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
              See how it works
            </a>
          </div>
        </div>

        {/* ── phones & tablets: compact copies of the side cards, one in each corner ── */}
        <div data-hero-corners className="pointer-events-none absolute inset-0 lg:hidden">
          {/* top-left: sticky note + check */}
          <div className="landing-float absolute left-3 top-6 w-[44%] max-w-[230px] sm:left-6 sm:top-8" style={{ '--d': '0s' }}>
            <div className="relative -rotate-[5deg] bg-[#fdf3a1] p-3 shadow-[0_16px_30px_-14px_rgba(120,90,0,0.5)] sm:p-4">
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-gradient-to-br from-red-400 to-red-600 shadow" />
              <p className="font-hand text-[14px] leading-snug text-[#1e293b] sm:text-[17px]">Log hours, approve shifts, pay on time.</p>
            </div>
            <Tile className="absolute -bottom-5 right-1 h-11 w-11 rotate-[8deg] rounded-2xl sm:h-14 sm:w-14">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-brand text-white sm:h-8 sm:w-8"><Check className="h-4 w-4" strokeWidth={3} /></span>
            </Tile>
          </div>

          {/* top-right: reminder + stopwatch */}
          <div className="landing-float absolute right-3 top-8 w-[42%] max-w-[220px] sm:right-6 sm:top-10" style={{ '--d': '-2s' }}>
            <div className="rotate-[5deg] rounded-2xl bg-white/85 p-3 shadow-[0_18px_36px_-16px_rgba(15,23,42,0.35)] ring-1 ring-black/5 backdrop-blur dark:bg-slate-800/85 dark:ring-white/10">
              <p className="text-[11px] font-semibold text-muted-foreground sm:text-xs">Reminders</p>
              <p className="mt-1 truncate text-[13px] font-semibold sm:text-sm">Payroll run</p>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300 sm:text-[11px]">
                <Clock3 className="h-3 w-3" /> 16:00 – 16:30
              </span>
            </div>
            <Tile className="absolute -bottom-6 -left-3 h-11 w-11 -rotate-[8deg] rounded-2xl sm:h-14 sm:w-14">
              <Timer className="h-6 w-6 text-slate-700 dark:text-slate-200 sm:h-7 sm:w-7" strokeWidth={1.6} />
            </Tile>
          </div>

          {/* bottom-left: today's shifts */}
          <div className="landing-float absolute bottom-6 left-3 w-[46%] max-w-[240px] sm:bottom-8 sm:left-6" style={{ '--d': '-4s' }}>
            <div className="-rotate-[3deg] rounded-2xl bg-white/85 p-3 shadow-[0_18px_36px_-16px_rgba(15,23,42,0.35)] ring-1 ring-black/5 backdrop-blur dark:bg-slate-800/85 dark:ring-white/10">
              <p className="text-[12px] font-semibold sm:text-sm">Today's shifts</p>
              {[{ label: 'Warehouse', pct: 60, bar: 'bg-sky-500', dot: 'bg-orange-500' }, { label: 'Front desk', pct: 100, bar: 'bg-gradient-to-r from-sky-500 to-rose-500', dot: 'bg-emerald-500' }].map((r) => (
                <div key={r.label} className="mt-2">
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground sm:text-[11px]">
                    <span className="flex items-center gap-1.5 font-medium text-foreground"><span className={`h-2 w-2 rounded-full ${r.dot}`} />{r.label}</span>
                    <span>{r.pct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                    <div className={`h-full rounded-full ${r.bar}`} style={{ width: `${r.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* bottom-right: works with your tools */}
          <div className="landing-float absolute bottom-7 right-3 w-[42%] max-w-[220px] text-right sm:bottom-9 sm:right-6" style={{ '--d': '-6s' }}>
            <p className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:text-xs">Works with your tools</p>
            <div className="flex items-end justify-end gap-1.5 sm:gap-2">
              <Tile className="h-11 w-11 -rotate-[8deg] rounded-2xl sm:h-14 sm:w-14"><img src={IMG.gmail} alt="Gmail" className="h-6 w-6 sm:h-7 sm:w-7" /></Tile>
              <Tile className="mb-2 h-11 w-11 rotate-[4deg] rounded-2xl sm:h-14 sm:w-14"><img src={IMG.whatsapp} alt="WhatsApp" className="h-6 w-6 sm:h-7 sm:w-7" /></Tile>
              <Tile className="h-11 w-11 rotate-[9deg] rounded-2xl sm:h-14 sm:w-14"><img src={IMG.calendar} alt="Google Calendar" className="h-6 w-6 sm:h-7 sm:w-7" /></Tile>
            </div>
          </div>
        </div>

        {/* ── bottom-left: today's shifts ─────────────────────── */}
        <div className="pointer-events-none absolute -bottom-6 left-12 hidden lg:block landing-float" style={{ '--d': '-4s' }}>
          <Folder className="w-72 rotate-[-2deg]">
            <HeroShifts />
          </Folder>
        </div>

        {/* ── bottom-right: integrations ──────────────────────── */}
        <div className="pointer-events-none absolute -bottom-6 right-12 hidden lg:block landing-float" style={{ '--d': '-6s' }}>
          <Folder tab="right" className="w-80 rotate-[2deg]">
            <p className="text-sm font-semibold">Works with your tools</p>
            <div className="relative mt-4 h-28">
              <Tile className="absolute left-0 top-4 h-20 w-20 rotate-[-6deg]"><img src={IMG.gmail} alt="Gmail" className="h-9 w-9" /></Tile>
              <Tile className="absolute left-[92px] top-0 h-20 w-20 rotate-[3deg]"><img src={IMG.whatsapp} alt="WhatsApp" className="h-9 w-9" /></Tile>
              <Tile className="absolute left-[184px] top-6 h-20 w-20 rotate-[8deg]"><img src={IMG.calendar} alt="Google Calendar" className="h-9 w-9" /></Tile>
            </div>
          </Folder>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------- sections -------------------------------- */

/* ------------------------------- solutions ------------------------------- */

const CHALLENGES = [
  { icon: Sparkles, text: 'Keep admins and team leaders on the same page with shared timesheets and live shift updates.' },
  { icon: ListChecks, text: 'Turn logged hours into accurate wages automatically, so nobody rebuilds payroll in spreadsheets.' },
  { icon: UserCheck, text: 'Hold everyone accountable with approvals and clear records, without chasing people for check-ins.' },
]

function MiniRing() {
  const rings = [
    { r: 42, pct: 0.87, color: '#38bdf8' },
    { r: 32, pct: 0.75, color: '#3b82f6' },
    { r: 22, pct: 0.57, color: '#94a3b8' },
  ]
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
      {rings.map(({ r, pct, color }) => {
        const c = 2 * Math.PI * r
        return (
          <g key={r}>
            <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="6" className="text-slate-100 dark:text-slate-700" />
            <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} />
          </g>
        )
      })}
    </svg>
  )
}

function DashboardMock() {
  const nav = [
    { icon: Home, label: 'Home', active: true },
    { icon: Clock3, label: 'Timesheets' },
    { icon: Users, label: 'Team' },
    { icon: Wallet, label: 'Payroll' },
    { icon: CalendarDays, label: 'Calendar' },
    { icon: MessageSquare, label: 'Chat' },
  ]
  const teams = [['bg-orange-400', 'Warehouse'], ['bg-emerald-400', 'Front desk'], ['bg-violet-400', 'Delivery'], ['bg-sky-400', 'Events crew']]
  const checklist = [
    ['Approve Warehouse timesheets for this week', true],
    ['Review overtime for Front desk', true],
    ['Send payroll summary to finance', false],
    ['Invite two new team leaders', false],
  ]
  const shifts = [
    { c: 'bg-orange-500', n: 'Warehouse – Morning', pct: 60, a: IMG.avatars.slice(0, 2) },
    { c: 'bg-emerald-500', n: 'Front desk – Evening', pct: 85, a: IMG.avatars.slice(2, 4) },
    { c: 'bg-violet-500', n: 'Delivery – Night', pct: 32, a: [IMG.avatars[1], IMG.avatars[3]] },
  ]
  const card = 'rounded-2xl bg-white p-4 ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10'

  return (
    <div className="flex overflow-hidden rounded-2xl bg-slate-50 text-left text-[12px] shadow-2xl ring-1 ring-black/5 dark:bg-slate-950 dark:ring-white/10">
      {/* sidebar */}
      <aside className="hidden w-48 shrink-0 border-r border-black/5 bg-white p-4 dark:border-white/10 dark:bg-slate-900 md:block">
        <div className="flex items-center gap-2 font-bold"><img src="/logo/logo.png" alt="" className="h-5 w-5" /> Financify</div>
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-black/10 px-2.5 py-1.5 font-medium dark:border-white/10"><Plus className="h-3.5 w-3.5" /> Log hours</div>
        <p className="mt-5 text-[10px] uppercase tracking-wider text-slate-400">General</p>
        <ul className="mt-2 space-y-0.5">
          {nav.map(({ icon: I, label, active }) => (
            <li key={label} className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 ${active ? 'bg-slate-100 font-semibold dark:bg-slate-800' : 'text-slate-500'}`}><I className="h-3.5 w-3.5" />{label}</li>
          ))}
        </ul>
        <p className="mt-5 text-[10px] uppercase tracking-wider text-slate-400">Teams</p>
        <ul className="mt-2 space-y-0.5 text-slate-500">
          {teams.map(([c, t]) => <li key={t} className="flex items-center gap-2 px-2.5 py-1.5"><span className={`h-2 w-2 rounded-sm ${c}`} />{t}</li>)}
        </ul>
      </aside>

      {/* main */}
      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <div className="flex items-center justify-between text-slate-500">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Friday, November 28</span>
          <span className="flex items-center gap-3"><Search className="h-3.5 w-3.5" /><Bell className="h-3.5 w-3.5" /><img src={IMG.avatars[0]} alt="" className="h-6 w-6 rounded-full object-cover" /></span>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xl font-medium text-slate-400 sm:text-2xl">Good morning, <span className="font-semibold text-slate-900 dark:text-white">Priya</span></p>
          <span className="hidden rounded-lg border border-black/10 px-2.5 py-1 text-[11px] dark:border-white/10 sm:inline">Customize</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className={`${card} sm:row-span-2`}>
            <p className="font-semibold">✏️ Today's checklist</p>
            <ul className="mt-3 space-y-2.5">
              {checklist.map(([t, done]) => (
                <li key={t} className="flex gap-2">
                  <span className={`mt-0.5 grid h-3.5 w-3.5 shrink-0 place-items-center rounded ${done ? 'bg-brand text-white' : 'ring-1 ring-slate-300'}`}>{done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}</span>
                  <span className={done ? 'text-slate-400 line-through' : ''}>{t}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-semibold">Reminder</p>
              <p className="mt-0.5 text-[11px] opacity-80">Payroll closes today at 16:00</p>
            </div>
          </div>

          <div className={card}>
            <p className="font-semibold">Time tracker</p>
            <p className="mt-4 text-center text-3xl font-semibold tabular-nums tracking-tight">04:21:58</p>
            <p className="mt-1 text-center text-[11px] text-slate-400">Warehouse – Morning</p>
            <div className="mt-3 flex justify-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"><Pause className="h-3 w-3" /></span>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-rose-500 text-white"><Square className="h-3 w-3 fill-current" /></span>
            </div>
          </div>

          <div className={card}>
            <div className="flex items-center justify-between"><p className="font-semibold">Payroll progress</p><span className="text-[10px] text-brand">Weekly</span></div>
            <div className="mt-2 flex items-center gap-3">
              <div className="space-y-1.5 text-[10px] text-slate-400">
                <p>Hours logged<br /><b className="text-sm text-slate-900 dark:text-white">296</b>/340</p>
                <p>Approved<br /><b className="text-sm text-slate-900 dark:text-white">18</b>/24</p>
                <p>Pending<br /><b className="text-sm text-slate-900 dark:text-white">4</b>/7</p>
              </div>
              <MiniRing />
            </div>
          </div>

          <div className={`${card} sm:col-span-2`}>
            <div className="flex items-center justify-between"><p className="font-semibold">Shifts you've assigned</p><Plus className="h-3.5 w-3.5 text-slate-400" /></div>
            <div className="mt-2 flex gap-4 border-b border-black/5 text-[11px] text-slate-400 dark:border-white/10">
              <span className="border-b-2 border-brand pb-1.5 font-medium text-brand">Today</span><span className="pb-1.5">Upcoming</span><span className="pb-1.5">Completed</span>
            </div>
            <ul className="mt-2 divide-y divide-black/5 dark:divide-white/10">
              {shifts.map((s) => (
                <li key={s.n} className="flex items-center gap-3 py-2">
                  <span className={`h-3 w-3 rounded ${s.c}`} />
                  <span className="flex-1 truncate">{s.n}</span>
                  <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700 sm:block"><div className="h-full rounded-full bg-sky-500" style={{ width: `${s.pct}%` }} /></div>
                  <span className="w-8 text-right text-slate-400">{s.pct}%</span>
                  <span className="flex -space-x-1.5">{s.a.map((a, i) => <img key={i} src={a} alt="" className="h-5 w-5 rounded-full object-cover ring-2 ring-white dark:ring-slate-900" />)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function Solutions() {
  return (
    <section id="solutions" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-24 sm:px-6">
      <div className="text-center">
        <span className="inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">Solutions</span>
        <h2 className="mx-auto mt-5 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Solve your team's biggest money &amp; time headaches</h2>
      </div>

      <div className="mt-14 grid border-y border-dashed border-slate-300 dark:border-white/15 sm:grid-cols-3">
        {CHALLENGES.map(({ icon: Icon, text }, i) => (
          <div key={i} className={`p-6 sm:p-8 ${i > 0 ? 'border-t border-dashed border-slate-300 dark:border-white/15 sm:border-l sm:border-t-0' : ''}`}>
            <Icon className="h-5 w-5 text-amber-500" />
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
          </div>
        ))}
      </div>

      <div className="relative mt-10">
        {/* floating tiles */}
        <Tile className="absolute -left-3 top-1/2 z-20 hidden h-16 w-16 -rotate-6 text-2xl font-semibold text-slate-700 dark:text-slate-200 sm:grid lg:-left-8">28</Tile>
        <Tile className="absolute -right-3 top-16 z-20 hidden h-16 w-16 rotate-6 sm:grid lg:-right-8">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500 text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>
        </Tile>

        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-b from-sky-400 via-blue-500 to-blue-500/0 px-3 pb-0 pt-8 sm:px-10 sm:pt-12">
          <div className="landing-dots pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative [mask-image:linear-gradient(to_bottom,black_75%,transparent)]">
            <DashboardMock />
          </div>
        </div>
      </div>
    </section>
  )
}



/* ------------------------------ bento grid ------------------------------- */

const bentoCard = 'relative overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 shadow-sm dark:bg-slate-900 dark:ring-white/10'
const miniCard = 'rounded-xl bg-white shadow-[0_12px_30px_-12px_rgba(15,23,42,0.25)] ring-1 ring-black/5 dark:bg-slate-800 dark:ring-white/10'

function CollabVisual() {
  const ws = [['⏰', 'Payroll – November'], ['🚀', 'Warehouse crew'], ['📦', 'Delivery routes'], ['🎪', 'Events team']]
  const people = [['Priya Nair', IMG.avatars[0]], ['Daniel Mehta', IMG.avatars[1]]]
  return (
    <div className="relative mx-auto h-48 w-full max-w-sm">
      <div className={`${miniCard} absolute left-2 top-4 w-52 -rotate-3 p-3 text-[11px] opacity-90`}>
        <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-slate-400">My business <Plus className="h-3 w-3" /></div>
        <ul className="mt-2 space-y-1.5">{ws.map(([e, t]) => <li key={t} className="truncate">{e} {t}</li>)}</ul>
      </div>
      <div className={`${miniCard} absolute right-2 top-12 w-48 p-3 text-[11px]`}>
        <p className="text-[10px] text-slate-400">Warehouse crew</p>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">Members 6</span>
          <Search className="h-3 w-3 text-slate-400" />
        </div>
        <p className="mt-2.5 flex items-center gap-2"><Plus className="h-3 w-3" /> Invite members</p>
        {people.map(([n, a]) => <p key={n} className="mt-2 flex items-center gap-2"><img src={a} alt="" className="h-5 w-5 rounded-full object-cover" />{n}</p>)}
      </div>
    </div>
  )
}

function TimeVisual() {
  const bars = [['Wed', '8:00', 70], ['Thu', '8:30', 78], ['Fri', '6:00', 52]]
  const meetings = [['15', 'Shift handover – Warehouse', '13:00 – 13:45', IMG.calendar], ['16', 'Payroll review with finance', '12:00 – 12:45', IMG.calendar], ['17', 'Onboard new team leaders', '10:00 – 12:30', IMG.outlook], ['18', 'Weekly timesheet approval', '16:00 – 16:45', IMG.calendar]]
  return (
    <div className="relative flex items-start justify-center gap-4">
      <div className={`${miniCard} mt-6 hidden w-36 p-3 sm:block`}>
        <div className="flex justify-end gap-1 text-[9px]"><span className="text-slate-400">weekly</span><span className="rounded bg-sky-100 px-1 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">daily</span></div>
        <div className="mt-2 flex items-end justify-between gap-2">
          {bars.map(([d, t, h]) => (
            <div key={d} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[9px] font-semibold">{t}</span>
              <div className="w-full rounded-md bg-gradient-to-b from-sky-400 to-sky-500" style={{ height: `${h}px` }} />
              <span className="text-[9px] text-slate-400">{d}</span>
            </div>
          ))}
        </div>
      </div>
      <div className={`${miniCard} w-60 p-3`}>
        <p className="text-[9px] text-slate-400">Your weekly meetings</p>
        <p className="text-[11px] font-semibold">Weekly schedule</p>
        <ul className="mt-2 space-y-1.5">
          {meetings.map(([d, t, time, icon]) => (
            <li key={d} className="flex items-center gap-2 rounded-lg ring-1 ring-black/5 p-1.5 dark:ring-white/10">
              <span className="w-6 text-center text-[8px] leading-tight text-slate-400">Nov<br /><b className="text-[12px] text-slate-900 dark:text-white">{d}</b></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10px] font-medium">{t}</span>
                <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-sky-50 px-1 text-[9px] text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"><Clock3 className="h-2.5 w-2.5" />{time}</span>
              </span>
              <img src={icon} alt="" className="h-3.5 w-3.5" />
            </li>
          ))}
        </ul>
      </div>
      <div className={`${miniCard} mt-6 hidden w-36 p-3 lg:block`}>
        <p className="text-[11px] font-semibold">Team workload</p>
        <div className="relative mx-auto mt-2 h-24 w-24">
          <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
            <circle cx="18" cy="18" r="14" fill="none" strokeWidth="6" className="stroke-slate-100 dark:stroke-slate-700" />
            <circle cx="18" cy="18" r="14" fill="none" strokeWidth="6" stroke="#f59e0b" strokeDasharray={`${2 * Math.PI * 14 * 0.75} 999`} />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-sm font-semibold">75%</span>
        </div>
      </div>
    </div>
  )
}

function TrackingVisual() {
  const card = (tag, tagC, title, date, avs) => (
    <div className={`${miniCard} p-2.5`}>
      <div className="flex gap-1">
        {tag.map((t, i) => <span key={t} className={`rounded px-1.5 py-0.5 text-[8px] font-medium ${tagC[i]}`}>{t}</span>)}
      </div>
      <p className="mt-1.5 text-[11px] font-semibold">{title}</p>
      <p className="mt-0.5 flex items-center gap-1 text-[9px] text-slate-400"><CalendarDays className="h-2.5 w-2.5" />{date}</p>
      <div className="mt-1.5 flex -space-x-1">{avs.map((a, i) => <img key={i} src={a} alt="" className="h-4 w-4 rounded-full object-cover ring-2 ring-white dark:ring-slate-800" />)}</div>
    </div>
  )
  return (
    <div className="relative flex flex-col items-end">
      <div className={`${miniCard} w-[92%] p-3 sm:w-[80%]`}>
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold">Shift timeline</p>
          <span className="flex -space-x-1">{IMG.avatars.map((a) => <img key={a} src={a} alt="" className="h-4 w-4 rounded-full object-cover ring-2 ring-white dark:ring-slate-800" />)}</span>
        </div>
        <div className="mt-2 grid grid-cols-6 text-[8px] text-slate-400">{['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'].map((t) => <span key={t}>{t}</span>)}</div>
        <div className="relative mt-2 h-16 border-l border-dashed border-slate-200 dark:border-white/10">
          <span className="absolute left-[6%] top-1 flex w-[38%] items-center justify-between rounded-md bg-orange-400 px-2 py-1 text-[9px] font-medium whitespace-nowrap text-white">Warehouse <span className="rounded bg-white/25 px-1">6h</span></span>
          <span className="absolute left-[46%] top-9 flex w-[40%] items-center justify-between rounded-md bg-sky-500 px-2 py-1 text-[9px] font-medium whitespace-nowrap text-white">Front desk <span className="rounded bg-white/25 px-1">5h</span></span>
        </div>
      </div>
      <div className={`${miniCard} relative z-10 -mt-3 w-full bg-slate-50 p-3 dark:bg-slate-900 sm:mr-6 sm:w-[92%]`}>
        <p className="text-[12px] font-semibold">Timesheets</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1.5 text-[9px] text-slate-400">To review <b className="text-slate-600 dark:text-slate-300">4</b></p>
            {card(['Overtime', 'Warehouse'], ['bg-emerald-100 text-emerald-700', 'bg-sky-100 text-sky-700'], 'Ravi — 46.5 hrs this week', 'Nov 28', IMG.avatars.slice(1, 3))}
          </div>
          <div>
            <p className="mb-1.5 text-[9px] text-slate-400">Approved <b className="text-slate-600 dark:text-slate-300">18</b></p>
            {card(['Front desk'], ['bg-violet-100 text-violet-700'], 'Anita — ₹14,200 payable', 'Nov 27', [IMG.avatars[3]])}
          </div>
        </div>
      </div>
    </div>
  )
}

function CustomVisual() {
  return (
    <div className="relative mx-auto h-40 w-60">
      <div className={`${miniCard} absolute left-0 top-6 h-24 w-24 -rotate-6 p-2 text-[10px] font-semibold`}>Themes<div className="mt-2 grid grid-cols-2 gap-1">{['bg-sky-400', 'bg-slate-800', 'bg-amber-300', 'bg-emerald-400'].map((c) => <span key={c} className={`h-5 rounded ${c}`} />)}</div></div>
      <div className={`${miniCard} absolute right-0 top-6 h-24 w-24 rotate-6 p-2 text-[10px] font-semibold`}>Views<div className="mt-2 grid grid-cols-2 gap-1.5 text-slate-500">{[ListChecks, CalendarDays, BarChart3, Users].map((I, i) => <span key={i} className="grid h-6 place-items-center rounded bg-slate-100 dark:bg-slate-700"><I className="h-3 w-3" /></span>)}</div></div>
      <div className={`${miniCard} absolute left-1/2 top-0 z-10 w-28 -translate-x-1/2 p-2 text-center text-[10px] font-semibold`}>
        Widgets
        <div className="mt-1.5 rounded-lg bg-amber-300 p-2 text-[#0f172a]">
          <p className="text-xl font-bold tabular-nums">04:21</p>
          <div className="mt-1 flex justify-center gap-1"><span className="grid h-4 w-4 place-items-center rounded-full bg-[#fff]"><Pause className="h-2 w-2" /></span><span className="grid h-4 w-4 place-items-center rounded-full bg-rose-500 text-white"><Square className="h-2 w-2 fill-current" /></span></div>
        </div>
      </div>
    </div>
  )
}

function Platform() {
  return (
    <section id="platform" className="mt-16 scroll-mt-24 px-2 sm:mt-24 sm:px-3">
      <div className="landing-dots mx-auto max-w-[1280px] rounded-[32px] border border-black/[0.08] bg-[#eceff5] px-4 py-20 dark:border-white/10 dark:bg-slate-900/50 sm:px-8">
        <div className="text-center">
          <span className="inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">Platform</span>
          <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">Keep every rupee and hour in one place</h2>
          <p className="mt-4 text-muted-foreground">Forget juggling spreadsheets, chat groups and calendar apps.</p>
        </div>

        <div className="mx-auto mt-14 grid max-w-6xl gap-5 lg:grid-cols-5">
          <div className={`${bentoCard} p-6 pb-8 text-center lg:col-span-2`}>
            <CollabVisual />
            <h3 className="mt-6 text-lg font-semibold">Seamless team management</h3>
            <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">Invite admins and team leaders, group them into crews, and share timesheets in real time.</p>
          </div>

          <div className={`${bentoCard} p-6 pb-8 text-center lg:col-span-3`}>
            <TimeVisual />
            <h3 className="mt-6 text-lg font-semibold">Time & shift tools</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Timers, reminders and calendar-synced schedules so every hour is logged against the right shift.</p>
          </div>

          <div className={`${bentoCard} grid gap-6 p-6 sm:grid-cols-[1fr_2fr] lg:col-span-3`}>
            <div className="flex flex-col justify-between">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-b from-orange-400 to-orange-500 text-white shadow-lg shadow-orange-500/30"><ChevronsRight className="h-6 w-6" strokeWidth={3} /></span>
              <div className="mt-8">
                <h3 className="text-xl font-semibold leading-tight">Advanced wage tracking</h3>
                <p className="mt-2 text-sm text-muted-foreground">A bird's-eye view of hours, overtime and what's payable — per person, per shift.</p>
              </div>
            </div>
            <TrackingVisual />
          </div>

          <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-6 text-center dark:border-white/15 dark:bg-slate-900/40 lg:col-span-2">
            <div className="mt-4"><CustomVisual /></div>
            <h3 className="mt-6 text-xl font-semibold">Customizable workspaces</h3>
            <div className="mt-6 grid w-full grid-cols-3 gap-2 opacity-70">
              {[...Array(5)].map((_, i) => <span key={i} className={`h-14 rounded-xl bg-white ring-1 ring-black/5 dark:bg-slate-800 dark:ring-white/10 ${i === 0 ? 'col-span-2' : ''}`} />)}
            </div>
          </div>
        </div>

        <p className="mt-12 text-center text-sm text-muted-foreground">and a lot more features…</p>
      </div>
    </section>
  )
}


// Every logo here is an integration Financify actually ships
// (see lib/server/integrations.js, components/ui/integrations-page.jsx, upi-pay-dialog.jsx).
const INTEGRATIONS = [
  [
    { name: 'Google sign-in', src: IMG.google },
    { name: 'Google Calendar', src: IMG.calendar },
    { name: 'Gmail', src: IMG.gmail },
    { name: 'Google Sheets', src: IMG.sheets },
    { name: 'Google Maps', src: IMG.maps },
    { name: 'WhatsApp', src: IMG.whatsapp },
    { name: 'Telegram', src: IMG.telegram },
  ],
  [
    { name: 'Google Pay', src: IMG.gpay },
    { name: 'PhonePe', src: IMG.phonepe },
    { name: 'Paytm', src: IMG.paytm },
    { name: 'Outlook Calendar', src: IMG.outlook },
    { name: 'Apple Calendar', src: IMG.apple, invert: true },
    { name: 'Excel / CSV', src: IMG.excel },
  ],
]

// Tile size + gap are shared by the tiles and the connector maths below.
// sm: 96px tiles / 24px gap · lg: 120px tiles / 36px gap
function IntegrationTile({ name, src, wide, invert, branch = false }) {
  return (
    <div className="group relative shrink-0">
      {/* drop line from the bus into this tile */}
      {branch && (
        <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 h-14 w-px -translate-x-1/2 bg-slate-300 dark:bg-white/20">
          <span className="absolute -left-[3px] -top-[3px] h-[7px] w-[7px] rounded-full border border-slate-300 bg-white dark:border-white/25 dark:bg-slate-900" />
        </span>
      )}
      <div className="relative grid h-20 w-20 place-items-center rounded-2xl bg-white shadow-[0_14px_34px_-14px_rgba(15,23,42,0.3)] ring-1 ring-black/5 transition duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_22px_40px_-14px_rgba(15,23,42,0.35)] dark:bg-slate-800 dark:ring-white/10 sm:h-24 sm:w-24 sm:rounded-3xl lg:h-[120px] lg:w-[120px] lg:rounded-[28px]">
        <img src={src} alt={name} loading="lazy" className={`${wide ? 'h-6 w-14 sm:h-7 sm:w-16 lg:h-9 lg:w-20' : 'h-9 w-9 sm:h-11 sm:w-11 lg:h-14 lg:w-14'} object-contain ${invert ? 'dark:invert' : ''}`} />
      </div>
      <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100 dark:bg-white dark:text-slate-900">{name}</span>
    </div>
  )
}

function Integrations() {
  const [top, bottom] = INTEGRATIONS
  return (
    <section id="integrations" className="scroll-mt-24 overflow-hidden py-24">
      <div className="px-4 text-center">
        <span className="inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">Integrations</span>
        <h2 className="mx-auto mt-5 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Connect the apps your team uses every day</h2>
      </div>

      {/* Full-width rows, faded at the edges. The connector tree is attached to the first
          row itself, so the hub, bus and drop lines always meet the tiles exactly.
          Both rows are centred, including when they are wider than the screen.
          The shorter row then lands in the gaps of the row above. */}
      <div className="relative mt-6 w-full min-w-0 pb-10 pt-32 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <div className="flex w-full min-w-0 justify-center">
          <div className="relative flex w-max shrink-0 gap-4 sm:gap-6 lg:gap-9">
            {/* bus: from the centre of the first tile to the centre of the last */}
            <span aria-hidden="true" className="pointer-events-none absolute -top-14 left-10 right-10 h-px bg-slate-300 dark:bg-white/20 sm:left-12 sm:right-12 lg:left-[60px] lg:right-[60px]" />
            {/* hub sits on the bus, centred over the row */}
            <div className="absolute -top-14 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
              <Tile className="h-20 w-20 lg:h-24 lg:w-24"><img src="/logo/logo.png" alt="Financify" className="h-11 w-11 object-contain lg:h-14 lg:w-14" /></Tile>
            </div>
            {top.map((it) => <IntegrationTile key={it.name} {...it} branch />)}
          </div>
        </div>
        <div className="mt-5 flex w-full min-w-0 justify-center sm:mt-6 lg:mt-8">
          <div className="flex w-max shrink-0 gap-4 sm:gap-6 lg:gap-9">
            {bottom.map((it) => <IntegrationTile key={it.name} {...it} />)}
          </div>
        </div>
      </div>

      <p className="mt-4 px-4 text-center text-sm text-muted-foreground">
        Calendar feeds, payslip emails, UPI payouts and team alerts — set up in minutes from the Integrations page.
      </p>
    </section>
  )
}


/* ------------------------------ how it works ----------------------------- */

const stepMini = 'rounded-xl bg-white p-3 text-[11px] shadow-[0_12px_28px_-14px_rgba(15,23,42,0.3)] ring-1 ring-black/5 dark:bg-slate-800 dark:ring-white/10'

const HOW_STEPS = [
  {
    icon: Building2,
    title: 'Create your business',
    body: 'Sign up free and name your business. You’re its admin from day one.',
    mini: (
      <div className={stepMini}>
        <p className="text-[10px] text-slate-400">Business name</p>
        <p className="mt-1 rounded-md bg-slate-50 px-2 py-1.5 font-medium ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">Sharma Caterers<span className="ml-0.5 animate-pulse text-brand">|</span></p>
        <p className="mt-2 rounded-md bg-brand py-1.5 text-center font-semibold text-white">Create business</p>
      </div>
    ),
  },
  {
    icon: UserPlus,
    title: 'Add your team',
    body: 'Add team leaders and admins by email. They sign in with that email to join, or you send them the invite link.',
    mini: (
      <div className={stepMini}>
        <p className="text-[10px] text-slate-400">Email address</p>
        <p className="mt-1 truncate rounded-md bg-slate-50 px-2 py-1.5 font-medium ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">ravi@gmail.com</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="rounded-md bg-sky-50 px-2 py-1 font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">Team leader</span>
          <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400"><Check className="h-3 w-3" strokeWidth={3} /> Added</span>
        </div>
      </div>
    ),
  },
  {
    icon: CalendarDays,
    title: 'Post events, assign staff',
    body: 'Post an event. Team leaders reply with whether they’re free and how many staff they can bring. You assign in a tap.',
    mini: (
      <div className={stepMini}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">Wedding · Sat 10 AM</span>
          <span className="text-[10px] text-slate-400">8 staff</span>
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-md bg-slate-50 px-2 py-1.5 ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">
          <img src={IMG.avatars[1]} alt="" className="h-5 w-5 rounded-full object-cover" />
          <span className="flex-1 text-left"><span className="font-medium">Ravi</span> <span className="text-emerald-600 dark:text-emerald-400">· free, 8 staff</span></span>
          <span className="rounded bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-white">Assign</span>
        </div>
      </div>
    ),
  },
  {
    icon: BadgeIndianRupee,
    title: 'Log hours & pay',
    body: 'Record entry and exit times. Wages are worked out from your rules. Pay over UPI and mark it paid.',
    mini: (
      <div className={stepMini}>
        <div className="flex items-center gap-2">
          <img src={IMG.avatars[3]} alt="" className="h-6 w-6 rounded-full object-cover" />
          <span className="flex-1 text-left"><span className="block font-semibold">₹400</span><span className="block text-[10px] text-slate-400">10:00 – 18:00 · 7h + 1h overtime</span></span>
          <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white"><Check className="h-3 w-3" strokeWidth={3} /></span>
        </div>
        <p className="mt-2.5 rounded-md bg-slate-50 py-1.5 text-center font-medium text-slate-600 ring-1 ring-black/5 dark:bg-slate-900 dark:text-slate-300 dark:ring-white/10">Paid via UPI</p>
      </div>
    ),
  },
]

function HowItWorks({ onGetStarted }) {
  // Play the travelling dot once, the first time the steps scroll into view.
  const stepsRef = useRef(null)
  const [showDot, setShowDot] = useState(false)
  useEffect(() => {
    const el = stepsRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShowDot(true); io.disconnect() }
    }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id="how" className="scroll-mt-24 px-4 pb-24 pt-8 sm:px-6">
      <div className="text-center">
        <span className="inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">How it works</span>
        <h2 className="mx-auto mt-5 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Up and running in four simple steps</h2>
        <p className="mt-4 text-muted-foreground">From sign-up to your first paid shift, all in one place.</p>
      </div>

      <div ref={stepsRef} className="relative mx-auto mt-16 max-w-6xl">
        {/* dashed connector through the step tiles */}
        <div className="pointer-events-none absolute inset-x-[12.5%] top-10 hidden h-0.5 -translate-y-1/2 lg:block" aria-hidden="true">
          {/* dashes flowing left → right */}
          <div className="flow-dashes absolute inset-0 rounded-full" />
          {/* glowing dot: travels step 1 → 4 once, then fades out and is removed */}
          {showDot && (
            <span
              onAnimationEnd={() => setShowDot(false)}
              className="flow-dot-once absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_0_4px_hsl(var(--brand)/0.15),0_0_12px_hsl(var(--brand)/0.8)]"
            />
          )}
          {/* direction arrows halfway between tiles */}
          {[16.67, 50, 83.33].map((x, i) => (
            <span key={x} className="flow-arrow absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-brand shadow-sm ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10" style={{ left: `${x}%`, animationDelay: `${i * 0.6}s` }}>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
          ))}
        </div>

        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_STEPS.map(({ icon: Icon, title, body, mini }) => (
            <li key={title} className="flex flex-col items-center text-center">
              <div className="relative">
                <Tile className="h-20 w-20 !rounded-3xl">
                  {/* glossy 3D badge — same brand blue for every step */}
                  <span className="relative grid h-12 w-12 place-items-center overflow-hidden rounded-2xl bg-gradient-to-b from-sky-400 to-blue-600 shadow-[0_8px_16px_-6px_rgba(37,99,235,0.7),inset_0_-3px_0_rgba(0,0,0,0.15),inset_0_2px_0_rgba(255,255,255,0.45)]">
                    <span className="absolute inset-x-1 top-0.5 h-1/2 rounded-t-xl bg-gradient-to-b from-white/35 to-transparent" />
                    <Icon className="relative h-6 w-6 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]" strokeWidth={2.2} />
                  </span>
                </Tile>
              </div>
              <div className="mt-6 flex w-full flex-1 flex-col rounded-3xl bg-slate-100/80 p-5 ring-1 ring-black/[0.04] dark:bg-slate-900/60 dark:ring-white/10">
                <div className="flex min-h-[104px] flex-col justify-center text-left">{mini}</div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 text-center">
          <button
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_hsl(var(--brand)/0.7)] transition hover:brightness-110 active:scale-[0.98]"
          >
            Start step one — it’s free <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------- footer --------------------------------- */

// Scattered 3D image tiles (Microsoft Fluent Emoji, MIT). l/t are % of the field;
// `sm` = only shown from the sm breakpoint up.
// Glossy 3D app-icon tiles (same language as the in-app badges), one per thing Financify does.
// c: [top colour, bottom colour, glow]
const FOOTER_TILES = [
  { l: 2, t: 44, r: -8, d: 0, icon: Receipt, c: ['#a78bfa', '#6d28d9', '109,40,217'] },
  { l: 13, t: 2, r: -10, d: 1.2, icon: BadgeIndianRupee, c: ['#fcd34d', '#f59e0b', '245,158,11'], big: true },
  { l: 15, t: 60, r: 12, d: 2.4, icon: Check, c: ['#4ade80', '#16a34a', '22,163,74'], sm: true },
  { l: 29, t: 34, r: 8, d: 0.6, icon: Clock3, c: ['#fb7185', '#e11d48', '225,29,72'] },
  { l: 41, t: 4, r: -4, d: 1.8, icon: Wallet, c: ['#38bdf8', '#2563eb', '37,99,235'], sm: true },
  { l: 45, t: 60, r: -12, d: 3, icon: PiggyBank, c: ['#f9a8d4', '#db2777', '219,39,119'], big: true },
  { l: 58, t: 20, r: 6, d: 0.9, icon: CalendarDays, c: ['#60a5fa', '#4f46e5', '79,70,229'], sm: true },
  { l: 67, t: 58, r: -6, d: 2.1, icon: Users, c: ['#2dd4bf', '#0d9488', '13,148,136'] },
  { l: 76, t: 2, r: 12, d: 1.5, icon: TrendingUp, c: ['#34d399', '#059669', '5,150,105'], big: true },
  { l: 86, t: 42, r: -8, d: 2.7, icon: Timer, c: ['#fdba74', '#ea580c', '234,88,12'] },
]

/* ---------------------------------- FAQ ---------------------------------- */

function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 px-4 pt-24 sm:px-8 sm:pt-32">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <div>
          <span className="inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">FAQ</span>
          <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
            Questions,
            <span className="block text-slate-400 dark:text-slate-500">answered</span>
          </h2>
          <p className="mt-4 max-w-sm text-muted-foreground">
            What owners and team leaders usually ask before getting started.
          </p>
        </div>
        <div className="space-y-3">
          {FAQS.map((f, i) => (
            <details
              key={f.q}
              open={i === 0}
              className="group rounded-2xl bg-slate-100/70 px-5 ring-1 ring-black/5 transition open:bg-white open:shadow-[0_20px_40px_-24px_rgba(15,23,42,0.35)] dark:bg-slate-900/50 dark:ring-white/10 dark:open:bg-slate-900"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-black/5 transition group-open:rotate-45 group-open:bg-brand group-open:text-white dark:bg-slate-800 dark:ring-white/10">
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              <p className="pb-5 pr-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:pr-10">
                {f.a}
                {f.link && (
                  <>
                    {' '}
                    <a href={f.link.href} className="font-medium text-brand underline-offset-4 hover:underline">{f.link.label}</a>.
                  </>
                )}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function FooterTile({ l, t, r, d, icon: Icon, c, sm, big }) {
  const [top, bottom, glow] = c
  return (
    <div
      className={`absolute ${sm ? 'hidden sm:block' : ''}`}
      style={{ left: `${l}%`, top: `${t}%`, transform: `rotate(${r}deg)` }}
    >
      <div className="landing-float" style={{ '--d': `-${d}s` }}>
        <div
          className={`relative grid place-items-center overflow-hidden rounded-[22px] text-white transition-transform duration-300 hover:-translate-y-1 hover:scale-110 ${big ? 'h-16 w-16 sm:h-[76px] sm:w-[76px]' : 'h-14 w-14 sm:h-16 sm:w-16'}`}
          style={{
            background: `linear-gradient(160deg, ${top} 0%, ${bottom} 100%)`,
            boxShadow: `0 18px 34px -12px rgba(${glow},0.65), inset 0 -4px 0 rgba(0,0,0,0.16), inset 0 2px 0 rgba(255,255,255,0.5)`,
          }}
        >
          {/* glossy highlight */}
          <span className="pointer-events-none absolute inset-x-1.5 top-1 h-[45%] rounded-[18px] bg-gradient-to-b from-white/45 to-transparent" />
          <Icon className={`relative drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)] ${big ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-7 w-7 sm:h-8 sm:w-8'}`} strokeWidth={2.2} />
        </div>
      </div>
    </div>
  )
}

function Footer({ onGetStarted, onSignIn }) {
  const linkCls = 'group flex items-center gap-2 text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
  const arrow = <ArrowRight className="h-3 w-3 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand" />

  return (
    <footer className="mt-16 px-2 pb-2 sm:mt-24 sm:px-3 sm:pb-3">
      <div className="landing-dots relative isolate overflow-hidden rounded-[28px] bg-[#eceff5] ring-1 ring-black/[0.08] dark:bg-slate-900/60 dark:ring-white/10">
        {/* Background: giant wordmark */}
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <span className="footer-wordmark absolute inset-x-0 bottom-[104px] select-none whitespace-nowrap text-center text-[clamp(3.5rem,20.5vw,19.5rem)] font-extrabold leading-[0.8] tracking-[-0.06em] sm:bottom-[64px]">
            Financify
          </span>
        </div>
        <style>{`
          .footer-wordmark {
            background: linear-gradient(180deg, rgba(15,23,42,0.13) 0%, rgba(15,23,42,0.06) 55%, rgba(15,23,42,0) 100%);
            -webkit-background-clip: text; background-clip: text; color: transparent;
          }
          .dark .footer-wordmark {
            background: linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.05) 55%, rgba(255,255,255,0) 100%);
            -webkit-background-clip: text; background-clip: text;
          }
        `}</style>
        <div className="mx-auto max-w-6xl px-6 pt-12 sm:px-10 sm:pt-16">
          <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
            <div>
              <Logo />
              <h2 className="mt-6 max-w-md text-3xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                Every shift counted.
                <span className="block text-slate-400 dark:text-slate-500">Every team paid on time.</span>
              </h2>
              <p className="mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Events, staff, hours and wages for event businesses — all in one place.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-14 gap-y-3 text-sm">
              <ul className="space-y-3">
                {NAV.map((n) => (
                  <li key={n.href}><a href={n.href} className={linkCls}>{arrow}{n.label}</a></li>
                ))}
              </ul>
              <ul className="space-y-3">
                <li><button onClick={onGetStarted} className={linkCls}>{arrow}Get started</button></li>
                <li><button onClick={onSignIn} className={linkCls}>{arrow}Sign in</button></li>
                <li><a href="#how" className={linkCls}>{arrow}How it works</a></li>
                <li><a href={REPO_URL} target="_blank" rel="noreferrer" className={linkCls}>{arrow}Source code</a></li>
                <li><a href="/terms" className={linkCls}>{arrow}Terms of use</a></li>
                <li><a href="/privacy" className={linkCls}>{arrow}Privacy policy</a></li>
              </ul>
            </div>
          </div>

          {/* Icon field */}
          <div className="relative mx-auto mt-10 h-[220px] max-w-5xl sm:mt-6 sm:h-[280px]" aria-hidden="true">
            {FOOTER_TILES.map((tile, i) => <FooterTile key={i} {...tile} />)}
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-black/5 py-6 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400 sm:flex-row">
            <p className="sm:flex-1">
              © {new Date().getFullYear()} Financify. All rights reserved.
            </p>
            <p className="sm:flex-1 sm:text-center">
              Designed &amp; built by <a href="https://github.com/shondsouza" target="_blank" rel="noreferrer" className="font-medium text-slate-700 hover:underline dark:text-slate-200">Shon Dsouza</a>
            </p>
            <a href="#top" className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white sm:flex-1 sm:justify-end">
              Back to top <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

/* --------------------------------- page ---------------------------------- */

export default function LandingPage({ onGetStarted, onSignIn }) {
  const [open, setOpen] = useState(false)
  const signIn = onSignIn || onGetStarted

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-white text-foreground dark:bg-background">
      <LandingStyles />

      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/80 backdrop-blur-lg dark:border-white/10 dark:bg-background/80">
        <div className="flex h-16 items-center justify-between px-4 sm:px-8 lg:px-12">
          <Logo />
          <nav className="hidden items-center gap-9 text-sm text-slate-600 dark:text-slate-300 lg:flex">
            {NAV.map((n) => <a key={n.href} href={n.href} className="whitespace-nowrap hover:text-slate-900 dark:hover:text-white">{n.label}</a>)}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <ThemeToggle variant="landing" />
            <button onClick={signIn} className="whitespace-nowrap px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">Sign in</button>
            <button onClick={onGetStarted} className="whitespace-nowrap rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium shadow-sm transition hover:border-slate-400 hover:bg-slate-50 dark:border-white/20 dark:hover:bg-white/5">
              Get started
            </button>
          </div>
          <div className="flex items-center gap-3 lg:hidden">
            <ThemeToggle variant="landing" />
            <button onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
        {open && (
          <div className="border-t border-black/5 px-4 pb-4 dark:border-white/10 lg:hidden">
            {NAV.map((n) => <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block py-3 text-sm">{n.label}</a>)}
            <div className="mt-2 flex gap-3">
              <button onClick={signIn} className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium">Sign in</button>
              <button onClick={onGetStarted} className="flex-1 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white">Get started</button>
            </div>
          </div>
        )}
      </header>

      <main className="pt-3">
        <Hero onGetStarted={onGetStarted} />
        <Solutions />
        <Platform />
        <Integrations />
        <HowItWorks onGetStarted={onGetStarted} />
        <Faq />
      </main>

      <Footer onGetStarted={onGetStarted} onSignIn={signIn} />
    </div>
  )
}
