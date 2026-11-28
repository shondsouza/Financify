'use client'

import { useState, useEffect } from 'react'
import { dbOperations } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CheckCircle, XCircle, Calendar, MapPin, Users, DollarSign, Clock, AlertTriangle, ThumbsUp, ThumbsDown, Play, Square, TrendingUp, BarChart3, PieChart, Activity, MessageSquare, RefreshCw, Settings, User, Bell, Mail, Phone, Save, Moon, Sun, Globe, LayoutGrid, Briefcase, Wallet, Search, Zap, Heart, Mic, UtensilsCrossed, Hotel, Sparkles } from 'lucide-react'
import dynamic from 'next/dynamic'
import NotificationBanner from './notification-banner'
import ChatPage from '../../features/chat/simple/ChatPage'
import { GlassStat, PageTitle } from './glass'
import { AppSidebar } from './app-sidebar'
import { CalendarView } from './calendar-view'
import { IntegrationsPage } from './integrations-page'
import { EventLinks } from './event-links'
import { CalendarDays, Plug } from 'lucide-react'
import { DashboardHeader } from './dashboard-header'
import { TimeTrackingForm } from './time-tracking-form'
import { DateChip, EmptyState, FieldBox, IconTile, InfoChip, Segmented, SectionCard, SettingRow, StatTile, StatusPill } from './tl-kit'
import { applyTheme, useTheme } from './theme-toggle'
import { LeaveBusinessCard } from './business-access'
import { AccountSection } from './account-settings'
import { SettingsLayout } from './settings-layout'
import { ShieldCheck } from 'lucide-react'
import useUnreadChatCount, { useUnreadTitle } from '../../features/chat/simple/useUnreadChatCount'
import { ArrowRight, CalendarClock, Check, CircleDollarSign, IndianRupee, Loader2, Minus, Navigation, Plus, Send, TriangleAlert } from 'lucide-react'

// Dynamically import Recharts components to avoid SSR issues
const RechartsComponents = dynamic(() => import('recharts'), { 
  ssr: false,
  loading: () => <div className="h-[250px] flex items-center justify-center text-gray-500">Loading charts...</div>
})

// Chart wrapper component that handles dynamic imports
const ChartWrapper = ({ children, fallback }) => {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    // Simulate loading time for dynamic import
    const timer = setTimeout(() => setIsLoaded(true), 100)
    return () => clearTimeout(timer)
  }, [])

  if (hasError) {
    return fallback || <div className="h-[250px] flex items-center justify-center text-gray-500">Chart failed to load</div>
  }

  if (!isLoaded) {
    return <div className="h-[250px] flex items-center justify-center text-gray-500">Loading charts...</div>
  }

  try {
    return children
  } catch (error) {
    console.error('Chart rendering error:', error)
    setHasError(true)
    return fallback || <div className="h-[250px] flex items-center justify-center text-gray-500">Chart failed to load</div>
  }
}

// Dark navy tooltip, matching the admin dashboard
const TOOLTIP_STYLE = {
  backgroundColor: '#0f1d3d',
  border: '1px solid rgba(59,130,246,0.3)',
  borderRadius: '12px',
  color: '#fff',
  fontSize: 12,
  boxShadow: '0 12px 28px -12px rgba(0,0,0,0.5)'
}

// Individual chart components
const AreaChartComponent = ({ data }) => {
  const [components, setComponents] = useState(null)

  useEffect(() => {
    import('recharts').then((recharts) => {
      setComponents({
        ResponsiveContainer: recharts.ResponsiveContainer,
        AreaChart: recharts.AreaChart,
        Area: recharts.Area,
        XAxis: recharts.XAxis,
        YAxis: recharts.YAxis,
        CartesianGrid: recharts.CartesianGrid,
        Tooltip: recharts.Tooltip
      })
    })
  }, [])

  if (!components) {
    return <div className="h-[250px] flex items-center justify-center text-gray-500">Loading chart...</div>
  }

  const { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } = components

  return (
    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="earningsGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35}/>
            <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02}/>
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="hsl(var(--border))" />
        <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
        <YAxis stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
        <Tooltip 
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: '#93c5fd', fontWeight: 600 }}
          itemStyle={{ color: '#fff' }}
          formatter={(value, name) => [
            name === 'earnings' ? `₹${value.toLocaleString()}` : `${value}h`,
            name === 'earnings' ? 'Earnings' : 'Hours'
          ]}
        />
        <Area 
          type="monotone" 
          dataKey="earnings" 
          stroke="#3b82f6" 
          strokeWidth={2.5}
          fill="url(#earningsGradient)"
          isAnimationActive={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: 'hsl(var(--card))', fill: '#1e3a8a' }} 
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

const PieChartComponent = ({ data }) => {
  const [components, setComponents] = useState(null)

  useEffect(() => {
    import('recharts').then((recharts) => {
      setComponents({
        ResponsiveContainer: recharts.ResponsiveContainer,
        PieChart: recharts.PieChart,
        Pie: recharts.Pie,
        Cell: recharts.Cell,
        Tooltip: recharts.Tooltip
      })
    })
  }, [])

  if (!components) {
    return <div className="h-[200px] flex items-center justify-center text-gray-500">Loading chart...</div>
  }

  const { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } = components

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={84}
          innerRadius={60}
          paddingAngle={data.length > 1 ? 3 : 0}
          cornerRadius={6}
          stroke="none"
          isAnimationActive={false}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#fff' }} formatter={(value, name) => [`${value} assignments`, name]} />
      </PieChart>
    </ResponsiveContainer>
  )
}

const BarChartComponent = ({ data }) => {
  const [components, setComponents] = useState(null)

  useEffect(() => {
    import('recharts').then((recharts) => {
      setComponents({
        ResponsiveContainer: recharts.ResponsiveContainer,
        BarChart: recharts.BarChart,
        Bar: recharts.Bar,
        XAxis: recharts.XAxis,
        YAxis: recharts.YAxis,
        CartesianGrid: recharts.CartesianGrid,
        Tooltip: recharts.Tooltip
      })
    })
  }, [])

  if (!components) {
    return <div className="h-[250px] flex items-center justify-center text-gray-500">Loading chart...</div>
  }

  const { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } = components

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="hsl(var(--border))" />
        <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} fontSize={12} />
        <YAxis stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
        <Tooltip 
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: '#93c5fd', fontWeight: 600 }}
          itemStyle={{ color: '#fff' }}
          formatter={(value, name) => [
            name === 'earnings' ? `₹${value.toLocaleString()}` : `${value}h`,
            name === 'earnings' ? 'Total Earnings' : 'Hours Worked'
          ]}
        />
        <Bar dataKey="earnings" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={26} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}

