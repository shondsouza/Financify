'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Clock3, HelpCircle, Home, LayoutGrid, LogIn, Search, Timer } from 'lucide-react'
import { Folder, LandingStyles, Logo, Tile } from '@/components/ui/landing-page'
import { ThemeToggle } from '@/components/ui/theme-toggle'

const QUICK_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/#solutions', label: 'Solutions', icon: LayoutGrid },
  { href: '/#faq', label: 'FAQ', icon: HelpCircle },
  { href: '/?auth=login', label: 'Sign in', icon: LogIn },
]

export default function NotFound() {
  const router = useRouter()
  const [path, setPath] = useState('')
  useEffect(() => setPath(window.location.pathname), [])

  const goBack = () => (window.history.length > 1 ? router.back() : router.push('/'))

  return (
    <div className="relative min-h-screen bg-white text-foreground dark:bg-background">
      <LandingStyles />

      {/* top bar — same as the landing page */}
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-lg dark:border-white/10 dark:bg-background/80">
        <div className="flex h-16 items-center justify-between px-4 sm:px-8 lg:px-12">
          <Logo href="/" />
          <div className="flex items-center gap-3">
            <ThemeToggle variant="landing" />
            <Link href="/?auth=login" className="hidden px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white sm:block">Sign in</Link>
            <Link href="/?auth=signup" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium shadow-sm transition hover:border-slate-400 hover:bg-slate-50 dark:border-white/20 dark:hover:bg-white/5">Get started</Link>
          </div>
        </div>
      </header>

      <main className="px-2 pt-3 sm:px-3">
        <section className="landing-dots relative flex min-h-[calc(100svh-5.5rem)] items-center justify-center overflow-hidden rounded-[32px] border border-black/5 bg-slate-100/70 px-6 py-20 dark:border-white/10 dark:bg-slate-900/60 lg:min-h-[max(640px,calc(100svh-5.5rem))]">

          {/* ── top-left: sticky note ───────────────────────────── */}
          <div className="pointer-events-none absolute left-2 top-6 hidden lg:block landing-float" style={{ '--d': '0s' }}>
            <Folder className="mt-16 w-72 -rotate-[10deg] opacity-80"><div className="h-48" /></Folder>
            <div className="absolute left-14 top-2 w-52 rotate-[4deg] bg-[#fdf3a1] p-5 shadow-[0_20px_40px_-15px_rgba(120,90,0,0.45)]">
              <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-gradient-to-br from-red-400 to-red-600 shadow" />
              <p className="font-hand text-[20px] leading-snug text-[#1e293b]">
                Looks like this page clocked out early. Let&apos;s get you back on shift!
              </p>
            </div>
            <Tile className="absolute left-20 top-48 h-20 w-20 rotate-[-4deg]">
              <Search className="h-9 w-9 text-slate-500" strokeWidth={1.8} />
            </Tile>
          </div>

          {/* ── top-right: missing-page "reminder" ─────────────── */}
          <div className="pointer-events-none absolute right-6 top-12 hidden lg:block landing-float" style={{ '--d': '-2s' }}>
            <Folder tab="right" className="w-64 rotate-[6deg]">
              <p className="text-sm font-semibold">Missing page</p>
              <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-semibold">Not on the timesheet</p>
                  <span className="rounded bg-rose-50 px-1.5 text-[10px] font-semibold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">404</span>
                </div>
                <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">{path || '/unknown'}</p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                  <Clock3 className="h-3 w-3" /> Last seen: never
                </span>
              </div>
            </Folder>
            <Tile className="absolute -left-20 top-16 h-20 w-20 rotate-[-6deg]">
              <Timer className="h-10 w-10 text-slate-700 dark:text-slate-200" strokeWidth={1.6} />
            </Tile>
          </div>

          {/* ── centre ─────────────────────────────────────────── */}
          <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
            <div className="mb-10 flex items-center gap-3 sm:gap-5" aria-label="404">
              {['4', '0', '4'].map((d, i) => (
                <Tile key={i} className={`h-24 w-24 !rounded-[28px] text-6xl font-semibold text-slate-800 dark:text-slate-100 sm:h-36 sm:w-36 sm:!rounded-[36px] sm:text-[6rem] ${['-rotate-6', 'rotate-0 -translate-y-3', 'rotate-6'][i]}`}>
                  {d === '0' ? <img src="/logo/logo.png" alt="0" className="h-14 w-14 object-contain sm:h-20 sm:w-20" /> : d}
                </Tile>
              ))}
            </div>
            <span className="inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 shadow-sm dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
              Page not found
            </span>
            <h1 className="mt-6 text-[2.4rem] font-semibold leading-[1.05] tracking-tight text-slate-900 dark:text-white sm:text-6xl lg:text-[4.25rem]">
              This page is off the books
              <span className="block text-slate-400 dark:text-slate-500">your money isn&apos;t</span>
            </h1>
            <p className="mt-6 max-w-md text-base text-slate-600 dark:text-slate-300">
              The link may be broken or the page has moved. Your timesheets, wages and records are safe.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_hsl(var(--brand)/0.7)] transition hover:brightness-110 active:scale-[0.98]"
              >
                Back to home <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> Go back
              </button>
            </div>

            {/* quick links — visible on every screen size */}
            <div className="mt-10 flex flex-wrap justify-center gap-2 lg:hidden">
              {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
                <Link key={label} href={href} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-sm ring-1 ring-black/5 dark:bg-slate-900 dark:text-slate-300 dark:ring-white/10">
                  <Icon className="h-3.5 w-3.5" /> {label}
                </Link>
              ))}
            </div>
          </div>

          {/* ── bottom-left: quick links folder ────────────────── */}
          <div className="absolute -bottom-6 left-12 hidden lg:block landing-float" style={{ '--d': '-4s' }}>
            <Folder className="w-72 rotate-[-2deg]">
              <p className="mb-3 text-sm font-semibold">Try one of these</p>
              <div className="space-y-2">
                {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={label}
                    href={href}
                    className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 text-[13px] font-medium shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:ring-brand/40 dark:bg-slate-900 dark:ring-white/10"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-brand/10 text-brand"><Icon className="h-3.5 w-3.5" /></span>
                    {label}
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-slate-400" />
                  </Link>
                ))}
              </div>
            </Folder>
          </div>

          {/* ── bottom-right: zero-hours timesheet ─────────────── */}
          <div className="pointer-events-none absolute -bottom-6 right-12 hidden lg:block landing-float" style={{ '--d': '-6s' }}>
            <Folder tab="right" className="w-72 rotate-[2deg]">
              <p className="text-sm font-semibold">Hours logged on this page</p>
              <p className="mt-4 text-center text-4xl font-semibold tabular-nums tracking-tight">00:00:00</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                <div className="h-full w-0 rounded-full bg-sky-500" />
              </div>
              <div className="mt-2 flex justify-between pb-6 text-[11px] text-muted-foreground"><span>Payable</span><span className="font-semibold text-foreground">₹0</span></div>
            </Folder>
          </div>
        </section>
      </main>

      <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        © {new Date().getFullYear()} Financify · Designed &amp; built by <a href="https://github.com/shondsouza" target="_blank" rel="noreferrer" className="font-medium text-slate-700 hover:underline dark:text-slate-200">Shon Dsouza</a>
      </p>
    </div>
  )
}
