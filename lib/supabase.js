import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const isProduction = process.env.NODE_ENV === 'production'

const createMockSupabaseClient = () => ({
  from: () => ({
    select: () => ({ data: [], error: null }),
    insert: () => ({ data: [], error: null }),
    update: () => ({ data: [], error: null }),
    eq: () => ({ select: () => ({ data: [], error: null }) }),
    single: () => ({ data: null, error: null }),
    order: () => ({ select: () => ({ data: [], error: null }) }),
    delete: () => ({ data: [], error: null }),
    upsert: () => ({ data: [], error: null }),
  }),
  rpc: () => ({ data: [], error: null }),
})

// ---------------------------------------------------------------------------
// Clients
//  • Browser: one shared client that keeps the Supabase Auth session and sends
//    the active business as the `x-org-id` header (read by RLS in Postgres).
//  • Server (API routes): a per-request client built from the caller's access
//    token + business, supplied by the route via setServerContextGetter().
// ---------------------------------------------------------------------------
const ACTIVE_ORG_KEY = 'financify-active-org'
let activeOrgId = null
let browserClient = null
let serverContextGetter = null

const isBrowser = typeof window !== 'undefined'
if (isBrowser) {
  try { activeOrgId = window.localStorage.getItem(ACTIVE_ORG_KEY) } catch (e) { activeOrgId = null }
}

export function setActiveOrgId(orgId) {
  activeOrgId = orgId || null
  if (isBrowser) {
    try {
      if (orgId) window.localStorage.setItem(ACTIVE_ORG_KEY, orgId)
      else window.localStorage.removeItem(ACTIVE_ORG_KEY)
    } catch (e) { /* storage unavailable */ }
  }
}

export function getActiveOrgId() {
  if (!isBrowser && serverContextGetter) return serverContextGetter()?.orgId || null
  return activeOrgId
}

// Called once by the API route module (server only).
export function setServerContextGetter(fn) {
  serverContextGetter = fn
}

const orgAwareFetch = (input, init = {}) => {
  const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined))
  if (activeOrgId) headers.set('x-org-id', activeOrgId)
  return fetch(input, { ...init, headers })
}

const getSupabaseClient = () => {
  if (!supabaseUrl || !supabaseAnonKey) {
    if (isProduction) {
      throw new Error('Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY before starting the app in production.')
    }
    console.warn('Supabase environment variables are not set. Using mock client for development.')
    return createMockSupabaseClient()
  }

  if (!isBrowser) {
    const ctx = serverContextGetter ? serverContextGetter() : null
    const headers = {}
    if (ctx?.token) headers.Authorization = `Bearer ${ctx.token}`
    if (ctx?.orgId) headers['x-org-id'] = ctx.orgId
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers },
    })
  }

  if (!browserClient) {
    browserClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'financify-auth' },
      global: { fetch: orgAwareFetch },
    })
  }
  return browserClient
}

export { getSupabaseClient };

// Shared browser client (null-safe on the server, where API routes build their own)
export const supabase = isBrowser ? getSupabaseClient() : null

// Columns that are safe to expose. The password hash is never selectable by
// the anon/authenticated roles (column privileges), so never use select('*')
// on users.
export const USER_COLUMNS = 'id, email, name, role, phone, isActive, createdAt, updatedAt'