const LineChartComponent = ({ data }) => {
  const [components, setComponents] = useState(null)

  useEffect(() => {
    import('recharts').then((recharts) => {
      setComponents({
        ResponsiveContainer: recharts.ResponsiveContainer,
        LineChart: recharts.LineChart,
        Line: recharts.Line,
        XAxis: recharts.XAxis,
        YAxis: recharts.YAxis,
        CartesianGrid: recharts.CartesianGrid,
        Tooltip: recharts.Tooltip
      })
    })
  }, [])

  if (!components) {
    return <div className="h-[250px] flex items-center justify-center text-gray-500">Loading chart...</div>
  }

  const { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } = components

  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="hsl(var(--border))" />
        <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
        <YAxis yAxisId="earnings" orientation="left" stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
        <YAxis yAxisId="hours" orientation="right" stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
        <Tooltip 
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: '#93c5fd', fontWeight: 600 }}
          itemStyle={{ color: '#fff' }}
        />
        <Line 
          yAxisId="earnings" 
          type="monotone" 
          dataKey="earnings" 
          stroke="#3b82f6" 
          isAnimationActive={false}
          strokeWidth={3}
          dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
        />
        <Line 
          yAxisId="hours" 
          type="monotone" 
          dataKey="hours" 
          stroke="#93c5fd" 
          isAnimationActive={false}
          strokeWidth={3}
          dot={{ fill: '#93c5fd', strokeWidth: 2, r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export default function TeamLeaderDashboard({ user: propUser, onLogout, workspace }) {
  const theme = useTheme()
  // Use the user from props (logged in user) instead of loading from database
  const [user, setUser] = useState(propUser || { id: null, name: 'Loading...' })
  
  // Update user when prop changes (user logs in/out)
  useEffect(() => {  
    if (propUser) {
      console.log('👤 TeamLeader Dashboard - Using logged in user:', propUser)
      setUser(propUser)
    }
  }, [propUser])
  
  const [events, setEvents] = useState([])
  const [eventsLoading, setEventsLoading] = useState(true)

  // Fetch events from API
  const fetchEvents = async () => {
    setEventsLoading(true)
    try {
      const response = await fetch('/api/events')
      if (response.ok) {
        const eventsData = await response.json()
        setEvents(eventsData || [])
      } else {
        console.error('Failed to fetch events:', response.statusText)
        setEvents([])
      }
    } catch (error) {
      console.error('Error fetching events:', error)
      setEvents([])
    } finally {
      setEventsLoading(false)
    }
  }

  // Load events on component mount
  useEffect(() => {
    fetchEvents()
  }, [])

  // Listen for event updates
  useEffect(() => {
    const handleEventUpdate = () => {
      fetchEvents()
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('admin_events_updated', handleEventUpdate)
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('admin_events_updated', handleEventUpdate)
      }
    }
  }, [])


  const [myAssignments, setMyAssignments] = useState([])

  const [loading, setLoading] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [responseData, setResponseData] = useState({
    available: null,
    staffCount: '',
    message: ''
  })
  const [selectedAssignment, setSelectedAssignment] = useState(null)
  const [showTimeTracking, setShowTimeTracking] = useState(false)
  const [activeTab, setActiveTab] = useState(() => (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab')) || 'overview')
  const unreadChats = useUnreadChatCount(user?.id)
  useUnreadTitle(unreadChats)
  // Keep the open tab in the URL (?tab=chat) so a refresh stays on the same screen.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (activeTab === 'overview') url.searchParams.delete('tab')
    else url.searchParams.set('tab', activeTab)
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
  }, [activeTab])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [availFilter, setAvailFilter] = useState('pending')
  const [availQuery, setAvailQuery] = useState('')

  // Profile and Preferences state
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: ''
  })
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    pushNotifications: true,
    eventReminders: true,
    earningsAlerts: true,
    language: 'en'
  })
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileSuccess, setProfileSuccess] = useState('')

  // Load profile data when user is available
  useEffect(() => {
    if (user?.id) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || ''
      })
      
      // Load preferences from localStorage
      const savedPreferences = localStorage.getItem(`preferences_${user.id}`)
      if (savedPreferences) {
        try {
          setPreferences(JSON.parse(savedPreferences))
        } catch (e) {
          console.error('Failed to load preferences:', e)
        }
      }
    }
  }, [user])

  // Load team leader assignments from database
  const loadAssignments = async () => {
    if (!user?.id) {
      console.log('⚠️ Cannot load assignments - no user ID')
      return
    }

    try {
      setLoading(true)
      console.log('📋 Loading assignments for user ID:', user.id)
      const response = await fetch(`/api/team-leader-assignments/${user.id}`)
      console.log('Assignment response status:', response.status)
      if (response.ok) {
        const assignments = await response.json()
        console.log('Loaded assignments:', assignments)
        // Transform database assignments to match UI format
        const transformedAssignments = assignments.map(assignment => ({
          id: assignment.id,
          eventId: assignment.eventId,
          eventTitle: assignment.events?.title || 'Unknown Event',
          client: assignment.events?.client || 'Unknown Client',
          eventDate: assignment.events?.eventDate || assignment.assignedAt,
          location: assignment.events?.location || 'Unknown Location',
          staffAssigned: assignment.staffAssigned,
          assignedHours: assignment.assignedHours,
          actualHours: assignment.actualHours,
          status: assignment.status,
          totalWage: assignment.totalWage,
          commission: assignment.commission,
          entryTime: assignment.entryTime,
          exitTime: assignment.exitTime
        }))
        
        setMyAssignments(transformedAssignments)
        console.log('✅ Loaded', transformedAssignments.length, 'assignments')
      } else {
        const errorData = await response.json()
        console.error('Failed to load assignments:', errorData)
      }
    } catch (error) {
      console.error('Failed to load assignments:', error)
    } finally {
      setLoading(false)
    }
  }

  // Load user and assignments on component mount
  useEffect(() => {
    // User is loaded from props, just load assignments when user is available
    if (user?.id) {
      console.log('🔄 Loading assignments for user:', user.id)
      loadAssignments()
    }
  }, [user?.id])

  // Listen for navigation to settings from header dropdown
  useEffect(() => {
    const handleNavigateToSettings = () => {
      setActiveTab('settings')
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('navigate-to-settings', handleNavigateToSettings)
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('navigate-to-settings', handleNavigateToSettings)
      }
    }
  }, [])

  // Set up event listeners for assignment updates
  useEffect(() => {
    const handleAssignmentUpdate = () => {
      console.log('Assignment update event received, user ID:', user.id)
      if (user.id) {
        loadAssignments()
      } else {
        console.log('User ID not available yet, will retry when user is loaded')
      }
    }
    
    if (typeof window !== 'undefined') {
      window.addEventListener('assignment_created', handleAssignmentUpdate)
      window.addEventListener('admin_events_updated', handleAssignmentUpdate)
      console.log('Event listeners set up for assignment updates')
    }
    
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('assignment_created', handleAssignmentUpdate)
        window.removeEventListener('admin_events_updated', handleAssignmentUpdate)
      }
    }
  }, [user.id]) // Re-run when user.id changes

  // Load assignments when user is loaded
  useEffect(() => {
    if (user.id) {
      loadAssignments()
    }
  }, [user.id])

  const handleEventResponse = (event) => {
    setSelectedEvent(event)
    setStaffTouched(false)
    setResponseError('')
    
    const existingResponse = event.responses?.find(r => r.teamLeaderId === user.id)
    if (existingResponse) {
      setResponseData({
        available: existingResponse.available,
        staffCount: existingResponse.staffCount.toString(),
        message: existingResponse.message || ''
      })
    } else {
      setResponseData({
        available: null,
        staffCount: '',
        message: ''
      })
    }
  }

  // Staff count is required (1..staffNeeded) whenever the team leader says they're available.
  const getStaffCountError = () => {
    if (responseData.available !== true) return ''
    const raw = String(responseData.staffCount ?? '').trim()
    if (raw === '') return 'Enter how many staff you can provide.'
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 1) return 'Staff count must be a whole number of at least 1.'
    const max = parseInt(selectedEvent?.staffNeeded, 10)
    if (max > 0 && n > max) return `This event needs at most ${max} staff.`
    return ''
  }
  const staffCountError = getStaffCountError()
  const [staffTouched, setStaffTouched] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [responseError, setResponseError] = useState('')

  const submitResponse = async () => {
    if (responseData.available === null || !selectedEvent) return
    if (staffCountError) {
      setStaffTouched(true)
      return
    }

    setSubmitting(true)
    setResponseError('')
    try {
      // Use the actual logged-in user instead of default user
      const teamLeaderUser = user;
      
      // First, save to database
      const responsePayload = {
        teamLeaderId: teamLeaderUser.id,
        available: !!responseData.available,
        staffCount: responseData.available ? parseInt(responseData.staffCount || '0', 10) : 0,
        message: responseData.message || ''
      }

      const response = await fetch(`/api/events/${selectedEvent.id}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(responsePayload)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save response')
      }

      const savedResponse = await response.json()

      // Then update local state with the saved response
      const normalized = {
        id: savedResponse.id,
        teamLeaderId: teamLeaderUser.id,
        teamLeader: { name: teamLeaderUser.name, email: teamLeaderUser.email },
        available: savedResponse.available,
        staffCount: savedResponse.staffCount,
        message: savedResponse.message || '',
        respondedAt: savedResponse.respondedAt || new Date().toISOString()
      }

      const updatedEvents = events.map(ev => {
        if (ev.id !== selectedEvent.id) return ev
        const existingResponses = Array.isArray(ev.responses) ? ev.responses : []
        const idx = existingResponses.findIndex(r => r.teamLeaderId === teamLeaderUser.id)
        if (idx >= 0) {
          const merged = { ...existingResponses[idx], ...normalized, id: savedResponse.id }
          const copy = [...existingResponses]
          copy[idx] = merged
          return { ...ev, responses: copy }
        }
        return { ...ev, responses: [...existingResponses, normalized] }
      })

      setEvents(updatedEvents)
      
      // Update localStorage for admin dashboard sync
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('admin_events', JSON.stringify(updatedEvents))
          // Dispatch custom event to notify admin dashboard
          window.dispatchEvent(new CustomEvent('admin_events_updated'))
        }
      } catch (_) {}
      
      setSelectedEvent(null)
    } catch (error) {
      console.error('Failed to submit response:', error)
      setResponseError(error.message || 'Could not send your reply. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleTimeTracking = (assignment) => {
    setSelectedAssignment(assignment)
    setShowTimeTracking(true)
  }

  const onTimeUpdate = (updated) => {
    // the API returns the raw row; keep the event details we already show
    setMyAssignments((prev) =>
      prev.map((a) =>
        a.id === updated?.id
          ? {
              ...a,
              actualHours: updated.actualHours ?? a.actualHours,
              entryTime: updated.entryTime ?? a.entryTime,
              exitTime: updated.exitTime ?? a.exitTime,
              totalWage: updated.totalWage ?? a.totalWage,
              commission: updated.commission ?? a.commission,
              status: updated.status ?? a.status,
            }
          : a
      )
    )
    loadAssignments()
  }

  const saveProfile = async () => {
    setSavingProfile(true)
    setProfileError('')
    setProfileSuccess('')
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profileData.name, phone: profileData.phone })
      })
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update profile')
      }
      const updatedUser = await response.json()
      setUser({ ...user, ...updatedUser })
      localStorage.setItem('currentUser', JSON.stringify({ ...user, ...updatedUser }))
      setProfileSuccess('Profile updated successfully!')
      setTimeout(() => setProfileSuccess(''), 3000)
    } catch (error) {
      console.error('Profile update error:', error)
      setProfileError(error.message || 'Failed to update profile. Please try again.')
    } finally {
      setSavingProfile(false)
    }
  }

  const updatePreference = (key, value) => {
    const next = { ...preferences, [key]: value }
    setPreferences(next)
    try {
      localStorage.setItem(`preferences_${user.id}`, JSON.stringify(next))
    } catch (_) {}
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status) => {
    const statusConfig = {
      assigned: { text: 'Assigned', color: 'bg-sky-500/10 text-sky-700 dark:text-sky-300' },
      in_progress: { text: 'In Progress', color: 'bg-amber-500/10 text-amber-700 dark:text-amber-300' },
      completed: { text: 'Completed', color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
      paid: { text: 'Paid', color: 'bg-blue-500/10 text-blue-700 dark:text-blue-300' }
    }
    const config = statusConfig[status] || statusConfig.assigned
    return (
      <span className={`inline-flex w-fit whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${config.color}`}>
        {config.text}
      </span>
    )
  }

  const calculateWageBreakdown = (assignment) => {
    const basePay = 350
    const overtimeRate = 50
    const standardHours = 7
    const actualHours = assignment.actualHours || assignment.assignedHours || 7

    return {
      standardHours: Math.min(actualHours, standardHours),
      overtimeHours: Math.max(0, actualHours - standardHours),
      basePay: basePay,
      overtimePay: Math.max(0, (actualHours - standardHours) * overtimeRate),
      totalWage: assignment.totalWage || (basePay + Math.max(0, (actualHours - standardHours) * overtimeRate))
    }
  }

  const openEvents = events.filter(event => event.status === 'open')
  const myStats = {
    totalAssignments: myAssignments.length,
    completedAssignments: myAssignments.filter(a => a.status === 'completed' || a.status === 'paid').length,
    totalEarnings: myAssignments.reduce((sum, a) => sum + (parseFloat(a.totalWage) || 0) + (parseFloat(a.commission) || 0), 0),
    totalHours: myAssignments.reduce((sum, a) => sum + (parseFloat(a.actualHours) || parseFloat(a.assignedHours) || 0), 0)
  }

  // Chart data preparation
  const earningsChartData = myAssignments.map((assignment, index) => ({
    name: assignment.eventTitle.length > 15 ? assignment.eventTitle.substring(0, 15) + '...' : assignment.eventTitle,
    earnings: (parseFloat(assignment.totalWage) || 0) + (parseFloat(assignment.commission) || 0),
    hours: parseFloat(assignment.actualHours) || parseFloat(assignment.assignedHours) || 0,
    date: new Date(assignment.eventDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
  }))

  const statusDistribution = [
    { name: 'Completed', value: myAssignments.filter(a => a.status === 'completed').length, color: '#3b82f6' },
    { name: 'Paid', value: myAssignments.filter(a => a.status === 'paid').length, color: '#1e3a8a' },
    { name: 'Assigned', value: myAssignments.filter(a => a.status === 'assigned').length, color: '#93c5fd' }
  ].filter(item => item.value > 0)

  // Earnings per month for the 6 months ending with this month (from real assignments)
  const monthlyEarnings = (() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
      return { key: `${d.getFullYear()}-${d.getMonth()}`, month: d.toLocaleDateString('en-IN', { month: 'short' }), earnings: 0, hours: 0 }
    })
    const byKey = Object.fromEntries(months.map(m => [m.key, m]))
    myAssignments.forEach(a => {
      const d = new Date(a.eventDate)
      const bucket = !isNaN(d) && byKey[`${d.getFullYear()}-${d.getMonth()}`]
      if (!bucket) return
      bucket.earnings += (parseFloat(a.totalWage) || 0) + (parseFloat(a.commission) || 0)
      bucket.hours += parseFloat(a.actualHours) || parseFloat(a.assignedHours) || 0
    })
    return months
  })()

  const pendingResponses = openEvents.filter(e => !e.responses?.find(r => r.teamLeaderId === user.id)).length
  const tlSections = [
    {
      label: 'Primary',
      items: [
        { id: 'overview', label: 'Dashboard', icon: LayoutGrid },
        { id: 'available', label: 'Available Events', icon: Calendar, badge: pendingResponses || null },
        { id: 'assignments', label: 'My Assignments', icon: Briefcase },
        { id: 'calendar', label: 'Calendar', icon: CalendarDays },
        { id: 'earnings', label: 'Earnings', icon: Wallet },
      ],
    },
    {
      label: 'General',
      items: [
        { id: 'chat', label: 'Chat', icon: MessageSquare, count: unreadChats },
        { id: 'integrations', label: 'Integrations', icon: Plug },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ]
  const tlTabMeta = {
    overview: { title: 'Dashboard', subtitle: `Welcome back, ${user.name?.split(' ')[0] || ''} — here's your performance at a glance` },
    available: { title: 'Available Events', subtitle: 'Respond early to secure the best assignments' },
    assignments: { title: 'My Assignments', subtitle: 'Your assigned events and their status' },
    calendar: { title: 'Calendar', subtitle: 'Your assigned and open events, synced to Google Calendar' },
    earnings: { title: 'Earnings', subtitle: 'Wages, hours and payouts' },
    chat: { title: 'Chat', subtitle: 'Talk to your admin' },
    integrations: { title: 'Integrations', subtitle: 'Calendar, alerts and UPI payouts' },
    settings: { title: 'Settings', subtitle: 'Profile and preferences' },
  }
  const successRate = Math.round((myStats.completedAssignments / myStats.totalAssignments) * 100) || 0
  const overtime = myStats.totalHours - myAssignments.length * 7

  // ---- shared helpers for the redesigned screens ----
  const nowDate = new Date()
  const startOfToday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate())
  const myReply = (e) => e.responses?.find((r) => r.teamLeaderId === user.id)
  const isPast = (d) => new Date(d) < startOfToday
  const byDateAsc = (a, b) => new Date(a.eventDate) - new Date(b.eventDate)
  const relativeDay = (d) => {
    const date = new Date(d)
    if (isNaN(date)) return null
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    const diff = Math.round((day - startOfToday) / 86400000)
    if (diff === 0) return 'Today'
    if (diff === 1) return 'Tomorrow'
    if (diff > 1 && diff < 30) return `In ${diff} days`
    if (diff >= 30) return `In ${Math.round(diff / 30)} mo`
    return 'Past'
  }
  const timeOf = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  const dayOf = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  const typeIcon = (t = '') => {
    const k = t.toLowerCase()
    if (k.includes('wedding')) return Heart
    if (k.includes('conference')) return Mic
    if (k.includes('catering')) return UtensilsCrossed
    if (k.includes('hotel')) return Hotel
    if (k.includes('corporate')) return Briefcase
    return Sparkles
  }
  const payOf = (a) => (parseFloat(a.totalWage) || 0) + (parseFloat(a.commission) || 0)
  const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`
  const upcomingAssignments = myAssignments.filter((a) => !isPast(a.eventDate) && a.status !== 'paid' && a.status !== 'completed').sort(byDateAsc)
  const nextAssignment = upcomingAssignments[0]
  const awaitingReply = openEvents.filter((e) => !myReply(e) && !isPast(e.eventDate)).sort(byDateAsc)
  const hasRecentEarnings = monthlyEarnings.some((m) => m.earnings > 0)
  const paidTotal = myAssignments.filter((a) => a.status === 'paid').reduce((s, a) => s + payOf(a), 0)
  const pendingTotal = myAssignments.filter((a) => a.status !== 'paid').reduce((s, a) => s + payOf(a), 0)
  const hour = nowDate.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = user.name?.split(' ')[0] || 'there'
  const tlSidebar = (onClose) => (
    <AppSidebar
      sections={tlSections}
      activeTab={activeTab}
      onSelect={setActiveTab}
      user={user}
      avatarUrl="/avatar/person.png"
      workspace={workspace}
      onClose={onClose}
      promo={{
        icon: Calendar,
        title: pendingResponses ? `${pendingResponses} event${pendingResponses > 1 ? 's' : ''} need a reply` : 'You are all caught up',
        text: pendingResponses ? 'Early responses get priority when the admin assigns staff.' : 'New events will show up here as soon as they are posted.',
        cta: pendingResponses ? 'Respond now' : 'View events',
        onClick: () => setActiveTab('available'),
        dismissKey: `reply-${pendingResponses}`,
      }}
    />
  )

  return (
    <div className="relative min-h-screen">
      {/* Notification Banner */}
      {!['settings', 'chat', 'calendar'].includes(activeTab) && <NotificationBanner events={events} onView={() => setActiveTab('calendar')} />}

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-72 animate-in slide-in-from-left-8 duration-300">
            {tlSidebar(() => setSidebarOpen(false))}
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64">{tlSidebar()}</aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <DashboardHeader
          business={workspace?.memberships?.length > 1 ? workspace.memberships.find((m) => m.org_id === workspace.activeOrgId)?.org_name : null}
          user={user}
          onLogout={onLogout}
          onMenuToggle={() => setSidebarOpen(true)}
          menuBadge={unreadChats}
          title={tlTabMeta[activeTab]?.title}
          subtitle={tlTabMeta[activeTab]?.subtitle}
          notifications={pendingResponses}
          primaryAction={
            <Button onClick={() => setActiveTab('available')} className="h-10">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Respond to Events</span>
            </Button>
          }
        />

        <main className="flex-1 p-2 sm:p-3">
      <div className="app-canvas landing-dots min-h-[calc(100vh-5.25rem)] rounded-[28px]">
      <div className="mx-auto w-full max-w-[1440px] space-y-6 p-3 sm:p-5 lg:p-7">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsContent value="overview" className="mt-0 space-y-5">
            {/* Greeting + next shift */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <section className="lg-card lg-rise landing-dots flex flex-col justify-center gap-5 rounded-3xl p-6 xl:col-span-7">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{greeting}, {firstName}</h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {awaitingReply.length > 0
                      ? `${awaitingReply.length} upcoming event${awaitingReply.length > 1 ? 's are' : ' is'} waiting for your reply.`
                      : 'You have replied to every upcoming event.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => setActiveTab('available')}>
                    {awaitingReply.length > 0 ? 'Reply to events' : 'View events'} <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={() => setActiveTab('calendar')}>
                    <CalendarDays className="h-4 w-4" /> Open calendar
                  </Button>
                </div>
              </section>

              <SectionCard icon={CalendarClock} title="Next shift" className="xl:col-span-5">
                {nextAssignment ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <DateChip date={nextAssignment.eventDate} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{nextAssignment.eventTitle}</p>
                        <p className="truncate text-sm text-muted-foreground">{nextAssignment.client}</p>
                      </div>
                      <StatusPill status="assigned">{relativeDay(nextAssignment.eventDate)}</StatusPill>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <InfoChip icon={Clock}>{timeOf(nextAssignment.eventDate)}</InfoChip>
                      <InfoChip icon={MapPin} title={nextAssignment.location}>{nextAssignment.location}</InfoChip>
                      <InfoChip icon={Users}>{nextAssignment.staffAssigned} staff</InfoChip>
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <EventLinks event={{ title: nextAssignment.eventTitle, location: nextAssignment.location, eventDate: nextAssignment.eventDate }} compact />
                      {nextAssignment.status === 'assigned' && (
                        <Button size="sm" onClick={() => handleTimeTracking(nextAssignment)}><Clock className="h-3.5 w-3.5" /> Track time</Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="py-6 text-center text-sm text-muted-foreground">No upcoming shifts. Assigned events appear here.</p>
                )}
              </SectionCard>
            </div>

            {/* KPI row */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <GlassStat
                highlight
                label="Total Earnings"
                icon={Wallet}
                value={`₹${myStats.totalEarnings.toLocaleString('en-IN')}`}
                footnote={`₹${myStats.totalHours > 0 ? Math.round(myStats.totalEarnings / myStats.totalHours) : 0}/hour average`}
                onClick={() => setActiveTab('earnings')}
              />
              <GlassStat
                label="My Assignments"
                icon={Briefcase}
                value={myStats.totalAssignments}
                footnote={`${myStats.completedAssignments} completed · ${successRate}% success`}
                progress={successRate}
                onClick={() => setActiveTab('assignments')}
                style={{ animationDelay: '60ms' }}
              />
              <GlassStat
                label="Hours Worked"
                icon={Clock}
                value={`${myStats.totalHours.toFixed(1)}h`}
                footnote={overtime > 0 ? `+${overtime.toFixed(1)}h overtime` : 'No overtime'}
                style={{ animationDelay: '120ms' }}
              />
              <GlassStat
                label="Available Events"
                icon={Calendar}
                value={openEvents.length}
                footnote={`${pendingResponses} awaiting your response`}
                onClick={() => setActiveTab('available')}
                style={{ animationDelay: '180ms' }}
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <SectionCard icon={BarChart3} title="Earnings trend" description="Your earnings over the last 6 months" className="xl:col-span-8" bodyClassName="pl-1 pr-4 sm:pl-2">
                {hasRecentEarnings
                  ? <AreaChartComponent data={monthlyEarnings} />
                  : <EmptyState icon={TrendingUp} title="No earnings in the last 6 months" text="Your monthly pay is charted here once you are assigned to events." />}
              </SectionCard>

              <SectionCard icon={PieChart} title="Assignment status" description="Where your assignments stand" className="xl:col-span-4">
                {statusDistribution.length === 0 ? (
                  <EmptyState icon={Briefcase} title="No assignments yet" />
                ) : (
                  <>
                    <PieChartComponent data={statusDistribution} />
                    <div className="mt-3 space-y-2">
                      {statusDistribution.map((item) => (
                        <div key={item.name} className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 text-muted-foreground">
                            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                            {item.name}
                          </span>
                          <span className="font-semibold tabular-nums">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </SectionCard>
            </div>

            {/* Events still needing a reply */}
            <SectionCard
              icon={Calendar}
              title="Awaiting your reply"
              description="Soonest first"
              action={<Button variant="outline" size="sm" onClick={() => setActiveTab('available')}>View all</Button>}
            >
              {awaitingReply.length === 0 ? (
                <EmptyState icon={CheckCircle} title="You're all caught up" text="New events will show up here as soon as they are posted." />
              ) : (
                <ul className="space-y-2.5">
                  {awaitingReply.slice(0, 5).map((event) => (
                    <li key={event.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border p-3">
                      <DateChip date={event.eventDate} />
                      <div className="min-w-[10rem] flex-1">
                        <p className="truncate font-semibold">{event.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{timeOf(event.eventDate)} · {event.location} · {event.staffNeeded} staff</p>
                      </div>
                      <Button size="sm" onClick={() => handleEventResponse(event)}>Respond</Button>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </TabsContent>

          <TabsContent value="available" className="mt-0 space-y-5">
            {(() => {
              const needsReply = openEvents.filter((e) => !myReply(e))
              const responded = openEvents.filter((e) => myReply(e))
              const base = availFilter === 'pending' ? needsReply : availFilter === 'responded' ? responded : openEvents
              const q = availQuery.trim().toLowerCase()
              const list = base
                .filter((e) => !q || `${e.title} ${e.client} ${e.location} ${e.eventType}`.toLowerCase().includes(q))
                .sort((a, b) => {
                  const pa = isPast(a.eventDate) ? 1 : 0
                  const pb = isPast(b.eventDate) ? 1 : 0
                  if (pa !== pb) return pa - pb
                  const ra = myReply(a) ? 1 : 0
                  const rb = myReply(b) ? 1 : 0
                  if (ra !== rb) return ra - rb
                  return pa ? byDateAsc(b, a) : byDateAsc(a, b)
                })

              return (
                <>
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <Segmented
                      value={availFilter}
                      onChange={setAvailFilter}
                      className="lg-card"
                      options={[
                        { id: 'pending', label: 'Needs reply', count: needsReply.length },
                        { id: 'responded', label: 'Responded', count: responded.length },
                        { id: 'all', label: 'All', count: openEvents.length },
                      ]}
                    />
                    <FieldBox
                      id="event-search"
                      label="Search"
                      icon={Search}
                      type="search"
                      value={availQuery}
                      onChange={(e) => setAvailQuery(e.target.value)}
                      placeholder="Events, clients, places…"
                      className="w-full lg:w-80"
                    />
                  </div>

                  {eventsLoading ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="lg-card h-56 animate-pulse rounded-3xl" />
                      ))}
                    </div>
                  ) : list.length === 0 ? (
                    <EmptyState
                      className="lg-card"
                      icon={availFilter === 'pending' && !q ? CheckCircle : Calendar}
                      title={q ? 'No events match your search' : availFilter === 'pending' ? "You're all caught up" : availFilter === 'responded' ? 'No replies yet' : 'No open events'}
                      text={q ? 'Try a different name, client or location.' : availFilter === 'pending' ? 'You have replied to every open event. New events will appear here.' : 'Open events posted by the admin show up here.'}
                      action={availFilter !== 'all' && !q && openEvents.length > 0
                        ? <Button variant="outline" size="sm" onClick={() => setAvailFilter('all')}>Show all events</Button>
                        : null}
                    />
                  ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                      {list.map((event) => {
                        const reply = myReply(event)
                        const past = isPast(event.eventDate)
                        const rel = relativeDay(event.eventDate)
                        const others = (event.responses || []).filter((r) => r.teamLeaderId !== user.id).length
                        return (
                          <article key={event.id} className="lg-card lg-rise flex flex-col rounded-3xl p-5">
                            <div className="flex items-start gap-3.5">
                              <DateChip date={event.eventDate} muted={past} />
                              <div className="min-w-0 flex-1">
                                <h3 className="truncate text-base font-semibold" title={event.title}>{event.title}</h3>
                                <p className="truncate text-sm text-muted-foreground">{event.client} · {event.eventType}</p>
                                <StatusPill className="mt-2" status={!reply ? 'pending' : reply.available ? 'available' : 'unavailable'}>
                                  {reply?.available ? `Available · ${reply.staffCount} staff` : null}
                                </StatusPill>
                              </div>
                              <IconTile icon={typeIcon(event.eventType)} />
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                              <InfoChip icon={Clock}>{dayOf(event.eventDate)}, {timeOf(event.eventDate)}{rel ? ` · ${rel}` : ''}</InfoChip>
                              <InfoChip icon={MapPin} title={event.location}>{event.location || '—'}</InfoChip>
                              <InfoChip icon={Users}>{event.staffNeeded} staff needed</InfoChip>
                              <InfoChip icon={MessageSquare}>{others === 0 ? 'No other replies' : `${others} other repl${others > 1 ? 'ies' : 'y'}`}</InfoChip>
                            </div>

                            {event.requirements && (
                              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300/50 bg-amber-50 px-3 py-2 text-sm dark:border-amber-400/20 dark:bg-amber-400/10">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                                <p className="break-words text-amber-900 dark:text-amber-200">{event.requirements}</p>
                              </div>
                            )}

                            {reply?.message && (
                              <p className="mt-3 truncate rounded-2xl border border-border px-3 py-2 text-sm italic text-muted-foreground" title={reply.message}>
                                “{reply.message}”
                              </p>
                            )}

                            <div className="mt-auto pt-4">
                              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                                <p className="text-xs text-muted-foreground">
                                  {reply
                                    ? `You replied ${reply.respondedAt ? new Date(reply.respondedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}`
                                    : past ? 'This event date has passed' : 'Reply so the admin can staff this event'}
                                </p>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <EventLinks event={event} compact />
                                  <Button size="sm" variant={reply ? 'outline' : 'default'} onClick={() => handleEventResponse(event)} className="shrink-0">
                                    {reply ? 'Update reply' : 'Respond'}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  )}
                </>
              )
            })()}
          </TabsContent>

          <TabsContent value="assignments" className="mt-0 space-y-5">
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatTile icon={Briefcase} label="Total" value={myAssignments.length} />
              <StatTile icon={CalendarClock} label="Active" value={myAssignments.filter(a => a.status === 'assigned' || a.status === 'in_progress').length} />
              <StatTile icon={CheckCircle} label="Completed" value={myAssignments.filter(a => a.status === 'completed').length} />
              <StatTile icon={Wallet} label="Paid" value={myAssignments.filter(a => a.status === 'paid').length} />
            </div>

            <SectionCard
              icon={Briefcase}
              title="Assignments"
              description="Events the admin has assigned to you"
              action={
                <Button variant="outline" size="sm" onClick={loadAssignments} disabled={loading}>
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
                </Button>
              }
            >
              {myAssignments.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No assignments yet"
                  text="Reply to open events. Once the admin assigns you, they show up here."
                  action={<Button size="sm" onClick={() => setActiveTab('available')}>Browse events</Button>}
                />
              ) : (
                <ul className="space-y-3">
                  {myAssignments.map((assignment) => {
                    const hours = parseFloat(assignment.actualHours) || parseFloat(assignment.assignedHours) || 0
                    const ot = hours > 7 ? hours - 7 : 0
                    return (
                      <li key={assignment.id} className="flex flex-col gap-4 rounded-2xl border border-border p-4 lg:flex-row lg:items-center">
                        <div className="flex min-w-0 flex-1 items-start gap-4">
                          <DateChip date={assignment.eventDate} muted={isPast(assignment.eventDate)} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-semibold">{assignment.eventTitle}</p>
                              <StatusPill status={assignment.status} />
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {assignment.client}{assignment.location ? ` · ${assignment.location}` : ''}
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              <InfoChip icon={Users}>{assignment.staffAssigned} staff</InfoChip>
                              <InfoChip icon={Clock}>{hours}h{ot > 0 ? ` · +${ot.toFixed(1)} OT` : ''}</InfoChip>
                              <InfoChip icon={CalendarClock}>
                                {assignment.entryTime && assignment.exitTime
                                  ? `${timeOf(assignment.entryTime)} – ${timeOf(assignment.exitTime)}`
                                  : 'Time not logged'}
                              </InfoChip>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-4 lg:justify-end">
                          <div className="lg:text-right">
                            <p className="text-[11px] font-medium text-muted-foreground">Earnings</p>
                            <p className="text-lg font-bold tabular-nums">{inr(payOf(assignment))}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <EventLinks event={{ title: assignment.eventTitle, location: assignment.location, eventDate: assignment.eventDate }} compact />
                            {assignment.status === 'assigned' && (
                              <Button size="sm" onClick={() => handleTimeTracking(assignment)}>
                                <Clock className="h-3.5 w-3.5" /> Track time
                              </Button>
                            )}
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </SectionCard>
          </TabsContent>

          <TabsContent value="calendar" className="mt-0">
            {(() => {
              const HOUR = 3600000
              const assigned = myAssignments
                .filter((a) => a.eventDate)
                .map((a) => {
                  const start = new Date(a.eventDate)
                  return {
                    id: `a-${a.id}`,
                    title: a.eventTitle,
                    start,
                    end: new Date(start.getTime() + (Number(a.assignedHours) || 7) * HOUR),
                    location: a.location,
                    client: a.client,
                    staff: a.staffAssigned,
                    note: 'Your assignment',
                    kind: 'assigned',
                  }
                })
              const assignedEventIds = new Set(myAssignments.map((a) => a.eventId))
              const open = events
                .filter((e) => e.eventDate && !assignedEventIds.has(e.id) && (e.status || 'open') === 'open')
                .map((e) => {
                  const start = new Date(e.eventDate)
                  const setEnd = e.endDate ? new Date(e.endDate) : null
                  return {
                    id: `e-${e.id}`,
                    title: e.title,
                    start,
                    end: setEnd && setEnd > start ? setEnd : new Date(start.getTime() + 7 * HOUR),
                    location: e.location,
                    client: e.client,
                    eventType: e.eventType,
                    kind: 'open',
                  }
                })
              return (
                <CalendarView
                  items={[...assigned, ...open]}
                  onOpenIntegrations={() => setActiveTab('integrations')}
                />
              )
            })()}
          </TabsContent>

          <TabsContent value="earnings" className="mt-0 space-y-5">
            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <GlassStat highlight label="Total Earned" icon={Wallet} value={`₹${myStats.totalEarnings.toLocaleString('en-IN')}`} footnote={`${myStats.totalAssignments} assignments`} />
              <GlassStat label="Avg per Hour" icon={TrendingUp} value={`₹${myStats.totalHours > 0 ? Math.round(myStats.totalEarnings / myStats.totalHours) : 0}`} footnote="Across all assignments" style={{ animationDelay: '60ms' }} />
              <GlassStat label="Hours Worked" icon={Clock} value={`${myStats.totalHours.toFixed(1)}h`} footnote={overtime > 0 ? `+${overtime.toFixed(1)}h overtime` : 'No overtime'} style={{ animationDelay: '120ms' }} />
              <GlassStat label="Success Rate" icon={CheckCircle} value={`${successRate}%`} progress={successRate} footnote={`${myStats.completedAssignments} completed or paid`} style={{ animationDelay: '180ms' }} />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <StatTile icon={CircleDollarSign} label="Paid out" value={inr(paidTotal)} hint="Marked as paid by your admin" />
              <StatTile icon={CalendarClock} label="Yet to be paid" value={inr(pendingTotal)} hint="Assigned or completed, not yet paid" />
            </div>

            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <IndianRupee className="h-3.5 w-3.5 shrink-0" />
              Wage structure: ₹350 for a standard 7-hour shift + ₹50 per overtime hour, plus any commission.
            </p>

            {earningsChartData.length === 0 ? (
              <EmptyState className="lg-card" icon={Wallet} title="No earnings yet" text="Charts and your wage breakdown appear after your first assignment." />
            ) : (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <SectionCard icon={BarChart3} title="Earnings by event" description="What each assignment paid" bodyClassName="pl-1 pr-4 sm:pl-2">
                  <BarChartComponent data={earningsChartData} />
                </SectionCard>
                <SectionCard icon={Activity} title="Hours vs earnings" description="Dark line: earnings. Light line: hours." bodyClassName="pl-1 pr-4 sm:pl-2">
                  <LineChartComponent data={earningsChartData} />
                </SectionCard>
              </div>
            )}

            {/* Breakdown */}
            {myAssignments.length > 0 && (
              <SectionCard icon={Wallet} title="Wage breakdown" description="How each assignment's pay is calculated" bodyClassName="px-0 pb-2 pt-3">
                  <div className="overflow-x-auto lg-scroll">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="pl-6">Event</TableHead>
                          <TableHead className="text-center">Standard</TableHead>
                          <TableHead className="text-center">Overtime</TableHead>
                          <TableHead className="text-right">Base</TableHead>
                          <TableHead className="text-right">OT Pay</TableHead>
                          <TableHead className="text-right">Commission</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="pr-6">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {myAssignments.map((assignment) => {
                          const b = calculateWageBreakdown(assignment)
                          const commission = parseFloat(assignment.commission) || 0
                          return (
                            <TableRow key={assignment.id}>
                              <TableCell className="pl-6">
                                <p className="max-w-[200px] truncate font-semibold">{assignment.eventTitle}</p>
                                <p className="text-xs text-muted-foreground">{formatDate(assignment.eventDate)}</p>
                              </TableCell>
                              <TableCell className="text-center tabular-nums">{b.standardHours}h</TableCell>
                              <TableCell className="text-center tabular-nums">{b.overtimeHours > 0 ? `${b.overtimeHours}h` : '—'}</TableCell>
                              <TableCell className="text-right tabular-nums">₹{b.basePay}</TableCell>
                              <TableCell className="text-right tabular-nums">{b.overtimePay > 0 ? `₹${b.overtimePay}` : '—'}</TableCell>
                              <TableCell className="text-right tabular-nums">{commission > 0 ? `₹${commission.toLocaleString('en-IN')}` : '—'}</TableCell>
                              <TableCell className="text-right font-semibold tabular-nums">₹{(b.totalWage + commission).toLocaleString('en-IN')}</TableCell>
                              <TableCell className="pr-6"><StatusPill status={assignment.status} /></TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
              </SectionCard>
            )}
          </TabsContent>

          <TabsContent value="integrations" className="mt-0">
            <IntegrationsPage role="team_leader" user={user} />
          </TabsContent>

          <TabsContent value="chat" className="mt-0">
            <div className="h-[calc(100dvh-140px)] min-h-[480px] overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
              <ChatPage currentUserId={user?.id} />
            </div>
          </TabsContent>

          <TabsContent value="settings" className="mt-0">
  <SettingsLayout
    profile={{
      name: profileData.name || user?.name,
      email: profileData.email,
      subtitle: ['Team leader', workspace?.memberships?.find((m) => m.org_id === workspace?.activeOrgId)?.org_name].filter(Boolean).join(' · '),
    }}
    onLogout={onLogout}
    groups={[
{ label: 'Personal', items: [
{ id: 'profile', label: 'Profile', description: 'Name and phone number', icon: User, tile: 'bg-sky-500', content: (
<SectionCard>
              <form
                className="space-y-4"
                onSubmit={(e) => { e.preventDefault(); saveProfile() }}
              >
                {profileSuccess && (
                  <Alert className="rounded-2xl border-emerald-500/30 bg-emerald-500/10">
                    <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <AlertDescription className="text-emerald-800 dark:text-emerald-300">{profileSuccess}</AlertDescription>
                  </Alert>
                )}
                {profileError && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{profileError}</AlertDescription>
                  </Alert>
                )}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FieldBox
                    id="profile-name"
                    label="Full name"
                    icon={User}
                    required
                    value={profileData.name}
                    onChange={(e) => { setProfileData({ ...profileData, name: e.target.value }); setProfileError(''); setProfileSuccess('') }}
                    placeholder="Enter your full name"
                  />
                  <FieldBox
                    id="profile-phone"
                    label="Phone number"
                    icon={Phone}
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => { setProfileData({ ...profileData, phone: e.target.value }); setProfileError(''); setProfileSuccess('') }}
                    placeholder="+91 1234567890"
                  />
                  <FieldBox id="profile-email" className="md:col-span-2" label="Email address" icon={Mail} type="email" value={profileData.email} readOnly disabled hint="To change your email, go to Account" />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={savingProfile} className="px-8">
                    {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {savingProfile ? 'Saving…' : 'Save profile'}
                  </Button>
                </div>
              </form>
            </SectionCard>
) },
{ id: 'account', label: 'Account', description: 'Email, password, security', icon: ShieldCheck, tile: 'bg-emerald-500', content: (
<AccountSection email={profileData.email} workspace={workspace} businessSlot={<LeaveBusinessCard workspace={workspace} compact />} />
) },
{ id: 'notifications', label: 'Notifications', description: 'Alerts and reminders', icon: Bell, tile: 'bg-rose-500', content: (
<SectionCard description="Changes are saved on this device">
              <div className="space-y-3">
                {[
                  { key: 'emailNotifications', icon: Mail, title: 'Email notifications', text: 'Receive notifications via email' },
                  { key: 'pushNotifications', icon: Bell, title: 'Push notifications', text: 'Receive browser push notifications' },
                  { key: 'eventReminders', icon: CalendarClock, title: 'Event reminders', text: 'Get reminded about upcoming events' },
                  { key: 'earningsAlerts', icon: Wallet, title: 'Earnings alerts', text: 'Get notified about earnings updates' },
                ].map((row) => (
                  <SettingRow key={row.key} icon={row.icon} title={row.title} text={row.text}>
                    <Switch aria-label={row.title} checked={!!preferences[row.key]} onCheckedChange={(checked) => updatePreference(row.key, checked)} />
                  </SettingRow>
                ))}
              </div>
            </SectionCard>
) },
{ id: 'appearance', label: 'Appearance', description: 'Theme and language', icon: Sun, tile: 'bg-violet-500', content: (
<SectionCard>
              <div className="space-y-3">
                <SettingRow icon={theme === 'dark' ? Moon : Sun} title="Theme" text="Light or dark">
                  <Segmented value={theme} onChange={applyTheme} options={[{ id: 'light', label: 'Light', icon: Sun }, { id: 'dark', label: 'Dark', icon: Moon }]} />
                </SettingRow>
                <SettingRow icon={Globe} title="Language" text="Preferred language">
                  <select
                    aria-label="Language"
                    value={preferences.language}
                    onChange={(e) => updatePreference('language', e.target.value)}
                    className="h-11 rounded-2xl border border-input bg-card px-3.5 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="ta">Tamil</option>
                  </select>
                </SettingRow>
              </div>
            </SectionCard>
) }
] }
]}
  />
</TabsContent>
        </Tabs>

        {/* Event Response Dialog */}
        <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
          <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto lg-scroll">
            <DialogHeader>
              <DialogTitle className="text-xl">Respond to {selectedEvent?.title}</DialogTitle>
              <DialogDescription>
                Let the admin know if you can take this event and how many staff you can bring.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                {[
                  { icon: Briefcase, label: 'Client', value: selectedEvent?.client },
                  { icon: MapPin, label: 'Location', value: selectedEvent?.location },
                  { icon: Calendar, label: 'Date & time', value: formatDate(selectedEvent?.eventDate || '') },
                  { icon: Users, label: 'Staff needed', value: `${selectedEvent?.staffNeeded} people` },
                ].map((d) => (
                  <div key={d.label} className="rounded-2xl bg-surface px-3.5 py-2.5">
                    <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      <d.icon className="h-3.5 w-3.5" /> {d.label}
                    </p>
                    <p className="mt-1 truncate font-medium" title={d.value}>{d.value || '—'}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Are you available for this event? *</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      aria-pressed={responseData.available === true}
                      onClick={() => setResponseData({ ...responseData, available: true })}
                      className={`h-16 justify-start ${responseData.available === true ?
                        'border-emerald-500 bg-emerald-500/10 text-emerald-800 ring-1 ring-emerald-500 hover:bg-emerald-500/15 dark:text-emerald-200' :
                        ''
                      }`}
                    >
                      <ThumbsUp className="h-5 w-5 mr-2" />
                      <div className="text-left">
                        <p className="font-semibold">Yes, Available</p>
                        <p className="text-xs opacity-80">Ready to work</p>
                      </div>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      aria-pressed={responseData.available === false}
                      onClick={() => setResponseData({ ...responseData, available: false })}
                      className={`h-16 justify-start ${responseData.available === false ?
                        'border-rose-500 bg-rose-500/10 text-rose-800 ring-1 ring-rose-500 hover:bg-rose-500/15 dark:text-rose-200' :
                        ''
                      }`}
                    >
                      <ThumbsDown className="h-5 w-5 mr-2" />
                      <div className="text-left">
                        <p className="font-semibold">Not Available</p>
                        <p className="text-xs opacity-80">Cannot attend</p>
                      </div>
                    </Button>
                  </div>
                </div>

                {responseData.available === true && (
                  <div className="flex items-start gap-2">
                    <FieldBox
                      id="staffCount"
                      className="flex-1"
                      label="Staff you can provide *"
                      icon={Users}
                      type="number"
                      inputMode="numeric"
                      required
                      autoFocus
                      value={responseData.staffCount}
                      onChange={(e) => setResponseData({ ...responseData, staffCount: e.target.value })}
                      onBlur={() => setStaffTouched(true)}
                      placeholder="Number of staff members"
                      min="1"
                      max={selectedEvent?.staffNeeded}
                      step="1"
                      aria-invalid={staffTouched && !!staffCountError}
                      error={staffTouched ? staffCountError : ''}
                      hint={`Required · between 1 and ${selectedEvent?.staffNeeded} staff members`}
                    />
                    {[[-1, Minus, 'Remove one staff member'], [1, Plus, 'Add one staff member']].map(([step, Icon, label]) => (
                      <Button
                        key={step}
                        type="button"
                        variant="outline"
                        aria-label={label}
                        className="h-[60px] w-12 rounded-2xl px-0"
                        onClick={() => {
                          const max = parseInt(selectedEvent?.staffNeeded, 10) || Infinity
                          const next = Math.min(max, Math.max(1, (parseInt(responseData.staffCount, 10) || 0) + step))
                          setResponseData({ ...responseData, staffCount: String(next) })
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </Button>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  <Label htmlFor="message" className="text-sm font-medium">Message <span className="font-normal text-muted-foreground">(optional)</span></Label>
                  <Textarea
                    id="message"
                    value={responseData.message}
                    onChange={(e) => setResponseData({ ...responseData, message: e.target.value })}
                    placeholder="Any additional information, constraints, or questions..."
                    rows={3}
                    className="resize-none"
                  />
                </div>
              </div>

              {responseError && (
                <Alert variant="destructive">
                  <TriangleAlert className="h-4 w-4" />
                  <AlertDescription>{responseError}</AlertDescription>
                </Alert>
              )}

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedEvent(null)}
                  className="px-6"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={submitResponse}
                  disabled={submitting || responseData.available === null || !!staffCountError}
                  title={staffCountError || undefined}
                  className="px-6"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {submitting ? 'Sending…' : 'Submit Response'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Time Tracking Dialog */}
        <Dialog open={showTimeTracking} onOpenChange={setShowTimeTracking}>
          <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto lg-scroll">
            <DialogHeader>
              <DialogTitle className="text-xl">Track time</DialogTitle>
              <DialogDescription>{selectedAssignment?.eventTitle}: log your entry and exit times.</DialogDescription>
            </DialogHeader>
            <TimeTrackingForm
              assignment={selectedAssignment}
              onTimeUpdate={onTimeUpdate}
              onClose={() => setShowTimeTracking(false)}
            />
          </DialogContent>
        </Dialog>
      </div>
      </div>
        </main>
      </div>
    </div>
  )
}