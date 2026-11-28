'use client'

import { useState, useEffect } from 'react'
import { DateTimePicker } from './date-time-picker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Clock, Play, Square, Calculator, DollarSign, Users, FileText } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import WageBreakdownDisplay from './wage-breakdown-display'
import { generateProfessionalWageSlip } from '@/utils/pdfWageSlipGenerator'
import { generateSimpleWageSlip } from '@/utils/simplePdfGenerator'
import { generateProfessionalInvoice, generateWageSlipInvoice } from '@/utils/professionalInvoiceGenerator'

export function TimeTrackingForm({ assignment, onTimeUpdate, onClose }) {
  const [entryTime, setEntryTime] = useState('')
  const [exitTime, setExitTime] = useState('')
  const [actualHours, setActualHours] = useState(0)
  const [breakTime, setBreakTime] = useState(0)
  const [adminNotes, setAdminNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [wageBreakdown, setWageBreakdown] = useState(null)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)

  // Calculate actual hours when entry/exit times change
  useEffect(() => {
    if (entryTime && exitTime) {
      const entry = new Date(entryTime)
      const exit = new Date(exitTime)
      
      if (exit > entry) {
        const diffMs = exit - entry
        const diffHours = diffMs / (1000 * 60 * 60)
        setActualHours(Math.round(diffHours * 100) / 100)
        
        // Calculate wage breakdown
        calculateWageBreakdown(diffHours)
      } else {
        setActualHours(0)
        setWageBreakdown(null)
      }
    }
  }, [entryTime, exitTime])

  const calculateWageBreakdown = (hours) => {
    const basePay = 350.00
    const overtimeRate = 50.00
    const standardHours = 7.0
    const tlCommissionRate = 25.00
    
    // Calculate base and overtime pay
    let overtimePay = 0
    if (hours > standardHours) {
      overtimePay = (hours - standardHours) * overtimeRate
    }
    
    // Calculate TL commission based on staff count
    const tlCommission = (assignment?.staffAssigned || assignment?.staffCount || 0) * tlCommissionRate
    
    const totalWage = basePay + overtimePay + tlCommission
    
    setWageBreakdown({
      standardHours: Math.min(hours, standardHours),
      overtimeHours: Math.max(0, hours - standardHours),
      basePay,
      overtimePay,
      tlCommission,
      totalWage
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!entryTime || !exitTime) {
      setError('Please enter both entry and exit times')
      return
    }
    
    if (actualHours <= 0) {
      setError('Exit time must be after entry time')
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      const response = await fetch(`/api/assignments/${assignment.id}/time`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          entryTime,
          exitTime,
          actualHours,
          breakTime,
          adminNotes
        })
      })
      
      if (response.ok) {
        const updatedAssignment = await response.json()
        onTimeUpdate(updatedAssignment)
        onClose()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Failed to update time tracking')
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGeneratePDF = async (type = 'wageSlip') => {
    setIsGeneratingPDF(true)
    try {
      const updatedAssignment = {
        ...assignment,
        actualHours: actualHours,
        staffAssigned: assignment.staffAssigned || assignment.staffCount || 0
      }
      
      if (type === 'invoice') {
        await generateProfessionalInvoice(updatedAssignment)
      } else {
        // Try professional wage slip generator first, fallback to simple generator
        try {
          await generateWageSlipInvoice(updatedAssignment)
        } catch (professionalError) {
          console.warn('Professional PDF generator failed, using simple generator:', professionalError)
          await generateSimpleWageSlip(updatedAssignment)
        }
      }
    } catch (error) {
      console.error('Error generating PDF:', error)
      setError('Failed to generate PDF. Please try again.')
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  const setCurrentTime = (type) => {
    const now = new Date()
    // local time (toISOString would give UTC)
    const timeString = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    
    if (type === 'entry') {
      setEntryTime(timeString)
    } else {
      setExitTime(timeString)
    }
  }

  const formatTime = (timeString) => {
    if (!timeString) return ''
    return new Date(timeString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }

  return (
    <div className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Entry Time */}
            <div className="space-y-3">
              <Label htmlFor="entryTime" className="flex items-center gap-2">
                <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Entry Time
              </Label>
              <div className="flex gap-2">
                <DateTimePicker
                  id="entryTime"
                  value={entryTime}
                  onChange={setEntryTime}
                  clearable={false}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentTime('entry')}
                  className="whitespace-nowrap"
                >
                  Now
                </Button>
              </div>
              {entryTime && (
                <p className="text-sm text-muted-foreground">
                  Entered at: {formatTime(entryTime)}
                </p>
              )}
            </div>
            
            {/* Exit Time */}
            <div className="space-y-3">
              <Label htmlFor="exitTime" className="flex items-center gap-2">
                <Square className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                Exit Time
              </Label>
              <div className="flex gap-2">
                <DateTimePicker
                  id="exitTime"
                  value={exitTime}
                  onChange={setExitTime}
                  clearable={false}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentTime('exit')}
                  className="whitespace-nowrap"
                >
                  Now
                </Button>
              </div>
              {exitTime && (
                <p className="text-sm text-muted-foreground">
                  Exited at: {formatTime(exitTime)}
                </p>
              )}
            </div>
          </div>
          
          {/* Break Time Input */}
          <div className="space-y-2">
            <Label htmlFor="breakTime" className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              Break Time (minutes)
            </Label>
            <Input
              id="breakTime"
              type="number"
              value={breakTime}
              onChange={(e) => setBreakTime(parseInt(e.target.value) || 0)}
              placeholder="0"
              min="0"
              max="120"
              className="h-12"
            />
            <p className="text-xs text-muted-foreground">Enter break time in minutes (0-120)</p>
          </div>

          {/* Admin Notes */}
          <div className="space-y-2">
            <Label htmlFor="adminNotes" className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Admin Notes (Optional)
            </Label>
            <Textarea
              id="adminNotes"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Any additional notes or comments..."
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Hours Calculation */}
          {actualHours > 0 && (
            <div className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-center gap-2 mb-3">
                <Calculator className="h-4 w-4 text-brand" />
                <span className="font-medium text-foreground">Hours Calculation</span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Total Hours:</span>
                  <span className="ml-2 font-semibold text-foreground">{actualHours} hours</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Standard Hours:</span>
                  <span className="ml-2 font-semibold">{Math.min(actualHours, 7)} hours</span>
                </div>
                {actualHours > 7 && (
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Overtime Hours:</span>
                    <Badge variant="outline" className="ml-2 bg-amber-500/10 text-amber-700 dark:text-amber-300">
                      +{(actualHours - 7).toFixed(1)} hours
                    </Badge>
                  </div>
                )}
                {breakTime > 0 && (
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Break Time:</span>
                    <span className="ml-2 text-foreground">{breakTime} minutes</span>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Wage Breakdown */}
          {wageBreakdown && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 mb-3">
                <DollarSign className="h-4 w-4 text-emerald-600" />
                <span className="font-medium text-emerald-800 dark:text-emerald-300">Wage Calculation</span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Base Pay (7h):</span>
                  <span className="ml-2 font-semibold">₹{wageBreakdown.basePay}</span>
                </div>
                {wageBreakdown.overtimePay > 0 && (
                  <div>
                    <span className="text-muted-foreground">Overtime Pay:</span>
                    <span className="ml-2 font-semibold text-amber-600 dark:text-amber-300">₹{wageBreakdown.overtimePay}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Users className="h-3 w-3 text-muted-foreground" />
                  <span className="text-muted-foreground">TL Commission:</span>
                  <span className="ml-2 font-semibold text-brand">₹{wageBreakdown.tlCommission}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  (₹25 × {assignment?.staffAssigned || assignment?.staffCount || 0} staff)
                </div>
                <div className="col-span-2 pt-2 border-t border-emerald-500/30">
                  <span className="text-muted-foreground">Total Wage:</span>
                  <span className="ml-2 font-bold text-lg text-emerald-800 dark:text-emerald-300">₹{wageBreakdown.totalWage}</span>
                </div>
              </div>
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            {actualHours > 0 && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleGeneratePDF('wageSlip')}
                  disabled={isGeneratingPDF || loading}
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  {isGeneratingPDF ? 'Generating...' : 'Wage Slip'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleGeneratePDF('invoice')}
                  disabled={isGeneratingPDF || loading}
                  className="flex items-center gap-2"
                >
                  <DollarSign className="h-4 w-4" />
                  {isGeneratingPDF ? 'Generating...' : 'Invoice'}
                </Button>
              </div>
            )}
            <Button
              type="submit"
              disabled={loading || actualHours <= 0}
            >
              {loading ? 'Updating...' : 'Update Time Tracking'}
            </Button>
          </div>
        </form>

    {/* Live Wage Calculation Preview */}
    {actualHours > 0 && (
      <>
        <Separator />
        <WageBreakdownDisplay
          assignment={assignment}
          actualHours={actualHours}
          staffCount={assignment.staffAssigned || assignment.staffCount || 0}
        />
      </>
    )}
  </div>
  )
}
