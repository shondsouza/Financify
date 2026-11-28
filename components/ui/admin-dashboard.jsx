'use client'

import { useState, useEffect, useMemo } from 'react'
import { dbOperations } from '@/lib/supabase'
import { CalendarDays, FileSpreadsheet, IndianRupee, Loader2, Plug } from 'lucide-react'
import { CalendarView } from './calendar-view'
import { IntegrationsPage } from './integrations-page'
import { EventLinks, WhatsAppIcon } from './event-links'
import { UpiPayDialog } from './upi-pay-dialog'
import { DateTimePicker } from './date-time-picker'
import { assignmentShareText, downloadCsv, exportToGoogleSheets, whatsappUrl } from '@/lib/integrationsClient'
import { notifyEventChange } from '@/lib/integrationsClient'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Progress } from '@/components/ui/progress'
import { 
  Plus, Calendar, Users, DollarSign, Clock, CheckCircle, XCircle, 
  AlertTriangle, TrendingUp, MapPin, Building, Star, Eye,
  Filter, Download, RefreshCw, BarChart3, PieChart, Search,
  Zap, Target, Award, Activity, Play, Square, Menu, X,
  Home, Settings, Bell, ChevronRight, ArrowUp, ArrowDown, MessageSquare,
  User, Mail, Phone, Save, Moon, Sun, Globe, FileText, Wallet, ArrowUpRight,
  Briefcase, Heart, Hotel, Mic, UtensilsCrossed, Sparkles, LogOut,
  LayoutGrid, MoreVertical, ExternalLink, Trash2, Pencil
} from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart as RechartsPieChart, Cell, AreaChart, Area, Pie, ReferenceLine, ReferenceDot } from 'recharts'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import NotificationBanner from './notification-banner'
import TimeManagementDashboard from './time-management-dashboard'
import { generateProfessionalWageSlip } from '@/utils/pdfWageSlipGenerator'
import { generateSimpleWageSlip } from '@/utils/simplePdfGenerator'
import { generateMonthlyReport } from '@/utils/pdfMonthlyReportGenerator'
import ChatPage from '../../features/chat/simple/ChatPage'
import UserManagement from './user-management'
import { DashboardHeader } from './dashboard-header'
import { AppSidebar } from './app-sidebar'
import { AccountSection } from './account-settings'
import { SettingsLayout } from './settings-layout'
import { ShieldCheck } from 'lucide-react'
import useUnreadChatCount, { useUnreadTitle } from '../../features/chat/simple/useUnreadChatCount'
import { DateChip, EmptyState as KitEmpty, FieldBox, IconTile, InfoChip, Segmented, SectionCard, SettingRow, StatTile, StatusPill } from './tl-kit'
import { applyTheme, useTheme } from './theme-toggle'
import { LeaveBusinessCard } from './business-access'
import { CalendarClock, Check, CircleDollarSign, Type } from 'lucide-react'
import { GlassStat, GlassIcon, GlassTooltip, PageTitle, EmptyState, Tile3D, ACCENTS, GREEN_SCALE, inr, inrCompact } from './glass'

