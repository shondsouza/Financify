'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertTriangle, CheckCircle, Clock, IndianRupee, ListChecks, RefreshCw, Timer } from 'lucide-react'
import AssignmentTimeCard from './assignment-time-card'
import { EmptyState, Segmented, StatTile } from './tl-kit'

const FILTERS = {
  pending: { label: 'To log', match: (a) => a.status === 'assigned' || a.status === 'in_progress', empty: ['Nothing to log', 'Every assigned shift has its hours recorded.'], icon: Clock },
  completed: { label: 'Logged', match: (a) => a.status === 'completed', empty: ['No logged shifts', 'Shifts with recorded hours wait here until they are paid.'], icon: CheckCircle },
  paid: { label: 'Paid', match: (a) => a.status === 'paid', empty: ['Nothing paid yet', 'Paid shifts appear here.'], icon: IndianRupee },
  all: { label: 'All', match: () => true, empty: ['No assignments yet', 'Assign a team leader to an event to start tracking time.'], icon: ListChecks },
}

// Shift hours for every assignment: log entry/exit, then mark paid.
export default function TimeManagementDashboard() {
  const [assignments, setAssignments] = useState([])
  const [filter, setFilter] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // one request; the tabs filter locally so every count is right
  const fetchAssignments = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/assignments')
      if (!response.ok) throw new Error('Failed to fetch assignments')
      setAssignments((await response.json()) || [])
    } catch (err) {
      console.error('Error fetching assignments:', err)
      setError('Failed to load assignments. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAssignments() }, [])

  const handleTimeUpdate = (updated) =>
    setAssignments((prev) => prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a)))
  const handleStatusUpdate = (id, status) =>
    setAssignments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)))

  const count = (k) => assignments.filter(FILTERS[k].match).length
  const list = assignments
    .filter(FILTERS[filter].match)
    .sort((a, b) => new Date(b.events?.eventDate || b.assignedAt) - new Date(a.events?.eventDate || a.assignedAt))
  const loggedHours = assignments.reduce((s, a) => s + (Number(a.actualHours) || 0), 0)
  const unpaid = assignments.filter((a) => a.status === 'completed').reduce((s, a) => s + (Number(a.totalWage) || 0), 0)
  const f = FILTERS[filter]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile icon={Clock} label="To log" value={count('pending')} hint="Shifts without hours" onClick={() => setFilter('pending')} active={filter === 'pending'} />
        <StatTile icon={CheckCircle} label="Logged, unpaid" value={count('completed')} hint={`₹${Math.round(unpaid).toLocaleString('en-IN')} due`} onClick={() => setFilter('completed')} active={filter === 'completed'} />
        <StatTile icon={IndianRupee} label="Paid" value={count('paid')} onClick={() => setFilter('paid')} active={filter === 'paid'} />
        <StatTile icon={Timer} label="Hours logged" value={`${loggedHours.toFixed(1)}h`} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          className="lg-card"
          value={filter}
          onChange={setFilter}
          options={Object.entries(FILTERS).map(([id, v]) => ({ id, label: v.label, count: count(id) }))}
        />
        <Button variant="outline" onClick={fetchAssignments} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {loading && assignments.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="lg-card h-36 animate-pulse rounded-3xl" />)}
        </div>
      ) : error ? (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : list.length === 0 ? (
        <EmptyState className="lg-card" icon={f.icon} title={f.empty[0]} text={f.empty[1]} />
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <AssignmentTimeCard key={a.id} assignment={a} onTimeUpdate={handleTimeUpdate} onStatusUpdate={handleStatusUpdate} />
          ))}
        </div>
      )}
    </div>
  )
}
