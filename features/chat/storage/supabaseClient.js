import { getSupabaseClient } from '@/lib/supabase'

// Chat uses the app's shared signed-in client, so row-level security knows who
// is chatting and in which business.
export const chatSupabase = typeof window !== 'undefined' ? getSupabaseClient() : null
