'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'financify-theme'

function readTheme() {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export function applyTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch (e) {
    // storage unavailable (private mode) — the toggle still works for this visit
  }
  window.dispatchEvent(new CustomEvent('financify-theme-change', { detail: theme }))
}

// Current theme, kept in sync across every toggle on the page.
export function useTheme() {
  const [theme, setTheme] = useState('light')
  useEffect(() => {
    setTheme(readTheme())
    const onChange = (e) => setTheme(e.detail)
    window.addEventListener('financify-theme-change', onChange)
    return () => window.removeEventListener('financify-theme-change', onChange)
  }, [])
  return theme
}

// Pill switch: sun | moon, with a sliding blue thumb.
// variant="sidebar" for the navy sidebar, variant="landing" for a single raised round button on the marketing pages.
export function ThemeToggle({ className, variant = 'default' }) {
  const onNavy = variant === 'sidebar'
  const landing = variant === 'landing'
  const theme = useTheme()
  const dark = theme === 'dark'

  // Landing look: one plain icon button — sun in light mode, moon in dark mode.
  if (landing) {
    return (
      <button
        type="button"
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={dark ? 'Light mode' : 'Dark mode'}
        onClick={() => applyTheme(dark ? 'light' : 'dark')}
        className={cn(
          'relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-transparent transition hover:bg-slate-900/5 active:scale-95 dark:hover:bg-white/10',
          className
        )}
      >
        <Sun
          className={cn(
            'absolute h-[18px] w-[18px] text-slate-600 transition-all duration-500',
            dark ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
          )}
          strokeWidth={2.2}
        />
        <Moon
          className={cn(
            'absolute h-[18px] w-[18px] text-slate-300 transition-all duration-500',
            dark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0'
          )}
          strokeWidth={2.2}
        />
      </button>
    )
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      onClick={() => applyTheme(dark ? 'light' : 'dark')}
      className={cn(
        'relative inline-flex h-10 w-[72px] shrink-0 items-center rounded-full border p-1 transition-colors',
        onNavy ? 'border-white/10 bg-white/[0.06]' : 'border-border bg-surface',
        className
      )}
    >
      <span
        className={cn(
          'absolute top-1 h-8 w-8 rounded-full bg-brand shadow-sm transition-transform duration-300',
          dark ? 'translate-x-8' : 'translate-x-0'
        )}
      />
      <span className="relative z-10 grid h-8 w-8 place-items-center">
        <Sun className={cn('h-4 w-4 transition-colors', dark ? (onNavy ? 'text-white/50' : 'text-muted-foreground') : 'text-brand-foreground')} />
      </span>
      <span className="relative z-10 grid h-8 w-8 place-items-center">
        <Moon className={cn('h-4 w-4 transition-colors', dark ? 'text-brand-foreground' : (onNavy ? 'text-white/50' : 'text-muted-foreground'))} />
      </span>
    </button>
  )
}