// Helper functions for database operations
export const dbOperations = {
  // Wage Settings — one row per business; RLS returns only the active business's row
  async getWageSettings() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('wage_settings')
      .select('*')
      .limit(1)
      .maybeSingle()
    if (!error && !data) {
      return { data: { basePay: 350, standardHours: 7, overtimeRate: 50 }, error: null }
    }
    return { data, error }
  },

  async upsertWageSettings(settings) {
    const supabase = getSupabaseClient();
    const orgId = getActiveOrgId()
    const payload = {
      org_id: orgId,
      basePay: settings.basePay,
      standardHours: settings.standardHours,
      overtimeRate: settings.overtimeRate,
      updatedAt: new Date().toISOString()
    }
    const { data, error } = await supabase
      .from('wage_settings')
      .upsert([payload], { onConflict: 'org_id' })
      .select()
      .single()
    return { data, error }
  },

  // Users — members of the active business. `role` and `isActive` come from the
  // membership (a person can be admin in one business and team leader in another).
  async getUsers() {
    const supabase = getSupabaseClient();
    const orgId = getActiveOrgId()
    if (!orgId) return { data: [], error: null }
    const { data, error } = await supabase
      .from('memberships')
      .select(`role, is_active, user:users(${USER_COLUMNS})`)
      .eq('org_id', orgId)
    const users = (data || [])
      .filter((m) => m.user)
      .map((m) => ({
        ...m.user,
        orgRole: m.role,
        role: m.role === 'team_leader' ? 'team_leader' : 'admin',
        isActive: m.is_active && m.user.isActive !== false,
      }))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    return { data: users, error }
  },

  async getUserById(id) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('users')
      .select(USER_COLUMNS)
      .eq('id', id)
      .maybeSingle()
    return { data, error }
  },

  async getUserByEmail(email) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('users')
      .select(USER_COLUMNS)
      .ilike('email', email)
      .maybeSingle()
    return { data, error }
  },

  // Only name/phone are user-editable (column grants); activation is per business.
  async updateUser(userId, updateData = {}) {
    const supabase = getSupabaseClient();
    if (typeof updateData.isActive === 'boolean') {
      const { error } = await supabase.rpc('set_member_active', { p_user_id: userId, p_active: updateData.isActive })
      if (error) return { data: null, error }
    }
    const allowed = {}
    if (updateData.name !== undefined) allowed.name = updateData.name
    if (updateData.phone !== undefined) allowed.phone = updateData.phone
    if (Object.keys(allowed).length === 0) {
      return this.getUserById(userId)
    }
    allowed.updatedAt = new Date().toISOString()
    const { data, error } = await supabase
      .from('users')
      .update(allowed)
      .eq('id', userId)
      .select(USER_COLUMNS)
      .single()
    return { data, error }
  },

  // Invitations (admins of the active business)
  async inviteMember(email, role = 'team_leader') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('invite_member', { p_email: email, p_role: role })
    return { data: Array.isArray(data) ? data[0] : data, error }
  },

  async getPendingInvitations() {
    const supabase = getSupabaseClient();
    const orgId = getActiveOrgId()
    const { data, error } = await supabase
      .from('invitations')
      .select('id, email, role, token, created_at, expires_at, declined_at')
      .eq('org_id', orgId)
      .is('accepted_at', null)
      .order('created_at', { ascending: false })
    return { data: data || [], error }
  },

  async revokeInvitation(id) {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('invitations').delete().eq('id', id)
    return { error }
  },

  // Events
  async getEvents() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        createdByUser:users!createdBy(name, email),
        responses:event_responses(*, teamLeader:users(name, email, phone)),
        assignments:staff_assignments(*, teamLeader:users(name, email, phone, upi_id))
      `)
      .order('eventDate', { ascending: true })
    return { data: data || [], error }
  },

  async createEvent(eventData) {
    const supabase = getSupabaseClient();
    console.log('Supabase createEvent called with:', eventData)
    console.log('Supabase URL:', supabaseUrl)
    console.log('Supabase Key exists:', !!supabaseAnonKey)
    
    const { data, error } = await supabase
      .from('events')
      .insert([eventData])
      .select()
      .single()
    
    console.log('Supabase createEvent result:', { data, error })
    return { data, error }
  },

  async updateEventStatus(id, status) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('events')
      .update({ status })
      .eq('id', id)
      .select()
      .single()
    return { data, error }
  },

  async updateEvent(id, updates) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('events')
      .update(updates)
      .eq('id', id)
      .select()
      .single()
    return { data, error }
  },

  async deleteEvent(id) {
    // First delete related records (cascade delete)
    const supabase = getSupabaseClient();
    const { error: responsesError } = await supabase
      .from('event_responses')
      .delete()
      .eq('eventId', id)
    
    if (responsesError) {
      console.error('Error deleting event responses:', responsesError)
    }

    const { error: assignmentsError } = await supabase
      .from('staff_assignments')
      .delete()
      .eq('eventId', id)
    
    if (assignmentsError) {
      console.error('Error deleting staff assignments:', assignmentsError)
    }

    // Then delete the event
    const { data, error } = await supabase
      .from('events')
      .delete()
      .eq('id', id)
      .select()
      .single()
    
    return { data, error }
  },

  // Event Responses
  async getEventResponses(eventId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('event_responses')
      .select(`
        *,
        teamLeader:users(name, email, phone)
      `)
      .eq('eventId', eventId)
    return { data: data || [], error }
  },

  async createEventResponse(responseData) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('event_responses')
      .upsert([responseData], { 
        onConflict: 'eventId,teamLeaderId' 
      })
      .select()
      .single()
    return { data, error }
  },

  // Staff Assignments
  async createStaffAssignment(assignmentData) {
    // Load wage settings, fallback to defaults
    const supabase = getSupabaseClient();
    let basePay = 350.00
    let overtimeRate = 50.00
    let standardHours = 7.0
    try {
      const { data: wage } = await dbOperations.getWageSettings()
      if (wage) {
        basePay = parseFloat(wage.basePay) || basePay
        overtimeRate = parseFloat(wage.overtimeRate) || overtimeRate
        standardHours = parseFloat(wage.standardHours) || standardHours
      }
    } catch (_) {}
    
    const actualHours = assignmentData.actualHours || assignmentData.assignedHours || standardHours
    let totalWage = basePay
    let overtimePay = 0
    
    if (actualHours > standardHours) {
      overtimePay = (actualHours - standardHours) * overtimeRate
      totalWage = basePay + overtimePay
    }

    const finalAssignmentData = {
      ...assignmentData,
      basePay,
      overtimePay,
      totalWage,
      actualHours
    }

    const { data, error } = await supabase
      .from('staff_assignments')
      .insert([finalAssignmentData])
      .select()
      .single()
    return { data, error }
  },

  async updateStaffAssignment(id, updateData) {
    // Recalculate wages if hours changed
    if (updateData.actualHours) {
      // Load wage settings, fallback to defaults
      let basePay = 350.00
      let overtimeRate = 50.00
      let standardHours = 7.0
      try {
        const { data: wage } = await dbOperations.getWageSettings()
        if (wage) {
          basePay = parseFloat(wage.basePay) || basePay
          overtimeRate = parseFloat(wage.overtimeRate) || overtimeRate
          standardHours = parseFloat(wage.standardHours) || standardHours
        }
      } catch (_) {}
      
      let totalWage = basePay
      let overtimePay = 0
      
      if (updateData.actualHours > standardHours) {
        overtimePay = (updateData.actualHours - standardHours) * overtimeRate
        totalWage = basePay + overtimePay
      }

      updateData.basePay = basePay
      updateData.overtimePay = overtimePay
      updateData.totalWage = totalWage
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_assignments')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()
    return { data, error }
  },

  async updateAssignmentTime(id, timeData) {
    // Get assignment to find staff count for TL commission
    const supabase = getSupabaseClient();
    const { data: assignment } = await supabase
      .from('staff_assignments')
      .select('staffAssigned')
      .eq('id', id)
      .single()

    // Calculate wages based on actual hours using settings
    let basePay = 350.00
    let overtimeRate = 50.00
    let standardHours = 7.0
    let tlCommissionRate = 25.00
    try {
      const { data: wage } = await dbOperations.getWageSettings()
      if (wage) {
        basePay = parseFloat(wage.basePay) || basePay
        overtimeRate = parseFloat(wage.overtimeRate) || overtimeRate
        standardHours = parseFloat(wage.standardHours) || standardHours
      }
    } catch (_) {}
    
    let totalWage = basePay
    let overtimePay = 0
    
    if (timeData.actualHours > standardHours) {
      overtimePay = (timeData.actualHours - standardHours) * overtimeRate
    }

    // Calculate TL commission
    const staffCount = assignment?.staffAssigned || 0
    const tlCommission = staffCount * tlCommissionRate
    totalWage = basePay + overtimePay + tlCommission

    // Map JS field names to actual DB column names
    const { adminNotes, breakTime, ...restTimeData } = timeData
    const updateData = {
      ...restTimeData,
      notes: adminNotes || '',
      basePay,
      overtimePay,
      commission: tlCommission,
      totalWage,
      status: 'completed' // Mark as completed when time is tracked
    }

    const { data, error } = await supabase
      .from('staff_assignments')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        events:eventId (
          title,
          client,
          eventDate,
          location,
          eventType
        ),
        teamLeader:teamLeaderId (
          name,
          email,
          upi_id
        )
      `)
      .single()
    return { data, error }
  },

  async getTeamLeaderAssignments(teamLeaderId) {
    console.log('DB: Querying assignments for team leader ID:', teamLeaderId)
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_assignments')
      .select(`
        *,
        events:eventId (
          title,
          client,
          eventDate,
          location,
          eventType
        )
      `)
      .eq('teamLeaderId', teamLeaderId)
      .order('assignedAt', { ascending: false })
    console.log('DB: Query result:', { data, error })
    return { data, error }
  },

  // Get assignments by status
  async getPendingAssignments() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_assignments')
      .select(`
        *,
        events:eventId (
          title,
          client,
          eventDate,
          location,
          eventType
        ),
        teamLeader:teamLeaderId (
          name,
          email
        )
      `)
      .eq('status', 'assigned')
      .order('assignedAt', { ascending: false })
    return { data: data || [], error }
  },

  async getCompletedAssignments() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_assignments')
      .select(`
        *,
        events:eventId (
          title,
          client,
          eventDate,
          location,
          eventType
        ),
        teamLeader:teamLeaderId (
          name,
          email
        )
      `)
      .eq('status', 'completed')
      .order('assignedAt', { ascending: false })
    return { data: data || [], error }
  },

  async getPaidAssignments() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_assignments')
      .select(`
        *,
        events:eventId (
          title,
          client,
          eventDate,
          location,
          eventType
        ),
        teamLeader:teamLeaderId (
          name,
          email
        )
      `)
      .eq('status', 'paid')
      .order('assignedAt', { ascending: false })
    return { data: data || [], error }
  },

  async getAllAssignments() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_assignments')
      .select(`
        *,
        events:eventId (
          title,
          client,
          eventDate,
          location,
          eventType
        ),
        teamLeader:teamLeaderId (
          name,
          email,
          upi_id
        )
      `)
      .order('assignedAt', { ascending: false })
    return { data: data || [], error }
  },

  // Dashboard Analytics
  async getDashboardStats() {
    // Get events by status
    const supabase = getSupabaseClient();
    const { data: events } = await supabase
      .from('events')
      .select('status, expectedRevenue')

    // Get total assignments and wages
    const { data: assignments } = await supabase
      .from('staff_assignments')
      .select('totalWage, status, actualHours')

    const stats = {
      totalEvents: events?.length || 0,
      openEvents: events?.filter(e => e.status === 'open').length || 0,
      completedEvents: events?.filter(e => e.status === 'completed').length || 0,
      totalRevenue: events?.reduce((sum, e) => sum + (parseFloat(e.expectedRevenue) || 0), 0) || 0,
      totalWages: assignments?.reduce((sum, a) => sum + (parseFloat(a.totalWage) || 0), 0) || 0,
      totalHours: assignments?.reduce((sum, a) => sum + (parseFloat(a.actualHours) || 0), 0) || 0,
      activeAssignments: assignments?.filter(a => a.status !== 'paid').length || 0
    }

    return stats
  }
}