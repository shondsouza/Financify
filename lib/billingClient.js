'use client'

import { getSupabaseClient } from './supabase'

// Plan, usage and limits of the active business.
export async function fetchBilling() {
  const { data, error } = await getSupabaseClient().rpc('my_billing')
  if (error) throw new Error(error.message)
  return Array.isArray(data) ? data[0] : data
}