const EVENT_TYPE_STYLE = {
  'corporate event': { icon: Briefcase, accent: 'indigo' },
  wedding: { icon: Heart, accent: 'rose' },
  'hotel service': { icon: Hotel, accent: 'amber' },
  catering: { icon: UtensilsCrossed, accent: 'emerald' },
  conference: { icon: Mic, accent: 'violet' },
}
const eventTypeIcon = (type) => EVENT_TYPE_STYLE[type?.toLowerCase?.()]?.icon || Sparkles
const eventTypeAccent = (type) => EVENT_TYPE_STYLE[type?.toLowerCase?.()]?.accent || 'sky'
const formatShortDate = (d) => {
  if (!d) return 'No date'
  const date = new Date(d)
  return isNaN(date) ? 'No date' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
// DateTimePicker value: local "YYYY-MM-DDTHH:mm"
const toLocalInput = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (isNaN(d)) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const blankEventForm = () => ({
  title: '',
  client: '',
  eventType: '',
  eventDate: '',
  endDate: '',
  location: '',
  staffNeeded: '',
  expectedRevenue: '',
  budgetAllocated: '',
  requirements: '',
})

// Dark value bubble pinned above the chart's peak point (as in the reference design).
function PeakLabel({ viewBox, value }) {
  if (!viewBox) return null
  const { x, y } = viewBox
  const w = Math.max(48, String(value).length * 7 + 18)
  return (
    <g>
      <rect x={x - w / 2} y={y - 36} width={w} height={24} rx={12} fill="hsl(var(--foreground))" />
      <text x={x} y={y - 20} textAnchor="middle" fill="hsl(var(--background))" fontSize={11} fontWeight={700}>{value}</text>
    </g>
  )
}


export default function AdminDashboard({ onLogout, workspace } = {}) {
  const theme = useTheme()
  // Get user from localStorage or use default admin user
  const [user, setUser] = useState(null)
  
  // Load user from localStorage on component mount
  useEffect(() => {
    try {
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('currentUser') : null
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser)
        setUser(parsedUser)
        setProfileData({
          name: parsedUser.name || '',
          email: parsedUser.email || '',
          phone: parsedUser.phone || ''
        })
      } else {
        // Fallback to default admin user if not logged in
        const defaultUser = { id: 'admin-1', name: 'System Admin', email: 'admin@financify.com', role: 'admin' }
        setUser(defaultUser)
        setProfileData({
          name: defaultUser.name || '',
          email: defaultUser.email || '',
          phone: defaultUser.phone || ''
        })
      }
    } catch (err) {
      console.warn('Failed to load user from localStorage:', err)
      // Fallback to default admin user
      const defaultUser = { id: 'admin-1', name: 'System Admin', email: 'admin@financify.com', role: 'admin' }
      setUser(defaultUser)
      setProfileData({
        name: defaultUser.name || '',
        email: defaultUser.email || '',
        phone: defaultUser.phone || ''
      })
    }
  }, [])

  // Load preferences from localStorage
  useEffect(() => {
    if (user?.id) {
      const savedPreferences = localStorage.getItem(`preferences_${user.id}`)
      if (savedPreferences) {
        try {
          setPreferences(JSON.parse(savedPreferences))
        } catch (e) {
          console.error('Failed to load preferences:', e)
        }
      }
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

  
  const [events, setEvents] = useState([])
  const [fetching, setFetching] = useState(true)

  const [loading, setLoading] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [eventResponses, setEventResponses] = useState([])
  const [activeTab, setActiveTab] = useState(() => (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab')) || 'overview')
  const unreadChats = useUnreadChatCount(user?.id)
  useUnreadTitle(unreadChats)
  // Billing was removed: an old ?tab=billing link goes to the dashboard instead of a blank page.
  useEffect(() => { if (activeTab === 'billing') setActiveTab('overview') }, [activeTab])
  // Keep the open tab in the URL (?tab=chat) so a refresh stays on the same screen.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (activeTab === 'overview') url.searchParams.delete('tab')
    else url.searchParams.set('tab', activeTab)
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
  }, [activeTab])
  const [wageSettings, setWageSettings] = useState({ basePay: 350, standardHours: 7, overtimeRate: 50 })
  const [savingWage, setSavingWage] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [teamLeaderPerformance, setTeamLeaderPerformance] = useState([])
  const [loadingPerformance, setLoadingPerformance] = useState(false)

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

  // Form state with validation
  const [formData, setFormData] = useState(blankEventForm)

  const [formErrors, setFormErrors] = useState({})

  // Fetch from Supabase
  const refetchEvents = async () => {
    setFetching(true)
    try {
      const { data, error } = await dbOperations.getEvents()
      if (error) {
        console.error('Failed to fetch events:', error)
      } else {
        const eventsData = data || []
        setEvents(eventsData)

        // Save to localStorage for team leader dashboard sync
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('admin_events', JSON.stringify(eventsData))
          }
        } catch (err) {
          console.warn('Failed to save events to localStorage:', err)
        }
      }
    } catch (err) {
      console.error('Failed to fetch events:', err)
    } finally {
      setFetching(false)
    }
  }
  useEffect(() => {
    refetchEvents()
    // Load wage settings
    ;(async () => {
      try {
        const res = await fetch('/api/wage-settings', { method: 'GET' })
        if (res.ok) {
          const data = await res.json()
          if (data) setWageSettings({
            basePay: parseFloat(data.basePay) || 350,
            standardHours: parseFloat(data.standardHours) || 7,
            overtimeRate: parseFloat(data.overtimeRate) || 50
          })
        }
      } catch (e) {
        console.warn('Failed to load wage settings', e)
      }
    })()
    
    // Load team leader performance data
    fetchTeamLeaderPerformance()
    
    const vis = () => { if (document.visibilityState === 'visible') refetchEvents() }
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [])

  // Reload performance when events change (assignments might have been created/updated)
  useEffect(() => {
    if (events.length > 0) {
      // Add a small delay to ensure assignments are also updated
      const timer = setTimeout(() => {
        fetchTeamLeaderPerformance()
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [events.length])

  // ---- Real dashboard numbers, derived from events + their assignments ----
  const num = (v) => parseFloat(v) || 0
  const allAssignments = useMemo(
    () => events.flatMap((e) => (e.assignments || []).map((a) => ({ ...a, _event: e }))),
    [events]
  )

  const stats = useMemo(() => {
    const wageOf = (a) => num(a.totalWage) + num(a.commission)
    const done = allAssignments.filter((a) => a.status === 'completed' || a.status === 'paid')
    const staffed = events.filter((e) => e.status !== 'open' || (e.assignments || []).length > 0)
    return {
      totalEvents: events.length,
      openEvents: events.filter((e) => e.status === 'open').length,
      staffedEvents: staffed.length,
      totalRevenue: events.reduce((sum, e) => sum + num(e.expectedRevenue), 0),
      totalWages: allAssignments.reduce((sum, a) => sum + wageOf(a), 0),
      totalHours: allAssignments.reduce((sum, a) => sum + (num(a.actualHours) || num(a.assignedHours)), 0),
      activeAssignments: allAssignments.filter((a) => a.status !== 'paid').length,
      completionRate: allAssignments.length ? Math.round((done.length / allAssignments.length) * 100) : 0,
    }
  }, [events, allAssignments])

  // Cash flow: 6 months ending at the latest month that has events (or this month)
  const revenueData = useMemo(() => {
    const monthKey = (d) => `${d.getFullYear()}-${d.getMonth()}`
    const hasMoney = (e) => num(e.expectedRevenue) > 0 || (e.assignments || []).some((a) => num(a.totalWage) + num(a.commission) > 0)
    const dated = events.filter(hasMoney).map((e) => new Date(e.eventDate)).filter((d) => !isNaN(d))
    const now = new Date()
    const latest = dated.length ? new Date(Math.max(...dated)) : now
    const end = latest > now ? now : latest
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(end.getFullYear(), end.getMonth() - 5 + i, 1)
      return { key: monthKey(d), month: d.toLocaleDateString('en-IN', { month: 'short' }), label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), revenue: 0, expenses: 0 }
    })
    const byKey = Object.fromEntries(months.map((m) => [m.key, m]))
    events.forEach((e) => {
      const d = new Date(e.eventDate)
      const bucket = !isNaN(d) && byKey[monthKey(d)]
      if (!bucket) return
      bucket.revenue += num(e.expectedRevenue)
      bucket.expenses += (e.assignments || []).reduce((s, a) => s + num(a.totalWage) + num(a.commission), 0)
    })
    return months
  }, [events])

  const revenueDelta = useMemo(() => {
    const [prev, last] = revenueData.slice(-2).map((m) => m.revenue)
    return prev > 0 ? Math.round(((last - prev) / prev) * 100) : undefined
  }, [revenueData])

  // Event mix: share of events by type
  const eventTypeData = useMemo(() => {
    const counts = {}
    events.forEach((e) => {
      const t = e.eventType || 'Other'
      counts[t] = (counts[t] || 0) + 1
    })
    const total = events.length || 1
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        count,
        value: Math.round((count / total) * 100),
        color: ACCENTS[eventTypeAccent(name)]?.hex || '#3b82f6',
      }))
  }, [events])

  // Staffing coverage for the 7 most recent events: staff assigned vs staff needed
  const staffUtilizationData = useMemo(
    () =>
      [...events]
        .filter((e) => num(e.staffNeeded) > 0)
        .sort((a, b) => new Date(b.eventDate || 0) - new Date(a.eventDate || 0))
        .slice(0, 7)
        .reverse()
        .map((e) => {
          const assigned = (e.assignments || []).reduce((s, a) => s + num(a.staffAssigned), 0)
          return {
            date: e.eventDate,
            name: e.title,
            utilization: Math.min(100, Math.round((assigned / num(e.staffNeeded)) * 100)),
          }
        }),
    [events]
  )

  // Fetch real team leader performance data (overall/all-time)
  const fetchTeamLeaderPerformance = async () => {
    setLoadingPerformance(true)
    try {
      // Fetch all team leaders
      const { data: allUsers, error: usersError } = await dbOperations.getUsers()
      if (usersError || !allUsers) {
        console.warn('No users found:', usersError)
        setTeamLeaderPerformance([])
        return
      }

      const teamLeaders = allUsers.filter(user => user.role === 'team_leader' && user.isActive)
      if (teamLeaders.length === 0) {
        console.warn('No active team leaders found')
        setTeamLeaderPerformance([])
        return
      }

      // Fetch performance data for each team leader
      const performanceData = await Promise.all(
        teamLeaders.map(async (leader) => {
          try {
            // Fetch all assignments (overall performance, not just this month)
            const { data: assignments, error: assignmentsError } = await dbOperations.getTeamLeaderAssignments(leader.id)
            
            if (assignmentsError || !assignments) {
              console.warn(`Failed to fetch assignments for ${leader.name}:`, assignmentsError)
              return null
            }

            // Use all assignments for overall performance
            if (assignments.length === 0) {
              return null // Skip team leaders with no assignments
            }

            // Calculate metrics based on all assignments
            const completedAssignments = assignments.filter(a => 
              a.status === 'completed' || a.status === 'paid'
            )
            
            const totalEarnings = assignments.reduce((sum, a) => {
              return sum + (parseFloat(a.totalWage) || 0) + (parseFloat(a.commission) || 0)
            }, 0)

            const completionRate = assignments.length > 0 
              ? (completedAssignments.length / assignments.length) * 100 
              : 0

            // Calculate rating based on completion rate (0-5 scale)
            // 100% = 5.0, 80% = 4.5, 60% = 4.0, 40% = 3.5, 20% = 3.0, 0% = 2.5
            const rating = Math.max(2.5, Math.min(5.0, 2.5 + (completionRate / 100) * 2.5))

            return {
              id: leader.id,
              name: leader.name,
              events: assignments.length,
              rating: Math.round(rating * 10) / 10, // Round to 1 decimal
              earnings: totalEarnings,
              hours: assignments.reduce((sum, a) => sum + (parseFloat(a.actualHours) || parseFloat(a.assignedHours) || 0), 0),
              completed: completedAssignments.length,
              completionRate: Math.round(completionRate)
            }
          } catch (error) {
            console.error(`Error calculating performance for ${leader.name}:`, error)
            return null
          }
        })
      )

      // Filter out null values and sort by earnings (descending), then by completion rate
      const validPerformance = performanceData
        .filter(p => p !== null)
        .sort((a, b) => {
          // Primary sort: earnings
          if (b.earnings !== a.earnings) {
            return b.earnings - a.earnings
          }
          // Secondary sort: completion rate
          return b.completionRate - a.completionRate
        })
        .slice(0, 5) // Top 5 performers

      setTeamLeaderPerformance(validPerformance)
    } catch (error) {
      console.error('Error fetching team leader performance:', error)
      setTeamLeaderPerformance([])
    } finally {
      setLoadingPerformance(false)
    }
  }

  // Form validation
  const validateForm = () => {
    const errors = {}
    if (!formData.title.trim()) errors.title = 'Event title is required'
    if (!formData.client.trim()) errors.client = 'Client name is required'
    if (!formData.eventType) errors.eventType = 'Event type is required'
    if (!formData.eventDate) errors.eventDate = 'Event date is required'
    if (!formData.location.trim()) errors.location = 'Location is required'
    if (!formData.staffNeeded || formData.staffNeeded < 1) errors.staffNeeded = 'Valid staff count is required'
    
    // A new date has to be in the future. Editing keeps the saved time even if it has passed.
    if (formData.eventDate) {
      const submitted = new Date(formData.eventDate)
      const original = editingEvent?.eventDate ? new Date(editingEvent.eventDate) : null
      const unchanged = original && Math.abs(submitted.getTime() - original.getTime()) < 60_000
      if (!unchanged && submitted <= new Date()) errors.eventDate = 'Event date must be in the future'
    }
    if (formData.endDate && formData.eventDate && new Date(formData.endDate) <= new Date(formData.eventDate)) {
      errors.endDate = 'End time must be after the start'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleCreateEvent = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setLoading(true)
    
    try {
      console.log('Creating event with payload:', formData)
      const payload = {
        title: formData.title.trim(),
        client: formData.client.trim(),
        eventType: formData.eventType,
        eventDate: new Date(formData.eventDate).toISOString(),
        endDate: formData.endDate ? new Date(formData.endDate).toISOString() : null,
        location: formData.location.trim(),
        staffNeeded: parseInt(formData.staffNeeded, 10),
        expectedRevenue: formData.expectedRevenue ? parseInt(formData.expectedRevenue, 10) : null,
        budgetAllocated: formData.budgetAllocated ? parseInt(formData.budgetAllocated, 10) : null,
        requirements: formData.requirements.trim(),
      }
      if (editingEvent) {
        const { data, error } = await dbOperations.updateEvent(editingEvent.id, payload)
        if (error) {
          setFormErrors({ _form: error.message || 'Could not save the event. Please try again.' })
        } else {
          const updatedEvents = events.map((event) => event.id === editingEvent.id ? { ...event, ...data } : event)
          setEvents(updatedEvents)
          setShowCreateForm(false)
          resetForm()
          notifyEventChange(editingEvent.id)
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('admin_events', JSON.stringify(updatedEvents))
              window.dispatchEvent(new CustomEvent('admin_events_updated'))
            }
          } catch (err) {
            console.warn('Failed to save events to localStorage:', err)
          }
          toast({ title: 'Event updated', description: data.title })
        }
        return
      }
      console.log('Calling dbOperations.createEvent with:', payload)
      const { data, error } = await dbOperations.createEvent({ ...payload, status: 'open', createdBy: user?.id })
      console.log('Create event result:', { data, error })
      if (error) {
        console.error('Failed to create event:', error)
        setFormErrors({ _form: error.message || 'Could not create the event. Please try again.' })
      } else {
        const updatedEvents = [data, ...events]
        setEvents(updatedEvents)
        setShowCreateForm(false)
        resetForm()
        // connected calendars + Telegram/email alerts to team leaders
        notifyEventChange(data.id, { notify: 'new-event' })
        
        // Save to localStorage for team leader dashboard sync
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('admin_events', JSON.stringify(updatedEvents))
            // Dispatch custom event to notify team leader dashboard
            window.dispatchEvent(new CustomEvent('admin_events_updated'))
          }
        } catch (err) {
          console.warn('Failed to save events to localStorage:', err)
        }
        
        // Event created successfully - no popup needed
      }
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setFormData(blankEventForm())
    setFormErrors({})
    setEditingEvent(null)
  }

  const openCreate = () => {
    resetForm()
    setShowCreateForm(true)
  }

  const openEdit = (event) => {
    setEditingEvent(event)
    setFormData({
      title: event.title || '',
      client: event.client || '',
      eventType: event.eventType || '',
      eventDate: toLocalInput(event.eventDate),
      endDate: toLocalInput(event.endDate),
      location: event.location || '',
      staffNeeded: event.staffNeeded ?? '',
      expectedRevenue: event.expectedRevenue ?? '',
      budgetAllocated: event.budgetAllocated ?? '',
      requirements: event.requirements || '',
    })
    setFormErrors({})
    setShowCreateForm(true)
  }

  const loadEventResponses = (event) => {
    setSelectedEvent(event)
    setEventResponses(event.responses || [])
  }

  const createAssignment = async (eventId, teamLeaderId, staffCount) => {
    try {
      // Create assignment in database
      const assignmentData = {
        eventId: eventId,
        teamLeaderId: teamLeaderId,
        staffAssigned: parseInt(staffCount),
        assignedHours: 7.0, // Default 7 hours
        commission: 0
      }

      const response = await fetch('/api/assignments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(assignmentData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create assignment')
      }

      // assigned team leader's calendar + Telegram/email alert
      notifyEventChange(eventId, { notify: 'assigned', teamLeaderId })

      // Update local state
      const updatedEvents = events.map(event => 
        event.id === eventId 
          ? { ...event, status: 'assigned' }
          : event
      )
      setEvents(updatedEvents)
      setSelectedEvent(null)
      
      // Save to localStorage for team leader dashboard sync
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('admin_events', JSON.stringify(updatedEvents))
          // Dispatch custom event to notify team leader dashboard
          window.dispatchEvent(new CustomEvent('admin_events_updated'))
          window.dispatchEvent(new CustomEvent('assignment_created'))
        }
      } catch (err) {
        console.warn('Failed to save events to localStorage:', err)
      }
      
    } catch (error) {
      console.error('Failed to create assignment:', error)
    }
  }

  const deleteEvent = async (eventId) => {
    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
      return
    }

    setLoading(true)
    
    try {
      const { error } = await dbOperations.deleteEvent(eventId)
      if (error) {
        console.error('Failed to delete event:', error)
        alert('Failed to delete event. Please try again.')
        return
      }

      // remove it from connected calendars
      notifyEventChange(eventId, { action: 'delete' })

      // Remove event from local state
      const updatedEvents = events.filter(event => event.id !== eventId)
      setEvents(updatedEvents)
      // Save to localStorage for team leader dashboard sync
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('admin_events', JSON.stringify(updatedEvents))
          // Dispatch custom event to notify team leader dashboard
          window.dispatchEvent(new CustomEvent('admin_events_updated'))
        }
      } catch (err) {
        console.warn('Failed to save events to localStorage:', err)
      }
      
      alert('Event deleted successfully!')
    } catch (err) {
      console.error('Error deleting event:', err)
      alert('An error occurred while deleting the event.')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString) => {
    try {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
    } catch (error) {
      return 'Invalid Date'
    }
  }

  const saveProfile = async () => {
    setSavingProfile(true)
    setProfileError('')
    setProfileSuccess('')
    try {
      const response = await fetch(`/api/users/${user?.id}`, {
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
      localStorage.setItem(`preferences_${user?.id}`, JSON.stringify(next))
    } catch (_) {}
  }

  const saveWageSettings = async () => {
    setSavingWage(true)
    try {
      const response = await fetch('/api/wage-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          basePay: parseFloat(wageSettings.basePay),
          standardHours: parseFloat(wageSettings.standardHours),
          overtimeRate: parseFloat(wageSettings.overtimeRate)
        })
      })
      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || '')
      }
      toast({ title: 'Wage rules saved', duration: 3000 })
    } catch (e) {
      toast({ title: 'Could not save wage rules', description: 'Please try again.', variant: 'destructive', duration: 5000 })
    } finally {
      setSavingWage(false)
    }
  }

  const getStatusBadge = (status) => {
    const statusConfig = {
      open: { variant: 'outline', icon: Clock, text: 'Open', className: 'text-sky-700 bg-sky-500/10 border-transparent hover:bg-sky-500/10 dark:text-sky-300' },
      assigned: { variant: 'default', icon: Users, text: 'Assigned', className: 'text-amber-700 bg-amber-500/10 border-transparent hover:bg-amber-500/10 dark:text-amber-300' },
      completed: { variant: 'default', icon: CheckCircle, text: 'Completed', className: 'text-emerald-700 bg-emerald-500/10 border-transparent hover:bg-emerald-500/10 dark:text-emerald-300' },
      cancelled: { variant: 'destructive', icon: XCircle, text: 'Cancelled', className: 'text-rose-700 bg-rose-500/10 border-transparent hover:bg-rose-500/10 dark:text-rose-300' }
    }
    
    const config = statusConfig[status] || statusConfig.open
    const Icon = config.icon
    
    return (
      <Badge className={`${config.className} inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold shadow-none`}>
        {config.text}
      </Badge>
    )
  }

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.client?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.location?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === 'all' || event.status === filterStatus
    return matchesSearch && matchesFilter
  })

  // Close sidebar on mobile when clicking outside and listen for resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  const netProfit = (stats.totalRevenue || 0) - (stats.totalWages || 0)
  const profitMargin = stats.totalRevenue ? Math.round((netProfit / stats.totalRevenue) * 100) : 0
  const avgUtilization = staffUtilizationData.length
    ? Math.round(staffUtilizationData.reduce((sum, d) => sum + d.utilization, 0) / staffUtilizationData.length)
    : 0
  const recentEvents = [...events]
    .sort((a, b) => new Date(b.eventDate || 0) - new Date(a.eventDate || 0))
    .slice(0, 6)

  const tabMeta = {
    overview: { title: 'Overview', subtitle: null },
    events: { title: 'Events', subtitle: 'Create, review and staff your events' },
    calendar: { title: 'Calendar', subtitle: 'Current and upcoming events, synced to Google Calendar' },
    assignments: { title: 'Assignments', subtitle: 'Staff allocations and wage breakdowns' },
    'time-management': { title: 'Time Management', subtitle: 'Shift logs and hours worked' },
    'user-management': { title: 'Team', subtitle: 'Invite team leaders and manage members' },
    chat: { title: 'Chat', subtitle: 'Talk to your team leaders' },
    integrations: { title: 'Integrations', subtitle: 'Calendars, alerts, payments and exports' },
    settings: { title: 'Settings', subtitle: 'Profile, preferences and wage rules' },
  }

  const handleMonthlyReport = async () => {
    const monthData = {
      monthYear: new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long' }),
      totalEvents: stats.totalEvents,
      totalRevenue: stats.totalRevenue,
      totalWages: stats.totalWages,
      events: events.slice(0, 5).map(event => ({
        title: event.title,
        client: event.client,
        eventDate: event.eventDate,
        staffCount: event.staffNeeded,
        revenue: event.expectedRevenue || 0,
        wages: (event.assignments || []).reduce((s, a) => s + num(a.totalWage) + num(a.commission), 0)
      })),
      teamLeaders: teamLeaderPerformance.map(l => ({
        name: l.name,
        eventsAssigned: l.events,
        totalHours: l.hours || 0,
        totalEarnings: l.earnings,
        avgRating: l.rating,
        efficiency: l.completionRate >= 90 ? 'Excellent' : l.completionRate >= 70 ? 'Good' : 'Needs attention'
      }))
    }
    await generateMonthlyReport(monthData)
  }

  const firstName = user?.name?.split(' ')[0] || 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const avgMonthlyRevenue = Math.round(revenueData.reduce((s, m) => s + m.revenue, 0) / (revenueData.length || 1))
  const [recentQuery, setRecentQuery] = useState('')
  const tableEvents = recentEvents.length
    ? [...events]
        .sort((a, b) => new Date(b.eventDate || 0) - new Date(a.eventDate || 0))
        .filter((e) => !recentQuery || `${e.title} ${e.client} ${e.location}`.toLowerCase().includes(recentQuery.toLowerCase()))
        .slice(0, 6)
    : []
  const peakMonth = revenueData.reduce((best, m) => (m.revenue > (best?.revenue ?? 0) ? m : best), null)
  const chartGrid = 'hsl(var(--border))'
  const chartTick = { fontSize: 12, fill: 'hsl(var(--muted-foreground))' }

  return (
    <div className="relative min-h-screen">
      {/* Notification Banner - Hide when on settings tab */}
      {!['settings', 'chat', 'calendar'].includes(activeTab) && <NotificationBanner events={events} onView={() => setActiveTab('calendar')} />}

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/40 transition-opacity" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-72 animate-in slide-in-from-left-8 duration-300">
            <SidebarContent unreadChats={unreadChats}
              user={user}
              setSidebarOpen={setSidebarOpen}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onReport={handleMonthlyReport}
              workspace={workspace}
            />
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64">
        <SidebarContent unreadChats={unreadChats} user={user} activeTab={activeTab} setActiveTab={setActiveTab} onReport={handleMonthlyReport} workspace={workspace} />
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <DashboardHeader
          business={workspace?.memberships?.length > 1 ? workspace.memberships.find((m) => m.org_id === workspace.activeOrgId)?.org_name : null}
          user={user}
          onLogout={onLogout}
          onMenuToggle={() => setSidebarOpen(true)}
          menuBadge={unreadChats}
          title={activeTab === 'overview' ? 'Admin Dashboard' : tabMeta[activeTab]?.title}
          subtitle={activeTab === 'overview' ? `${greeting}, ${firstName} — here's your workforce at a glance` : tabMeta[activeTab]?.subtitle}
          notifications={stats.openEvents}
          searchValue={searchTerm}
          onSearch={(v) => {
            setSearchTerm(v)
            if (v && activeTab !== 'events') setActiveTab('events')
          }}
          primaryAction={
            <Button onClick={openCreate} className="h-10">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add New</span>
            </Button>
          }
        />

        <main className="flex-1 p-2 sm:p-3">
          <div className="app-canvas landing-dots min-h-[calc(100vh-5.25rem)] rounded-[28px]">
          <div className="mx-auto w-full max-w-[1440px] space-y-6 p-3 sm:p-5 lg:p-7">
            {/* Main Tabs Content */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsContent value="overview" className="mt-0 space-y-5">
                {/* KPI row */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                  <GlassStat
                    highlight
                    label="Net Profit"
                    icon={Wallet}
                    value={inr(netProfit)}
                    footnote={`${profitMargin}% margin · revenue − wages`}
                    onClick={handleMonthlyReport}
                  />
                  <GlassStat
                    label="Expected Revenue"
                    icon={TrendingUp}
                    value={inr(stats.totalRevenue)}
                    delta={revenueDelta}
                    footnote={revenueDelta === undefined ? 'Across all events' : 'vs previous month'}
                    style={{ animationDelay: '60ms' }}
                  />
                  <GlassStat
                    label="Total Wages"
                    icon={Users}
                    value={inr(stats.totalWages)}
                    footnote={`${allAssignments.length} assignments · ${stats.activeAssignments} unpaid`}
                    onClick={() => setActiveTab('assignments')}
                    style={{ animationDelay: '120ms' }}
                  />
                  <GlassStat
                    label="Total Events"
                    icon={Calendar}
                    value={stats.totalEvents}
                    footnote={`${stats.openEvents} open · ${stats.staffedEvents} staffed`}
                    progress={stats.totalEvents ? (stats.staffedEvents / stats.totalEvents) * 100 : 0}
                    onClick={() => setActiveTab('events')}
                    style={{ animationDelay: '180ms' }}
                  />
                </div>

                {/* Row 2: cash flow + event mix */}
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                  <Card className="lg-rise rounded-2xl xl:col-span-8">
                    <CardHeader className="space-y-3 pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <CardTitle className="flex items-center gap-2 text-[15px]">
                          <BarChart3 className="h-4 w-4 text-muted-foreground" /> Cash Flow
                        </CardTitle>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5" />
                            {revenueData[0]?.label} – {revenueData[5]?.label}
                          </span>
                          <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleMonthlyReport} title="Download monthly report">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-2">
                          Avg. monthly revenue
                          <span className="rounded-md bg-brand px-2 py-0.5 font-bold text-brand-foreground">{inrCompact(avgMonthlyRevenue)}</span>
                        </span>
                        <span>Wages paid <span className="font-semibold text-foreground">{inr(stats.totalWages)}</span></span>
                      </div>
                    </CardHeader>
                    <CardContent className="pl-1 pr-2">
                      <ResponsiveContainer width="100%" height={290}>
                        <AreaChart data={revenueData} margin={{ top: 40, right: 32, left: 0, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gRevenue" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid vertical={false} stroke={chartGrid} strokeDasharray="4 4" />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={chartTick} dy={8} />
                          <YAxis axisLine={false} tickLine={false} tick={chartTick} tickFormatter={inrCompact} width={56} />
                          <Tooltip
                            cursor={{ stroke: 'hsl(var(--foreground))', strokeWidth: 1, strokeDasharray: '4 4' }}
                            content={<GlassTooltip formatter={(v) => inr(v)} labelFormatter={(m) => revenueData.find((x) => x.month === m)?.label || m} />}
                          />
                          <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gRevenue)" activeDot={{ r: 5, strokeWidth: 2, stroke: 'hsl(var(--card))', fill: '#1e3a8a' }} />
                          {peakMonth && (
                            <ReferenceLine x={peakMonth.month} stroke="hsl(var(--foreground))" strokeOpacity={0.55} strokeDasharray="4 4" />
                          )}
                          {peakMonth && (
                            <ReferenceDot
                              x={peakMonth.month}
                              y={peakMonth.revenue}
                              r={5}
                              fill="#1e3a8a"
                              stroke="#ffffff"
                              strokeWidth={2}
                              label={<PeakLabel value={inrCompact(peakMonth.revenue)} />}
                            />
                          )}
                        </AreaChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  <Card className="lg-rise rounded-2xl xl:col-span-4">
                    <CardHeader className="pb-0">
                      <CardTitle className="flex items-center gap-2 text-[15px]">
                        <PieChart className="h-4 w-4 text-muted-foreground" /> Event Mix
                      </CardTitle>
                      <CardDescription>Share of events by type</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {eventTypeData.length === 0 ? (
                        <EmptyState icon={PieChart} title="No events yet" text="The mix appears once events are created." />
                      ) : (
                        <>
                          <ResponsiveContainer width="100%" height={210}>
                            <RechartsPieChart>
                              <Pie data={eventTypeData} dataKey="value" nameKey="name" outerRadius={95} stroke="hsl(var(--card))" strokeWidth={3}>
                                {eventTypeData.map((entry, i) => (
                                  <Cell key={entry.name} fill={GREEN_SCALE[i % GREEN_SCALE.length]} />
                                ))}
                              </Pie>
                              <Tooltip content={<GlassTooltip formatter={(v, name) => `${v}% · ${eventTypeData.find((d) => d.name === name)?.count || 0} events`} />} />
                            </RechartsPieChart>
                          </ResponsiveContainer>
                          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
                            {eventTypeData.map((d, i) => (
                              <div key={d.name} className="flex items-center gap-2 text-sm">
                                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: GREEN_SCALE[i % GREEN_SCALE.length] }} />
                                <span className="flex-1 truncate text-muted-foreground">{d.name}</span>
                                <span className="font-semibold tabular-nums">{d.value}%</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Row 3: recent events table + staffing coverage */}
                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
                  <Card className="lg-rise overflow-hidden rounded-2xl xl:col-span-8">
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 pb-3">
                      <CardTitle className="text-[15px]">Recent Events Activity</CardTitle>
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            value={recentQuery}
                            onChange={(e) => setRecentQuery(e.target.value)}
                            placeholder="Search event"
                            className="h-8 w-40 rounded-lg pl-8 text-xs sm:w-48"
                          />
                        </div>
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={refetchEvents} title="Refresh">
                          <RefreshCw className={`h-3.5 w-3.5 ${fetching ? 'animate-spin' : ''}`} />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="px-0 pb-0">
                      {fetching && events.length === 0 ? (
                        <div className="space-y-2 px-6 pb-6">
                          {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="h-12 animate-pulse rounded-xl bg-surface" />
                          ))}
                        </div>
                      ) : tableEvents.length === 0 ? (
                        <EmptyState icon={Calendar} title={recentQuery ? 'No matching events' : 'No events yet'} text={recentQuery ? 'Try another search.' : 'Create your first event to start collecting responses.'} />
                      ) : (
                        <div className="overflow-x-auto lg-scroll">
                          <Table>
                            <TableHeader>
                              <TableRow className="hover:bg-transparent">
                                <TableHead className="pl-4 sm:pl-6">Event Name</TableHead>
                                <TableHead className="text-center">Staff</TableHead>
                                <TableHead className="hidden text-center sm:table-cell">Responses</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="hidden md:table-cell">Event Date</TableHead>
                                <TableHead className="hidden text-right sm:table-cell">Revenue</TableHead>
                                <TableHead className="w-10 pr-3 sm:pr-6" />
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {tableEvents.map((event) => {
                                const TypeIcon = eventTypeIcon(event.eventType)
                                return (
                                  <TableRow key={event.id}>
                                    <TableCell className="pl-4 sm:pl-6">
                                      <div className="flex items-center gap-3">
                                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-forest text-blue-200">
                                          <TypeIcon className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                          <p className="max-w-[140px] truncate font-semibold sm:max-w-[180px]">{event.title}</p>
                                          <p className="max-w-[140px] truncate text-xs text-muted-foreground sm:max-w-[180px]">{event.client}</p>
                                        </div>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center tabular-nums">{event.staffNeeded}</TableCell>
                                    <TableCell className="hidden text-center tabular-nums sm:table-cell">{event.responses?.length || 0}</TableCell>
                                    <TableCell>{getStatusBadge(event.status)}</TableCell>
                                    <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">{formatShortDate(event.eventDate)}</TableCell>
                                    <TableCell className="hidden text-right font-semibold tabular-nums sm:table-cell">
                                      {event.expectedRevenue ? inr(event.expectedRevenue) : '—'}
                                    </TableCell>
                                    <TableCell className="pr-3 sm:pr-6">
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreVertical className="h-4 w-4" />
                                            <span className="sr-only">Actions</span>
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                          <DropdownMenuItem onClick={() => openEdit(event)}>
                                            <Pencil /> Edit
                                          </DropdownMenuItem>
                                          <DropdownMenuItem
                                            disabled={event.status !== 'open'}
                                            onClick={() => loadEventResponses(event)}
                                          >
                                            <Eye /> Review & assign
                                          </DropdownMenuItem>
                                          <DropdownMenuItem onClick={() => { setSearchTerm(event.title || ''); setActiveTab('events') }}>
                                            <ExternalLink /> View details
                                          </DropdownMenuItem>
                                          <DropdownMenuItem
                                            disabled={loading || event.status === 'completed'}
                                            onClick={() => deleteEvent(event.id)}
                                            className="text-rose-600 focus:text-rose-600 dark:text-rose-400"
                                          >
                                            <Trash2 /> Delete
                                          </DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </TableCell>
                                  </TableRow>
                                )
                              })}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                      <div className="flex items-center justify-between border-t border-border px-6 py-3 text-xs text-muted-foreground">
                        <span>Showing {tableEvents.length} of {events.length} events</span>
                        <button onClick={() => setActiveTab('events')} className="inline-flex items-center gap-1 font-semibold text-foreground hover:underline">
                          View all <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid gap-4 xl:col-span-4">
                  <Card className="lg-rise rounded-2xl">
                    <CardHeader className="pb-1">
                      <CardTitle className="flex items-center gap-2 text-[15px]">
                        <Activity className="h-4 w-4 text-muted-foreground" /> Staffing Coverage
                      </CardTitle>
                      <CardDescription>Staff assigned vs needed, latest events</CardDescription>
                    </CardHeader>
                    <CardContent className="pb-5">
                      {staffUtilizationData.length === 0 ? (
                        <p className="py-10 text-center text-sm text-muted-foreground">No events with staffing needs yet.</p>
                      ) : (
                        <ResponsiveContainer width="100%" height={220}>
                          <BarChart data={staffUtilizationData} margin={{ top: 16, right: 0, left: 0, bottom: 0 }}>
                            <YAxis hide domain={[0, 100]} />
                            <XAxis
                              dataKey="date"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                              tickFormatter={(d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                            />
                            <Tooltip
                              cursor={{ fill: 'hsl(var(--surface-2))', radius: 6 }}
                              content={<GlassTooltip formatter={(v) => `${v}% staffed`} labelFormatter={(d) => staffUtilizationData.find((x) => x.date === d)?.name || ''} />}
                            />
                            <Bar dataKey="utilization" name="Coverage" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={22} minPointSize={3} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        Avg. coverage
                        <span className="rounded-md bg-brand px-2 py-0.5 font-bold text-brand-foreground">{avgUtilization}%</span>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="lg-rise rounded-2xl">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-[15px]">
                          <Award className="h-4 w-4 text-muted-foreground" /> Top Team Leaders
                        </CardTitle>
                        <CardDescription className="mt-1">By total earnings</CardDescription>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => setActiveTab('user-management')}>Manage</Button>
                    </CardHeader>
                    <CardContent className="space-y-1">
                      {loadingPerformance ? (
                        Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-surface" />)
                      ) : teamLeaderPerformance.length === 0 ? (
                        <EmptyState icon={Users} title="No performance data" text="Assign events to team leaders to see rankings." />
                      ) : (
                        teamLeaderPerformance.map((leader, index) => (
                          <div key={leader.id || index} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface">
                            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold ${index === 0 ? 'bg-brand text-brand-foreground' : 'bg-surface text-muted-foreground'}`}>
                              {index + 1}
                            </span>
                            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest font-semibold text-blue-200">
                              {leader.name.charAt(0)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">{leader.name}</p>
                              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                                {leader.events} events · {leader.completionRate}% done
                                <span className="flex items-center gap-0.5"><Star className="h-3 w-3 fill-brand text-brand" />{leader.rating}</span>
                              </p>
                            </div>
                            <p className="font-bold tabular-nums">{inr(leader.earnings)}</p>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  </div>
                </div>

              </TabsContent>

              <TabsContent value="events" className="mt-0 space-y-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <Segmented
                    value={filterStatus}
                    onChange={setFilterStatus}
                    className="lg-card"
                    options={['all', 'open', 'assigned', 'completed', 'cancelled'].map((s) => ({
                      id: s,
                      label: s[0].toUpperCase() + s.slice(1),
                      count: s === 'all' ? events.length : events.filter((e) => e.status === s).length,
                    }))}
                  />
                  <FieldBox
                    id="admin-event-search"
                    label="Search"
                    icon={Search}
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Events, clients or locations…"
                    className="w-full lg:w-80"
                  />
                </div>

                {filteredEvents.length === 0 ? (
                  <KitEmpty
                    className="lg-card"
                    icon={Calendar}
                    title={events.length === 0 ? 'No events yet' : 'No events found'}
                    text={events.length === 0 ? 'Create your first event to start collecting responses.' : 'Try a different search or filter.'}
                    action={<Button size="sm" onClick={openCreate}><Plus className="h-4 w-4" /> New event</Button>}
                  />
                ) : (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {filteredEvents.map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        onViewResponses={loadEventResponses}
                        onEdit={openEdit}
                        onDelete={deleteEvent}
                        formatDate={formatDate}
                        loading={loading}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="calendar" className="mt-0">
                <CalendarView
                  items={events.filter((e) => e.eventDate).map((e) => {
                    const start = new Date(e.eventDate)
                    const setEnd = e.endDate ? new Date(e.endDate) : null
                    return {
                      id: e.id,
                      title: e.title,
                      start,
                      // the event's own end time, else the default 7-hour shift
                      end: setEnd && setEnd > start ? setEnd : new Date(start.getTime() + 7 * 3600000),
                      location: e.location,
                      client: e.client,
                      eventType: e.eventType,
                      staff: e.staffNeeded,
                      kind: 'event',
                    }
                  })}
                  onOpenIntegrations={() => setActiveTab('integrations')}
                />
              </TabsContent>

              <TabsContent value="assignments" className="mt-0">
                <AssignmentsTab 
                  events={events}
                  formatDate={formatDate}
                  onRefresh={refetchEvents}
                />
              </TabsContent>

              <TabsContent value="user-management" className="mt-0">
                <UserManagement />
              </TabsContent>

              <TabsContent value="integrations" className="mt-0">
                <IntegrationsPage role="admin" user={user} />
              </TabsContent>

              <TabsContent value="chat" className="mt-0">
                <div className="h-[calc(100dvh-140px)] min-h-[480px] overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
                  <ChatPage currentUserId={(user && user.id) || 'admin-1'} />
                </div>
              </TabsContent>

              <TabsContent value="time-management" className="mt-0">
                <TimeManagementDashboard />
              </TabsContent>


              <TabsContent value="settings" className="mt-0">
  <SettingsLayout
    profile={{
      name: profileData.name || user?.name,
      email: profileData.email,
      subtitle: ['Admin', workspace?.memberships?.find((m) => m.org_id === workspace?.activeOrgId)?.org_name].filter(Boolean).join(' · '),
    }}
    onLogout={onLogout}
    groups={[
{ label: 'Personal', items: [
{ id: 'profile', label: 'Profile', description: 'Name and phone number', icon: User, tile: 'bg-sky-500', content: (
<SectionCard>
                  <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveProfile() }}>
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
                        id="admin-profile-name"
                        label="Full name"
                        icon={User}
                        required
                        value={profileData.name}
                        onChange={(e) => { setProfileData({ ...profileData, name: e.target.value }); setProfileError(''); setProfileSuccess('') }}
                        placeholder="Enter your full name"
                      />
                      <FieldBox
                        id="admin-profile-phone"
                        label="Phone number"
                        icon={Phone}
                        type="tel"
                        value={profileData.phone}
                        onChange={(e) => { setProfileData({ ...profileData, phone: e.target.value }); setProfileError(''); setProfileSuccess('') }}
                        placeholder="+91 1234567890"
                      />
                      <FieldBox id="admin-profile-email" className="md:col-span-2" label="Email address" icon={Mail} type="email" value={profileData.email} readOnly disabled hint="To change your email, go to Account" />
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
                      { key: 'earningsAlerts', icon: Wallet, title: 'Payment alerts', text: 'Get notified when wages are due' },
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
] },
{ label: 'Business', items: [
{ id: 'wages', label: 'Wage rules', description: 'Base pay, shift length, overtime', icon: IndianRupee, tile: 'bg-amber-500', content: (
<SectionCard description="Applied to new and updated assignments. Existing records keep their stored values until updated.">
                  <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveWageSettings() }}>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <FieldBox id="basePay" label="Base pay (₹ per shift)" icon={IndianRupee} type="number" inputMode="decimal" min="0" step="0.01" required
                        value={wageSettings.basePay} onChange={(e) => setWageSettings({ ...wageSettings, basePay: e.target.value })} />
                      <FieldBox id="standardHours" label="Standard shift (hours)" icon={Clock} type="number" inputMode="decimal" min="0" step="0.25" required
                        value={wageSettings.standardHours} onChange={(e) => setWageSettings({ ...wageSettings, standardHours: e.target.value })} />
                      <FieldBox id="overtimeRate" label="Overtime (₹ per hour)" icon={TrendingUp} type="number" inputMode="decimal" min="0" step="0.01" required
                        value={wageSettings.overtimeRate} onChange={(e) => setWageSettings({ ...wageSettings, overtimeRate: e.target.value })} />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={savingWage} className="px-8">
                        {savingWage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        {savingWage ? 'Saving…' : 'Save wage rules'}
                      </Button>
                    </div>
                  </form>
                </SectionCard>
) }
] }
]}
  />
</TabsContent>
            </Tabs>
          </div>
          </div>
        </main>
      </div>

      {/* Create Event Dialog */}
      <CreateEventDialog 
        open={showCreateForm}
        onOpenChange={setShowCreateForm}
        formData={formData}
        setFormData={setFormData}
        formErrors={formErrors}
        onSubmit={handleCreateEvent}
        loading={loading}
        onReset={resetForm}
        editing={!!editingEvent}
      />

      {/* Event Responses Dialog */}
      <EventResponsesDialog
        selectedEvent={selectedEvent}
        onOpenChange={() => setSelectedEvent(null)}
        eventResponses={eventResponses}
        onCreateAssignment={createAssignment}
        formatDate={formatDate}
      />
    </div>
  )
}

// Sidebar Component — admin navigation on the shared navy sidebar
function SidebarContent({ user, setSidebarOpen, activeTab, setActiveTab, onReport, workspace, unreadChats = 0 }) {
  const sections = [
    {
      label: 'Primary',
      items: [
        { id: 'overview', label: 'Dashboard', icon: LayoutGrid },
        { id: 'events', label: 'Events', icon: Calendar },
        { id: 'calendar', label: 'Calendar', icon: CalendarDays },
        { id: 'assignments', label: 'Assignments', icon: Briefcase },
        { id: 'time-management', label: 'Time Management', icon: Clock },
      ],
    },
    {
      label: 'General',
      items: [
        { id: 'user-management', label: 'Team', icon: Users },
        { id: 'chat', label: 'Chat', icon: MessageSquare, count: unreadChats },
        { id: 'integrations', label: 'Integrations', icon: Plug },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ]
  return (
    <AppSidebar
      sections={sections}
      activeTab={activeTab}
      onSelect={setActiveTab}
      user={user}
      workspace={workspace}
      avatarUrl="/avatar/Admin.png"
      onClose={setSidebarOpen ? () => setSidebarOpen(false) : undefined}
      promo={{
        icon: FileText,
        title: 'Monthly report',
        text: 'Revenue, wages and team performance in one PDF.',
        cta: 'Download report',
        onClick: onReport,
        dismissKey: 'monthly-report',
      }}
    />
  )
}

// Event Card Component
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
function relativeDay(d) {
  const date = new Date(d)
  if (isNaN(date)) return null
  const diff = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff > 1 && diff < 30) return `In ${diff} days`
  if (diff >= 30) return `In ${Math.round(diff / 30)} mo`
  return 'Past'
}
const timeLabel = (d) => {
  const date = new Date(d)
  return isNaN(date) ? '—' : `${date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, ${date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`
}

function EventCard({ event, onViewResponses, onEdit, onDelete, loading }) {
  const responses = event.responses || []
  const available = responses.filter((r) => r.available)
  const offered = available.reduce((sum, r) => sum + (Number(r.staffCount) || 0), 0)
  const needed = Number(event.staffNeeded) || 0
  const coverage = needed ? Math.min(100, Math.round((offered / needed) * 100)) : 0
  const past = startOfDay(event.eventDate) < startOfDay(new Date())
  const rel = relativeDay(event.eventDate)

  return (
    <article className="lg-card lg-rise flex min-w-0 flex-col rounded-3xl p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        <DateChip date={event.eventDate} muted={past} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold" title={event.title}>{event.title}</h3>
          <p className="truncate text-sm text-muted-foreground">{event.client} · {event.eventType}</p>
          <StatusPill className="mt-2" status={event.status || 'open'} />
        </div>
        <IconTile icon={eventTypeIcon(event.eventType)} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <InfoChip icon={Clock}>{timeLabel(event.eventDate)}{rel ? ` · ${rel}` : ''}</InfoChip>
        <InfoChip icon={MapPin} title={event.location}>{event.location || '—'}</InfoChip>
        <InfoChip icon={IndianRupee}>{event.expectedRevenue ? inr(event.expectedRevenue) : 'No revenue set'}</InfoChip>
      </div>

      {/* Staffing: how many staff the replies cover */}
      <div className="mt-4 rounded-2xl border border-border p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-medium text-muted-foreground"><Users className="h-3.5 w-3.5" /> Staff offered</span>
          <span className="font-semibold tabular-nums">{offered} / {needed}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${coverage}%` }} />
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {responses.length === 0
            ? 'No replies yet'
            : `${responses.length} repl${responses.length === 1 ? 'y' : 'ies'} · ${available.length} available`}
        </p>
      </div>

      {event.requirements && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300/50 bg-amber-50 px-3 py-2 text-sm dark:border-amber-400/20 dark:bg-amber-400/10">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
          <p className="break-words text-amber-900 dark:text-amber-200">{event.requirements}</p>
        </div>
      )}

      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-border pt-4">
          <EventLinks event={event} compact />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(event)}
            disabled={loading}
            aria-label={`Edit ${event.title}`}
            title="Edit event"
          >
            <Pencil className="h-4 w-4" />
            <span className="hidden sm:inline">Edit</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(event.id)}
            disabled={loading || event.status === 'completed'}
            className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">Delete</span>
          </Button>
          <Button size="sm" onClick={() => onViewResponses(event)} disabled={event.status !== 'open'}>
            <Eye className="h-4 w-4" />
            Review & assign
          </Button>
        </div>
      </div>
    </article>
  )
}

// Assignments Tab Component
function AssignmentsTab({ events, formatDate, onRefresh }) {
  const assignedEvents = events.filter(event => event.assignments && event.assignments.length > 0)
  const assignments = assignedEvents.flatMap(event => 
    event.assignments.map(assignment => ({
      ...assignment,
      eventTitle: event.title,
      eventDate: event.eventDate,
      eventType: event.eventType,
      location: event.location
    }))
  )

  const [payFor, setPayFor] = useState(null)
  const [exporting, setExporting] = useState(false)

  const markPaid = async (assignment) => {
    const response = await fetch(`/api/assignments/${assignment.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'paid' }),
    })
    if (!response.ok) {
      toast({ title: 'Error', description: 'Could not mark as paid. Please try again.', variant: 'destructive', duration: 3000 })
      return
    }
    onRefresh?.()
    toast({ title: 'Marked as paid', description: `${assignment.teamLeader?.name || 'Team leader'} · ${assignment.eventTitle}`, duration: 3000 })
  }

  const exportHeader = ['Event', 'Event date', 'Type', 'Team leader', 'Email', 'UPI ID', 'Staff', 'Hours', 'Base pay', 'Overtime pay', 'Commission', 'Total wage', 'Status']
  const exportRows = () =>
    assignments.map((a) => [
      a.eventTitle,
      a.eventDate ? new Date(a.eventDate).toLocaleString('en-IN') : '',
      a.eventType || '',
      a.teamLeader?.name || '',
      a.teamLeader?.email || '',
      a.teamLeader?.upi_id || '',
      a.staffAssigned ?? '',
      a.actualHours || a.assignedHours || '',
      a.basePay ?? '',
      a.overtimePay ?? '',
      a.commission ?? '',
      a.totalWage ?? '',
      a.status || '',
    ])
  const stamp = new Date().toISOString().slice(0, 10)
  const exportSheets = async () => {
    setExporting(true)
    try {
      const url = await exportToGoogleSheets(`Financify wages ${stamp}`, exportHeader, exportRows())
      window.open(url, '_blank', 'noopener')
      toast({ title: 'Exported to Google Sheets', description: 'Opened in a new tab.', duration: 3000 })
    } catch (e) {
      toast({ title: 'Google Sheets export failed', description: e.message, variant: 'destructive', duration: 5000 })
    } finally {
      setExporting(false)
    }
  }

  const [assignFilter, setAssignFilter] = useState('unpaid')
  const payOf = (a) => Number(a.totalWage || 0)
  const unpaid = assignments.filter((a) => a.status !== 'paid')
  const shown = assignFilter === 'unpaid' ? unpaid : assignFilter === 'paid' ? assignments.filter((a) => a.status === 'paid') : assignments
  const sorted = [...shown].sort((a, b) => new Date(b.eventDate) - new Date(a.eventDate))
  const hhmm = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  const wageSlip = async (assignment) => {
    try {
      await generateProfessionalWageSlip(assignment)
    } catch (error) {
      console.warn('Professional PDF generator failed, using simple generator:', error)
      await generateSimpleWageSlip(assignment)
    }
  }

  return (
    <div className="space-y-5">
      <UpiPayDialog
        open={!!payFor}
        onOpenChange={(o) => !o && setPayFor(null)}
        payee={payFor ? { name: payFor.teamLeader?.name, upi: payFor.teamLeader?.upi_id } : null}
        amount={payFor ? payOf(payFor) : 0}
        note={payFor ? `Wages · ${payFor.eventTitle}` : ''}
        onMarkPaid={() => markPaid(payFor)}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile icon={Briefcase} label="Assignments" value={assignments.length} />
        <StatTile icon={CalendarClock} label="To pay" value={inr(unpaid.reduce((s, a) => s + payOf(a), 0))} hint={`${unpaid.length} unpaid`} />
        <StatTile icon={CircleDollarSign} label="Paid out" value={inr(assignments.filter((a) => a.status === 'paid').reduce((s, a) => s + payOf(a), 0))} />
        <StatTile icon={Users} label="Staff placed" value={assignments.reduce((s, a) => s + (Number(a.staffAssigned) || 0), 0)} />
      </div>

      <SectionCard
        icon={Wallet}
        title="Wages"
        description="₹350 for a 7-hour shift + ₹50 per overtime hour + team leader commission"
        action={assignments.length > 0 && (
          <>
            <Button variant="outline" size="sm" onClick={() => downloadCsv(`financify-wages-${stamp}.csv`, exportHeader, exportRows())}>
              <Download className="h-4 w-4" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={exportSheets} disabled={exporting}>
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4 text-emerald-600" />} Google Sheets
            </Button>
          </>
        )}
      >
        {assignments.length === 0 ? (
          <KitEmpty icon={Briefcase} title="No assignments yet" text="Assign a team leader from an event's replies and they show up here." />
        ) : (
          <div className="space-y-4">
            <Segmented
              value={assignFilter}
              onChange={setAssignFilter}
              options={[
                { id: 'unpaid', label: 'To pay', count: unpaid.length },
                { id: 'paid', label: 'Paid', count: assignments.length - unpaid.length },
                { id: 'all', label: 'All', count: assignments.length },
              ]}
            />
            {sorted.length === 0 ? (
              <KitEmpty icon={CheckCircle} title={assignFilter === 'unpaid' ? 'Everyone is paid' : 'Nothing paid yet'} />
            ) : (
              <ul className="space-y-3">
                {sorted.map((assignment) => {
                  const hours = Number(assignment.actualHours || assignment.assignedHours) || 0
                  const ot = hours > 7 ? hours - 7 : 0
                  const logged = assignment.entryTime && assignment.exitTime
                  const parts = [
                    `Base ${inr(assignment.basePay || 0)}`,
                    Number(assignment.overtimePay) > 0 && `OT ${inr(assignment.overtimePay)}`,
                    Number(assignment.commission) > 0 && `Commission ${inr(assignment.commission)}`,
                  ].filter(Boolean)
                  return (
                    <li key={assignment.id} className="flex flex-col gap-4 rounded-2xl border border-border p-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        <DateChip date={assignment.eventDate} muted={startOfDay(assignment.eventDate) < startOfDay(new Date())} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-semibold">{assignment.eventTitle}</p>
                            <StatusPill status={assignment.status} />
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-sm">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-forest text-[11px] font-semibold text-blue-200">
                              {assignment.teamLeader?.name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                            <span className="truncate font-medium">{assignment.teamLeader?.name || 'Team leader'}</span>
                            <a
                              href={whatsappUrl(
                                assignmentShareText({
                                  name: assignment.teamLeader?.name?.split(' ')[0],
                                  eventTitle: assignment.eventTitle,
                                  eventDate: assignment.eventDate,
                                  location: assignment.location,
                                  staffAssigned: assignment.staffAssigned,
                                  hours: assignment.assignedHours,
                                }),
                                assignment.teamLeader?.phone
                              )}
                              target="_blank"
                              rel="noreferrer"
                              title={assignment.teamLeader?.phone ? 'Message on WhatsApp' : 'Share on WhatsApp (no phone number saved)'}
                              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#25D366] transition hover:bg-[#25D366]/10"
                            >
                              <WhatsAppIcon className="h-4 w-4" />
                            </a>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <InfoChip icon={Users}>{assignment.staffAssigned} staff</InfoChip>
                            <InfoChip icon={Clock}>{hours}h{ot > 0 ? ` · +${ot.toFixed(1)} OT` : ''}</InfoChip>
                            <InfoChip icon={CalendarClock}>{logged ? `${hhmm(assignment.entryTime)} – ${hhmm(assignment.exitTime)}` : 'Time not logged'}</InfoChip>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
                        <div className="lg:text-right">
                          <p className="text-lg font-bold tabular-nums">{inr(payOf(assignment))}</p>
                          <p className="text-[11px] text-muted-foreground">{parts.join(' · ')}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {logged && (
                            <Button size="sm" variant="outline" onClick={() => wageSlip(assignment)}>
                              <FileText className="h-3.5 w-3.5" /> Wage slip
                            </Button>
                          )}
                          {assignment.status !== 'paid' && assignment.teamLeader?.upi_id && payOf(assignment) > 0 && (
                            <Button size="sm" onClick={() => setPayFor(assignment)}>
                              <IndianRupee className="h-3.5 w-3.5" /> Pay via UPI
                            </Button>
                          )}
                          {assignment.status !== 'paid' && (
                            <Button size="sm" variant="outline" onClick={() => markPaid(assignment)}>
                              <CheckCircle className="h-3.5 w-3.5" /> Mark paid
                            </Button>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </SectionCard>
    </div>
  )
}

// Create Event Dialog Component
function CreateEventDialog({ open, onOpenChange, formData, setFormData, formErrors, onSubmit, loading, onReset, editing = false }) {
  const handleClose = () => {
    onOpenChange(false)
    onReset()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="lg-scroll max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">{editing ? 'Edit event' : 'New event'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Update the details. Connected calendars pick up the change.'
              : 'Team leaders are notified and can reply with how many staff they can bring.'}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {formErrors._form && (
            <div role="alert" className="flex flex-wrap items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="flex-1">{formErrors._form}</span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FieldBox id="title" label="Event title *" icon={Type} required value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Corporate Conference Setup" error={formErrors.title} />
            <FieldBox id="client" label="Client *" icon={Building} required value={formData.client}
              onChange={(e) => setFormData({ ...formData, client: e.target.value })} placeholder="Tech Corp Ltd" error={formErrors.client} />
          </div>

          <div className="space-y-1.5">
            <Label className="pl-1 text-xs font-medium text-muted-foreground">Event type *</Label>
            <Select value={formData.eventType} onValueChange={(value) => setFormData({ ...formData, eventType: value })}>
              <SelectTrigger className={`h-[60px] rounded-2xl px-4 ${formErrors.eventType ? 'border-rose-400' : ''}`}>
                <SelectValue placeholder="Select event type" />
              </SelectTrigger>
              <SelectContent>
                {['Corporate Event', 'Wedding', 'Hotel Service', 'Catering', 'Conference', 'Other'].map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formErrors.eventType && <p className="pl-1 text-xs font-medium text-rose-600 dark:text-rose-400">{formErrors.eventType}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="eventDate" className="pl-1 text-xs font-medium text-muted-foreground">Starts *</Label>
              <DateTimePicker id="eventDate" value={formData.eventDate} onChange={(v) => setFormData({ ...formData, eventDate: v })}
                invalid={!!formErrors.eventDate} placeholder="Pick event date & time" clearable={false} className="h-[60px] rounded-2xl" />
              {formErrors.eventDate && <p className="pl-1 text-xs font-medium text-rose-600 dark:text-rose-400">{formErrors.eventDate}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate" className="pl-1 text-xs font-medium text-muted-foreground">Ends <span className="font-normal">(optional)</span></Label>
              <DateTimePicker id="endDate" value={formData.endDate} min={formData.eventDate || undefined} onChange={(v) => setFormData({ ...formData, endDate: v })}
                invalid={!!formErrors.endDate} placeholder="Pick end time" defaultHour={17} className="h-[60px] rounded-2xl" />
              <p className={`pl-1 text-xs ${formErrors.endDate ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted-foreground'}`}>
                {formErrors.endDate || 'Used for calendars. Leave empty for 7 hours.'}
              </p>
            </div>
          </div>

          <FieldBox id="location" label="Location *" icon={MapPin} required value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="Grand Hotel, Mumbai" error={formErrors.location} />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FieldBox id="staffNeeded" label="Staff needed *" icon={Users} type="number" inputMode="numeric" min="1" required value={formData.staffNeeded}
              onChange={(e) => setFormData({ ...formData, staffNeeded: e.target.value })} placeholder="8" error={formErrors.staffNeeded} />
            <FieldBox id="expectedRevenue" label="Expected revenue (₹)" icon={IndianRupee} type="number" inputMode="numeric" min="0" value={formData.expectedRevenue}
              onChange={(e) => setFormData({ ...formData, expectedRevenue: e.target.value })} placeholder="50000" />
            <FieldBox id="budgetAllocated" label="Budget (₹)" icon={Wallet} type="number" inputMode="numeric" min="0" value={formData.budgetAllocated}
              onChange={(e) => setFormData({ ...formData, budgetAllocated: e.target.value })} placeholder="35000" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="requirements" className="pl-1 text-xs font-medium text-muted-foreground">Special requirements <span className="font-normal">(optional)</span></Label>
            <Textarea id="requirements" value={formData.requirements} onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
              placeholder="Dress code, equipment, skills or instructions for the team…" rows={3} className="resize-none rounded-2xl" />
          </div>

          <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 flex flex-col-reverse gap-2 rounded-b-[28px] border-t border-border bg-card px-6 py-4 sm:-bottom-7 sm:-mx-7 sm:-mb-7 sm:px-7 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading} className="px-6">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {loading ? (editing ? 'Saving…' : 'Creating…') : (editing ? 'Save changes' : 'Create event')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// Event Responses Dialog Component
function EventResponsesDialog({ selectedEvent, onOpenChange, eventResponses, onCreateAssignment, formatDate }) {
  if (!selectedEvent) return null

  return (
    <Dialog open={!!selectedEvent} onOpenChange={onOpenChange}>
      <DialogContent className="lg-scroll max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Replies for {selectedEvent?.title}</DialogTitle>
          <DialogDescription>
            {formatDate(selectedEvent.eventDate)} · {selectedEvent.location}. Assign a team leader who is available.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: 'Staff needed', value: selectedEvent?.staffNeeded ?? 0 },
              { label: 'Available leaders', value: eventResponses.filter((r) => r.available).length },
              { label: 'Staff offered', value: eventResponses.filter((r) => r.available).reduce((sum, r) => sum + (r.staffCount || 0), 0) },
              { label: 'Revenue', value: selectedEvent?.expectedRevenue ? inr(selectedEvent.expectedRevenue) : '—' },
            ].map((d) => (
              <div key={d.label} className="rounded-2xl bg-surface px-3.5 py-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{d.label}</p>
                <p className="mt-1 text-xl font-bold tabular-nums">{d.value}</p>
              </div>
            ))}
          </div>

          {eventResponses.length === 0 ? (
            <KitEmpty icon={Users} title="No replies yet" text="Team leader replies show up here as they come in." />
          ) : (
            <ul className="space-y-3">
              {[...eventResponses].sort((a, b) => Number(b.available) - Number(a.available)).map((response) => (
                <li key={response.id} className="rounded-2xl border border-border p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest font-semibold text-blue-200">
                      {response.teamLeader?.name?.charAt(0)?.toUpperCase() || 'T'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold">{response.teamLeader?.name || 'Team leader'}</p>
                        <StatusPill status={response.available ? 'available' : 'unavailable'} />
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {response.teamLeader?.email}
                        {response.respondedAt ? ` · replied ${new Date(response.respondedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}
                      </p>
                    </div>
                    {response.available && <InfoChip icon={Users}>{response.staffCount || 0} staff</InfoChip>}
                    <Button
                      size="sm"
                      disabled={!response.available}
                      onClick={() => {
                        onCreateAssignment(selectedEvent.id, response.teamLeaderId, response.staffCount || 0)
                        onOpenChange(false)
                      }}
                    >
                      <Check className="h-3.5 w-3.5" /> Assign
                    </Button>
                  </div>
                  {response.message && (
                    <p className="mt-3 break-words rounded-xl bg-surface px-3 py-2 text-sm italic text-muted-foreground">“{response.message}”</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}