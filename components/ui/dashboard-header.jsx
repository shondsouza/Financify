'use client'

import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu'
import { 
  LogOut, 
  User, 
  Settings, 
  Search,
  Menu,
  Zap,
  Shield,
  Crown
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { ThemeToggle } from './theme-toggle'

export function DashboardHeader({ user, onLogout, onMenuToggle, notifications = 0, title, subtitle, showBrand = false, primaryAction, onSearch, searchValue = '', menuBadge = 0, business }) {
  const [currentTime, setCurrentTime] = useState(new Date())
  const adminAvatarUrl = '/avatar/Admin.png'
  const tlAvatarUrl = '/avatar/person.png'

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'
  }

  const getRoleIcon = (role) => {
    switch(role) {
      case 'admin': return <Crown className="h-3 w-3" />
      case 'team_leader': return <Shield className="h-3 w-3" />
      default: return <User className="h-3 w-3" />
    }
  }

  const getRoleBadgeColor = (role) => {
    switch(role) {
      case 'admin': return 'bg-forest text-blue-200'
      case 'team_leader': return 'bg-forest text-blue-200'
      default: return 'bg-gradient-to-r from-gray-500 to-gray-600'
    }
  }

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    })
  }

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'long',
      month: 'short', 
      day: 'numeric'
    })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/80 backdrop-blur-lg dark:bg-background/80">
      <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-4 lg:px-6">
        {/* Left: menu toggle + brand or page title */}
        <div className="flex min-w-0 items-center gap-3">
          {onMenuToggle && (
            <Button variant="outline" size="icon" onClick={onMenuToggle} className="relative h-10 w-10 shrink-0 lg:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Open menu{menuBadge ? ` (${menuBadge} unread messages)` : ''}</span>
              {menuBadge > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white ring-2 ring-background" aria-hidden="true">
                  {menuBadge > 99 ? '99+' : menuBadge}
                </span>
              )}
            </Button>
          )}

          {showBrand && (
            <div className="flex shrink-0 items-center gap-2.5">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-forest">
                <img src="/logo/logo.png" alt="Financify" className="h-7 w-7 object-contain" />
              </div>
              <span className="hidden text-lg font-bold tracking-tight sm:inline">Financify</span>
            </div>
          )}

          {title && (
            <div className={`min-w-0 ${showBrand ? 'hidden md:block border-l border-border pl-3' : ''}`}>
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">{title}</h1>
                {business && (
                  <span title={`You are working in ${business}`} className="hidden max-w-[12rem] shrink-0 items-center gap-1.5 truncate rounded-full border border-brand/25 bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand sm:inline-flex">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    <span className="truncate">{business}</span>
                  </span>
                )}
              </div>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">{subtitle || formatDate(currentTime)}</p>
            </div>
          )}
        </div>

        {/* Right: search, theme, notifications, primary action, profile */}
        <div className="flex shrink-0 items-center gap-2">
          {onSearch !== undefined && (
            <div className="relative hidden xl:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchValue}
                onChange={(e) => onSearch(e.target.value)}
                placeholder="Search events…"
                className="h-10 w-64 rounded-full border border-input bg-card pl-9 pr-4 text-sm shadow-sm outline-none transition placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/30"
              />
            </div>
          )}

          <div className="hidden items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm 2xl:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
            <span className="font-semibold tabular-nums">{formatTime(currentTime)}</span>
          </div>


          <ThemeToggle variant="landing" />

          {primaryAction}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="relative rounded-full transition hover:ring-2 hover:ring-brand/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand" title={user?.name}>
                <Avatar className="h-10 w-10 border border-border">
                  <AvatarImage src={user?.role === 'admin' ? adminAvatarUrl : tlAvatarUrl} alt={user?.name || 'Profile'} />
                  <AvatarFallback className="bg-forest text-sm font-semibold text-blue-200">
                    {getInitials(user?.name)}
                  </AvatarFallback>
                </Avatar>
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
                <span className="sr-only">Open profile menu</span>
              </button>
            </DropdownMenuTrigger>
                <DropdownMenuContent className="w-64" align="end" sideOffset={10}>
                  <DropdownMenuLabel className="p-3">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className={`${getRoleBadgeColor(user?.role)} text-white`}>
                          {getInitials(user?.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{user?.name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{user?.role?.replace('_', ' ')}</p>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem 
                    className="cursor-pointer p-3"
                    onClick={() => {
                      // Dispatch custom event to navigate to settings tab
                      if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('navigate-to-settings'))
                      }
                    }}
                  >
                    <User className="mr-3 h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Profile Settings</p>
                      <p className="text-xs text-muted-foreground">Manage your account</p>
                    </div>
                  </DropdownMenuItem>
                  
                  <DropdownMenuItem 
                    className="cursor-pointer p-3"
                    onClick={() => {
                      // Dispatch custom event to navigate to settings tab
                      if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('navigate-to-settings'))
                      }
                    }}
                  >
                    <Settings className="mr-3 h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Preferences</p>
                      <p className="text-xs text-muted-foreground">App settings & themes</p>
                    </div>
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem 
                    className="cursor-pointer text-red-600 p-3 focus:bg-red-500/10 focus:text-red-600"
                    onClick={onLogout}
                  >
                    <LogOut className="mr-3 h-4 w-4" />
                    <div>
                      <p className="font-medium">Sign out</p>
                      <p className="text-xs text-red-500">End your session</p>
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
